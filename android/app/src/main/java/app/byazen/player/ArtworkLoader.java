package app.byazen.player;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.util.LruCache;
import android.widget.ImageView;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class ArtworkLoader {
    private final Context context;
    private final LruCache<String, Bitmap> cache = new LruCache<String, Bitmap>(12 * 1024) {
        @Override
        protected int sizeOf(String key, Bitmap value) {
            return Math.max(1, value.getByteCount() / 1024);
        }
    };
    private final ExecutorService executor = Executors.newFixedThreadPool(3);
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    ArtworkLoader(Context context) {
        this.context = context.getApplicationContext();
    }

    void load(String url, ImageView target) {
        final String key = url == null ? "" : url;
        target.setTag(key);
        if (key.isEmpty()) {
            target.setImageResource(R.drawable.ic_music_placeholder);
            return;
        }
        Bitmap cached = cache.get(key);
        if (cached != null) {
            target.setImageBitmap(cached);
            return;
        }
        target.setImageResource(R.drawable.ic_music_placeholder);
        executor.execute(() -> {
            Bitmap bitmap = decode(key);
            if (bitmap != null) cache.put(key, bitmap);
            final Bitmap result = bitmap;
            mainHandler.post(() -> {
                if (key.equals(target.getTag()) && result != null) target.setImageBitmap(result);
            });
        });
    }

    private Bitmap decode(String url) {
        HttpURLConnection connection = null;
        try {
            if (url.startsWith("content://")) {
                try (InputStream input = context.getContentResolver().openInputStream(Uri.parse(url))) {
                    return input == null ? null : BitmapFactory.decodeStream(input);
                }
            }
            connection = (HttpURLConnection) new URL(url).openConnection();
            connection.setConnectTimeout(7000);
            connection.setReadTimeout(7000);
            connection.setInstanceFollowRedirects(true);
            connection.setRequestProperty("User-Agent", "ByAzen-Android/0.3.0");
            try (InputStream input = connection.getInputStream()) {
                return BitmapFactory.decodeStream(input);
            }
        } catch (Exception ignored) {
            return null;
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    void shutdown() {
        executor.shutdownNow();
        cache.evictAll();
    }
}
