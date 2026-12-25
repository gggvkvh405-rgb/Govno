package app.byazen.player;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ContentUris;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.Outline;
import android.graphics.Typeface;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.Switch;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private static final int AUDIO_PERMISSION_REQUEST = 41;
    private static final int WHITE = Color.WHITE;
    private static final int MUTED = Color.argb(180, 255, 255, 255);
    private static final int DIM = Color.argb(140, 255, 255, 255);

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final List<Track> tracks = new ArrayList<>();
    private final List<Track> homeTracks = new ArrayList<>();
    private final List<Track> libraryTracks = new ArrayList<>();
    private final DeezerClient deezerClient = new DeezerClient();
    private final SoundCloudClient soundCloudClient = new SoundCloudClient();
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    private ArtworkLoader artworkLoader;
    private FrameLayout stage;
    private ScrollView homePage;
    private ScrollView searchPage;
    private ScrollView libraryPage;
    private ScrollView settingsPage;
    private LinearLayout homeCards;
    private LinearLayout homeArtists;
    private LinearLayout homeTracksContainer;
    private LinearLayout searchTracksContainer;
    private LinearLayout libraryTracksContainer;
    private LinearLayout quickChips;
    private TextView homeStatus;
    private TextView searchStatus;
    private TextView libraryStatus;
    private TextView libraryMeta;
    private TextView playerTitle;
    private TextView playerArtist;
    private TextView timeText;
    private EditText searchInput;
    private ImageView playerCover;
    private ImageButton playPause;
    private ImageButton navHome;
    private ImageButton navSearch;
    private ImageButton navLibrary;
    private ImageButton navPlaylist;
    private ImageButton navSettings;
    private ImageButton shuffleButton;
    private ImageButton repeatButton;
    private ImageButton queueButton;
    private Button sourceSoundcloud;
    private Button sourceDeezer;
    private Button sourceLocal;
    private Button modeFamiliar;
    private Button modeBalance;
    private Button modeDiscover;
    private SeekBar seekBar;
    private Switch backgroundSwitch;

    private MediaPlayer player;
    private Track currentTrack;
    private int currentIndex = -1;
    private boolean prepared;
    private boolean seekBarChanging;
    private boolean compact;
    private boolean shuffleEnabled;
    private boolean repeatEnabled;
    private String currentView = "home";
    private String selectedSource = "soundcloud";
    private String selectedMode = "balance";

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
            if (player != null) handler.postDelayed(this, 500);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        artworkLoader = new ArtworkLoader(this);
        buildInterface();
        loadHomeFeed();
        requestAudioPermissionAndLoad();
    }

    private void buildInterface() {
        setContentView(R.layout.activity_main);
        stage = findViewById(R.id.stage);
        homePage = findViewById(R.id.homePage);
        searchPage = findViewById(R.id.searchPage);
        libraryPage = findViewById(R.id.libraryPage);
        settingsPage = findViewById(R.id.settingsPage);
        homeCards = findViewById(R.id.homeCards);
        homeArtists = findViewById(R.id.homeArtists);
        homeTracksContainer = findViewById(R.id.homeTracks);
        searchTracksContainer = findViewById(R.id.searchTracks);
        libraryTracksContainer = findViewById(R.id.libraryTracks);
        quickChips = findViewById(R.id.quickChips);
        homeStatus = findViewById(R.id.homeStatus);
        searchStatus = findViewById(R.id.searchStatus);
        libraryStatus = findViewById(R.id.libraryStatus);
        libraryMeta = findViewById(R.id.libraryMeta);
        playerTitle = findViewById(R.id.playerTitle);
        playerArtist = findViewById(R.id.playerArtist);
        timeText = findViewById(R.id.timeText);
        searchInput = findViewById(R.id.searchInput);
        playerCover = findViewById(R.id.playerCover);
        playPause = findViewById(R.id.playPause);
        navHome = findViewById(R.id.navHome);
        navSearch = findViewById(R.id.navSearch);
        navLibrary = findViewById(R.id.navLibrary);
        navPlaylist = findViewById(R.id.navPlaylist);
        navSettings = findViewById(R.id.navSettings);
        shuffleButton = findViewById(R.id.shuffleButton);
        repeatButton = findViewById(R.id.repeatButton);
        queueButton = findViewById(R.id.queueButton);
        sourceSoundcloud = findViewById(R.id.sourceSoundcloud);
        sourceDeezer = findViewById(R.id.sourceDeezer);
        sourceLocal = findViewById(R.id.sourceLocal);
        modeFamiliar = findViewById(R.id.modeFamiliar);
        modeBalance = findViewById(R.id.modeBalance);
        modeDiscover = findViewById(R.id.modeDiscover);
        seekBar = findViewById(R.id.seekBar);
        backgroundSwitch = findViewById(R.id.backgroundSwitch);

        compact = getResources().getDisplayMetrics().widthPixels
                / getResources().getDisplayMetrics().density < 700;
        if (compact) {
            View rail = findViewById(R.id.rail);
            ViewGroup.LayoutParams railParams = rail.getLayoutParams();
            railParams.width = dp(56);
            rail.setLayoutParams(railParams);
            shuffleButton.setVisibility(View.GONE);
            repeatButton.setVisibility(View.GONE);
            queueButton.setVisibility(View.GONE);
        }

        stage.setOutlineProvider(new ViewOutlineProvider() {
            @Override
            public void getOutline(View view, Outline outline) {
                outline.setRoundRect(0, 0, view.getWidth(), view.getHeight(), dp(16));
            }
        });
        stage.setClipToOutline(true);
        roundView(playerCover, dp(7), false);
        seekBar.setProgressTintList(ColorStateList.valueOf(WHITE));
        seekBar.setThumbTintList(ColorStateList.valueOf(WHITE));
        playPause.setColorFilter(Color.BLACK);

        findViewById(R.id.navLogo).setOnClickListener(v -> showView("home"));
        navHome.setOnClickListener(v -> showView("home"));
        navSearch.setOnClickListener(v -> showView("search"));
        navLibrary.setOnClickListener(v -> showView("library"));
        navPlaylist.setOnClickListener(v -> showView("library"));
        navSettings.setOnClickListener(v -> showView("settings"));

        findViewById(R.id.searchGo).setOnClickListener(v -> search());
        searchInput.setOnEditorActionListener((v, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_SEARCH
                    || (event != null && event.getKeyCode() == KeyEvent.KEYCODE_ENTER
                    && event.getAction() == KeyEvent.ACTION_DOWN)) {
                search();
                return true;
            }
            return false;
        });
        sourceSoundcloud.setOnClickListener(v -> selectSource("soundcloud"));
        sourceDeezer.setOnClickListener(v -> selectSource("deezer"));
        sourceLocal.setOnClickListener(v -> {
            selectedSource = "local";
            updateSourceButtons();
            showView("library");
            loadLocalTracks();
        });

        modeFamiliar.setOnClickListener(v -> selectMode("familiar"));
        modeBalance.setOnClickListener(v -> selectMode("balance"));
        modeDiscover.setOnClickListener(v -> selectMode("discover"));
        findViewById(R.id.silkPlay).setOnClickListener(v -> playSilk());

        playPause.setOnClickListener(v -> togglePlay());
        findViewById(R.id.previousButton).setOnClickListener(v -> previousTrack());
        findViewById(R.id.nextButton).setOnClickListener(v -> nextTrack());
        shuffleButton.setOnClickListener(v -> {
            shuffleEnabled = !shuffleEnabled;
            shuffleButton.setColorFilter(shuffleEnabled ? WHITE : DIM);
        });
        repeatButton.setOnClickListener(v -> {
            repeatEnabled = !repeatEnabled;
            repeatButton.setColorFilter(repeatEnabled ? WHITE : DIM);
        });
        queueButton.setOnClickListener(v -> showQueue());
        backgroundSwitch.setOnCheckedChangeListener((buttonView, isChecked) -> {
            if (isChecked) stage.setBackgroundResource(R.drawable.stage_gradient);
            else stage.setBackgroundColor(Color.BLACK);
        });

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
                        if (duration > 0) player.seekTo((int) (duration * (long) bar.getProgress() / 1000L));
                    } catch (Exception ignored) {
                    }
                }
            }
        });

        addQuickChip("Daft Punk", "deezer");
        addQuickChip("The Weeknd", "deezer");
        addQuickChip("Fred again..", "soundcloud");
        addQuickChip("CUPSIZE", "deezer");
        renderPlaceholderCards();
        renderPlaceholderArtists();
        updateSourceButtons();
        updateModeButtons();
        updateNavButtons();
        updatePlayPause();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void roundView(View view, int radius, boolean circle) {
        view.setClipToOutline(true);
        view.setOutlineProvider(new ViewOutlineProvider() {
            @Override
            public void getOutline(View v, Outline outline) {
                if (circle) outline.setOval(0, 0, v.getWidth(), v.getHeight());
                else outline.setRoundRect(0, 0, v.getWidth(), v.getHeight(), radius);
            }
        });
    }

    private TextView makeText(String value, float size, int color) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(color);
        return view;
    }

    private void showView(String view) {
        currentView = view;
        homePage.setVisibility("home".equals(view) ? View.VISIBLE : View.GONE);
        searchPage.setVisibility("search".equals(view) ? View.VISIBLE : View.GONE);
        libraryPage.setVisibility("library".equals(view) ? View.VISIBLE : View.GONE);
        settingsPage.setVisibility("settings".equals(view) ? View.VISIBLE : View.GONE);
        updateNavButtons();
    }

    private void updateNavButtons() {
        setNavButton(navHome, "home".equals(currentView));
        setNavButton(navSearch, "search".equals(currentView));
        setNavButton(navLibrary, "library".equals(currentView));
        setNavButton(navPlaylist, "library".equals(currentView));
        setNavButton(navSettings, "settings".equals(currentView));
    }

    private void setNavButton(ImageButton button, boolean active) {
        if (active) {
            button.setBackgroundResource(R.drawable.rail_active);
            button.setColorFilter(WHITE);
        } else {
            button.setBackground(null);
            button.setColorFilter(DIM);
        }
    }

    private void selectSource(String source) {
        selectedSource = source;
        updateSourceButtons();
        showView("search");
    }

    private void updateSourceButtons() {
        styleSource(sourceSoundcloud, "soundcloud".equals(selectedSource), Color.parseColor("#FF7A3D"));
        styleSource(sourceDeezer, "deezer".equals(selectedSource), WHITE);
        styleSource(sourceLocal, "local".equals(selectedSource), WHITE);
    }

    private void styleSource(Button button, boolean active, int color) {
        button.setBackgroundResource(active ? R.drawable.chip_active : 0);
        button.setTextColor(active && color != Color.parseColor("#FF7A3D") ? Color.BLACK : color);
    }

    private void selectMode(String mode) {
        selectedMode = mode;
        updateModeButtons();
    }

    private void updateModeButtons() {
        styleMode(modeFamiliar, "familiar".equals(selectedMode));
        styleMode(modeBalance, "balance".equals(selectedMode));
        styleMode(modeDiscover, "discover".equals(selectedMode));
    }

    private void styleMode(Button button, boolean active) {
        button.setBackgroundResource(active ? R.drawable.chip_active : 0);
        button.setTextColor(active ? Color.BLACK : MUTED);
    }

    private void addQuickChip(String query, String source) {
        Button chip = new Button(this);
        chip.setText(query);
        chip.setTextSize(12);
        chip.setTextColor(WHITE);
        chip.setAllCaps(false);
        chip.setMinWidth(0);
        chip.setMinHeight(0);
        chip.setPadding(dp(14), dp(6), dp(14), dp(6));
        chip.setBackgroundResource(R.drawable.chip);
        chip.setOnClickListener(v -> {
            selectedSource = source;
            updateSourceButtons();
            searchInput.setText(query);
            showView("search");
            search();
        });
        quickChips.addView(chip, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
    }

    private void renderPlaceholderCards() {
        homeCards.removeAllViews();
        for (int i = 0; i < 6; i++) {
            LinearLayout card = new LinearLayout(this);
            card.setOrientation(LinearLayout.VERTICAL);
            ImageView art = new ImageView(this);
            art.setBackgroundResource(R.drawable.cover_placeholder);
            art.setScaleType(ImageView.ScaleType.CENTER_CROP);
            art.setImageResource(R.drawable.ic_music_placeholder);
            roundView(art, dp(12), false);
            card.addView(art, new LinearLayout.LayoutParams(dp(150), dp(150)));
            card.addView(makeText("ByAzen", 13, WHITE));
            card.addView(makeText("Музыка", 11, MUTED));
            homeCards.addView(card, new LinearLayout.LayoutParams(dp(150), ViewGroup.LayoutParams.WRAP_CONTENT));
        }
    }

    private void renderPlaceholderArtists() {
        homeArtists.removeAllViews();
        for (int i = 0; i < 6; i++) {
            LinearLayout card = new LinearLayout(this);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setGravity(Gravity.CENTER_HORIZONTAL);
            ImageView art = new ImageView(this);
            art.setBackgroundResource(R.drawable.cover_placeholder);
            art.setScaleType(ImageView.ScaleType.CENTER_CROP);
            art.setImageResource(R.drawable.ic_music_placeholder);
            roundView(art, 0, true);
            card.addView(art, new LinearLayout.LayoutParams(dp(96), dp(96)));
            TextView name = makeText("Артист", 12, WHITE);
            name.setPadding(0, dp(8), 0, 0);
            card.addView(name);
            homeArtists.addView(card, new LinearLayout.LayoutParams(dp(116), ViewGroup.LayoutParams.WRAP_CONTENT));
        }
    }

    private void loadHomeFeed() {
        homeStatus.setText("Загрузка подборки…");
        executor.execute(() -> {
            try {
                final List<Track> result = deezerClient.chart();
                runOnUiThread(() -> showHomeTracks(result));
            } catch (Exception firstError) {
                try {
                    final List<Track> result = deezerClient.search("The Weeknd");
                    runOnUiThread(() -> showHomeTracks(result));
                } catch (Exception secondError) {
                    runOnUiThread(() -> homeStatus.setText("Открой Поиск, чтобы найти музыку"));
                }
            }
        });
    }

    private void showHomeTracks(List<Track> result) {
        homeTracks.clear();
        homeTracks.addAll(result);
        renderCards(homeCards, homeTracks);
        renderArtists(homeArtists, homeTracks);
        renderTracks(homeTracksContainer, homeTracks);
        homeStatus.setText(homeTracks.isEmpty() ? "В подборке нет доступных preview" : homeTracks.size() + " треков · Deezer");
        if (tracks.isEmpty() && !homeTracks.isEmpty()) setQueue(homeTracks);
    }

    private void renderCards(LinearLayout container, List<Track> list) {
        container.removeAllViews();
        if (list.isEmpty()) {
            renderPlaceholderCards();
            return;
        }
        for (int i = 0; i < list.size(); i++) {
            final int index = i;
            final Track track = list.get(i);
            LinearLayout card = new LinearLayout(this);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setPadding(dp(4), dp(4), dp(4), dp(4));
            ImageView art = new ImageView(this);
            art.setBackgroundResource(R.drawable.cover_placeholder);
            art.setScaleType(ImageView.ScaleType.CENTER_CROP);
            roundView(art, dp(12), false);
            artworkLoader.load(track.artworkUrl(), art);
            card.addView(art, new LinearLayout.LayoutParams(dp(150), dp(150)));
            TextView title = makeText(track.title, 13, WHITE);
            title.setSingleLine(true);
            title.setEllipsize(android.text.TextUtils.TruncateAt.END);
            card.addView(title);
            TextView artist = makeText(track.artist, 11, MUTED);
            artist.setSingleLine(true);
            artist.setEllipsize(android.text.TextUtils.TruncateAt.END);
            card.addView(artist);
            card.setOnClickListener(v -> playFrom(list, index));
            container.addView(card, new LinearLayout.LayoutParams(dp(158), ViewGroup.LayoutParams.WRAP_CONTENT));
        }
    }

    private void renderArtists(LinearLayout container, List<Track> list) {
        container.removeAllViews();
        if (list.isEmpty()) {
            renderPlaceholderArtists();
            return;
        }
        LinkedHashMap<String, Track> artists = new LinkedHashMap<>();
        for (Track track : list) {
            if (!artists.containsKey(track.artist)) artists.put(track.artist, track);
        }
        int count = 0;
        for (Map.Entry<String, Track> entry : artists.entrySet()) {
            if (count++ >= 10) break;
            final String artistName = entry.getKey();
            final Track artistTrack = entry.getValue();
            LinearLayout card = new LinearLayout(this);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setGravity(Gravity.CENTER_HORIZONTAL);
            card.setPadding(dp(4), dp(4), dp(4), dp(4));
            ImageView art = new ImageView(this);
            art.setBackgroundResource(R.drawable.cover_placeholder);
            art.setScaleType(ImageView.ScaleType.CENTER_CROP);
            roundView(art, 0, true);
            artworkLoader.load(artistTrack.artworkUrl(), art);
            card.addView(art, new LinearLayout.LayoutParams(dp(96), dp(96)));
            TextView name = makeText(artistName, 12, WHITE);
            name.setSingleLine(true);
            name.setEllipsize(android.text.TextUtils.TruncateAt.END);
            name.setPadding(0, dp(8), 0, 0);
            card.addView(name);
            card.setOnClickListener(v -> {
                selectedSource = "deezer";
                updateSourceButtons();
                searchInput.setText(artistName);
                showView("search");
                search();
            });
            container.addView(card, new LinearLayout.LayoutParams(dp(116), ViewGroup.LayoutParams.WRAP_CONTENT));
        }
    }

    private void renderTracks(LinearLayout container, List<Track> list) {
        container.removeAllViews();
        for (int i = 0; i < list.size(); i++) {
            final int index = i;
            final Track track = list.get(i);
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(dp(6), dp(7), dp(6), dp(7));
            row.setBackgroundResource(R.drawable.track_row);

            TextView number = makeText(String.valueOf(i + 1), 11, DIM);
            number.setGravity(Gravity.CENTER);
            row.addView(number, new LinearLayout.LayoutParams(dp(24), ViewGroup.LayoutParams.WRAP_CONTENT));

            ImageView cover = new ImageView(this);
            cover.setBackgroundResource(R.drawable.cover_placeholder);
            cover.setScaleType(ImageView.ScaleType.CENTER_CROP);
            roundView(cover, dp(7), false);
            artworkLoader.load(track.artworkUrl(), cover);
            row.addView(cover, new LinearLayout.LayoutParams(dp(40), dp(40)));

            LinearLayout info = new LinearLayout(this);
            info.setOrientation(LinearLayout.VERTICAL);
            TextView title = makeText(track.title, 13, WHITE);
            title.setTypeface(Typeface.DEFAULT, Typeface.NORMAL);
            title.setSingleLine(true);
            title.setEllipsize(android.text.TextUtils.TruncateAt.END);
            info.addView(title);
            TextView artist = makeText(track.artist, 11, MUTED);
            artist.setSingleLine(true);
            artist.setEllipsize(android.text.TextUtils.TruncateAt.END);
            info.addView(artist);
            row.addView(info, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

            if (!compact) {
                TextView source = makeText(sourceLabel(track.source), 10, DIM);
                source.setGravity(Gravity.CENTER);
                row.addView(source, new LinearLayout.LayoutParams(dp(48), ViewGroup.LayoutParams.WRAP_CONTENT));
            }
            TextView duration = makeText(formatTime(track.duration), 11, MUTED);
            duration.setGravity(Gravity.RIGHT);
            row.addView(duration, new LinearLayout.LayoutParams(dp(42), ViewGroup.LayoutParams.WRAP_CONTENT));
            row.setOnClickListener(v -> playFrom(list, index));
            container.addView(row, new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        }
    }

    private String sourceLabel(String source) {
        if ("deezer".equals(source)) return "Deezer";
        if ("soundcloud".equals(source)) return "SoundCloud";
        if ("url".equals(source)) return "URL";
        return "Local";
    }

    private void setQueue(List<Track> source) {
        tracks.clear();
        tracks.addAll(source);
        currentIndex = -1;
    }

    private void playFrom(List<Track> source, int index) {
        if (index < 0 || index >= source.size()) return;
        if (source != tracks) setQueue(source);
        currentIndex = index;
        playTrack(tracks.get(index));
    }

    private void search() {
        final String query = searchInput.getText().toString().trim();
        if (query.startsWith("http://") || query.startsWith("https://")) {
            playOnlineUrl(query);
            return;
        }
        if ("local".equals(selectedSource)) {
            showView("library");
            loadLocalTracks();
            return;
        }
        if (query.isEmpty()) {
            searchStatus.setText("Введи название трека, артиста или ссылку");
            return;
        }
        final String source = selectedSource;
        searchStatus.setText("Поиск " + sourceLabel(source) + "…");
        executor.execute(() -> {
            try {
                final List<Track> result = "soundcloud".equals(source)
                        ? soundCloudClient.search(query) : deezerClient.search(query);
                runOnUiThread(() -> showResults(result, sourceLabel(source) + ": " + result.size() + " треков"));
            } catch (final Exception error) {
                runOnUiThread(() -> searchStatus.setText("Ошибка поиска: " + error.getMessage()));
            }
        });
    }

    private void showResults(List<Track> result, String message) {
        setQueue(result);
        renderTracks(searchTracksContainer, result);
        searchStatus.setText(message);
    }

    private void requestAudioPermissionAndLoad() {
        String permission = Build.VERSION.SDK_INT >= 33
                ? Manifest.permission.READ_MEDIA_AUDIO : Manifest.permission.READ_EXTERNAL_STORAGE;
        if (checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
            libraryStatus.setText("Разрешите доступ к музыкальным файлам для загрузки библиотеки.");
            requestPermissions(new String[]{permission}, AUDIO_PERMISSION_REQUEST);
        } else {
            loadLocalTracks();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != AUDIO_PERMISSION_REQUEST) return;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            loadLocalTracks();
        } else {
            libraryStatus.setText("Доступ к локальной музыке запрещён. Можно использовать поиск.");
        }
    }

    private void loadLocalTracks() {
        libraryTracks.clear();
        String[] projection = {
                MediaStore.Audio.Media._ID,
                MediaStore.Audio.Media.TITLE,
                MediaStore.Audio.Media.ARTIST,
                MediaStore.Audio.Media.DURATION,
                MediaStore.Audio.Media.ALBUM_ID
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
                int albumColumn = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM_ID);
                while (cursor.moveToNext()) {
                    long id = cursor.getLong(idColumn);
                    String title = cursor.getString(titleColumn);
                    String artist = cursor.getString(artistColumn);
                    if (title == null || title.trim().isEmpty()) title = "Unknown";
                    if (artist == null || artist.trim().isEmpty()) artist = "Unknown artist";
                    Uri uri = ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id);
                    long albumId = cursor.getLong(albumColumn);
                    String art = albumId > 0 ? "content://media/external/audio/albumart/" + albumId : null;
                    libraryTracks.add(new Track(title, artist, cursor.getLong(durationColumn), uri, null,
                            "local", null, art));
                }
            }
        } catch (Exception error) {
            libraryStatus.setText("Не удалось прочитать библиотеку: " + error.getMessage());
        } finally {
            if (cursor != null) cursor.close();
        }
        renderTracks(libraryTracksContainer, libraryTracks);
        libraryMeta.setText(libraryTracks.size() + " треков");
        if (!libraryStatus.getText().toString().startsWith("Не удалось")) {
            libraryStatus.setText(libraryTracks.isEmpty()
                    ? "Локальных треков не найдено. Можно использовать поиск."
                    : "Найдено треков: " + libraryTracks.size());
        }
        if ("library".equals(currentView) && tracks.isEmpty()) setQueue(libraryTracks);
    }

    private void playSilk() {
        if (!homeTracks.isEmpty()) {
            playFrom(homeTracks, 0);
        } else {
            homeStatus.setText("Подборка ещё загружается");
        }
    }

    private void playOnlineUrl(String value) {
        String normalized = normalizeUrl(value);
        if (normalized == null) {
            searchStatus.setText("Введите корректный HTTP(S) адрес");
            return;
        }
        Uri uri = Uri.parse(normalized);
        tracks.clear();
        currentIndex = -1;
        playTrack(new Track("Online audio", uri.getHost(), 0, null, normalized, "url", null));
    }

    private String normalizeUrl(String raw) {
        if (raw == null || raw.trim().isEmpty()) return null;
        String value = raw.trim();
        Uri uri = Uri.parse(value);
        if (uri.getScheme() == null || uri.getHost() == null || uri.getHost().isEmpty()) return null;
        return value;
    }

    private void setPlayerTrack(Track track) {
        playerTitle.setText(track.title);
        playerArtist.setText(track.artist);
        playerCover.setImageResource(R.drawable.ic_music_placeholder);
        artworkLoader.load(track.artworkUrl(), playerCover);
    }

    private void playTrack(final Track track) {
        if (track == null) return;
        if ("soundcloud".equals(track.source)) {
            releasePlayer();
            currentTrack = track;
            setPlayerTrack(track);
            setStatus("Resolving SoundCloud stream…");
            executor.execute(() -> {
                try {
                    final String streamUrl = soundCloudClient.resolveStream(track);
                    runOnUiThread(() -> {
                        if (currentTrack == track) playResolvedTrack(track, streamUrl);
                    });
                } catch (final Exception error) {
                    runOnUiThread(() -> {
                        if (currentTrack == track) setStatus("SoundCloud error: " + error.getMessage());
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
        setPlayerTrack(track);
        setStatus("Loading audio…");
        player = new MediaPlayer();
        try {
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .build());
            if (directUrl != null) player.setDataSource(directUrl);
            else player.setDataSource(this, track.uri);
            player.setOnPreparedListener(mp -> {
                if (currentTrack != track) return;
                prepared = true;
                setStatus("Воспроизведение");
                updatePlayPause();
                mp.start();
                handler.removeCallbacks(progressRunnable);
                handler.post(progressRunnable);
            });
            player.setOnCompletionListener(mp -> {
                prepared = false;
                if (repeatEnabled && currentTrack == track) {
                    mp.seekTo(0);
                    mp.start();
                } else if (currentIndex >= 0 && !tracks.isEmpty()) {
                    handler.post(this::nextTrack);
                } else {
                    setStatus("Воспроизведение завершено");
                    updatePlayPause();
                }
            });
            player.setOnErrorListener((mp, what, extra) -> {
                prepared = false;
                setStatus("Ошибка воспроизведения: " + what + "/" + extra);
                updatePlayPause();
                return true;
            });
            player.prepareAsync();
            handler.removeCallbacks(progressRunnable);
            handler.post(progressRunnable);
        } catch (Exception error) {
            setStatus("Не удалось открыть источник: " + error.getMessage());
            releasePlayer();
        }
    }

    private void setStatus(String message) {
        if ("search".equals(currentView)) searchStatus.setText(message);
        else if ("library".equals(currentView)) libraryStatus.setText(message);
        else if ("home".equals(currentView)) homeStatus.setText(message);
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
            else if (!tracks.isEmpty()) playFrom(tracks, 0);
            else if (!homeTracks.isEmpty()) playFrom(homeTracks, 0);
            return;
        }
        try {
            if (player.isPlaying()) {
                player.pause();
                setStatus("Пауза");
            } else {
                player.start();
                setStatus("Воспроизведение");
                handler.removeCallbacks(progressRunnable);
                handler.post(progressRunnable);
            }
            updatePlayPause();
        } catch (Exception error) {
            setStatus("Ошибка управления воспроизведением");
        }
    }

    private void nextTrack() {
        if (tracks.isEmpty()) {
            if (!homeTracks.isEmpty()) setQueue(homeTracks);
            else if (!libraryTracks.isEmpty()) setQueue(libraryTracks);
        }
        if (tracks.isEmpty()) {
            setStatus("Сначала найди или выбери трек");
            return;
        }
        if (shuffleEnabled && tracks.size() > 1) {
            currentIndex = (int) (Math.random() * tracks.size());
        } else {
            currentIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % tracks.size();
        }
        playTrack(tracks.get(currentIndex));
    }

    private void previousTrack() {
        if (player != null && prepared) {
            try {
                if (player.getCurrentPosition() > 3000) {
                    player.seekTo(0);
                    return;
                }
            } catch (Exception ignored) {
            }
        }
        if (tracks.isEmpty()) {
            setStatus("Сначала найди или выбери трек");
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
        playPause.setImageResource(playing ? R.drawable.ic_pause : R.drawable.ic_play);
        playPause.setColorFilter(Color.BLACK);
        playPause.setContentDescription(playing ? "Пауза" : "Воспроизвести");
    }

    private void showQueue() {
        if (tracks.isEmpty()) {
            setStatus("Очередь пуста");
            return;
        }
        String[] names = new String[tracks.size()];
        for (int i = 0; i < tracks.size(); i++) names[i] = tracks.get(i).displayName();
        new AlertDialog.Builder(this)
                .setTitle("Очередь · " + tracks.size())
                .setItems(names, (dialog, which) -> playFrom(tracks, which))
                .show();
    }

    private String formatTime(long millis) {
        long totalSeconds = Math.max(0, millis) / 1000;
        long seconds = totalSeconds % 60;
        long minutes = (totalSeconds / 60) % 60;
        long hours = totalSeconds / 3600;
        if (hours > 0) return String.format(Locale.getDefault(), "%d:%02d:%02d", hours, minutes, seconds);
        return String.format(Locale.getDefault(), "%d:%02d", totalSeconds / 60, seconds);
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacks(progressRunnable);
        releasePlayer();
        executor.shutdownNow();
        if (artworkLoader != null) artworkLoader.shutdown();
        super.onDestroy();
    }
}
