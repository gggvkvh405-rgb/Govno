'use strict';

window.byazenModules.createUiCollection = function createUiCollection(mw) {
  function pinButton(item) {
    const key = mw.hooks.playlistKey(item);
    const active = mw.pins.includes(key);
    return `<button class="small-button pin-button" data-pin="${mw.attr(key)}" aria-pressed="${active}">${active?'Открепить':'Закрепить'}</button>`;
  }

  function flipPin(id) {
    mw.pins = mw.pins.includes(id) ? mw.pins.filter(p=>p!==id) : [id,...mw.pins];
    mw.save('pins',mw.pins);
    mw.refreshShortcuts();
    if (mw.state.view==='library') mw.renderCurrentView();
  }

  function ordered(list,by) {
    if (!by || by==='default') return list;
    const label = item => String(item.title || item.name || '');
    return [...list].sort((a,b)=>{
      if (by==='long' || by==='short') return ((a.duration||0)-(b.duration||0))*(by==='short'?1:-1);
      if (by==='artist') return mw.collator.compare(a.artist || '',b.artist || '') || mw.collator.compare(label(a),label(b));
      return mw.collator.compare(label(a),label(b));
    });
  }

  function sortButton(likes) {
    return `<button type="button" class="small-button" data-sort="${likes?'likes':'library'}">${mw.icon('tune')}${mw.esc(mw.orderLabels[likes?mw.likeSort:mw.librarySort] || mw.orderLabels.default)}</button>`;
  }

  function filterLibrary(list) {
    const terms = mw.libraryFilter.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return ordered(terms.length ? list.filter(item=>{
      const content = [item.title,item.name,item.artist,item.album,item.year].join(' ').toLocaleLowerCase();
      return terms.every(t=>content.includes(t));
    }) : list,mw.librarySort);
  }

  function libraryTools() {
    const tiles = ['albums','artists','playlists'].includes(mw.state.libraryTab);
    return `<div class="catalog-tools"><label class="liked-filter">${mw.icon('search')}<input type="search" autocomplete="off" id="library-filter" placeholder="Поиск в этом разделе" aria-label="Поиск в этом разделе" value="${mw.attr(mw.libraryFilter)}"></label>
      ${sortButton(false)}
      ${tiles ? `<div class="layout-options"><button data-layout="grid" aria-pressed="${mw.collectionView==='grid'}" title="Сетка" aria-label="Сетка"><svg viewBox="0 0 20 20" fill="currentColor"><path d="M2 2h7v7H2zm9 0h7v7h-7zM2 11h7v7H2zm9 0h7v7h-7z"/></svg></button>
        <button data-layout="list" aria-pressed="${mw.collectionView==='list'}" title="Список" aria-label="Список">${mw.icon('queue')}</button></div>`:''}</div>`;
  }

  return { pinButton, flipPin, ordered, sortButton, filterLibrary, libraryTools };
};
