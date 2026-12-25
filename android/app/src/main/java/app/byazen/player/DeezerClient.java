package app.byazen.player;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.IOException;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.List;

final class DeezerClient {
    List<Track> search(String query) throws Exception {
        String url = "https://api.deezer.com/search/track?q="
                + URLEncoder.encode(query, "UTF-8") + "&limit=20";
        return parse(url);
    }

    List<Track> chart() throws Exception {
        return parse("https://api.deezer.com/chart/0/tracks?limit=20");
    }

    private List<Track> parse(String url) throws Exception {
        Http.Response response = Http.get(url);
        if (!response.isOk()) {
            throw new IOException("Deezer HTTP " + response.status);
        }
        JSONObject root = new JSONObject(response.body);
        JSONArray data = root.optJSONArray("data");
        List<Track> result = new ArrayList<>();
        if (data == null) return result;
        for (int i = 0; i < data.length(); i++) {
            JSONObject item = data.optJSONObject(i);
            if (item == null) continue;
            String preview = item.optString("preview", "");
            if (preview.isEmpty()) continue;
            JSONObject artistObject = item.optJSONObject("artist");
            String artist = artistObject == null ? "Unknown artist" : artistObject.optString("name", "Unknown artist");
            String title = item.optString("title", "Unknown");
            long duration = item.optLong("duration", 0) * 1000L;
            result.add(new Track(title, artist, duration, null, preview, "deezer", item));
        }
        return result;
    }
}
