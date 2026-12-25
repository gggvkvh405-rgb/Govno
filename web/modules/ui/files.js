'use strict';

window.byazenModules.createUiFiles = function createUiFiles(mw) {
  function syncWallpaperPanel() {
    const preview = mw.$('#wallpaper-preview');
    if (!preview) return;
    const active = Boolean(mw.state.wallpaperDataUrl);
    const file = mw.state.settings.wallpaperPath?.split(/[\\/]/).pop();
    preview.style.backgroundImage = active && !mw.state.wallpaperIsVideo ? 'url("' + mw.state.wallpaperDataUrl + '")' : '';
    preview.style.backgroundColor = mw.state.wallpaperIsVideo ? 'rgba(var(--accent-rgb),.18)' : '';
    preview.querySelector('span').textContent = active ? (mw.state.wallpaperIsVideo ? 'Видео: ' : '') + (file || 'Свои обои') : 'Стандартный фон';
    mw.view.querySelector('[data-action="clear-wallpaper"]').hidden = !active;
    mw.view.querySelector('.wallpaper-options').inert = !active;
  }

  async function pickWallpaper() {
    const result = await mw.api.pickWallpaper();
    if (!result) return;
    if (result.error) { mw.toast(result.error, true); return; }
    mw.setWallpaper(result);
    mw.state.settings.wallpaperPath = result.path;
    syncWallpaperPanel();
    mw.toast('Обои обновлены');
  }

  async function clearWallpaper() {
    await mw.api.clearWallpaper();
    mw.setWallpaper(null);
    mw.state.settings.wallpaperPath = null;
    syncWallpaperPanel();
    mw.toast('Обои убраны');
  }

  async function pickFont() {
    const result = await mw.api.pickFont();
    if (!result) return;
    if (result.error) { mw.toast(result.error, true); return; }
    mw.state.settings.fontFilePath = result.path;
    mw.state.settings.fontFileName = result.fileName;
    mw.state.settings.fontFileFamily = result.family;
    mw.state.settings.fontFileFormat = result.format;
    mw.applyUserFont(result);
    await mw.api.setSettings({
      fontFilePath: result.path,
      fontFileName: result.fileName,
      fontFileFamily: result.family,
      fontFileFormat: result.format,
    });
    if (mw.state.view === 'settings') mw.renderSettings();
    mw.toast('Шрифт применён: ' + result.fileName);
  }

  async function clearFont() {
    await mw.api.clearFont();
    mw.state.settings.fontFilePath = null;
    mw.state.settings.fontFileName = '';
    mw.state.settings.fontFileFormat = '';
    mw.applyUserFont(null);
    await mw.api.setSettings({ fontFilePath: null, fontFileName: '', fontFileFormat: '' });
    if (mw.state.view === 'settings') mw.renderSettings();
    mw.toast('Шрифт сброшен');
  }

  async function pickFolder() {
    const result = await mw.api.pickFolder();
    if (!result || !result.path) return;
    mw.state.settings.downloadFolder = result.path;
    await mw.api.setSettings({ downloadFolder: result.path });
    await mw.refreshDownloads();
    if (mw.state.view === 'settings') mw.renderSettings();
    mw.toast('Папка загрузок изменена');
  }

  return { pickWallpaper, clearWallpaper, pickFont, clearFont, pickFolder };
};
