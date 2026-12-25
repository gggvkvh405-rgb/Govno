package app.byazen.player;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.IOException;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class SoundCloudClient {
    private static final String FALLBACK_CLIENT_ID = "wWpjnJprPZHR7iMxKjkXiVEcOEGPrC6t";
    private static final Pattern SCRIPT_URL = Pattern.compile(
            "https://(?:a-v2|m)\\.sndcdn\\.com/(?:assets|_next/static/chunks)/[^\"'\\s]+\\.js");
    private static final Pattern CLIENT_ID = Pattern.compile(
            "client_id[\"']?\\s*[:=]\\s*[\"']([a-zA-Z0-9]{32})[\"']");

    private String clientId;
    private long clientIdAt;

    List<Track> search(String query) throws Exception {
        String endpoint = "https://api-v2.soundcloud.com/search/tracks?q="
                + URLEncoder.encode(query, "UTF-8") + "&limit=20";
        Http.Response response = request(endpoint, false);
        if (!response.isOk()) {
            throw new IOException("SoundCloud HTTP " + response.status);
        }
        JSONObject root = new JSONObject(response.body);
        JSONArray collection = root.optJSONArray("collection");
        List<Track> result = new ArrayList<>();
        if (collection == null) return result;
        for (int i = 0; i < collection.length(); i++) {
            JSONObject item = collection.optJSONObject(i);
            if (item == null) continue;
            JSONObject user = item.optJSONObject("user");
            String artist = user == null ? "Unknown artist" : user.optString("username", "Unknown artist");
            long duration = item.optLong("full_duration", item.optLong("duration", 0));
            result.add(new Track(
                    item.optString("title", "Unknown"), artist, duration,
                    null, null, "soundcloud", item));
        }
        return result;
    }

    String resolveStream(Track track) throws Exception {
        JSONObject raw = track.raw;
        if (raw == null) throw new IOException("SoundCloud track metadata is missing");
        if (raw.optJSONObject("media") == null) {
            String permalink = raw.optString("permalink_url", "");
            if (!permalink.isEmpty()) {
                String endpoint = "https://api-v2.soundcloud.com/resolve?url="
                        + URLEncoder.encode(permalink, "UTF-8");
                Http.Response full = request(endpoint, false);
                if (full.isOk()) raw = new JSONObject(full.body);
            }
        }
        JSONObject media = raw.optJSONObject("media");
        JSONArray transcodings = media == null ? null : media.optJSONArray("transcodings");
        if (transcodings == null) throw new IOException("No SoundCloud transcodings");

        List<JSONObject> candidates = new ArrayList<>();
        for (int i = 0; i < transcodings.length(); i++) {
            JSONObject item = transcodings.optJSONObject(i);
            if (item != null && score(item) >= 0) candidates.add(item);
        }
        Collections.sort(candidates, (a, b) -> Integer.compare(score(b), score(a)));
        for (JSONObject candidate : candidates) {
            String target = candidate.optString("url", "");
            if (target.isEmpty()) continue;
            target += (target.contains("?") ? "&" : "?") + "client_id=" + clientId();
            String authorization = raw.optString("track_authorization", "");
            if (!authorization.isEmpty()) {
                target += "&track_authorization=" + URLEncoder.encode(authorization, "UTF-8");
            }
            try {
                Http.Response response = Http.get(target, 10000);
                if (!response.isOk()) continue;
                JSONObject decoded = new JSONObject(response.body);
                String stream = decoded.optString("url", "");
                if (!stream.isEmpty() && !stream.contains("/cenc/") && !stream.contains("/cbcs/")) {
                    return stream;
                }
            } catch (Exception ignored) {
                // Try the next available transcoding.
            }
        }
        throw new IOException("No playable SoundCloud stream");
    }

    private Http.Response request(String endpoint, boolean retry) throws IOException {
        String url = endpoint + (endpoint.contains("?") ? "&" : "?") + "client_id=" + clientId();
        Http.Response response = Http.get(url);
        if ((response.status == 401 || response.status == 403) && !retry) {
            synchronized (this) {
                clientId = null;
                clientIdAt = 0;
            }
            return request(endpoint, true);
        }
        return response;
    }

    private synchronized String clientId() throws IOException {
        long now = System.currentTimeMillis();
        if (clientId != null && now - clientIdAt < 6 * 60 * 60 * 1000L) return clientId;
        String[] pages = {"https://soundcloud.com", "https://m.soundcloud.com"};
        for (String page : pages) {
            try {
                Http.Response html = Http.get(page, 6000);
                if (!html.isOk()) continue;
                Matcher matcher = SCRIPT_URL.matcher(html.body);
                List<String> scripts = new ArrayList<>();
                while (matcher.find()) scripts.add(matcher.group());
                Collections.reverse(scripts);
                for (int i = 0; i < Math.min(8, scripts.size()); i++) {
                    try {
                        Http.Response javascript = Http.get(scripts.get(i), 6000);
                        Matcher idMatcher = CLIENT_ID.matcher(javascript.body);
                        if (idMatcher.find()) {
                            setClientId(idMatcher.group(1));
                            return clientId;
                        }
                    } catch (IOException ignored) {
                    }
                }
            } catch (IOException ignored) {
            }
        }
        String test = "https://api-v2.soundcloud.com/search/tracks?q=a&limit=1&client_id=" + FALLBACK_CLIENT_ID;
        Http.Response response = Http.get(test, 5000);
        if (response.isOk()) {
            setClientId(FALLBACK_CLIENT_ID);
            return clientId;
        }
        throw new IOException("Unable to obtain a SoundCloud client id");
    }

    private void setClientId(String value) {
        clientId = value;
        clientIdAt = System.currentTimeMillis();
    }

    private int score(JSONObject transcoding) {
        JSONObject format = transcoding.optJSONObject("format");
        if (format == null) return -1;
        String protocol = format.optString("protocol", "").toLowerCase(Locale.ROOT);
        String mime = format.optString("mime_type", "").toLowerCase(Locale.ROOT);
        if (protocol.contains("encrypted")) return -1;
        if (protocol.equals("progressive") && mime.contains("audio/mpeg")) return 4;
        if (protocol.equals("progressive")) return 3;
        if (protocol.equals("hls")) return 2;
        return 1;
    }
}
