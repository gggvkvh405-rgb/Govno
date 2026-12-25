'use strict';

window.byazenModules.createUiProfile = function createUiProfile(mw) {
  function updateAuthUI() {
    if(!mw.state.authed || mw.state.guest)mw.state.remoteBans=null;
    if(mw.state.authed && !mw.state.guest && !mw.censorLoading){
      mw.censorLoading=mw.loadCensorMap().catch(()=>{});
    }else if(!mw.state.authed && mw.censorLoading){
      mw.censorLoading=null;
      mw.resetPrimedAudio();
      mw.state.censorReady=false;
      mw.state.censorIds.clear();
      mw.state.censorMap={};
      mw.state.hooks.syncCsr?.();
    }
    mw.state.hooks.desktopAccount();
    if(mw.state.guest){
      let votes={};
      try{votes=JSON.parse(localStorage.getItem('ByAzen:guestVotes')||'{}')||{}}catch{}
      mw.state.likes=Array.isArray(votes.likes)?votes.likes:[];
      mw.state.library.tracks=mw.state.likes;
      mw.state.library.dislikes=Array.isArray(votes.dislikes)?votes.dislikes:[];
      mw.state.favorites=new Set([...mw.state.likes.map(t=>t.id+':likes'),...mw.state.library.dislikes.map(t=>t.id+':dislikes')]);
      mw.state.libraryLoaded=true;
    }else if(mw.state.hadGuest){mw.loadFavorites();mw.state.likes=[]}
    mw.state.hadGuest=mw.state.guest;
    const loginButton = mw.$('#login-button');
    const guestButton = mw.$('#guest-button');
    if (loginButton) {
      loginButton.classList.toggle('is-hidden', mw.state.authed);
      loginButton.textContent = 'Код';
    }
    if (guestButton) {
      guestButton.classList.toggle('is-hidden', mw.state.authed);
      guestButton.textContent = mw.state.guest ? 'Выйти из гостя' : 'Слушать как гость';
    }
    const sideName = mw.$('#side-user-name');
    const sideStatus = mw.$('#side-user-status');
    if (sideName) sideName.textContent = mw.state.authed && mw.state.user ? mw.state.user.name : 'Гость';
    if (sideStatus) sideStatus.textContent = mw.state.authed && mw.state.user
      ? (mw.state.user.plus ? 'Яндекс Плюс' : '@' + (mw.state.user.login || 'яндекс'))
      : (mw.state.guest ? 'Без входа · Audius' : 'Введите код или как гость');
    mw.state.hooks.paintProfile();
  }

  return { updateAuthUI };
};
