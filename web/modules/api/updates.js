'use strict';

window.byazenModules.createApiUpdates = function createApiUpdates(mw) {
  function ensureUpdateProgressListener() {
    if (mw.updateProgressSubscribed || !mw.api.onUpdateProgress) return;
    mw.updateProgressSubscribed = true;
    mw.api.onUpdateProgress((data) => {
      const wrap = mw.$('#update-progress-wrap');
      const fill = mw.$('#update-progress-fill');
      const text = mw.$('#update-progress-text');
      const btn = mw.$('[data-extra-action="update-install"]');
      if (!wrap) return;
      wrap.hidden = false;
      const pct = Math.min(100, Math.max(0, Number(data && data.percent) || 0));
      if (fill) {
        fill.style.width = pct + '%';
        fill.parentElement.setAttribute('aria-valuenow',String(Math.round(pct)));
      }
      if (text) text.textContent = String((data && data.text) || (pct + '%'));
      if (data && data.stage === 'error') {
        wrap.classList.add('is-error');
        if (btn) { btn.disabled = false; btn.textContent = 'Повторить обновление'; }
      }
    });
  }

  function openUpdateModal(info) {
    const host = mw.$('#overlay-host');
    if (!host || !info) return;
    if (host.firstElementChild) {
      setTimeout(() => openUpdateModal(info), 1500);
      return;
    }
    ensureUpdateProgressListener();
    mw.state.updateInfo = info;
    const notes = info.notes
      ? '<h3 class="update-caption">Что нового</h3><div class="update-notes-box" tabindex="0">' + mw.escapeHtml(info.notes.trim()) + '</div>'
      : '';
    const canSelfUpdate = Boolean(mw.api.installUpdate && (info.installerUrl || info.zipUrl));
    const installBtn = canSelfUpdate
      ? '<button type="button" class="small-button onboarding-primary" data-extra-action="update-install">Обновить сейчас</button>'
      : (info.installerUrl ? '<button type="button" class="small-button onboarding-primary" data-extra-action="update-download">Скачать обновление</button>' : '');
    const release = info.url
      ? '<button type="button" class="small-button" data-extra-action="update-release">Открыть релиз</button>'
      : '';
    host.innerHTML = '<div class="modal-backdrop" data-extra-action="close-update-modal">' +
      '<div class="modal account-modal update-modal" role="dialog" aria-modal="true" aria-label="Обновление">' +
      '<div class="modal-head"><div class="update-title"><div class="update-brand">ByAzen</div><h2>Доступно обновление</h2>' +
      '<div class="update-versions">' +
      (mw.state.version ? '<span>' + mw.escapeHtml(String(mw.state.version).replace(/^v/i,'')) + '</span><span aria-hidden="true">→</span>' : '') +
      '<strong>' + mw.escapeHtml(String(info.version || '').replace(/^v/i,'')) + '</strong></div></div>' +
      '<button type="button" class="mini-button" data-extra-action="close-update-modal" aria-label="Закрыть">' +
      mw.icon('close') + '</button></div>' + notes +
      '<div id="update-progress-wrap" class="update-progress-wrap" hidden>' +
      '<div class="update-progress-track" role="progressbar" aria-label="Обновление" aria-valuenow="0"><div id="update-progress-fill" class="update-progress-fill"></div></div>' +
      '<div id="update-progress-text" role="status" class="update-progress-text">Подготовка…</div></div>' +
      '<div class="account-modal-actions">' + installBtn + release +
      '<button type="button" class="small-button" data-extra-action="close-update-modal">Позже</button>' +
      '<button type="button" class="small-button danger" data-extra-action="update-skip">Пропустить</button>' +
      '</div></div></div>';
  }

  function updateStatusNode() {
    return mw.$('#update-status');
  }

  function normalizeUpdate(result) {
    const data = result && Object.prototype.hasOwnProperty.call(result, 'value') ? result.value : result;
    if (!data || typeof data !== 'object') return { available: false, error: '' };
    if (result && result.ok === false) return { available: false, error: result.error || '' };
    const available = Boolean(data.available || data.updateAvailable ||
      (data.version && !data.current && !data.latest));
    return {
      available,
      version: String(data.version || data.latest || data.latestVersion || ''),
      notes: String(data.notes || data.changelog || data.description || '').slice(0, 1200),
      url: String(data.url || data.releaseUrl || data.pageUrl || ''),
      installerUrl: String(data.installerUrl || data.downloadUrl || data.exeUrl || data.assetUrl || ''),
      zipUrl: String(data.zipUrl || ''),
      error: String(data.error || ''),
    };
  }

  async function checkUpdates(options) {
    const silent = Boolean(options && options.silent);
    const status = updateStatusNode();
    if (status && !silent) {
      status.className = 'update-status is-loading';
      status.textContent = 'Проверяю…';
    }
    if (!mw.api.checkUpdates) {
      if (status && !silent) { status.className = 'update-status is-error'; status.textContent = 'Проверка обновлений недоступна'; }
      return { available: false, error: 'Проверка обновлений недоступна' };
    }
    try {
      const result = await mw.api.checkUpdates();
      const info = normalizeUpdate(result);
      if (status && !silent) {
        status.className = 'update-status' + (info.error ? ' is-error' : '');
        if (info.error) {
          status.textContent = 'Не удалось проверить обновления: ' + info.error;
        } else if (!info.available) {
          status.textContent = 'Версия актуальная';
        } else if (mw.state.settings.skipVersion === info.version) {
          status.textContent = 'Версия ' + info.version + ' пропущена';
        } else {
          mw.state.updateInfo = info;
          const release = info.url
            ? '<button type="button" class="small-button" data-extra-action="open-url" data-url="' + mw.escapeAttr(info.url) + '">Открыть релиз</button>' : '';
          const installBtn = mw.api.installUpdate && (info.installerUrl || info.zipUrl)
            ? '<button type="button" class="small-button onboarding-primary" data-extra-action="update-open-modal">Обновить сейчас</button>'
            : (info.installerUrl ? '<button type="button" class="small-button" data-extra-action="open-url" data-url="' + mw.escapeAttr(info.installerUrl) + '">Скачать установщик</button>' : '');
          status.innerHTML = '<div class="update-offer"><strong>Доступна версия v' + mw.escapeHtml(info.version || '') + '</strong>' +
            (info.notes ? '<span class="update-notes">' + mw.escapeHtml(info.notes.slice(0, 260)) + '</span>' : '') +
            '<span class="action-row" style="margin-top:0">' + installBtn + release + '</span></div>';
        }
      }
      return info;
    } catch (error) {
      if (status && !silent) { status.className = 'update-status is-error'; status.textContent = 'Ошибка проверки обновлений: ' + error.message; }
      return { available: false, error: error.message };
    }
  }

  async function checkUpdatesAuto() {
    if (!mw.state.settings.autoCheckUpdates) return null;
    mw.state.settings.lastUpdateCheckAt = Date.now();
    mw.scheduleSettingsSave();
    const info = await checkUpdates({ silent: true });
    if (info.available && info.version && mw.state.settings.skipVersion !== info.version) {
      openUpdateModal(info);
    }
    return info;
  }

  return { ensureUpdateProgressListener, openUpdateModal, checkUpdates, checkUpdatesAuto };
};
