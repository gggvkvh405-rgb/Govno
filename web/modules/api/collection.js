'use strict';

window.byazenModules.createApiCollection = function createApiCollection(mw) {
  function checkAccount() {
    const uid = mw.state.authed && mw.state.user?.uid;
    if (mw.account && mw.account.uid === uid) return mw.account;
    mw.state.library = { tracks: [], dislikes: [], artists: [], albums: [] };
    mw.state.playlists = [];
    mw.state.libraryLoaded = false;
    mw.state.librarySyncIssue = false;
    mw.account = { uid, playlistCache:new Map(), own: [], playlists: [], pending: new Set(), ready: new Set(), requests: {}, likes: new Set() };
    return mw.account;
  }

  function updateHearts() {
    for (const el of mw.view.querySelectorAll('.collection-like')) {
      const { kind, id } = el.dataset;
      const liked = isCollectionLiked(kind, id);
      el.classList.toggle('is-active', liked);
      el.setAttribute('aria-pressed', String(liked));
      el.title = liked ? 'Убрать из коллекции' : 'Сохранить в коллекцию';
      el.setAttribute('aria-label', el.title);
      el.innerHTML = mw.icon(liked ? 'heartFill' : 'heart');
    }
  }

  function mergePlaylists(ctx) {
    const list = new Map();
    for (const item of [...ctx.own, ...ctx.playlists]) list.set(mw.playlistKey(item), item);
    mw.state.playlists = [...list.values()];
    mw.state.hooks.refreshShortcuts?.();
  }

  function readSaved(ctx, bucket) {
    if (ctx.requests[bucket]) return ctx.requests[bucket];
    const kind = bucket.slice(0,-1);
    ctx.requests[bucket] = (async () => {
      const result = await mw.api.getSaved(bucket);
      if (ctx !== checkAccount()) return;
      if (!result?.ok) throw new Error(result?.error || 'Не удалось загрузить коллекцию');
      const items = result.value;
      for (const key of ctx.likes) if (key.startsWith(kind + ':')) ctx.likes.delete(key);
      for (const item of items) ctx.likes.add(mw.collectionKey(kind, kind === 'playlist' ? mw.playlistKey(item) : item.id));
      if (bucket === 'playlists') {
        ctx.playlists = items;
        mergePlaylists(ctx);
      } else mw.state.library[bucket] = items;
      ctx.ready.add(bucket);
      updateHearts();
    })().finally(() => { delete ctx.requests[bucket]; });
    return ctx.requests[bucket];
  }

  function primeHearts() {
    const ctx = checkAccount();
    for (const bucket of mw.buckets) if (!ctx.ready.has(bucket)) readSaved(ctx, bucket).catch(() => {});
  }

  async function ensureLibrary() {
    if (!mw.state.authed || mw.state.libraryLoaded) return;
    const ctx = checkAccount();
    if (ctx.loading) return ctx.loading;
    ctx.playlistCache.clear();
    ctx.loading = (async () => {
      const refreshTab=tab=>{
        if(ctx===mw.account && mw.state.view==='library' && mw.state.libraryTab===tab)mw.renderCurrentView();
      };
      const results = await Promise.allSettled([
        ...mw.buckets.map(bucket => readSaved(ctx, bucket).then(()=>refreshTab(bucket))),
        mw.api.getPlaylists().then(result => {
          if (ctx !== checkAccount()) return;
          if (!result?.ok) throw new Error(result?.error || 'Не удалось загрузить плейлисты');
          ctx.own = result.value;
          mergePlaylists(ctx);
        }),
        mw.api.getLibrary().then(result => {
          if (ctx !== checkAccount()) return;
          if (!result?.ok) throw new Error(result?.error || 'Не удалось загрузить треки');
          Object.assign(mw.state.library, result.value);
          mw.state.dislikes=mw.state.library.dislikes;
          mw.state.remoteBans=new Set(mw.state.dislikes.map(t=>String(t.id).split(':')[0]));
          ctx.ready.add('tracks');ctx.ready.add('dislikes');
          if(['tracks','dislikes'].includes(mw.state.libraryTab))refreshTab(mw.state.libraryTab);
        })
      ]);
      if (ctx !== checkAccount()) return;
      mw.state.libraryLoaded = true;
      const failed = results.find(res => res.status === 'rejected');
      mw.state.librarySyncIssue = Boolean(failed);
      if (failed) mw.toast('Коллекция обновлена частично. ' + failed.reason.message, true);
    })().finally(() => { ctx.loading = null; });
    return ctx.loading;
  }

  function isCollectionLiked(kind, id) {
    return mw.state.authed && checkAccount().likes.has(mw.collectionKey(kind, id));
  }

  async function toggleCollectionLike(kind, id, button) {
    if (!mw.state.authed) return mw.toast('Войдите в Яндекс Музыку, чтобы сохранить', true);
    const ctx = checkAccount();
    const key = mw.collectionKey(kind, id);
    const bucket = kind + 's';
    if (!id || ctx.pending.has(key)) return;
    ctx.pending.add(key);
    button.disabled = true;
    try {
      if (!ctx.ready.has(bucket) || ctx.requests[bucket]) await readSaved(ctx, bucket);
      if (ctx !== checkAccount()) return;
      const remove = ctx.likes.has(key);
      const response = await mw.api.setCollectionLike({ kind: bucket, id, remove });
      if (ctx !== checkAccount()) return;
      if (!response?.ok) throw new Error(response?.error || 'Не удалось сохранить изменение');
      if (ctx.requests[bucket]) await ctx.requests[bucket].catch(() => {});
      if (ctx !== checkAccount()) return;
      if (remove) ctx.likes.delete(key); else ctx.likes.add(key);
      updateHearts();
      mw.toast(remove ? 'Убрано из коллекции' : 'Сохранено · '+'Яндекс Музыка');
      if (mw.state.view === 'library') {
        await readSaved(ctx, bucket);
        if (mw.state.view === 'library' && ctx === checkAccount()) mw.renderCurrentView();
      }
    } catch (error) {
      if (ctx === checkAccount()) mw.toast(error.message, true);
    } finally {
      ctx.pending.delete(key);
      button.disabled = false;
    }
  }

  return { checkAccount, mergePlaylists, primeHearts, ensureLibrary, isCollectionLiked, toggleCollectionLike };
};
