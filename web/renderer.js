'use strict';

(function () {
  // Live bindings keep playback, account and window state shared across modules.
  const dependencies = {
    get $() { return $; },
    get $$() { return $$; },
    get BUILTIN_THEME_PRESETS() { return BUILTIN_THEME_PRESETS; },
    get COVER_SHAPES() { return COVER_SHAPES; },
    get DEFAULT_THEME_COLORS() { return DEFAULT_THEME_COLORS; },
    get DEVICE_VERIFY_URL() { return DEVICE_VERIFY_URL; },
    get EQ_PRESETS() { return EQ_PRESETS; },
    get ICON_PATHS() { return ICON_PATHS; },
    get SETTINGS_CATEGORIES() { return SETTINGS_CATEGORIES; },
    get WALLPAPER_SATURATION() { return WALLPAPER_SATURATION; },
    get api() { return api; },
    get applyAppearance() { return applyAppearance; },
    get applyAudioSettings() { return applyAudioSettings; },
    get applyEqualizerSettings() { return applyEqualizerSettings; },
    get applyFallbackDeckVolumes() { return applyFallbackDeckVolumes; },
    get applyThemePreset() { return applyThemePreset; },
    get applyUserFont() { return applyUserFont; },
    get artworkJob() { return artworkJob; },
    set artworkJob(value) { artworkJob = value; },
    get audio() { return audio; },
    get audioEls() { return audioEls; },
    get audioNext() { return audioNext; },
    get autoAppendWaveMoreIfNeeded() { return autoAppendWaveMoreIfNeeded; },
    get beginProgressSeek() { return beginProgressSeek; },
    get beginStats() { return beginStats; },
    get bindMobilePlayerControls() { return bindMobilePlayerControls; },
    get bootStartedAt() { return bootStartedAt; },
    get cancelCrossfade() { return cancelCrossfade; },
    get censorLoading() { return censorLoading; },
    set censorLoading(value) { censorLoading = value; },
    get checkSleepTimer() { return checkSleepTimer; },
    get clearFont() { return clearFont; },
    get clearWallpaper() { return clearWallpaper; },
    get closeDeviceModal() { return closeDeviceModal; },
    get colorToRgb() { return colorToRgb; },
    get contrastRatio() { return contrastRatio; },
    get countedDay() { return countedDay; },
    set countedDay(value) { countedDay = value; },
    get coverStyle() { return coverStyle; },
    get coverThemeMode() { return coverThemeMode; },
    get currentVolume() { return currentVolume; },
    get cycleRepeatMode() { return cycleRepeatMode; },
    get debounce() { return debounce; },
    get deck() { return deck; },
    get decodeEffectRaf() { return decodeEffectRaf; },
    set decodeEffectRaf(value) { decodeEffectRaf = value; },
    get downloadTrack() { return downloadTrack; },
    get emptyState() { return emptyState; },
    get endProgressSeek() { return endProgressSeek; },
    get enterGuest() { return enterGuest; },
    get escapeAttr() { return escapeAttr; },
    get escapeHtml() { return escapeHtml; },
    get extendingWave() { return extendingWave; },
    set extendingWave(value) { extendingWave = value; },
    get fadeDecks() { return fadeDecks; },
    get fallbackFadeFrame() { return fallbackFadeFrame; },
    set fallbackFadeFrame(value) { fallbackFadeFrame = value; },
    get filteredLikes() { return filteredLikes; },
    get findTrack() { return findTrack; },
    get finishCrossfade() { return finishCrossfade; },
    get flushSettings() { return flushSettings; },
    get flushStats() { return flushStats; },
    get formatBytes() { return formatBytes; },
    get formatTime() { return formatTime; },
    get hexToRgba() { return hexToRgba; },
    get icon() { return icon; },
    get isDisliked() { return isDisliked; },
    get isFavorite() { return isFavorite; },
    get isSeeking() { return isSeeking; },
    get listForName() { return listForName; },
    get loadCensorMap() { return loadCensorMap; },
    get loadFavorites() { return loadFavorites; },
    get loadHome() { return loadHome; },
    get loadLikes() { return loadLikes; },
    get loadMoreWave() { return loadMoreWave; },
    get login() { return login; },
    get logout() { return logout; },
    get markDefault() { return markDefault; },
    get mixHex() { return mixHex; },
    get neutralValue() { return neutralValue; },
    get newStatsPlay() { return newStatsPlay; },
    get nextTrackIndex() { return nextTrackIndex; },
    get nextWavePage() { return nextWavePage; },
    get notifyTrack() { return notifyTrack; },
    get onAction() { return onAction; },
    get paintRanges() { return paintRanges; },
    get performSearch() { return performSearch; },
    get pickFolder() { return pickFolder; },
    get pickFont() { return pickFont; },
    get pickWallpaper() { return pickWallpaper; },
    get pinSetting() { return pinSetting; },
    get playNext() { return playNext; },
    get playRequest() { return playRequest; },
    set playRequest(value) { playRequest = value; },
    get playTrack() { return playTrack; },
    get preloadNextTrack() { return preloadNextTrack; },
    get queueSettingsSpy() { return queueSettingsSpy; },
    get readStored() { return readStored; },
    get readableInk() { return readableInk; },
    get recordStats() { return recordStats; },
    get refreshDownloads() { return refreshDownloads; },
    get relativeLuminance() { return relativeLuminance; },
    get renderCurrentView() { return renderCurrentView; },
    get renderDownloads() { return renderDownloads; },
    get renderHome() { return renderHome; },
    get renderLikes() { return renderLikes; },
    get renderSearch() { return renderSearch; },
    get renderSettings() { return renderSettings; },
    get replacementUrl() { return replacementUrl; },
    get reportMatches() { return reportMatches; },
    get resetPrimedAudio() { return resetPrimedAudio; },
    get resetStandbyDeck() { return resetStandbyDeck; },
    get resolveAudioSource() { return resolveAudioSource; },
    get saveFavorites() { return saveFavorites; },
    get savePlayback() { return savePlayback; },
    get scheduleSettingsSave() { return scheduleSettingsSave; },
    get searchInput() { return searchInput; },
    get searchSequence() { return searchSequence; },
    set searchSequence(value) { searchSequence = value; },
    get seedRequest() { return seedRequest; },
    set seedRequest(value) { seedRequest = value; },
    get setActiveNav() { return setActiveNav; },
    get setDeckLevel() { return setDeckLevel; },
    get setDeviceStatus() { return setDeviceStatus; },
    get setNextOutputVolume() { return setNextOutputVolume; },
    get setOutputVolume() { return setOutputVolume; },
    get setPlayingUi() { return setPlayingUi; },
    get setQueue() { return setQueue; },
    get setWallpaper() { return setWallpaper; },
    get showDeviceCode() { return showDeviceCode; },
    get sizeKeys() { return sizeKeys; },
    get standbyDeckEl() { return standbyDeckEl; },
    get startCrossfade() { return startCrossfade; },
    get startSeedWave() { return startSeedWave; },
    get startupFallback() { return startupFallback; },
    get startupFinished() { return startupFinished; },
    set startupFinished(value) { startupFinished = value; },
    get startupMotion() { return startupMotion; },
    get state() { return state; },
    get statsKey() { return statsKey; },
    get statsSample() { return statsSample; },
    set statsSample(value) { statsSample = value; },
    get stopStats() { return stopStats; },
    get switchView() { return switchView; },
    get syncCurrentRow() { return syncCurrentRow; },
    get syncEqualizerSliders() { return syncEqualizerSliders; },
    get syncServerLikes() { return syncServerLikes; },
    get throttleFrame() { return throttleFrame; },
    get toast() { return toast; },
    get toggleDislike() { return toggleDislike; },
    get toggleFavorite() { return toggleFavorite; },
    get togglePlayPause() { return togglePlayPause; },
    get toggleShuffleMode() { return toggleShuffleMode; },
    get trackRow() { return trackRow; },
    get trackSourceLabel() { return trackSourceLabel; },
    get uncountedSeconds() { return uncountedSeconds; },
    set uncountedSeconds(value) { uncountedSeconds = value; },
    get updateAuthUI() { return updateAuthUI; },
    get updateHomeList() { return updateHomeList; },
    get updateLikedResults() { return updateLikedResults; },
    get updateMobilePlayer() { return updateMobilePlayer; },
    get updatePlaybackButtons() { return updatePlaybackButtons; },
    get updatePlayer() { return updatePlayer; },
    get updateRangeFill() { return updateRangeFill; },
    get updateVolumeLabel() { return updateVolumeLabel; },
    get view() { return view; },
    get volumeIcon() { return volumeIcon; },
    get wallpaperContrast() { return wallpaperContrast; },
    get wallpaperRange() { return wallpaperRange; },
    set wallpaperRange(value) { wallpaperRange = value; },
    get wallpaperRevision() { return wallpaperRevision; },
    set wallpaperRevision(value) { wallpaperRevision = value; },
    get wallpaperSaturation() { return wallpaperSaturation; },
    get weightNames() { return weightNames; },
    get writeStored() { return writeStored; },
  };
  const { wallpaperSaturation } = window.byazenModules.createThemeWallpaperOptions(dependencies);
  const { makeDeckFacade } = window.byazenModules.createAudioDecks(dependencies);
  const { hexToRgba } = window.byazenModules.createThemeColor(dependencies);
  const { toast, volumeIcon, icon, hydrateIcons } = window.byazenModules.createUiIcons(dependencies);
  const { loadFavorites, saveFavorites, isFavorite, syncServerLikes, isDisliked } = window.byazenModules.createApiFavorites(dependencies);
  const { colorToRgb, mixHex, relativeLuminance, contrastRatio, readableInk } = window.byazenModules.createThemeContrast(dependencies);
  const { updateRangeFill, beginProgressSeek, endProgressSeek, isSeeking, paintRanges } = window.byazenModules.createUiRanges(dependencies);
  const { coverThemeMode, applyAppearance } = window.byazenModules.createThemeAppearance(dependencies);
  const { allThemePresets, applyThemePreset, saveThemePreset, deleteThemePreset, applyUserFont } = window.byazenModules.createThemePresets(dependencies);
  const { wallpaperContrast, setWallpaper } = window.byazenModules.createThemeWallpaper(dependencies);
  const { updateAuthUI } = window.byazenModules.createUiProfile(dependencies);
  const { updatePlaybackButtons, setPlayingUi, updatePlayer, syncCurrentRow } = window.byazenModules.createUiPlayer(dependencies);
  const { setQueue, savePlayback, restorePlayback } = window.byazenModules.createAudioQueue(dependencies);
  const { statsDate, readStats, flushStats, resetStats, beginStats, recordStats, stopStats, newStatsPlay } = window.byazenModules.createApiStatistics(dependencies);
  const { checkSleepTimer } = window.byazenModules.createAudioSleep(dependencies);
  const { currentVolume, updateVolumeLabel, applyFallbackDeckVolumes, setDeckLevel, setOutputVolume, setNextOutputVolume } = window.byazenModules.createAudioVolume(dependencies);
  const { fadeDecks, resetStandbyDeck, finishCrossfade, cancelCrossfade } = window.byazenModules.createAudioFades(dependencies);
  const { applyAudioSettings, applyEqualizerSettings, syncEqualizerSliders } = window.byazenModules.createAudioSettings(dependencies);
  const { notifyTrack, resetPrimedAudio, loadCensorMap, reportMatches, replacementUrl, resolveAudioSource, preloadNextTrack } = window.byazenModules.createAudioSources(dependencies);
  const { playTrack } = window.byazenModules.createAudioPlayback(dependencies);
  const { nextWavePage, startSeedWave } = window.byazenModules.createApiSeedWave(dependencies);
  const { nextTrackIndex, playNext, togglePlayPause, toggleShuffleMode, cycleRepeatMode } = window.byazenModules.createAudioTransport(dependencies);
  const { startCrossfade } = window.byazenModules.createAudioCrossfade(dependencies);
  const { downloadTrack, toggleFavorite, toggleDislike } = window.byazenModules.createApiActions(dependencies);
  const { emptyState, trackCard, trackRow, listForName, trackSourceLabel, findTrack } = window.byazenModules.createUiCards(dependencies);
  const { renderHome, updateHomeList } = window.byazenModules.createUiHome(dependencies);
  const { renderSearch, trackTotalDuration, filteredLikes, trackTableHeading, updateLikedResults, renderLikes, renderDownloads } = window.byazenModules.createUiLists(dependencies);
  const { renderSettings, queueSettingsSpy, settingSlider } = window.byazenModules.createUiPreferences(dependencies);
  const { renderCurrentView } = window.byazenModules.createUiViews(dependencies);
  const { loadHome, loadMoreWave, autoAppendWaveMoreIfNeeded } = window.byazenModules.createApiWave(dependencies);
  const { loadLikes, performSearch, refreshDownloads } = window.byazenModules.createApiLibrary(dependencies);
  const { closeDeviceModal, showDeviceCode, setDeviceStatus, login, enterGuest, logout } = window.byazenModules.createApiSession(dependencies);
  const { setActiveNav, switchView } = window.byazenModules.createUiNavigation(dependencies);
  const { onAction } = window.byazenModules.createUiActions(dependencies);
  const { pickWallpaper, clearWallpaper, pickFont, clearFont, pickFolder } = window.byazenModules.createUiFiles(dependencies);
  const { scheduleSettingsSave, flushSettings } = window.byazenModules.createUiSaveSettings(dependencies);
  const { updateMobilePlayer, bindMobilePlayerControls } = window.byazenModules.createUiCompactPlayer(dependencies);
  const { bindEvents } = window.byazenModules.createUiEvents(dependencies);
  const { setStartupProgress, finishStartup } = window.byazenModules.createUiStartup(dependencies);

  const api=window.byazen;
  const { $, $$, escapeHtml, escapeAttr, coverStyle, formatTime, formatBytes, readStored, writeStored, debounce, throttleFrame } = window.byazenUtils;
  const WALLPAPER_SATURATION = { min: 0, max: 200, neutral: 100 };

  const DEVICE_VERIFY_URL = 'https://oauth.yandex.ru/device';

  const DEFAULT_THEME_COLORS = {
    text: '#f5f5f5',
    textMuted: '#a6a6a6',
    background: '#050505',
    backgroundAlt: '#121212',
    surface: 'rgba(18, 18, 18, 0.62)',
    surfaceAlt: 'rgba(24, 24, 24, 0.88)',
    border: 'rgba(255, 255, 255, 0.12)',
    sidebar: 'rgba(255, 255, 255, 0.03)',
    sidebarButton: 'transparent',
    sidebarButtonHover: 'rgba(255, 255, 255, 0.09)',
    sidebarButtonActive: '#ffffff',
    accent: '#ffffff',
    player: '#0d0d0d',
    playerText: '#f5f5f5',
    lyricsBg: 'rgba(255, 255, 255, 0.04)',
    lyricsText: 'rgba(245, 245, 245, 0.38)',
    lyricsActive: '#ffffff',
  };

  const BUILTIN_THEME_PRESETS = {
    mono: {
      label: 'Ночная мята',
      colors: Object.assign({}, DEFAULT_THEME_COLORS),
    },
    'mono-light': {
      label: 'Белый фарфор',
      colors: {
        text: '#111111', textMuted: '#666666', background: '#f7f7f7', backgroundAlt: '#e9e9e9',
        surface: 'rgba(255, 255, 255, 0.76)', surfaceAlt: 'rgba(250, 250, 250, 0.94)',
        border: 'rgba(0, 0, 0, 0.14)', sidebar: 'rgba(0, 0, 0, 0.04)',
        sidebarButton: 'transparent', sidebarButtonHover: 'rgba(0, 0, 0, 0.08)',
        sidebarButtonActive: '#111111', accent: '#111111', player: '#ffffff',
        playerText: '#111111', lyricsBg: 'rgba(0, 0, 0, 0.05)',
        lyricsText: 'rgba(17, 17, 17, 0.45)', lyricsActive: '#111111',
      },
    },
    dark: {
      label: 'Графит',
      colors: {
        text: '#e9e9e9', textMuted: '#9b9b9b', background: '#0a0a0c', backgroundAlt: '#161619',
        surface: 'rgba(24, 24, 28, 0.64)', surfaceAlt: 'rgba(31, 31, 36, 0.88)',
        border: 'rgba(255, 255, 255, 0.11)', sidebar: 'rgba(255, 255, 255, 0.03)',
        sidebarButton: 'transparent', sidebarButtonHover: 'rgba(255, 255, 255, 0.08)',
        sidebarButtonActive: '#d8d8d8', accent: '#d8d8d8', player: '#121215',
        playerText: '#e9e9e9', lyricsBg: 'rgba(255, 255, 255, 0.04)',
        lyricsText: 'rgba(233, 233, 233, 0.4)', lyricsActive: '#d8d8d8',
      },
    },
    violet: {
      label: 'Ультрафиолет',
      colors: {
        text: '#f7f1ff', textMuted: '#b6a6c9', background: '#100a1d', backgroundAlt: '#1d1233',
        surface: 'rgba(35, 21, 58, 0.64)', surfaceAlt: 'rgba(41, 25, 68, 0.88)',
        border: 'rgba(190, 150, 255, 0.17)', sidebar: 'rgba(190, 150, 255, 0.05)',
        sidebarButton: 'transparent', sidebarButtonHover: 'rgba(190, 150, 255, 0.12)',
        sidebarButtonActive: '#be96ff', accent: '#be96ff', player: '#24153d',
        playerText: '#f7f1ff', lyricsBg: 'rgba(190, 150, 255, 0.08)',
        lyricsText: 'rgba(247, 241, 255, 0.42)', lyricsActive: '#be96ff',
      },
    },
    mint: {
      label: 'Мята',
      colors: {
        text: '#eafaf3', textMuted: '#9dbdb0', background: '#07140f', backgroundAlt: '#0d2119',
        surface: 'rgba(16, 46, 35, 0.62)', surfaceAlt: 'rgba(17, 52, 40, 0.88)',
        border: 'rgba(125, 240, 195, 0.16)', sidebar: 'rgba(125, 240, 195, 0.04)',
        sidebarButton: 'transparent', sidebarButtonHover: 'rgba(125, 240, 195, 0.11)',
        sidebarButtonActive: '#6fe0b3', accent: '#6fe0b3', player: '#102b21',
        playerText: '#eafaf3', lyricsBg: 'rgba(125, 240, 195, 0.07)',
        lyricsText: 'rgba(234, 250, 243, 0.42)', lyricsActive: '#6fe0b3',
      },
    },
    cream: {
      label: 'Крем',
      colors: {
        text: '#2b2130', textMuted: '#77697d', background: '#f5efe8', backgroundAlt: '#e9ded4',
        surface: 'rgba(255, 252, 248, 0.82)', surfaceAlt: 'rgba(255, 248, 240, 0.94)',
        border: 'rgba(64, 44, 58, 0.14)', sidebar: 'rgba(90, 62, 82, 0.05)',
        sidebarButton: 'transparent', sidebarButtonHover: 'rgba(90, 62, 82, 0.09)',
        sidebarButtonActive: '#a06a92', accent: '#a06a92', player: '#f7f0e9',
        playerText: '#2b2130', lyricsBg: 'rgba(90, 62, 82, 0.06)',
        lyricsText: 'rgba(43, 33, 48, 0.45)', lyricsActive: '#a06a92',
      },
    },
    'liquid-glass': {
      label: 'Полночь',
      style: 'liquid-glass',
      colors: {
        text: '#f5f7fa', textMuted: '#9ea8b8', background: '#090b10', backgroundAlt: '#111622',
        surface: 'rgba(28, 34, 48, 0.44)', surfaceAlt: 'rgba(36, 44, 62, 0.68)',
        border: 'rgba(255, 255, 255, 0.16)', sidebar: 'rgba(24, 30, 42, 0.42)',
        sidebarButton: 'transparent', sidebarButtonHover: 'rgba(255, 255, 255, 0.11)',
        sidebarButtonActive: '#4ea8ff', accent: '#4ea8ff', player: 'rgba(20, 25, 36, 0.72)',
        playerText: '#f5f7fa', lyricsBg: 'rgba(78, 168, 255, 0.08)',
        lyricsText: 'rgba(245, 247, 250, 0.42)', lyricsActive: '#4ea8ff',
      },
    },
    'liquid-glass-light': {
      label: 'Лазурь',
      style: 'liquid-glass',
      colors: {
        text: '#1c1c1e', textMuted: '#636366', background: '#eef2f7', backgroundAlt: '#dfe6f0',
        surface: 'rgba(255, 255, 255, 0.64)', surfaceAlt: 'rgba(255, 255, 255, 0.86)',
        border: 'rgba(0, 0, 0, 0.09)', sidebar: 'rgba(255, 255, 255, 0.52)',
        sidebarButton: 'transparent', sidebarButtonHover: 'rgba(0, 0, 0, 0.06)',
        sidebarButtonActive: '#007aff', accent: '#007aff', player: 'rgba(255, 255, 255, 0.78)',
        playerText: '#1c1c1e', lyricsBg: 'rgba(0, 122, 255, 0.07)',
        lyricsText: 'rgba(28, 28, 30, 0.45)', lyricsActive: '#007aff',
      },
    },
    'lilac-dusk': {
      label: 'Сиреневые сумерки',
      style: 'md3e',
      colors: {
        text: '#f3eefb', textMuted: '#b7aec9', background: '#0e0b16', backgroundAlt: '#171224',
        surface: 'rgba(34, 28, 52, 0.48)', surfaceAlt: 'rgba(46, 38, 68, 0.68)',
        border: 'rgba(216, 196, 255, 0.20)', sidebar: 'rgba(26, 21, 40, 0.46)',
        sidebarButton: 'transparent', sidebarButtonHover: 'rgba(208, 188, 255, 0.14)',
        sidebarButtonActive: '#d0bcff', accent: '#d0bcff', player: 'rgba(24, 20, 38, 0.72)',
        playerText: '#f3eefb', lyricsBg: 'rgba(208, 188, 255, 0.10)',
        lyricsText: 'rgba(243, 238, 251, 0.46)', lyricsActive: '#d0bcff',
      },
    },
    'md3e-dark': {
      label: 'Тёмная слива',
      style: 'md3e',
      colors: {
        text: '#e6e0e9', textMuted: '#cac4d0', background: '#141218', backgroundAlt: '#1d1b20',
        surface: '#211f26', surfaceAlt: '#2b2930',
        border: 'rgba(202, 196, 208, 0.18)', sidebar: '#1d1b20',
        sidebarButton: 'transparent', sidebarButtonHover: 'rgba(208, 188, 255, 0.12)',
        sidebarButtonActive: '#d0bcff', accent: '#d0bcff', player: '#211f26',
        playerText: '#e6e0e9', lyricsBg: '#2b2930',
        lyricsText: 'rgba(230, 224, 233, 0.48)', lyricsActive: '#d0bcff',
      },
    },
    md3e: {
      label: 'Лаванда',
      style: 'md3e',
      colors: {
        text: '#1d1b20', textMuted: '#49454f', background: '#fef7ff', backgroundAlt: '#f7f2fa',
        surface: '#f3edf7', surfaceAlt: '#ece6f0',
        border: 'rgba(121, 116, 126, 0.24)', sidebar: '#f7f2fa',
        sidebarButton: 'transparent', sidebarButtonHover: 'rgba(103, 80, 164, 0.10)',
        sidebarButtonActive: '#6750a4', accent: '#6750a4', player: '#ece6f0',
        playerText: '#1d1b20', lyricsBg: '#f3edf7',
        lyricsText: 'rgba(29, 27, 32, 0.45)', lyricsActive: '#6750a4',
      },
    },
  };

  const SETTINGS_CATEGORIES = [
    ['appearance', 'Оформление'], ['player', 'Плеер'],
    ['library', 'Библиотека'], ['text', 'Текст'], ['system', 'Система'],
  ];

  const EQ_PRESETS = {
    flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    bass: [9, 7, 4, 1, -1, -2, -2, -1, -1, -1],
    treble: [-3, -2, -1, 0, 1, 3, 5, 6, 6, 5],
    vocal: [-4, -3, -1, 3, 6, 5, 2, 0, -1, -2],
    pop: [4, 3, 1, -1, 0, 2, 4, 4, 3, 2],
    rock: [7, 4, 1, -2, -1, 2, 5, 6, 5, 4],
    electronic: [8, 5, 1, -3, -1, 3, 6, 7, 7, 6],
    acoustic: [3, 2, 0, 1, 3, 4, 3, 1, 0, -1],
  };

  const COVER_SHAPE_GROUPS = [
    {
      "label": "Основные",
      "shapes": [
        [
          "circle",
          "Круг"
        ],
        [
          "square",
          "Квадрат"
        ],
        [
          "rounded",
          "Скруглённая"
        ],
        [
          "squircle",
          "Скверкл"
        ]
      ]
    },
    {
      "label": "Фигурные",
      "shapes": [
        [
          "cookie",
          "Печенье"
        ],
        [
          "clover",
          "Клевер"
        ],
        [
          "flower",
          "Цветок"
        ],
        [
          "wave",
          "Волна"
        ],
        [
          "heart",
          "Сердце"
        ]
      ]
    },
    {
      "label": "Геометрия",
      "shapes": [
        [
          "pentagon",
          "Пятиугольник"
        ],
        [
          "hex",
          "Шестиугольник"
        ],
        [
          "diamond",
          "Ромб"
        ],
        [
          "arch",
          "Арка"
        ]
      ]
    }
  ];
  const COVER_SHAPES = COVER_SHAPE_GROUPS.flatMap(group => group.shapes.map(([id]) => id));

  const state = {
    settings: {
      guest: false,
      quality: 'hq',
      downloadFolder: null,
      wallpaperPath: null,
      wallpaperFit: 'cover',
      wallpaperPosition: 'center',
      wallpaperPositionX: 50,
      wallpaperPositionY: 50,
      wallpaperScale: 100,
      wallpaperScaleX: 100,
      wallpaperScaleY: 100,
      wallpaperRepeat: false,
      wallpaperBlur: 0,
      wallpaperOpacity: 100,
      wallpaperSaturate: WALLPAPER_SATURATION.neutral,
      startupAnimation: true,
      startupSound: true,
      glassOpacity: 0.9,
      glassBlur: 12,
      sidebarBlur: 24,
      glassTint: '#0d0d0d',
      accent: '#ffffff',
      theme: 'dark',
      themeMode: 'custom',
      themePreset: 'liquid-glass',
      uiTheme: 'md3e',
      onboardingDone: false,
      themePresets: {},
      themeColors: Object.assign({}, DEFAULT_THEME_COLORS),
      coverTheme: 'off',
      manualThemeKeys: [],
      animations: true,
      winterMode: 'auto',
      winterSnow: true,
      winterBanner: true,
      winterOrnaments: true,
      winterAurora: true,
      winterPalette: true,
      winterCountdown: true,
      winterMixes: true,
      winterIntro: true,
      winterTree: true,
      winterFireworks: true,
      winterBank: true,
      winterIce: true,
      winterCover: true,
      winterFloor: true,
      winterLights: 'chase',
      winterSnowSpeed: 100,
      lowSpecMode: false,
      uiSounds: true,
      thinScrollbars: false,
      uiScale: 100,
      listDensity: 'comfortable',
      coverShape: 'rounded',
      coverMotion: 'playing',
      showCovers: true,
      wallpaperDim: 38,
      textColor: '',
      textFontFamily: '',
      textFontSize: 100,
      textWeight: 600,
      textLetterSpacing: 0,
      textLineHeight: 100,
      textGradient: false,
      textGradientFrom: '#ffffff',
      textGradientTo: '#ffffff',
      textGradientAngle: 120,
      textShadow: 0,
      textGlow: 0,
      fontFilePath: null,
      fontFileName: '',
      fontFileFamily: 'MeoFont',
      fontFileFormat: '',
      actionPlacement: 'controls',
      actionOrder: 'dislike-first',
      appleMaterialsMigrationDone: false,
      settingsCategory: 'all',
      playerLayout: { cover: true, title: true, artist: true, progress: true, controls: true, volume: true, like: true, dislike: true, shuffle: true, repeat: true, eq: true },
      equalizerEnabled: false,
      equalizerPreset: 'flat',
      equalizerBands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      autoCheckUpdates: true,
      lastUpdateCheckAt: 0,
      skipVersion: '',
      version: '1.2.1',
      volume: 82,
      shuffle: false,
      repeat: 'off',
      crossfade: 6,
      trimSilence: 0,
      speed: 1,
      autostart: false,
      preloadNext: true,
      sleepMinutes: 0,
      showWave: true,
      visualizerMode: 'bars',
      fullscreenVisualizer: 'background',
      hiddenPlaylists: [],
      censorBypass: true,
      censorWords: [],
      censorReplacements: {},
      checkAiBadges: false,
      hideAiMusic: false,
      aiAutoDislike: false,
      preferLocalFiles: true,
      localMusicFolders: [],
      geniusToken: '',
      lyricsSource: 'auto',
      minimizeToTray: false,
      globalHotkeys: true,
      discordEnabled: false,
      discordClientId: '',
    },
    authed: false,
    user: null,
    guest: false,
    deviceLoginInfo: null,
    deviceLoginActive: false,
    deviceLoginDismissed: false,
    version: '1.0.0',
    coverThemeColors: null,
    view: 'home',
    myWave: [],
    waveVisible: 100,
    waveMoreLoading: false,
    waveAutoLoadInFlight: false,
    likes: [],
    likesVisible: 100,
    likesFilter: '',
    likesRefreshTimer: null,
    searchResults: [],
    searchQuery: '',
    downloads: [],
    downloadsFolder: '',
    current: null,
    queue: [],
    queueIndex: -1,
    history: [],
    favorites: new Set(),
    wallpaperDataUrl: null,
    searchTimer: null,
    saveTimer: null,
    toastTimes: new Map(),
    loadingHome: false,
    loadingLikes: false,
    loadingSearch: false,
    booted: false,
    queueSource: [],
    preloaded: null,
    preloadedMap: new Map(),
    preloadPending: new Map(),
    audioNextReadyId: null,
    crossfading: false,
    crossfadeTimer: null,
    crossfadeOut: null,
    pendingPlay: false,
    seekingProgress: false,
    seekingInput: null,
    seekGuardTimer: null,
    viewEnterTimer: null,
    homeQueueMode: false,
    previewNotified: new Set(),
    waveAutoLoadNextAt: 0,
    waveAutoLoadFailures: 0,
    waveAutoLoadInFlight: false,
    sleepUntil: 0,
    censorIds: new Set(),
    censorMap: {},
    censorTitles: new Map(),
    lyrics: null,
    lyricsTrackId: null,
    statsPending: null,
    hooks: {},
  };

  /* Два аудио-элемента работают как «деки» диджейского пульта.
     Кроссфейд больше не перекладывает трек обратно в основной элемент
     (это и давало слышимый стык и повторы): после перехода деки просто
     меняются ролями. `audio` — всегда активная дека, `audioNext` — запасная.
     Слушатели событий вешаются на обе деки, но срабатывают только для
     той, что сейчас активна. */
  const audioEls = [$('#audio'), $('#audio-next')];
  const deck = { active: 0, levels: [1, 0] };
  const activeDeckEl = () => audioEls[deck.active];
  const standbyDeckEl = () => audioEls[1 - deck.active];

  const audio = makeDeckFacade(activeDeckEl);
  const audioNext = makeDeckFacade(standbyDeckEl);
  const view = $('#view');
  const searchInput = $('#search-input');
  let decodeEffectRaf = 0;

  const ICON_PATHS = {
    back: '<path d="m15 5-7 7 7 7"/>',
    forward: '<path d="m9 5 7 7-7 7"/>',
    words: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h10M7 13h7M7 17h4"/>',
    more: '<path d="M12 5v.1M12 12v.1M12 19v.1" stroke-width="3.6"/>',
    tune: '<path d="M3 6h10m5 0h3M3 12h3m5 0h10M3 18h10m5 0h3"/><circle cx="15.5" cy="6" r="2.3"/><circle cx="8.5" cy="12" r="2.3"/><circle cx="15.5" cy="18" r="2.3"/>',
    play: '<path d="M7.1 5.4c0-1 1.1-1.6 1.9-1.1l9.8 6.6c.8.5.8 1.7 0 2.2l-9.8 6.6c-.8.5-1.9-.1-1.9-1.1V5.4Z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="7.3" y="5" width="3.4" height="14" rx="1.7" fill="currentColor" stroke="none"/><rect x="13.3" y="5" width="3.4" height="14" rx="1.7" fill="currentColor" stroke="none"/>',
    prev: '<g transform="translate(24 0) scale(-1 1)" fill="currentColor" stroke="none"><rect x="17" y="5" width="2.6" height="14" rx="1.3"/><path d="M4.4 6.4Q4.4 4.25 6.25 5.4L15 10.95Q16.6 12 15 13.05L6.25 18.6Q4.4 19.75 4.4 17.6Z"/></g>',
    next: '<g fill="currentColor" stroke="none"><rect x="17" y="5" width="2.6" height="14" rx="1.3"/><path d="M4.4 6.4Q4.4 4.25 6.25 5.4L15 10.95Q16.6 12 15 13.05L6.25 18.6Q4.4 19.75 4.4 17.6Z"/></g>',
    download: '<path d="M12 4v11m0 0 4-4m-4 4-4-4M4 19h16"/>',
    heart: '<path d="M12 20.4S4.3 15.7 4.3 9.9A4.4 4.4 0 0 1 12 7.1a4.4 4.4 0 0 1 7.7 2.8c0 5.8-7.7 10.5-7.7 10.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    heartFill: '<path d="M12 20.4S4.3 15.7 4.3 9.9A4.4 4.4 0 0 1 12 7.1a4.4 4.4 0 0 1 7.7 2.8c0 5.8-7.7 10.5-7.7 10.5Z" fill="currentColor" stroke="none"/>',
    folder: '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z"/>',
    more: '<circle cx="5.5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
    search: '<circle cx="11" cy="11" r="6.2"/><path d="m15.6 15.6 4.4 4.4"/>',
    note: '<path d="M9 17.5V6.4l10-2v11.2"/><circle cx="6.8" cy="17.6" r="2.2"/><circle cx="16.8" cy="15.6" r="2.2"/>',
    logout: '<path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4M14 8l4 4-4 4M18 12H9"/>',
    shuffle: '<path d="M3.5 6.6h2.9c2.1 0 3.7 1 4.8 2.7l2.7 4c1.1 1.7 2.7 2.7 4.8 2.7H20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M3.5 17.4h2.9c2.1 0 3.7-1 4.8-2.7l2.7-4c1.1-1.7 2.7-2.7 4.8-2.7H20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M17.6 4.1 21.6 6.6l-4 2.5V4.1Z" fill="currentColor"/><path d="M17.6 14.9 21.6 17.4l-4 2.5v-5Z" fill="currentColor"/>',
    repeat: '<path d="M17 5H8.5A4.5 4.5 0 0 0 4 9.5V10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M7 19h8.5a4.5 4.5 0 0 0 4.5-4.5V14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M14.6 2.6 18 5l-3.4 2.4V2.6Z" fill="currentColor"/><path d="M9.4 16.6 6 19l3.4 2.4v-4.8Z" fill="currentColor"/>',
    repeatOne: '<path d="M17 5H8.5A4.5 4.5 0 0 0 4 9.5V10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M7 19h8.5a4.5 4.5 0 0 0 4.5-4.5V14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M14.6 2.6 18 5l-3.4 2.4V2.6Z" fill="currentColor"/><path d="M9.4 16.6 6 19l3.4 2.4v-4.8Z" fill="currentColor"/><path d="M11 11.6l1.4-1v4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    dislike: '<path d="M12 20.4S4.3 15.7 4.3 9.9A4.4 4.4 0 0 1 12 7.1a4.4 4.4 0 0 1 7.7 2.8c0 5.8-7.7 10.5-7.7 10.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.6 7.2 10.7 11l2.4 2.2-1.8 3.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    like: '<path d="M12 20.4S4.3 15.7 4.3 9.9A4.4 4.4 0 0 1 12 7.1a4.4 4.4 0 0 1 7.7 2.8c0 5.8-7.7 10.5-7.7 10.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    volume: '<path d="M4 10v4h3l4 3.2V6.8L7 10H4Z"/><path d="M15 9.4a3.6 3.6 0 0 1 0 5.2M17.6 6.8a7.4 7.4 0 0 1 0 10.4"/>',
    mute: '<path d="M4 10v4h3l4 3.2V6.8L7 10H4Z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>',
    speaker: '<path d="M4 10v4h3l4 3.2V6.8L7 10H4Z"/>',
    volumeLow: '<path d="M4 10v4h3l4 3.2V6.8L7 10H4Z"/><path d="M15 9.6a3.4 3.4 0 0 1 0 4.8"/>',
    volumeHigh: '<path d="M4 10v4h3l4 3.2V6.8L7 10H4Z"/><path d="M14.6 7.2a6.6 6.6 0 0 1 0 9.6M17.6 4.5a10.4 10.4 0 0 1 0 15"/>',
    eq: '<path d="M6 4v16M12 4v16M18 4v16"/><circle cx="6" cy="9" r="2" fill="currentColor" stroke="none"/><circle cx="12" cy="15" r="2" fill="currentColor" stroke="none"/><circle cx="18" cy="10" r="2" fill="currentColor" stroke="none"/>',
    list: '<circle cx="4.6" cy="7" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.6" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.6" cy="17" r="1.3" fill="currentColor" stroke="none"/><path d="M8.5 7H20M8.5 12H20M8.5 17h8"/>',
    queue: '<path d="M4 6h12M4 10h12M4 14h7"/><path d="M19 7v8"/><circle cx="16.8" cy="16.5" r="2.2"/>',
    share: '<circle cx="6" cy="12" r="2.4"/><circle cx="17.5" cy="6" r="2.4"/><circle cx="17.5" cy="18" r="2.4"/><path d="m8.2 10.8 7.1-3.6M8.2 13.2l7.1 3.6"/>',
    bookmark: '<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4.2L6 20V5a1 1 0 0 1 1-1Z"/>',
    cast: '<path d="M4 7a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-6"/><path d="M4 12a6 6 0 0 1 6 6M4 16a2 2 0 0 1 2 2"/><circle cx="5" cy="19" r="1" fill="currentColor" stroke="none"/>',
    settings: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 13.4a7.8 7.8 0 0 0 0-2.8l2-1.5-2-3.4-2.3.9a7.5 7.5 0 0 0-2.4-1.4L14.3 3h-4.6l-.4 2.2a7.5 7.5 0 0 0-2.4 1.4l-2.3-.9-2 3.4 2 1.5a7.8 7.8 0 0 0 0 2.8l-2 1.5 2 3.4 2.3-.9a7.5 7.5 0 0 0 2.4 1.4l.4 2.2h4.6l.4-2.2a7.5 7.5 0 0 0 2.4-1.4l2.3.9 2-3.4-2-1.5Z"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    minimize: '<path d="M5 12h14"/>',
    maximize: '<rect x="5" y="5" width="14" height="14" rx="2.4"/>',
    chevronRight: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
    chevronLeft: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    home: '<path transform="translate(0 -.5)" d="M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.4v-5.6H9.4V21H5a1 1 0 0 1-1-1v-8.8Z"/>',
    together: '<circle cx="12" cy="12" r="2.2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
    library: '<path d="M5 4.5h3v15H5zM10.2 4.5h3v15h-3zM16.4 7.6l2.6 11-2.9.7-2.6-11z"/>',
    bell: '<path d="M6 9.5a6 6 0 0 1 12 0c0 5 1.8 5.8 1.8 5.8H4.2S6 14.5 6 9.5Z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
    history: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4 4.5V8h3.5"/><path d="M12 8v4.3l3 1.8"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M7 7l.9 13h8.2L17 7M10.2 10.5v6M13.8 10.5v6"/>',
    mic: '<path d="M12 4a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3Z"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    thumbsUp: '<path d="M8 10.6V20h6.9a2 2 0 0 0 2-1.7l1.1-6A2 2 0 0 0 16 10h-3.2l.9-4.1A1.8 1.8 0 0 0 12 3.9l-4 6.7Z" fill="currentColor" stroke="none"/><rect x="4.1" y="10.6" width="3" height="9.4" rx="1.4" fill="currentColor" stroke="none"/>',
    thumbsDown: '<path d="M8 13.4V4h6.9a2 2 0 0 1 2 1.7l1.1 6a2 2 0 0 1-2 2.3h-3.2l.9 4.1a1.8 1.8 0 0 1-1.7 2l-4-6.7Z" fill="currentColor" stroke="none"/><rect x="4.1" y="4" width="3" height="9.4" rx="1.4" fill="currentColor" stroke="none"/>',
  };

  // Значок громкости: три волны, число волн зависит от уровня,
  // каждая волна прорисовывается плавно при изменении громкости.

  const SLIDER_DEFAULTS = {
    uiScale: 100, textFontSize: 100, textWeight: 600,
    textLetterSpacing: 0, textLineHeight: 100, textGradientAngle: 120,
    textShadow: 0, textGlow: 0,
    wallpaperScale: 100, wallpaperScaleX: 100, wallpaperScaleY: 100,
    wallpaperPositionX: 50, wallpaperPositionY: 50,
    winterSnowSpeed: 100, wallpaperBlur: 0, wallpaperOpacity: 100, wallpaperDim: 38, wallpaperSaturate: WALLPAPER_SATURATION.neutral,
    glassOpacity: 10, glassBlur: 12, sidebarBlur: 24,
    speed: 100, crossfade: 6, trimSilence: 0, sleepMinutes: 0,
  };

  const weightNames={300:'Тонкий',400:'Обычный',500:'Средний',600:'Усиленный',700:'Жирный',800:'Плотный',900:'Максимум'};
  const sizeKeys=new Set(['uiScale','textFontSize']);
  function neutralValue(input){
    if(input.hasAttribute('data-eq-band'))return 0;
    if(input.dataset.colorAlpha){
      const base=DEFAULT_THEME_COLORS[input.dataset.colorAlpha];
      return Math.round(100*Number(base?.match(/^rgba\([^)]*,\s*([\d.]+)\)$/)?.[1]??1));
    }
    return SLIDER_DEFAULTS[input.dataset.setting];
  }
  function markDefault(input,min,max,thumb){
    const value=neutralValue(input);
    if(!Number.isFinite(value)||max<=min)return;
    const eq=input.hasAttribute('data-eq-band');
    if(eq)return;
    let holder=input.parentElement;
    if(!holder.classList.contains('range-guide')){
      holder=document.createElement('span');
      holder.className='range-guide';
      input.before(holder);
      holder.append(input);
    }
    const ratio=(value-min)/(max-min);
    holder.classList.toggle('at-grip',Math.abs(Number(input.value)-value)/(max-min)<.035);
    holder.style.setProperty('--neutral','calc('+ratio*100+'% + '+((.5-ratio)*thumb)+'px)');
    if(input.dataset.setting==='textWeight')input.setAttribute('aria-valuetext',weightNames[input.value]);
  }

  // Keep the control at the same physical height as the WebView zoom settles.
  let stopPinning;
  function pinSetting(input){
    stopPinning?.();
    const y=()=>{const r=input.getBoundingClientRect();return (r.top+r.height/2)*devicePixelRatio};
    const anchor=y();
    const correct=()=>{
      if(!input.isConnected)return;
      const delta=(y()-anchor)/devicePixelRatio;
      if(Math.abs(delta)>.5)view.scrollBy({top:delta,behavior:'instant'});
    };
    const observer=new ResizeObserver(correct);
    observer.observe(view);
    observer.observe(input);
    let frame=requestAnimationFrame(correct);
    const stop=()=>{
      cancelAnimationFrame(frame);observer.disconnect();clearTimeout(timer);
      for(const type of ['wheel','pointerdown','keydown'])window.removeEventListener(type,stop,true);
      window.removeEventListener('resize',correct);stopPinning=null;
    };
    const timer=setTimeout(stop,650);
    for(const type of ['wheel','pointerdown','keydown'])window.addEventListener(type,stop,true);
    window.addEventListener('resize',correct);stopPinning=stop;
  }

  /* ------------------------------------------------------------------ */

  // Ask WebView2 to trim caches in the background without suspending playback.
  let memoryTimer;
  document.addEventListener('visibilitychange', () => {
    clearTimeout(memoryTimer);
    const apply = () => api.memorySaver?.(document.hidden).catch(() => {});
    if (document.hidden) memoryTimer = setTimeout(apply, 1500);
    else apply();
  });
  state.hooks.frameInterval=()=>1000/(Number(state.settings.effectsFps??60)||Infinity);
  document.addEventListener('keydown',e=>{
    // Chromium may re-enable :focus-visible for a mouse-focused button on Shift.
    if(e.key==='Shift' && !e.repeat && !document.documentElement.hasAttribute('data-key-nav')){
      const active=document.activeElement;
      if(active?.matches('button,[role=button],a[href]') && !active.isContentEditable)active.blur();
    }
    if(e.key==='Tab'||e.key.startsWith('Arrow'))document.documentElement.dataset.keyNav='';
  },true);
  document.addEventListener('pointerdown',()=>delete document.documentElement.dataset.keyNav,true);

  // Work from a small sample of the local wallpaper once per change.
  // Video and GIF use fixed limits to avoid flashing between frames.
  let wallpaperRevision = 0;
  let wallpaperRange = null;

  let artworkJob;

  const statsKey = () => 'byazen:stats';
  let statsSample = null;
  let countedDay = '';
  let uncountedSeconds = 0;

  let playRequest = 0;

  /* Громкость = мастер (ползунок пользователя) × уровень деки (огибающая
     кроссфейда). С Web Audio графом уровни дек — это GainNode и плавные
     AudioParam-кривые, которые не зависят от троттлинга таймеров. */

  // Совместимость со старыми вызовами: громкость обеих дек задаёт мастер.

  let fallbackFadeFrame = 0;

  // Завершает переход: уходящая дека останавливается, активная — на 100%.

  // Любой ручной переход (клик по треку, «назад», пауза до начала
  // перехода) просто обрывает кроссфейд — без отката и без повторов.

  state.hooks.applyEqualizerSettings = applyEqualizerSettings;
  state.hooks.syncEqualizerSliders = syncEqualizerSliders;
  state.hooks.saveSettingsSoon = scheduleSettingsSave;

  let censorLoading;

  // «Моя волна» всегда держит пять следующих треков; обычный режим — один.
  // Следующий трек не только получает ссылку, но и начинает буферизоваться
  // в audio-next, чтобы кроссфейд не начинался с нуля.

  state.hooks.stopLocalPlayback=()=>{
    ++playRequest;
    state.pendingPlay=false;
    cancelCrossfade();
    if(!audio.paused)notifyTrack(false);
    for(const el of audioEls)el.pause();
    resetPrimedAudio();
  };

  // «Моя волна» по конкретному треку или исполнителю.
  let seedRequest = 0;

  // Обновляет сердечки у конкретного трека без перерисовки всей страницы.

  // Окно очереди: один трек до текущего, сам текущий и до 8 следующих.

  // Обновляет очередь на главной без перерисовки плеера.

  // Заранее догружаем волну, пока в очереди осталось около десятка треков,
  // чтобы она не обрывалась. Текущее воспроизведение не трогаем.
  let extendingWave;

  let searchSequence = 0;

  /* Сброс темы после перезапуска случался, когда окно закрывали раньше,
     чем срабатывал таймер сохранения. Пишем настройки синхронно на выходе. */

  const startupMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let startupFinished = false;
  let startupFallback = 0;
  const bootStartedAt = performance.now();

  // Paint the reveal and its glow together, so the two edges can never drift apart.

  async function boot() {
    if (!api) {
      document.body.innerHTML = '<div style="padding:40px;color:#fff;font:16px Segoe UI">Не удалось загрузить bridge приложения.</div>';
      return;
    }
    bindEvents();
    hydrateIcons(document);

    if (api.cancelDeviceLogin) api.cancelDeviceLogin().catch(() => {});
    startupFallback = setTimeout(finishStartup, 10000);
    try {
      setStartupProgress(.18);
      const bootstrap = await api.getBootstrap();
      loadFavorites();
      state.settings = Object.assign({}, state.settings, bootstrap.settings || {}, {lowSpecMode:false,memorySaver:false,globalHotkeys:true});
      state.hooks.loadHotkeys();
      state.version = bootstrap.version || state.version || '1.2.1';
      // Числа из файла настроек могут прийти строками — приводим к числу,
      // иначе ползунки и кроссфейд ведут себя непредсказуемо после перезапуска.
      ['crossfade', 'trimSilence', 'volume', 'speed', 'uiScale'].forEach((key) => {
        const value = Number(state.settings[key]);
        if (Number.isFinite(value)) state.settings[key] = value;
      });
      for(const k of ['textFontSize','textLineHeight','uiScale'])state.settings[k]=Math.round(Number(state.settings[k])||100);
      state.settings.textWeight=Math.max(300,Math.min(900,Math.round((Number(state.settings.textWeight)||600)/100)*100));
      if (state.settings.uiTheme !== 'liquid-glass') state.settings.uiTheme = 'md3e';
      if (state.settings.themePreset === 'glass-md3e') state.settings.themePreset = 'lilac-dusk';
      state.settings.themeColors = Object.assign({}, DEFAULT_THEME_COLORS, state.settings.themeColors || {});
      state.settings.themePresets = state.settings.themePresets && typeof state.settings.themePresets === 'object'
        ? state.settings.themePresets : {};
      state.authed = Boolean(bootstrap.authed);
      state.user = bootstrap.user || null;
      state.guest = Boolean(bootstrap.guest) && !state.authed;
      state.downloads = bootstrap.downloads || [];
      state.downloadsFolder = bootstrap.defaultDownloads || '';
      state.booted = true;
      applyAppearance();
      setStartupProgress(.68);
      updateAuthUI();
      setActiveNav('home');
      document.body.classList.add('is-home-view');
      renderHome();
      const wallpaper = await api.getWallpaper();
      if (wallpaper) setWallpaper(wallpaper);
      if (api.getFont) {
        const font = await api.getFont();
        if (font) applyUserFont(font);
      }
      const homeReady = (async () => {
        if (!state.authed && !state.guest) return;
        if (api.resetWaveSession) await api.resetWaveSession().catch(() => {});
        await loadHome();
      })();
      const ready = Promise.allSettled([homeReady, state.authed ? loadLikes() : null, document.fonts.ready]);
      const animate = state.settings.startupAnimation !== false && !startupMotion.matches && !document.body.classList.contains('no-animations');
      if (animate) {
        setStartupProgress(.84);
        await Promise.race([ready, new Promise(resolve=>setTimeout(resolve,3500))]);
      }
      finishStartup().finally(()=>state.hooks.openOnboarding?.());
      await homeReady;
      applyAudioSettings();
      applyEqualizerSettings();
      updatePlaybackButtons();
      restorePlayback().catch(() => {});
      if (state.settings.sleepMinutes > 0) state.sleepUntil = Date.now() + state.settings.sleepMinutes * 60000;
      if (state.settings.autoCheckUpdates) {
        setTimeout(() => {
          const check = (window.__byazenApp && window.__byazenApp.checkUpdatesAuto) || state.hooks.checkUpdatesAuto;
          if (check) check(true);
        }, 4000);
      }
      if (state.hooks.afterBoot) state.hooks.afterBoot();
    } catch (error) {
      toast('Ошибка запуска: ' + (error.message || error), true);
      renderHome();
      finishStartup();
    }
  }

  window.__byazenApp = {
    readStats, resetStats, statsDate,
    state, api, audio, audioNext, audioEls, deck, $, $$,
    icon, escapeHtml, escapeAttr, toast, formatTime, formatBytes,
    coverStyle, emptyState, trackRow, trackCard, settingSlider,
    isFavorite, isDisliked,
    applyAppearance, setWallpaper, updateAuthUI, updatePlayer, setPlayingUi,
    startSeedWave,
    updatePlaybackButtons, applyAudioSettings, setQueue, playTrack, playNext, startCrossfade,
    togglePlayPause, toggleShuffleMode, cycleRepeatMode, updateMobilePlayer,
    listForName, findTrack, trackTotalDuration, trackTableHeading, savePlayback, restorePlayback, notifyTrack,
    renderCurrentView, renderHome, renderSearch, renderLikes, renderDownloads, renderSettings,
    switchView, setActiveNav, loadHome, loadLikes, loadMoreWave, autoAppendWaveMoreIfNeeded, refreshDownloads,
    login, logout, enterGuest, closeDeviceModal, downloadTrack, toggleFavorite, toggleDislike, scheduleSettingsSave, flushSettings,
    allThemePresets, applyThemePreset, saveThemePreset, deleteThemePreset, applyUserFont,
    paintRanges, updateRangeFill, onAction, bindEvents, boot,
    syncCurrentRow, readableInk, contrastRatio, relativeLuminance,
    coverShapeGroups: COVER_SHAPE_GROUPS, hooks: state.hooks,
  };

})();
