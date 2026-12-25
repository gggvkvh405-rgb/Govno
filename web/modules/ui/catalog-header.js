'use strict';

window.byazenModules.createUiCatalogHeader = function createUiCatalogHeader(mw) {
  function smallButton(action, label, extra) {
    return '<button type="button" class="small-button" data-extra-action="' + mw.escapeAttr(action) + '"' + (extra || '') + '>' + label + '</button>';
  }

  function gate(title, iconName, text) {
    return mw.head('Коллекция', title, '') + mw.emptyState({
      icon: mw.icon(iconName || 'note'),
      title: 'Войдите в аккаунт',
      text: text || 'После входа здесь появятся ваши данные.',
      action: 'login',
      actionLabel: 'Войти через Яндекс',
    });
  }

  function setCatalog(tracks, name) {
    mw.state.catalogTracks = Array.isArray(tracks) ? tracks : [];
    mw.state.catalogListName = name || 'catalog';
  }

  return { smallButton, gate, setCatalog };
};
