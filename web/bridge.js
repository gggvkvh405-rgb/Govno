'use strict';
(()=>{
const {core,event,webview,window:windows}=window.__TAURI__;
const send=(channel,payload)=>core.invoke('dispatch',{channel,payload:payload??null}).catch(error=>({ok:false,error:String(error),tracks:[]}));
let writes=Promise.resolve();
const save=patch=>{writes=writes.then(()=>send('byazen:set-settings',patch));return true};
const invoke=async(channel,payload)=>{
 if(channel==='byazen:set-settings'){save(payload);return writes}
 if(channel==='byazen:clipboard-write'){try{await navigator.clipboard.writeText(String(payload));return {ok:true}}catch{return {ok:false}}}
 if(channel==='byazen:configure-hotkeys'||channel==='byazen:window-close'||channel==='byazen:get-settings')await writes;
 return send(channel,payload);
};
const listen=(name,cb)=>{const off=event.listen(name,e=>cb(e.payload));return ()=>off.then(f=>f())};
let zoom=1;
const webFrame={getZoomFactor:()=>zoom,setZoomFactor:n=>webview.getCurrentWebview().setZoom(n).then(()=>zoom=n)};
document.addEventListener("mousedown",e=>{if(e.button===0&&e.target.closest(".titlebar-drag")){if(e.detail===2)invoke("byazen:window-toggle-maximize");else windows.getCurrentWindow().startDragging()}});
window.byazen=Object.freeze({
  listOutputs:()=>invoke('byazen:list-outputs'),
  selectOutput:p=>invoke('byazen:select-output',p),
  outputPacket:packet=>core.invoke('output_pcm',new Uint8Array(packet)),
  memorySaver: enabled=>invoke('byazen:memory-saver',enabled),
  setInterfaceScale(percent) {
    if (!Number.isFinite(percent)) return;
    const factor = Math.min(150, Math.max(80, percent)) / 100;
    if (Math.abs(webFrame.getZoomFactor() - factor) > 0.00001) webFrame.setZoomFactor(factor);
  },
  reportError: (payload) => console.error(payload),
  getBootstrap: () => invoke('byazen:get-bootstrap'),
  getSettings: () => invoke('byazen:get-settings'),
  setSettings: (patch) => invoke('byazen:set-settings', patch),
  setSettingsSync: (patch) => { try { return save(patch); } catch (_) { return false; } },
  pickFolder: () => invoke('byazen:pick-folder'),
  pickMusicFolder: () => invoke('byazen:pick-music-folder'),
  findLocalTrack: (payload) => invoke('byazen:find-local-track', payload),
  openFolder: () => invoke('byazen:open-folder'),
  openPath: (target) => invoke('byazen:open-path', target),
  openMixer: () => invoke('byazen:open-mixer'),
  openExternal: (target) => invoke('byazen:open-external', target),
  showItem: (target) => invoke('byazen:show-item', target),

  getWallpaper: () => invoke('byazen:get-wallpaper'),
  pickWallpaper: () => invoke('byazen:pick-wallpaper'),
  clearWallpaper: () => invoke('byazen:clear-wallpaper'),
  getFont: () => invoke('byazen:get-font'),
  pickFont: () => invoke('byazen:pick-font'),
  clearFont: () => invoke('byazen:clear-font'),
  copyText: (text) => invoke('byazen:clipboard-write', text),
  fetchImageDataUrl: (url) => invoke('byazen:fetch-image-data-url', url),

  profilePhoto: () => invoke('byazen:profile-photo'),
  authStatus: () => invoke('byazen:auth-status'),
  login: () => invoke('byazen:login'),
  loginDevice: () => invoke('byazen:device-login'),
  cancelDeviceLogin: () => invoke('byazen:device-cancel'),
  setGuest: (enabled) => invoke('byazen:set-guest', enabled),
  logout: () => invoke('byazen:logout'),
  setToken: (token) => invoke('byazen:set-token', token),

  search: (text) => invoke('byazen:search', text),
  getLikes: () => invoke('byazen:get-likes'),
  getMyWave: options => invoke('byazen:get-my-wave', options),
  coverOptions: id => invoke('byazen:cover-options',id),
  getWaveSeed: (payload) => invoke('byazen:get-wave-seed', payload),
  getWaveMore: options => invoke('byazen:get-wave-more', options),
  resetWaveSession: () => invoke('byazen:reset-wave-session'),
  getStream: (payload) => invoke('byazen:get-stream', payload),
  download: (payload) => invoke('byazen:download', payload),
  getDownloads: () => invoke('byazen:get-downloads'),
  getLocalAudio: (filePath) => invoke('byazen:get-local-audio', filePath),

  // Каталог и библиотека
  searchFull: (text) => invoke('byazen:search-full', { text }),
  getAlbum: (albumId) => invoke('byazen:get-album', { albumId }),
  getArtist: (artistId) => invoke('byazen:get-artist', { artistId }),
  getSimilarTracks: (trackId) => invoke('byazen:get-similar-tracks', { trackId }),
  getSaved: kind => invoke('byazen:get-saved', { kind }),
  getLibrary: () => invoke('byazen:get-library'),
  setLike: (payload) => invoke('byazen:set-like', payload),
  setCollectionLike: (payload) => invoke('byazen:set-collection-like', payload),
  getPlaylists: () => invoke('byazen:get-playlists'),
  getPlaylist: (kind) => invoke('byazen:get-playlist', { kind }),
  createPlaylist: (payload) => invoke('byazen:create-playlist', payload),
  updatePlaylist: (payload) => invoke('byazen:update-playlist', payload),
  playlistTracks: (payload) => invoke('byazen:playlist-tracks', payload),
  playlistRecommendations: (kind) => invoke('byazen:playlist-recommendations', { kind }),
  waveFeedback: (payload) => invoke('byazen:wave-feedback', payload),
  censorIds: () => invoke('byazen:censor-ids'),
  censorMap: () => invoke('byazen:censor-map'),
  censorTitles: (ids) => invoke('byazen:censor-titles', { ids }),
  aiArtist: (id) => invoke('byazen:ai-artist', { id }),
  aiTrack: (id) => invoke('byazen:ai-track', { id }),

  // Тексты и Genius
  getLyrics: (payload) => invoke('byazen:get-lyrics', payload),
  geniusCheck: (token) => invoke('byazen:genius-check', { token }),
  geniusSearch: (query) => invoke('byazen:genius-search', { query }),
  geniusSong: (id) => invoke('byazen:genius-song', { id }),
  geniusArtist: (id) => invoke('byazen:genius-artist', { id }),

  // Импорт / экспорт
  exportLibrary: (payload) => invoke('byazen:export-library', payload),
  importLibrary: (payload) => invoke('byazen:import-library', payload),

  // Журнал приложения
  openLog: (path) => invoke('byazen:open-log', { path }),

  // Система
  checkUpdates: async () => {
    try {
      const value = await invoke('byazen:check-updates');
      return value && typeof value === 'object' ? value : { ok: false, error: 'Некорректный ответ' };
    } catch (error) {
      return { ok: false, error: (error && error.message) || String(error) };
    }
  },
  installUpdate: (payload) => invoke('byazen:install-update', payload),
  discordUpdate: (payload) => invoke('byazen:discord-update', payload),

  minimize: () => invoke('byazen:window-minimize'),
  toggleMaximize: () => invoke('byazen:window-toggle-maximize'),
  close: () => invoke('byazen:window-close'),

  onAuthChanged: (callback) => listen('byazen:auth-changed', callback),
  onDeviceCode: (callback) => listen('byazen:device-code', callback),
  onWindowState: (callback) => listen('byazen:window-state', callback),
  configureHotkeys: patch => invoke('byazen:configure-hotkeys',patch),
  hotkeyStatus: () => invoke('byazen:hotkey-status'),
  onHotkey: (callback) => listen('byazen:hotkey', callback),
  onUpdateProgress: (callback) => listen('byazen:update-progress', callback),
});

})();