package app.byazen.player;

import android.net.Uri;

import org.json.JSONObject;

final class Track {
    final String title;
    final String artist;
    final long duration;
    final Uri uri;
    final String url;
    final String source;
    final JSONObject raw;
    final String artwork;

    Track(String title, String artist, long duration, Uri uri, String url) {
        this(title, artist, duration, uri, url, "local", null, null);
    }

    Track(String title, String artist, long duration, Uri uri, String url,
          String source, JSONObject raw) {
        this(title, artist, duration, uri, url, source, raw, null);
    }

    Track(String title, String artist, long duration, Uri uri, String url,
          String source, JSONObject raw, String artwork) {
        this.title = title;
        this.artist = artist;
        this.duration = duration;
        this.uri = uri;
        this.url = url;
        this.source = source;
        this.raw = raw;
        this.artwork = artwork;
    }

    String displayName() {
        return title + (artist == null || artist.trim().isEmpty() ? "" : " — " + artist);
    }

    String artworkUrl() {
        if (artwork != null && !artwork.trim().isEmpty()) return artwork;
        if (raw == null) return null;
        JSONObject album = raw.optJSONObject("album");
        if (album != null) {
            String cover = album.optString("cover_x", album.optString("cover_big", ""));
            if (!cover.isEmpty()) return cover;
        }
        String image = raw.optString("artwork_url", raw.optString("artwork", ""));
        return image.isEmpty() ? null : image;
    }
}
