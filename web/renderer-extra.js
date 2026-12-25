'use strict';

(function () {
  // Live bindings keep playback, account and window state shared across modules.
  const dependencies = {
    get $() { return $; },
    get $$() { return $$; },
    get EQ_FREQUENCIES() { return EQ_FREQUENCIES; },
    get EQ_PRESETS() { return EQ_PRESETS; },
    get THEME_COLOR_GROUPS() { return THEME_COLOR_GROUPS; },
    get account() { return account; },
    set account(value) { account = value; },
    get activeChecks() { return activeChecks; },
    set activeChecks(value) { activeChecks = value; },
    get aiEnabled() { return aiEnabled; },
    get aiObserver() { return aiObserver; },
    get api() { return api; },
    get app() { return app; },
    get applyAppearance() { return applyAppearance; },
    get applyAudioGraph() { return applyAudioGraph; },
    get armLyricsAutoScroll() { return armLyricsAutoScroll; },
    get audio() { return audio; },
    get audioEls() { return audioEls; },
    get average() { return average; },
    get buckets() { return buckets; },
    get checkAccount() { return checkAccount; },
    get checkUpdates() { return checkUpdates; },
    get checkingPlayback() { return checkingPlayback; },
    set checkingPlayback(value) { checkingPlayback = value; },
    get chooseOutput() { return chooseOutput; },
    get clampNumber() { return clampNumber; },
    get closeSelectMenu() { return closeSelectMenu; },
    get closeThemeConfigurator() { return closeThemeConfigurator; },
    get collectionKey() { return collectionKey; },
    get colorToRgb() { return colorToRgb; },
    get colorsForCover() { return colorsForCover; },
    get coverModeValue() { return coverModeValue; },
    get coverStyle() { return coverStyle; },
    get csrBadge() { return csrBadge; },
    get csrTitle() { return csrTitle; },
    get deck() { return deck; },
    get decodeEffectRafExtra() { return decodeEffectRafExtra; },
    set decodeEffectRafExtra(value) { decodeEffectRafExtra = value; },
    get demoAudio() { return demoAudio; },
    set demoAudio(value) { demoAudio = value; },
    get demoScene() { return demoScene; },
    set demoScene(value) { demoScene = value; },
    get distinctAccent() { return distinctAccent; },
    get drawRing() { return drawRing; },
    get emptyState() { return emptyState; },
    get enhanceSelects() { return enhanceSelects; },
    get ensureLibrary() { return ensureLibrary; },
    get ensureUpdateProgressListener() { return ensureUpdateProgressListener; },
    get escapeAttr() { return escapeAttr; },
    get escapeHtml() { return escapeHtml; },
    get extractPalette() { return extractPalette; },
    get fadeOutOverlay() { return fadeOutOverlay; },
    get findTrack() { return findTrack; },
    get finishOnboarding() { return finishOnboarding; },
    get focusWorld() { return focusWorld; },
    get formatTime() { return formatTime; },
    get fullDate() { return fullDate; },
    get gate() { return gate; },
    get generation() { return generation; },
    set generation(value) { generation = value; },
    get geniusOpenSong() { return geniusOpenSong; },
    get geniusSearchCurrent() { return geniusSearchCurrent; },
    get handleAction() { return handleAction; },
    get head() { return head; },
    get hslToRgb() { return hslToRgb; },
    get icon() { return icon; },
    get isAi() { return isAi; },
    get isCollectionLiked() { return isCollectionLiked; },
    get isDisliked() { return isDisliked; },
    get isOwn() { return isOwn; },
    get lastBeat() { return lastBeat; },
    set lastBeat(value) { lastBeat = value; },
    get lastPaletteCover() { return lastPaletteCover; },
    set lastPaletteCover(value) { lastPaletteCover = value; },
    get loadLyrics() { return loadLyrics; },
    get lyricMarkup() { return lyricMarkup; },
    get lyricsLines() { return lyricsLines; },
    get lyricsRequest() { return lyricsRequest; },
    set lyricsRequest(value) { lyricsRequest = value; },
    get mixRgb() { return mixRgb; },
    get mutedTextFor() { return mutedTextFor; },
    get onboardingRender() { return onboardingRender; },
    get onboardingStepIndex() { return onboardingStepIndex; },
    set onboardingStepIndex(value) { onboardingStepIndex = value; },
    get openAlbum() { return openAlbum; },
    get openArtist() { return openArtist; },
    get openOnboarding() { return openOnboarding; },
    get openPlaylist() { return openPlaylist; },
    get openSelectMenu() { return openSelectMenu; },
    set openSelectMenu(value) { openSelectMenu = value; },
    get openSelectTrigger() { return openSelectTrigger; },
    set openSelectTrigger(value) { openSelectTrigger = value; },
    get openSoundModal() { return openSoundModal; },
    get openThemeConfigurator() { return openThemeConfigurator; },
    get openUpdateModal() { return openUpdateModal; },
    get outlineCache() { return outlineCache; },
    get outputQueue() { return outputQueue; },
    set outputQueue(value) { outputQueue = value; },
    get overlay() { return overlay; },
    get paintAi() { return paintAi; },
    get paintCsr() { return paintCsr; },
    get paletteAppearanceGuard() { return paletteAppearanceGuard; },
    set paletteAppearanceGuard(value) { paletteAppearanceGuard = value; },
    get palettePromise() { return palettePromise; },
    set palettePromise(value) { palettePromise = value; },
    get paletteSource() { return paletteSource; },
    set paletteSource(value) { paletteSource = value; },
    get paletteToken() { return paletteToken; },
    set paletteToken(value) { paletteToken = value; },
    get panel() { return panel; },
    get pendingAi() { return pendingAi; },
    get pickCoverColors() { return pickCoverColors; },
    get playNext() { return playNext; },
    get playTrack() { return playTrack; },
    get playlistData() { return playlistData; },
    get playlistKey() { return playlistKey; },
    get playlistRef() { return playlistRef; },
    get polar() { return polar; },
    get profileStatsLink() { return profileStatsLink; },
    get pulse() { return pulse; },
    get ranges() { return ranges; },
    get readableTextFor() { return readableTextFor; },
    get refreshOutputs() { return refreshOutputs; },
    get refreshStats() { return refreshStats; },
    get renderCurrentView() { return renderCurrentView; },
    get renderFullscreen() { return renderFullscreen; },
    get renderLyricsOverlay() { return renderLyricsOverlay; },
    get renderLyricsTools() { return renderLyricsTools; },
    get renderedLyrics() { return renderedLyrics; },
    set renderedLyrics(value) { renderedLyrics = value; },
    get retryAi() { return retryAi; },
    get rgbToHsl() { return rgbToHsl; },
    get rgbaToHexAlpha() { return rgbaToHexAlpha; },
    get ringCanvas() { return ringCanvas; },
    get ringCenters() { return ringCenters; },
    get ringColors() { return ringColors; },
    set ringColors(value) { ringColors = value; },
    get ringContext() { return ringContext; },
    get ringCover() { return ringCover; },
    set ringCover(value) { ringCover = value; },
    get ringDrift() { return ringDrift; },
    set ringDrift(value) { ringDrift = value; },
    get ringEnergy() { return ringEnergy; },
    get ringGradient() { return ringGradient; },
    get ringPaint() { return ringPaint; },
    set ringPaint(value) { ringPaint = value; },
    get ringX() { return ringX; },
    get ringY() { return ringY; },
    get rowTracks() { return rowTracks; },
    get rows() { return rows; },
    get scheduleSettingsSave() { return scheduleSettingsSave; },
    get setCatalog() { return setCatalog; },
    get settingLabel() { return settingLabel; },
    get shortDate() { return shortDate; },
    get smallButton() { return smallButton; },
    get smoothBins() { return smoothBins; },
    get spRedirect() { return spRedirect; },
    get spectrumBands() { return spectrumBands; },
    get startWaveBars() { return startWaveBars; },
    get state() { return state; },
    get statsGlyph() { return statsGlyph; },
    get statsNumber() { return statsNumber; },
    get statsView() { return statsView; },
    get steps() { return steps; },
    get switchView() { return switchView; },
    get syncLyrics() { return syncLyrics; },
    get syncRingCover() { return syncRingCover; },
    get syncThemedSelect() { return syncThemedSelect; },
    get themeConfigReturnFocus() { return themeConfigReturnFocus; },
    set themeConfigReturnFocus(value) { themeConfigReturnFocus = value; },
    get timelineCache() { return timelineCache; },
    set timelineCache(value) { timelineCache = value; },
    get toast() { return toast; },
    get toggleCollectionLike() { return toggleCollectionLike; },
    get toggleDislike() { return toggleDislike; },
    get toggleFavorite() { return toggleFavorite; },
    get trackId() { return trackId; },
    get trackPolicy() { return trackPolicy; },
    get trackRow() { return trackRow; },
    get trackTableHeading() { return trackTableHeading; },
    get trackTotalDuration() { return trackTotalDuration; },
    get tuneColor() { return tuneColor; },
    get uiAudioCtx() { return uiAudioCtx; },
    set uiAudioCtx(value) { uiAudioCtx = value; },
    get updateProgressSubscribed() { return updateProgressSubscribed; },
    set updateProgressSubscribed(value) { updateProgressSubscribed = value; },
    get updateRangeFill() { return updateRangeFill; },
    get view() { return view; },
    get visibleRows() { return visibleRows; },
    get vividAccent() { return vividAccent; },
    get wizardOptions() { return wizardOptions; },
    get worldBar() { return worldBar; },
  };
  const { settingLabel, head, panel, rows } = window.byazenModules.createUiComponents(dependencies);
  const { clampNumber, colorToRgb, hexToRgba, rgbaToHexAlpha, rgbToHsl, hslToRgb, tuneColor, mixRgb, readableTextFor, mutedTextFor, vividAccent, distinctAccent, coverModeValue } = window.byazenModules.createThemePalette(dependencies);
  const { extractPalette, pickCoverColors, setCoverColors, applyCoverPalette } = window.byazenModules.createThemeCover(dependencies);
  const { smallButton, gate, setCatalog } = window.byazenModules.createUiCatalogHeader(dependencies);
  const { applyAudioGraph, setGraphVolume, setDeckLevel, fadeDecks, resumeAudioContext, setEqualizer } = window.byazenModules.createAudioEqualizer(dependencies);
  const { checkAccount, mergePlaylists, primeHearts, ensureLibrary, isCollectionLiked, toggleCollectionLike } = window.byazenModules.createApiCollection(dependencies);
  const { renderLibrary, openAlbum, openArtist, playlistData, openPlaylist, renderCatalogPage, collectionKey, artistCards, renderArtistPage } = window.byazenModules.createUiCatalog(dependencies);
  const { lyricsLines, lyricMarkup, renderLyricsTools, loadLyrics, armLyricsAutoScroll, syncLyrics } = window.byazenModules.createLyricsTimeline(dependencies);
  const { geniusSearchCurrent, geniusOpenSong } = window.byazenModules.createLyricsGenius(dependencies);
  const { spectrumBands, colorsForCover, syncRingCover, ringGradient } = window.byazenModules.createVisualizer3dSpectrum(dependencies);
  const { coverOutline, drawRing } = window.byazenModules.createVisualizer3dContour(dependencies);
  const { stopWaveBars, startWaveBars } = window.byazenModules.createVisualizer3dBars(dependencies);
  const { renderQueuePage, renderHistoryPage } = window.byazenModules.createUiQueue(dependencies);
  const { profileStatsLink, renderStats, refreshStats } = window.byazenModules.createUiStats(dependencies);
  const { openAccountModal } = window.byazenModules.createUiAccount(dependencies);
  const { refreshOutputs, chooseOutput } = window.byazenModules.createAudioOutput(dependencies);
  const { openSoundModal, fadeOutOverlay, closeSoundModal, updateSoundModalState } = window.byazenModules.createUiSound(dependencies);
  const { updateThemeConfigurator, openThemeConfigurator, closeThemeConfigurator } = window.byazenModules.createThemeConfigurator(dependencies);
  const { settingsExtra } = window.byazenModules.createUiSettings(dependencies);
  const { paintAi, pumpAi, playerAi, checkPlaying, trackPolicy, csrBadge, csrTitle, paintCsr, syncCsr } = window.byazenModules.createApiMarkers(dependencies);
  const { closeSelectMenu, syncThemedSelect, enhanceSelects } = window.byazenModules.createUiSelect(dependencies);
  const { afterRender, refreshTrackFlags } = window.byazenModules.createUiRefresh(dependencies);
  const { ensureUpdateProgressListener, openUpdateModal, checkUpdates, checkUpdatesAuto } = window.byazenModules.createApiUpdates(dependencies);
  const { handleAction } = window.byazenModules.createUiCommands(dependencies);
  const { updateFullscreenProgress, renderFullscreen, renderLyricsOverlay, openFullscreen, closeFullscreen, animateFullscreenSwitch, toggleFullscreenLyrics, bindFullscreenEvents } = window.byazenModules.createVisualizer3dFullscreen(dependencies);
  const { worldBar, focusWorld, releaseDemo, previewSetup, onboardingRender, openOnboarding, finishOnboarding } = window.byazenModules.createUiOnboarding(dependencies);
  const { syncEqVisibility } = window.byazenModules.createUiEqVisibility(dependencies);
  const { playUiSound } = window.byazenModules.createAudioInterface(dependencies);

  const app = window.__byazenApp;
  if (!app) return;

  const {
    state, api, audio, audioEls, deck, $, $$, icon, escapeHtml, escapeAttr, toast, formatTime, formatBytes, coverStyle,
    emptyState, trackRow, trackTotalDuration, trackTableHeading, applyAppearance, switchView, playTrack, playNext, findTrack,
    toggleFavorite, toggleDislike, scheduleSettingsSave, renderCurrentView, renderSearch, closeDeviceModal,
    isDisliked, updateRangeFill,
  } = app;

  const view = $('#view');
  const overlay = $('#overlay-host');

  state.catalogTracks = [];
  state.catalogItem = null;
  state.library = { tracks: [], dislikes: [], albums: [], artists: [] };
  state.playlists = [];
  state.libraryTab = 'tracks';
  state.libraryMenuOpen = false;
  state.libraryLoaded = false;
  state.searchExtra = { albums: [], artists: [], playlists: [] };
  state.lyrics = null;
  state.lyricsTrack = null;
  state.geniusSong = null;
  state.audioGraph = null;
  state.waveBars = { frame: null, lastFrame: 0, host: null };
  state.fullscreenOpen = false;
  state.fullscreenLyrics = false;
  state.fsSwitchTimer = null;
  state.censorReady = false;
  state.aiCache = new Map();
  state.artistPage = null;

  /* ------------------------------------------------------------------ */
  /* Утилиты                                                             */
  /* ------------------------------------------------------------------ */

  /* Единый формат подписей ползунков: %, с, мин, px — как в настройках. */

  let decodeEffectRafExtra = 0;

  app.hexToRgba = hexToRgba;
  app.rgbaToHexAlpha = rgbaToHexAlpha;

  /* Палитра обложки: картинка приходит из main через data URL, поэтому
     canvas в renderer не загрязняется и getImageData работает без CORS. */
  let paletteToken = 0;
  let lastPaletteCover = '';
  let paletteAppearanceGuard = false;

  // offset сдвигает светлоту роли: акцент — ближе к исходному цвету,
  // второй — светлее, третий — глубже. Оттенок всегда остаётся с обложки.

  // Три акцента не должны слиться в один: если оттенки слишком близки,
  // разводим их по светлоте, сохраняя тон обложки.

  // Три цвета темы — только те, что реально есть на обложке.
  // Выбираются сочетающиеся оттенки: близкие по кругу или дополняющие,
  // заметные по площади и достаточно насыщенные.

  // Роли трёх цветов обложки:
  // 1) accent    — главный акцент: play, прогресс, активные элементы;
  // 2) accent-2  — градиенты кнопок, активный пункт, сайдбар;
  // 3) accent-3  — свечение обоев, подложки обложек, тени.
  // Четвёртый оттенок приложение получает как светлый тон третьего,
  // поэтому новых цветов «из головы» не появляется.

  const EQ_FREQUENCIES = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000];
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

  app.setGraphVolume = setGraphVolume;
  app.setEqualizer = setEqualizer;
  app.resumeAudioContext = resumeAudioContext;
  app.loadLyrics = loadLyrics;
  app.syncLyrics = syncLyrics;
  app.armLyricsAutoScroll = armLyricsAutoScroll;
  app.openSoundModal = openSoundModal;
  app.closeSoundModal = closeSoundModal;
  app.openFullscreen = openFullscreen;
  app.closeFullscreen = closeFullscreen;
  app.toggleFullscreenLyrics = toggleFullscreenLyrics;

  /* ------------------------------------------------------------------ */
  /* Страница: Коллекция                                                 */
  /* ------------------------------------------------------------------ */

  const playlistKey = item => item.ownerUid && item.kind ? item.ownerUid + ':' + item.kind : '';
  const isOwn = item => String(state.user?.uid) === item.ownerUid;
  const playlistRef = item => isOwn(item) ? item.kind : playlistKey(item);
  const buckets = ['artists', 'albums', 'playlists'];
  let account;

  state.hooks.warmPlaylist = playlistData;

  // Лайки коллекций: исполнители, альбомы, плейлисты.

  let lyricsRequest = 0;

  let timelineCache;

  const ringCanvas=$('#fs-ring');
  const ringContext=ringCanvas.getContext('2d');
  new ResizeObserver(([entry])=>{
    const size=Math.min(900,Math.round(entry.contentRect.width*devicePixelRatio));
    if(size && size!==ringCanvas.width){
      ringCanvas.width=ringCanvas.height=size;
      drawRing([]);
    }
  }).observe(ringCanvas);

  // A single decode per cover supplies the theme, aurora and both visualizers.
  let paletteSource, palettePromise;

  // Sample the artwork separately from the UI theme. Average similar pixels,
  // then choose the actual pixel nearest each dominant colour.

  const polar=[[60,60,60],[88,88,88],[127,127,127]];

  let ringCover, ringColors=polar, ringPaint;

  state.hooks.syncLights=syncRingCover;

  const ranges=[0,19,36,55,76,96];
  const ringCenters=[9,27,45,65,86],ringEnergy=new Float32Array(320);
  const smoothBins=new Float32Array(96);
  const ringX=new Float32Array(320), ringY=new Float32Array(320);
  const average=new Float32Array(5), pulse=new Float32Array(5);
  let lastBeat=0,ringDrift=0;
  // Build once per shape from the same 100 x 100 SVG mask used by the cover.
  const outlineCache=new Map();

  state.hooks.coverOutline=coverOutline;
  // Normalize visible area from the same contour used by the ring and snow.
  let measuredShape;
  state.hooks.sizeArtwork=()=>{
    if(measuredShape===state.settings.coverShape)return;
    const {points,d}=coverOutline();
    const stroke='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 108 108"><path d="'+d+'" fill="none" stroke="white" stroke-width="3.6" stroke-linejoin="round"/></svg>';
    document.body.style.setProperty('--tile-outline','url("data:image/svg+xml,'+encodeURIComponent(stroke)+'")');
    let twiceArea=0;
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      twiceArea+=a.x*b.y-b.x*a.y;
    }
    const coverage=Math.abs(twiceArea)/80000;
    if(!(coverage>0))return;
    measuredShape=state.settings.coverShape;
    const ratio=1/Math.sqrt(coverage);
    document.body.style.setProperty('--art-factor',Math.min(1.09,.865*ratio).toFixed(4));
  };

  audio.addEventListener('play', startWaveBars);
  audio.addEventListener('playing', startWaveBars);
  audio.addEventListener('pause', stopWaveBars);
  audio.addEventListener('ended', stopWaveBars);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopWaveBars();
    else startWaveBars();
  });

  /* ------------------------------------------------------------------ */
  /* Статистика                                                          */
  /* ------------------------------------------------------------------ */

  const statsView = {period:7, page:0, rank:'tracks'};
  const statsNumber = new Intl.NumberFormat('ru-RU');
  const shortDate = new Intl.DateTimeFormat('ru-RU',{day:'numeric', month:'short'});
  const fullDate = new Intl.DateTimeFormat('ru-RU',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const statsGlyph = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M4 10v4m4-8v12m4-15v18m4-13v8m4-6v4"/></svg>';

  state.hooks.refreshStats = refreshStats;

  // Route the mixed decks together, after crossfade, EQ and spectrum analysis.
  let outputQueue=Promise.resolve();
  // Both decks feed the same Web Audio graph. Never route the source
  // elements separately once their output has been captured by Web Audio.
  let generation=0;

  const THEME_COLOR_GROUPS = [
    ['Окно и панели', [['background','Основной фон'],['backgroundAlt','Фон второго плана'],['surface','Панели'],['surfaceAlt','Плотные панели и окна'],['border','Границы']]],
    ['Текст и акцент', [['text','Основной текст'],['textMuted','Дополнительный текст'],['accent','Акцент и кнопка воспроизведения']]],
    ['Боковое меню', [['sidebar','Боковая панель'],['sidebarButton','Кнопки меню'],['sidebarButtonHover','Наведение'],['sidebarButtonActive','Активная кнопка меню']]],
    ['Плеер и текст песни', [['player','Фон плеера'],['playerText','Текст плеера'],['lyricsBg','Фон строк на странице текста'],['lyricsText','Текст песни'],['lyricsActive','Активная строка']]],
  ];
  let themeConfigReturnFocus;

  /* ------------------------------------------------------------------ */
  /* Цензура и 정책 треков                                               */
  /* ------------------------------------------------------------------ */

  const trackId = t => String(t.id).split(':')[0];
  const pendingAi = new Map(), retryAi = new Map();

  const aiEnabled=()=>(state.settings.checkAiBadges || state.settings.hideAiMusic || state.settings.aiAutoDislike);
  const isAi = track => Boolean(track.ai || state.aiCache.get(trackId(track)));

  // Check visible rows only. A score for one song never labels the entire artist.
  const visibleRows = new Set(), rowTracks = new WeakMap();
  let activeChecks = 0;

  const aiObserver = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (entry.isIntersecting) visibleRows.add(entry.target);
      else visibleRows.delete(entry.target);
    }
    pumpAi();
  });

  state.hooks.playerAi = playerAi;
  state.hooks.isAi = isAi;
  let checkingPlayback;

  Object.assign(state.hooks,{csrTitle,csrBadge,paintCsr,syncCsr});

  /* ------------------------------------------------------------------ */
  /* Тематические выпадающие списки                                      */
  /* ------------------------------------------------------------------ */

  let openSelectMenu = null;
  let openSelectTrigger = null;

  document.addEventListener('pointerdown', (event) => {
    if (!openSelectMenu) return;
    if (openSelectMenu.contains(event.target)) return;
    if (openSelectTrigger && openSelectTrigger.contains(event.target)) return;
    closeSelectMenu();
  }, true);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && $('.theme-config', overlay)) {
      event.preventDefault();
      closeThemeConfigurator();
      return;
    }
    if (event.key === 'Escape' && openSelectMenu) {
      event.preventDefault();
      closeSelectMenu();
    }
  }, true);
  window.addEventListener('resize', closeSelectMenu);
  window.addEventListener('scroll', (event) => {
    if (!openSelectMenu) return;
    if (event.target && openSelectMenu.contains(event.target)) return;
    closeSelectMenu();
  }, true);

  if (window.MutationObserver) {
    const selectObserver = new MutationObserver((records) => {
      if (openSelectTrigger && !openSelectTrigger.isConnected) closeSelectMenu();
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (!node || node.nodeType !== 1) return;
          if (node.matches && node.matches('select.select')) enhanceSelects(node.parentNode || document);
          else if (node.querySelector && node.querySelector('select.select')) enhanceSelects(node);
        });
      });
    });
    selectObserver.observe(document.body, { childList: true, subtree: true });
  }

  state.hooks.refreshTrackFlags = refreshTrackFlags;

  /* ------------------------------------------------------------------ */
  /* Поиск: альбомы, артисты, плейлисты                                  */
  /* ------------------------------------------------------------------ */

  /* ------------------------------------------------------------------ */
  /* Обновления                                                           */
  /* ------------------------------------------------------------------ */

  let updateProgressSubscribed = false;

  app.checkUpdatesAuto = checkUpdatesAuto;

  let renderedLyrics;

  /* ------------------------------------------------------------------ */
  /* Первый запуск: окно настройки (онбординг)                         */
  /* ------------------------------------------------------------------ */

  let onboardingStepIndex = 0;

  const steps=['Знакомство','Оформление','Плеер','Звук','Запуск','Вход'];

  overlay.addEventListener('keydown',e=>{
    const world=e.target.closest('.world');
    if (!world || document.querySelector('dialog[open]')) return;
    if (e.key==='Escape') {
      e.preventDefault();e.stopPropagation();
      world.querySelector('.world-bar>button').click();
    }
    if(e.key==='Tab'){
      const items=[...world.querySelectorAll('button:not(:disabled),input,summary')].filter(n=>n.getClientRects().length);
      if(e.shiftKey && e.target===items[0]){e.preventDefault();items.at(-1)?.focus();}
      if(!e.shiftKey && e.target===items.at(-1)){e.preventDefault();items[0]?.focus();}
    }
  });
  const wizardOptions={
    coverShape:app.coverShapeGroups.flatMap(g=>g.shapes),
    coverMotion:[['playing','При воспроизведении'],['hover','При наведении'],['off','Без вращения']],
    listDensity:[['comfortable','Свободно'],['compact','Компактно']],
    fullscreenStyle:[['cover','Обложка'],['vinyl','Винил'],['dj','DJ-винил'],['cassette','Кассета'],['reel','Катушки'],['cd','CD']],
    quality:[['nq','Обычное'],['hq','Высокое'],['lossless','Максимальное']],
    crossfade:[[0,'Без перехода'],[3,'3 с'],[6,'6 с'],[9,'9 с'],[12,'12 с']],
    visualizerMode:[['bars','Спектр'],['wave','Волна']]
  };
  let demoScene, demoAudio;

  overlay.addEventListener('change',e=>{
    if(e.target.matches('.wizard [data-setting]'))previewSetup();
  });
  new MutationObserver(()=>{if(!overlay.querySelector('.setup-preview'))releaseDemo()}).observe(overlay,{childList:true});

  /* ------------------------------------------------------------------ */
  /* Хуки и события                                                      */
  /* ------------------------------------------------------------------ */

  Object.assign(state.hooks, { artistCards, openAlbum, openArtist, openPlaylist, checkAccount, playlistKey, playlistRef, mergePlaylists, trackPolicy });
  const spRedirect='http://127.0.0.1:8898/callback';

  state.hooks.renderView = (name) => {
    if (name === 'queue' || name === 'history') {
      view.innerHTML = name === 'queue' ? renderQueuePage() : renderHistoryPage();
      return true;
    }
    if (name === 'mix') { state.hooks.showMix(); return true; }
    if (['artist','album','playlist','search'].includes(name) && state.authed) primeHearts();
    if (name === 'search') {
      renderSearch();
      return true;
    }
    if (['library', 'stats', 'artist', 'album', 'playlist'].includes(name)) {
      if (name === 'library') {
        checkAccount();
        view.innerHTML = renderLibrary();
        state.hooks.compactPlaylistActions();
        if (state.authed && !state.libraryLoaded && !account.loading) ensureLibrary().then(() => { if (state.view === 'library' && state.libraryLoaded) renderCurrentView(); });
      } else if (name === 'stats') {
        view.innerHTML = renderStats();
      } else if (name === 'artist') {
        view.innerHTML = renderArtistPage();
      } else {
        view.innerHTML = renderCatalogPage(name);
      }
      return true;
    }
    return false;
  };
  state.hooks.afterRender = afterRender;
  state.hooks.updateThemeConfigurator = updateThemeConfigurator;
  state.hooks.syncThemedSelect = syncThemedSelect;
  state.hooks.settingsExtra = settingsExtra;
  state.hooks.openSoundModal = openSoundModal;
  state.hooks.closeSoundModal = closeSoundModal;
  state.hooks.openAccountModal = openAccountModal;
  state.hooks.openOnboarding=openOnboarding;
  navigator.mediaDevices?.addEventListener('devicechange',()=>refreshOutputs());
  state.hooks.afterBoot = function () {
    if(state.settings.audioOutputId)refreshOutputs();
    if (coverModeValue(state.settings.coverTheme) !== 'off' && state.current) {
      applyCoverPalette(state.current);
    }
  };
  state.hooks.syncEqPresetUI = updateSoundModalState;
  state.hooks.action = handleAction;
  state.hooks.setGraphVolume = setGraphVolume;
  state.hooks.setDeckLevel = setDeckLevel;
  state.hooks.fadeDecks = fadeDecks;
  state.hooks.setEqualizer = setEqualizer;
  state.hooks.resumeAudioContext = resumeAudioContext;
  state.hooks.checkUpdatesAuto = checkUpdatesAuto;
  state.hooks.openFullscreen = openFullscreen;
  state.hooks.closeFullscreen = closeFullscreen;
  state.hooks.toggleFullscreenLyrics = toggleFullscreenLyrics;
  state.hooks.loadLyrics = loadLyrics;
  state.hooks.keySound=()=>playUiSound(true);
  state.hooks.syncLyrics = syncLyrics;
  state.hooks.armLyricsAutoScroll = armLyricsAutoScroll;
  // Для проверок и отладки: палитра обложки доступна снаружи.
  state.hooks.extractPalette = extractPalette;
  state.hooks.pickCoverColors = pickCoverColors;
  state.hooks.setCoverColors = setCoverColors;
  state.hooks.coverPalette = track => { syncRingCover(); return applyCoverPalette(track); };
  state.hooks.coverPaletteToggle = () => {
    ++paletteToken;
    lastPaletteCover = '';
    applyCoverPalette(state.current);
  };

  let lastPlaybackId;
  state.hooks.trackChange = (track, playing) => {
    const playbackId = String(track?.id ?? '');
    const changed = playbackId !== lastPlaybackId;
    lastPlaybackId = playbackId;
    syncRingCover(track);
    applyCoverPalette(track);
    if (state.offsetTrack !== track?.id) { state.offsetTrack = track?.id; state.lyricOffset = 0; }
    if (String(state.lyricsTrack || '') !== String(track && track.id || '')) {
      state.lyrics = null;
      state.lyricsTrack = null;
      state.lyricsError = '';
      state.geniusResults = null;
      state.geniusSong = null;
    }
    if (state.fullscreenOpen) {
      renderFullscreen();
      if (changed) {
        renderLyricsOverlay();
        animateFullscreenSwitch();
      }
      if (state.fullscreenLyrics) loadLyrics();
    }
    if (['queue','history'].includes(state.view)) renderCurrentView();
    if (playing && track && aiEnabled()) checkPlaying(track).catch(()=>{});
  };

  let lyricTimer;
  function tickLyrics(){
    lyricTimer=null;
    if(!state.fullscreenOpen||!state.fullscreenLyrics||audio.paused||document.hidden)return;
    syncLyrics(audio.currentTime*1000);
    lyricTimer=setTimeout(tickLyrics,50);
  }
  state.hooks.timeupdate = (position) => {
    if(!lyricTimer&&state.fullscreenLyrics&&state.fullscreenOpen)tickLyrics();
    syncLyrics(position);
    if (state.fullscreenOpen) updateFullscreenProgress();
  };

  state.hooks.appearance = () => {
    if (!paletteAppearanceGuard && coverModeValue(state.settings.coverTheme)!=='off' && state.current) applyCoverPalette(state.current);

    syncEqVisibility();
    document.body.classList.toggle('show-spectrum',!!state.settings.showWave);
    const ringOn=state.settings.fullscreenVisualizer==='ring';
    document.body.classList.toggle('fs-ring-mode',ringOn);
    document.body.classList.toggle('fs-visualizer-off',state.settings.fullscreenVisualizer==='off');
    if(ringOn && state.fullscreenOpen && audio.paused)drawRing([]);
    syncRingCover();
    document.body.dataset.spectrumMode=state.settings.visualizerMode || 'bars';
    if (state.settings.showWave) startWaveBars();
    else if (state.waveBars.frame) stopWaveBars();
  };

  view.addEventListener('click', (event) => {
    const target = event.target.closest('[data-extra-action]');
    if (!target) return;
    event.preventDefault();
    handleAction(target.dataset.extraAction, target);
  });

  overlay.addEventListener('click', (event) => {
    const target = event.target.closest('[data-extra-action]');
    if (!target) return;
    if (target.dataset.extraAction === 'onboarding-close') {
      if (target.classList.contains('modal-backdrop') && event.target !== target) return;
      finishOnboarding();
      return;
    }
    if (target.dataset.extraAction === 'close-theme-config') {
      if (target.classList.contains('modal-backdrop') && event.target !== target) return;
      closeThemeConfigurator();
      return;
    }
    if (target.dataset.extraAction === 'close-sound-modal') {
      if (target.classList.contains('modal-backdrop') && event.target !== target) return;
      closeSoundModal();
      return;
    }
    if (target.dataset.extraAction === 'close-account-modal') {
      if (target.classList.contains('modal-backdrop') && event.target !== target) return;
      fadeOutOverlay();
      return;
    }
    if (target.dataset.extraAction === 'close-update-modal') {
      if (target.classList.contains('modal-backdrop') && event.target !== target) return;
      fadeOutOverlay();
      return;
    }
    if (target.dataset.extraAction === 'close-overlay') {
      if (event.target !== target || !target.classList.contains('modal-backdrop')) return;
      if (target.querySelector('[data-device-modal]')) {
        if (api.cancelDeviceLogin) api.cancelDeviceLogin().catch(() => {});
        const status = target.querySelector('#device-code-status');
        if (status) status.textContent = 'Отмена…';
        return;
      }
      fadeOutOverlay();
      return;
    }
    handleAction(target.dataset.extraAction, target);
  });

  overlay.addEventListener('click', (event) => {
    const preset = event.target.closest('[data-eq-preset]');
    if (preset) {
      const key = preset.dataset.eqPreset;
      state.settings.equalizerPreset = key;
      state.settings.equalizerBands = (EQ_PRESETS[key] || EQ_PRESETS.flat).slice();
      if (state.hooks.syncEqualizerSliders) state.hooks.syncEqualizerSliders();
      updateSoundModalState();
      if (state.hooks.applyEqualizerSettings) state.hooks.applyEqualizerSettings();
      if (state.hooks.saveSettingsSoon) state.hooks.saveSettingsSoon();
      return;
    }
    const power = event.target.closest('[data-eq-power]');
    if (power) {
      state.settings.equalizerEnabled = !state.settings.equalizerEnabled;
      updateSoundModalState();
      if (state.hooks.applyEqualizerSettings) state.hooks.applyEqualizerSettings();
      if (state.hooks.saveSettingsSoon) state.hooks.saveSettingsSoon();
      return;
    }
    const reset = event.target.closest('[data-eq-reset]');
    if (reset) {
      state.settings.equalizerPreset = 'flat';
      state.settings.equalizerBands = EQ_PRESETS.flat.slice();
      if (state.hooks.syncEqualizerSliders) state.hooks.syncEqualizerSliders();
      updateSoundModalState();
      if (state.hooks.applyEqualizerSettings) state.hooks.applyEqualizerSettings();
      if (state.hooks.saveSettingsSoon) state.hooks.saveSettingsSoon();
    }
  });



  bindFullscreenEvents();

  syncEqVisibility();

  if (api.reportError) {
    const reported = new Map();
    let reportedThisMinute = 0;
    let minuteStartedAt = Date.now();
    const reportOnce = (payload) => {
      const message = String(payload.message || '').slice(0, 300);
      const now = Date.now();
      if (now - minuteStartedAt >= 60000) { minuteStartedAt = now; reportedThisMinute = 0; }
      if (reported.has(message) && now - reported.get(message) < 5000) return;
      if (reportedThisMinute >= 10) return;
      reported.set(message, now);
      reportedThisMinute++;
      api.reportError(payload);
    };
    window.addEventListener('error', (event) => reportOnce({
      message: event.message,
      stack: event.error && event.error.stack,
      source: event.filename,
    }));
    window.addEventListener('unhandledrejection', (event) => reportOnce({
      message: 'Unhandled rejection: ' + String(event.reason && (event.reason.message || event.reason)),
      stack: event.reason && event.reason.stack,
    }));
  }

  if (Array.isArray(audioEls)) audioEls.forEach((el) => { el.volume = 1; });
  else audio.volume = 1;
  setGraphVolume(Number(state.settings.volume ?? 100) / 100);
  setEqualizer(state.settings.equalizerEnabled, state.settings.equalizerBands);

  if (state.view === 'settings') renderCurrentView();

  // Басовые звуки интерфейса (как в MawGram): мягкий тактильный отклик через Web Audio.
  let uiAudioCtx = null;

  document.addEventListener('click', (event) => {
    if (!state.settings.uiSounds) return;
    const hit = event.target && event.target.closest ? event.target.closest('button, summary, [role="button"], [role="option"], [role="tab"], a[href], input[type="checkbox"], input[type="radio"], .nav-item, .switch, .ui-style-card, .cover-shape-card, .onboarding-pill') : null;
    if (!hit || !event.isTrusted || hit.matches(':disabled,[aria-disabled=true]')) return;
    playUiSound(hit.matches('.switch,input'));
  }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    const wpVideo = document.querySelector('#wallpaper .wallpaper-video');
    if (!wpVideo) return;
    if (document.hidden || state.settings.lowSpecMode) wpVideo.pause();
    else wpVideo.play().catch(() => {});
  });
})();
