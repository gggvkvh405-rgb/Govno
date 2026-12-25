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

    Track(String title, String artist, long duration, Uri uri, String url) {
        this(title, artist, duration, uri, url, "local", null);
    }

    Track(String title, String artist, long duration, Uri uri, String url, String source, JSONObject raw) {
        this.title = title;
        this.artist = artist;
        this.duration = duration;
        this.uri = uri;
        this.url = url;
        this.source = source;
        this.raw = raw;
    }

    String displayName() {
        return title + (artist == null || artist.trim().isEmpty() ? "" : " — " + artist);
    }
}
