package app.byazen.player;

import android.Manifest;
import android.app.Activity;
import android.content.ContentUris;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.SeekBar;
import android.widget.Spinner;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private static final int AUDIO_PERMISSION_REQUEST = 41;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final List<Track> tracks = new ArrayList<>();

    private TrackAdapter adapter;
    private ListView trackList;
    private TextView nowPlaying;
    private TextView status;
    private TextView timeText;
    private EditText urlInput;
    private EditText searchInput;
    private Spinner sourceSpinner;
    private final DeezerClient deezerClient = new DeezerClient();
    private final SoundCloudClient soundCloudClient = new SoundCloudClient();
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private SeekBar seekBar;
    private Button playPause;

    private MediaPlayer player;
    private Track currentTrack;
    private int currentIndex = -1;
    private boolean prepared;
    private boolean seekBarChanging;

    private final Runnable progressRunnable = new Runnable() {
        @Override
        public void run() {
            if (player != null && prepared) {
                try {
                    int duration = player.getDuration();
                    if (duration > 0) {
                        if (!seekBarChanging) {
                            int progress = (int) (player.getCurrentPosition() * 1000L / duration);
                            seekBar.setProgress(progress);
                        }
                        timeText.setText(formatTime(player.getCurrentPosition()) + " / " + formatTime(duration));
                    }
                } catch (Exception ignored) {
                    // The player may be between states while a new track is loading.
                }
            }
            if (player != null) {
                handler.postDelayed(this, 500);
            }
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        buildInterface();
        requestAudioPermissionAndLoad();
    }

    private void buildInterface() {
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        content.setGravity(Gravity.TOP);
        content.setPadding(dp(16), dp(12), dp(16), dp(12));

        TextView title = makeText("ByAzen", 28, Color.WHITE);
        title.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        content.addView(title, wrapParams());

        nowPlaying = makeText("Выберите трек", 18, Color.WHITE);
        nowPlaying.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        nowPlaying.setMaxLines(2);
        content.addView(nowPlaying, wrapParams());

        status = makeText("Загрузка музыкальной библиотеки…", 14, Color.LTGRAY);
        status.setMaxLines(3);
        content.addView(status, wrapParams());

        LinearLayout searchRow = new LinearLayout(this);
        searchRow.setOrientation(LinearLayout.HORIZONTAL);
        searchInput = new EditText(this);
        searchInput.setSingleLine(true);
        searchInput.setHint("Artist or track");
        searchInput.setHintTextColor(Color.LTGRAY);
        searchInput.setTextColor(Color.WHITE);
        searchInput.setBackgroundColor(Color.rgb(35, 35, 35));
        searchInput.setPadding(dp(10), dp(8), dp(10), dp(8));
        searchRow.addView(searchInput, new LinearLayout.LayoutParams(
                0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        sourceSpinner = new Spinner(this);
        ArrayAdapter<String> sourceAdapter = new ArrayAdapter<>(
                this, android.R.layout.simple_spinner_item,
                new String[]{"Deezer", "SoundCloud", "Local library"});
        sourceAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        sourceSpinner.setAdapter(sourceAdapter);
        sourceSpinner.setSelection(2);
        sourceSpinner.setBackgroundColor(Color.WHITE);
        searchRow.addView(sourceSpinner, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        content.addView(searchRow, wrapParams());

        Button searchButton = makeButton("Search / Load", v -> search());
        content.addView(searchButton, wrapParams());

        urlInput = new EditText(this);
        urlInput.setSingleLine(true);
        urlInput.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        urlInput.setHint("Прямая ссылка на аудио (HTTP/HTTPS)");
        urlInput.setHintTextColor(Color.LTGRAY);
        urlInput.setTextColor(Color.WHITE);
        urlInput.setBackgroundColor(Color.rgb(35, 35, 35));
        urlInput.setPadding(dp(12), dp(10), dp(12), dp(10));
        content.addView(urlInput, wrapParams());

        Button playUrl = makeButton("Воспроизвести URL", v -> playOnlineUrl());
        content.addView(playUrl, wrapParams());

        trackList = new ListView(this);
        trackList.setBackgroundColor(Color.BLACK);
        trackList.setDivider(new android.graphics.drawable.ColorDrawable(Color.DKGRAY));
        trackList.setDividerHeight(dp(1));
        adapter = new TrackAdapter();
        trackList.setAdapter(adapter);
        trackList.setOnItemClickListener((parent, view, position, id) -> {
            currentIndex = position;
            playTrack(tracks.get(position));
        });
        content.addView(trackList, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        seekBar = new SeekBar(this);
        seekBar.setMax(1000);
        seekBar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override
            public void onProgressChanged(SeekBar bar, int progress, boolean fromUser) {
            }

            @Override
            public void onStartTrackingTouch(SeekBar bar) {
                seekBarChanging = true;
            }

            @Override
            public void onStopTrackingTouch(SeekBar bar) {
                seekBarChanging = false;
                if (player != null && prepared) {
                    try {
                        int duration = player.getDuration();
                        if (duration > 0) {
                            player.seekTo((int) (duration * (long) bar.getProgress() / 1000L));
                        }
                    } catch (Exception ignored) {
                    }
                }
            }
        });
        content.addView(seekBar, wrapParams());

        timeText = makeText("00:00 / 00:00", 14, Color.LTGRAY);
        content.addView(timeText, wrapParams());

        LinearLayout controls = new LinearLayout(this);
        controls.setOrientation(LinearLayout.HORIZONTAL);
        controls.setGravity(Gravity.CENTER);
        Button previous = makeButton("Prev", v -> previousTrack());
        playPause = makeButton("Play", v -> togglePlay());
        Button next = makeButton("Next", v -> nextTrack());
        controls.addView(previous, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        controls.addView(playPause, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        controls.addView(next, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        content.addView(controls, wrapParams());

        root.addView(content, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
    }

    private LinearLayout.LayoutParams wrapParams() {
        return new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
    }

    private TextView makeText(String value, float size, int color) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(color);
        view.setPadding(0, dp(3), 0, dp(3));
        return view;
    }

    private Button makeButton(String label, View.OnClickListener listener) {
        Button button = new Button(this);
        button.setText(label);
        button.setTextColor(Color.WHITE);
        button.setBackgroundColor(Color.DKGRAY);
        button.setOnClickListener(listener);
        return button;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void requestAudioPermissionAndLoad() {
        String permission = Build.VERSION.SDK_INT >= 33
                ? Manifest.permission.READ_MEDIA_AUDIO
                : Manifest.permission.READ_EXTERNAL_STORAGE;
        if (checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
            status.setText("Разрешите доступ к музыкальным файлам для загрузки библиотеки.");
            requestPermissions(new String[]{permission}, AUDIO_PERMISSION_REQUEST);
        } else {
            loadLocalTracks();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != AUDIO_PERMISSION_REQUEST) {
            return;
        }
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            loadLocalTracks();
        } else {
            status.setText("Доступ к локальной музыке запрещён. Можно воспроизвести прямую ссылку.");
        }
    }

    private void search() {
        final String query = searchInput.getText().toString().trim();
        final String source = String.valueOf(sourceSpinner.getSelectedItem());
        if ("Local library".equals(source)) {
            loadLocalTracks();
            return;
        }
        if (query.isEmpty()) {
            status.setText("Enter an artist or track name");
            return;
        }
        status.setText("Searching " + source + "…");
        executor.execute(() -> {
            try {
                final List<Track> result = "SoundCloud".equals(source)
                        ? soundCloudClient.search(query)
                        : deezerClient.search(query);
                runOnUiThread(() -> showResults(result, source + ": " + result.size() + " tracks"));
            } catch (final Exception error) {
                runOnUiThread(() -> status.setText("Search error: " + error.getMessage()));
            }
        });
    }

    private void showResults(List<Track> result, String message) {
        tracks.clear();
        tracks.addAll(result);
        currentIndex = -1;
        adapter.clear();
        for (Track track : tracks) {
            adapter.add(track.displayName());
        }
        adapter.notifyDataSetChanged();
        status.setText(message);
    }

    private void loadLocalTracks() {
        tracks.clear();
        currentIndex = -1;
        String[] projection = {
                MediaStore.Audio.Media._ID,
                MediaStore.Audio.Media.TITLE,
                MediaStore.Audio.Media.ARTIST,
                MediaStore.Audio.Media.DURATION
        };
        Cursor cursor = null;
        try {
            cursor = getContentResolver().query(
                    MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
                    projection,
                    MediaStore.Audio.Media.IS_MUSIC + " != 0",
                    null,
                    MediaStore.Audio.Media.TITLE + " COLLATE NOCASE ASC");
            if (cursor != null) {
                int idColumn = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID);
                int titleColumn = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE);
                int artistColumn = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST);
                int durationColumn = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION);
                while (cursor.moveToNext()) {
                    long id = cursor.getLong(idColumn);
                    String title = cursor.getString(titleColumn);
                    String artist = cursor.getString(artistColumn);
                    if (title == null || title.trim().isEmpty()) title = "Unknown";
                    if (artist == null || artist.trim().isEmpty()) artist = "Unknown artist";
                    Uri uri = ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id);
                    tracks.add(new Track(title, artist, cursor.getLong(durationColumn), uri, null));
                }
            }
        } catch (Exception error) {
            status.setText("Не удалось прочитать музыкальную библиотеку: " + error.getMessage());
        } finally {
            if (cursor != null) cursor.close();
        }

        adapter.clear();
        for (Track track : tracks) {
            adapter.add(track.displayName());
        }
        adapter.notifyDataSetChanged();
        if (!status.getText().toString().startsWith("Не удалось")) {
            status.setText(tracks.isEmpty()
                    ? "Локальных треков не найдено. Можно воспроизвести прямую ссылку."
                    : "Найдено треков: " + tracks.size());
        }
    }

    private void playOnlineUrl() {
        String value = urlInput.getText().toString().trim();
        String normalized = normalizeUrl(value);
        if (normalized == null) {
            urlInput.setError("Введите корректный HTTP(S) адрес");
            return;
        }
        Uri uri = Uri.parse(normalized);
        currentIndex = -1;
        playTrack(new Track("Online audio", uri.getHost(), 0, null, normalized));
    }

    private String normalizeUrl(String raw) {
        if (raw == null || raw.trim().isEmpty()) return null;
        String value = raw.trim();
        String lower = value.toLowerCase(Locale.ROOT);
        if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
            value = "http://" + value;
        }
        Uri uri = Uri.parse(value);
        if (uri.getScheme() == null || uri.getHost() == null || uri.getHost().isEmpty()) {
            return null;
        }
        return value;
    }

    private void playTrack(final Track track) {
        if ("soundcloud".equals(track.source)) {
            releasePlayer();
            currentTrack = track;
            nowPlaying.setText(track.displayName());
            status.setText("Resolving SoundCloud stream…");
            executor.execute(() -> {
                try {
                    final String streamUrl = soundCloudClient.resolveStream(track);
                    runOnUiThread(() -> {
                        if (currentTrack == track) playResolvedTrack(track, streamUrl);
                    });
                } catch (final Exception error) {
                    runOnUiThread(() -> {
                        if (currentTrack == track) status.setText("SoundCloud error: " + error.getMessage());
                    });
                }
            });
            return;
        }
        playResolvedTrack(track, track.url);
    }

    private void playResolvedTrack(final Track track, String directUrl) {
        releasePlayer();
        currentTrack = track;
        nowPlaying.setText(track.displayName());
        status.setText("Loading audio…");
        player = new MediaPlayer();
        try {
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .build());
            if (directUrl != null) {
                player.setDataSource(directUrl);
            } else {
                player.setDataSource(this, track.uri);
            }
            player.setOnPreparedListener(mp -> {
                prepared = true;
                status.setText("Воспроизведение");
                updatePlayPause();
                mp.start();
                handler.removeCallbacks(progressRunnable);
                handler.post(progressRunnable);
            });
            player.setOnCompletionListener(mp -> {
                prepared = false;
                if (currentIndex >= 0 && !tracks.isEmpty()) {
                    handler.post(this::nextTrack);
                } else {
                    status.setText("Воспроизведение завершено");
                    updatePlayPause();
                }
            });
            player.setOnErrorListener((mp, what, extra) -> {
                prepared = false;
                status.setText("Ошибка воспроизведения: " + what + "/" + extra);
                updatePlayPause();
                return true;
            });
            player.prepareAsync();
            handler.removeCallbacks(progressRunnable);
            handler.post(progressRunnable);
        } catch (Exception error) {
            status.setText("Не удалось открыть источник: " + error.getMessage());
            releasePlayer();
        }
    }

    private void releasePlayer() {
        handler.removeCallbacks(progressRunnable);
        if (player != null) {
            try {
                player.stop();
            } catch (Exception ignored) {
            }
            player.release();
            player = null;
        }
        prepared = false;
    }

    private void togglePlay() {
        if (player == null || !prepared) {
            if (currentTrack != null) playTrack(currentTrack);
            return;
        }
        try {
            if (player.isPlaying()) {
                player.pause();
                status.setText("Пауза");
            } else {
                player.start();
                status.setText("Воспроизведение");
                handler.removeCallbacks(progressRunnable);
                handler.post(progressRunnable);
            }
            updatePlayPause();
        } catch (Exception error) {
            status.setText("Ошибка управления воспроизведением");
        }
    }

    private void nextTrack() {
        if (tracks.isEmpty()) {
            status.setText("Локальная библиотека пуста");
            return;
        }
        currentIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % tracks.size();
        playTrack(tracks.get(currentIndex));
    }

    private void previousTrack() {
        if (tracks.isEmpty()) {
            status.setText("Локальная библиотека пуста");
            return;
        }
        currentIndex = currentIndex <= 0 ? 0 : currentIndex - 1;
        playTrack(tracks.get(currentIndex));
    }

    private void updatePlayPause() {
        if (playPause == null) return;
        boolean playing = false;
        if (player != null && prepared) {
            try {
                playing = player.isPlaying();
            } catch (Exception ignored) {
            }
        }
        playPause.setText(playing ? "Pause" : "Play");
    }

    private String formatTime(long millis) {
        long totalSeconds = Math.max(0, millis) / 1000;
        long seconds = totalSeconds % 60;
        long minutes = (totalSeconds / 60) % 60;
        long hours = totalSeconds / 3600;
        if (hours > 0) {
            return String.format(Locale.getDefault(), "%d:%02d:%02d", hours, minutes, seconds);
        }
        return String.format(Locale.getDefault(), "%02d:%02d", totalSeconds / 60, seconds);
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacks(progressRunnable);
        releasePlayer();
        executor.shutdownNow();
        super.onDestroy();
    }

    private class TrackAdapter extends ArrayAdapter<String> {
        TrackAdapter() {
            super(MainActivity.this, android.R.layout.simple_list_item_1, new ArrayList<String>());
        }

        @Override
        public View getView(int position, View convertView, ViewGroup parent) {
            View view = super.getView(position, convertView, parent);
            view.setBackgroundColor(Color.BLACK);
            TextView text = view.findViewById(android.R.id.text1);
            if (text != null) {
                text.setTextColor(Color.WHITE);
                text.setTextSize(16);
            }
            return view;
        }
    }
}
