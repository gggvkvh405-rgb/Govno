'use strict';

window.byazenModules.createApiSession = function createApiSession(mw) {
  function closeDeviceModal(dismiss) {
    const host = mw.$('#overlay-host');
    if (host) {
      const backdrop = host.querySelector('.modal-backdrop');
      if (backdrop && !backdrop.classList.contains('is-closing')) {
        backdrop.classList.add('is-closing');
        setTimeout(() => {
          if (host.contains(backdrop)) host.innerHTML = '';
        }, 180);
      } else if (!backdrop) {
        host.innerHTML = '';
      }
    }
    mw.state.deviceLoginInfo = null;
    mw.state.deviceLoginActive = false;
    if (dismiss !== false) mw.state.deviceLoginDismissed = true;
  }

  function showDeviceCode(info) {
    if (!info) return;
    mw.state.deviceLoginInfo = info;
    const host = mw.$('#overlay-host');
    if (!host) return;
    const ready = Boolean(info.userCode && info.userCode !== '…');
    const code = mw.escapeHtml(info.userCode || '…');
    const url = mw.escapeHtml(info.verificationUrl || mw.DEVICE_VERIFY_URL);
    host.innerHTML = '<div class="modal-backdrop" data-extra-action="close-overlay">' +
      '<div class="modal" data-device-modal>' +
      '<div class="modal-head"><h2>Код</h2>' +
      '<button type="button" class="small-button" data-device-action="cancel">Отмена</button></div>' +
      '<p class="panel-text">Подтвердите вход в Яндекс в браузере. Если окно не открылось, нажмите «Открыть сайт».</p>' +
      '<div class="device-code-box"><div class="device-code-value" id="device-code-value">' + code + '</div>' +
      '<div class="device-code-hint">Код действует ' + (Number(info.expiresIn) || 300) + ' секунд</div>' +
      '<div class="device-code-hint device-code-url">' + url + '</div></div>' +
      '<div class="action-row"><button type="button" class="primary-button" data-device-action="open-site"' + (ready ? '' : ' disabled') + '>Открыть сайт</button>' +
      '<button type="button" class="small-button" data-device-action="copy-code"' + (ready ? '' : ' disabled') + '>Скопировать код</button></div>' +
      '<div class="device-code-status" id="device-code-status">' + (ready ? 'Вставьте код в браузере. Вход завершится автоматически.' : 'Запрашиваем код…') + '</div>' +
      '</div></div>';
    if (ready && info.userCode) {
      Promise.resolve()
        .then(() => mw.api.copyText ? mw.api.copyText(info.userCode) : navigator.clipboard.writeText(info.userCode))
        .catch(() => {});
    }
  }

  function setDeviceStatus(text, isError) {
    const node = mw.$('#device-code-status');
    if (!node) return;
    node.textContent = text;
    node.classList.toggle('is-error', Boolean(isError));
  }

  async function login() {
    if (mw.state.deviceLoginActive) {
      mw.toast('Код уже запрошен');
      return;
    }
    mw.state.deviceLoginActive = true;
    mw.state.deviceLoginDismissed = false;
    showDeviceCode({ userCode: '…', verificationUrl: mw.DEVICE_VERIFY_URL, expiresIn: 300 });
    let result;
    try {
      result = await mw.api.loginDevice();
    } catch (error) {
      result = { ok: false, error: error.message || String(error) };
    } finally {
      mw.state.deviceLoginActive = false;
    }
    if (mw.state.deviceLoginDismissed) {
      closeDeviceModal(false);
      return;
    }
    if (result && result.cancelled) {
      closeDeviceModal();
      mw.toast('Код отменён');
      return;
    }
    if (result && result.authed) {
      closeDeviceModal(false);
      mw.state.authed = true;
      mw.state.user = result.user;
      mw.state.guest = false;
      mw.updateAuthUI();
      mw.toast('Добро пожаловать, ' + (result.user && result.user.name ? result.user.name : 'друг') + '!');
      await mw.loadHome();
      mw.loadLikes();
      if (mw.state.view === 'settings') mw.renderSettings();
      return;
    }
    const error = (result && result.error) || 'Не удалось войти по коду';
    mw.state.deviceLoginInfo = null;
    setDeviceStatus(error, true);
    mw.toast(error, true);
  }

  async function enterGuest() {
    if (mw.state.authed) { mw.toast('Сначала выйдите из аккаунта', true); return; }
    if (mw.state.guest) {
      if (mw.api.setGuest) await mw.api.setGuest(false);
      mw.state.guest = false;
      mw.state.myWave = [];
      mw.state.likes = [];
      mw.updateAuthUI();
      mw.renderCurrentView();
      mw.toast('Гостевой режим выключен');
      return;
    }
    if (mw.api.setGuest) {
      const result = await mw.api.setGuest(true);
      if (result && !result.ok) {
        mw.toast((result && result.error) || 'Не удалось включить гостевой режим', true);
        return;
      }
    }
    mw.state.authed = false;
    mw.state.user = null;
    mw.state.guest = true;
    mw.updateAuthUI();
    await mw.loadHome();
    if (mw.state.view !== 'home') mw.renderCurrentView();
    mw.toast('Музыка без входа · лайки сохраняются на устройстве');
  }

  async function logout() {
    mw.state.likesFilter = '';
    await mw.api.logout();
    mw.state.authed = false;
    mw.state.user = null;
    mw.state.guest = false;
    if (mw.api.setGuest) await mw.api.setGuest(false);
    mw.state.myWave = [];
    mw.state.history = [];
    mw.state.queue = [];
    mw.state.queueSource = [];
    mw.state.waveQueue = false;
    mw.state.desktopLoaded = false;
    mw.state.waveVisible = 100;
    mw.state.likes = [];
    mw.state.likesVisible = 100;
    mw.state.current = null;
    mw.audio.pause();
    mw.audio.removeAttribute('src');
    mw.updatePlayer(null);
    mw.savePlayback();
    mw.updateAuthUI();
    mw.state.view = 'home';
    mw.setActiveNav('home');
    document.body.classList.add('is-home-view');
    mw.renderHome();
    mw.toast('Вы вышли из аккаунта');
  }

  return { closeDeviceModal, showDeviceCode, setDeviceStatus, login, enterGuest, logout };
};
