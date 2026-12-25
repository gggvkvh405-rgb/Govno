'use strict';

(() => {
  // Live bindings keep playback, account and window state shared across modules.
  const dependencies = {
    get $() { return $; },
    get $$() { return $$; },
    get account() { return account; },
    set account(value) { account = value; },
    get api() { return api; },
    get app() { return app; },
    get artistOf() { return artistOf; },
    get artwork() { return artwork; },
    get attr() { return attr; },
    get avatarCacheKey() { return avatarCacheKey; },
    get bannerArtwork() { return bannerArtwork; },
    get bindings() { return bindings; },
    set bindings(value) { bindings = value; },
    get checkCycle() { return checkCycle; },
    get closeDrawer() { return closeDrawer; },
    get collator() { return collator; },
    get collectionView() { return collectionView; },
    set collectionView(value) { collectionView = value; },
    get colors() { return colors; },
    get commands() { return commands; },
    get coverStyle() { return coverStyle; },
    get cursor() { return cursor; },
    set cursor(value) { cursor = value; },
    get desktopHome() { return desktopHome; },
    get dialog() { return dialog; },
    get discovery() { return discovery; },
    set discovery(value) { discovery = value; },
    get drawer() { return drawer; },
    get editor() { return editor; },
    set editor(value) { editor = value; },
    get esc() { return esc; },
    get formatTime() { return formatTime; },
    get genreKey() { return genreKey; },
    get genreLabels() { return genreLabels; },
    get goBack() { return goBack; },
    get goForward() { return goForward; },
    get guestPage() { return guestPage; },
    set guestPage(value) { guestPage = value; },
    get hooks() { return hooks; },
    get icon() { return icon; },
    get identity() { return identity; },
    get initialWave() { return initialWave; },
    set initialWave(value) { initialWave = value; },
    get keyFor() { return keyFor; },
    get keys() { return keys; },
    get lastPhotoKey() { return lastPhotoKey; },
    set lastPhotoKey(value) { lastPhotoKey = value; },
    get lastShortcuts() { return lastShortcuts; },
    set lastShortcuts(value) { lastShortcuts = value; },
    get libraryFilter() { return libraryFilter; },
    set libraryFilter(value) { libraryFilter = value; },
    get librarySort() { return librarySort; },
    set librarySort(value) { librarySort = value; },
    get likeSort() { return likeSort; },
    set likeSort(value) { likeSort = value; },
    get matchesGenre() { return matchesGenre; },
    get mixCycle() { return mixCycle; },
    set mixCycle(value) { mixCycle = value; },
    get mixPeriod() { return mixPeriod; },
    get mixTimer() { return mixTimer; },
    set mixTimer(value) { mixTimer = value; },
    get mixes() { return mixes; },
    set mixes(value) { mixes = value; },
    get moods() { return moods; },
    get offered() { return offered; },
    set offered(value) { offered = value; },
    get orderLabels() { return orderLabels; },
    get pageSize() { return pageSize; },
    set pageSize(value) { pageSize = value; },
    get pins() { return pins; },
    set pins(value) { pins = value; },
    get playTrack() { return playTrack; },
    get played() { return played; },
    set played(value) { played = value; },
    get popup() { return popup; },
    get previousVolume() { return previousVolume; },
    set previousVolume(value) { previousVolume = value; },
    get profileKey() { return profileKey; },
    get queries() { return queries; },
    set queries(value) { queries = value; },
    get radio() { return radio; },
    set radio(value) { radio = value; },
    get railToggle() { return railToggle; },
    get rawWave() { return rawWave; },
    set rawWave(value) { rawWave = value; },
    get read() { return read; },
    get recentKey() { return recentKey; },
    get recording() { return recording; },
    get refreshDrawer() { return refreshDrawer; },
    get refreshMixes() { return refreshMixes; },
    get refreshRecent() { return refreshRecent; },
    get refreshShortcuts() { return refreshShortcuts; },
    get renderCurrentView() { return renderCurrentView; },
    get requestWaveBatch() { return requestWaveBatch; },
    get resetDesktop() { return resetDesktop; },
    get resultTab() { return resultTab; },
    set resultTab(value) { resultTab = value; },
    get routeKeys() { return routeKeys; },
    get routes() { return routes; },
    set routes(value) { routes = value; },
    get same() { return same; },
    get save() { return save; },
    get search() { return search; },
    get shell() { return shell; },
    get speedButton() { return speedButton; },
    get state() { return state; },
    get switchView() { return switchView; },
    get syncInFlight() { return syncInFlight; },
    set syncInFlight(value) { syncInFlight = value; },
    get toast() { return toast; },
    get trackName() { return trackName; },
    get trackRow() { return trackRow; },
    get unavailable() { return unavailable; },
    set unavailable(value) { unavailable = value; },
    get vibeRequest() { return vibeRequest; },
    set vibeRequest(value) { vibeRequest = value; },
    get vibes() { return vibes; },
    get view() { return view; },
    get volume() { return volume; },
    get waveActions() { return waveActions; },
  };
  const { showSidebarLabels, desktopRoute, travel, openMusicLink, desktopAccount, markShortcut, refreshShortcuts } = window.byazenModules.createUiSidebar(dependencies);
  const { hash, checkCycle, openVibe, artwork, refreshMixes } = window.byazenModules.createApiMixes(dependencies);
  const { showMix, desktopPlayback, bannerRibbon, desktopHome } = window.byazenModules.createUiDashboard(dependencies);
  const { menu, playWave, trackMenu, waveActions } = window.byazenModules.createUiMenus(dependencies);
  const { dialog, profile, paintAvatar, syncPhoto, editProfile } = window.byazenModules.createUiDialogs(dependencies);
  const { csvRow } = window.byazenModules.createApiImport(dependencies);
  const { read, save, resetDesktop, recordPlay, refreshRecent } = window.byazenModules.createApiHistory(dependencies);
  const { rememberWave, waveBatch, prepareWave, guestRank, requestWaveBatch } = window.byazenModules.createApiRadio(dependencies);
  const { radioDialog } = window.byazenModules.createUiRadio(dependencies);
  const { pinButton, flipPin, ordered, sortButton, filterLibrary, libraryTools } = window.byazenModules.createUiCollection(dependencies);
  const { rememberQuery, searchPage } = window.byazenModules.createUiSearch(dependencies);
  const { closeDrawer, showQueue, refreshDrawer, moveQueued } = window.byazenModules.createUiDrawer(dependencies);
  const { adjustVolume, mute, volumeState, speedState } = window.byazenModules.createAudioControls(dependencies);
  const { rowTrack, refreshKeyHints, seekBy, inView, localKey, openKeys } = window.byazenModules.createHotkeysEditor(dependencies);

  const app = window.__byazenApp;
  const {state, hooks, api, $, $$, icon, escapeHtml: esc, escapeAttr: attr, coverStyle, toast,
    switchView, trackRow, playTrack, formatTime, renderCurrentView} = app;
  const view = $('#view');
  const shell = $('.app-shell');
  const search = $('#search-input');
  const goBack = $('#go-back');
  const goForward = $('#go-forward');

  for (const nav of $$('.nav-item')) {
    nav.title = nav.textContent.trim();
    nav.setAttribute('aria-label', nav.title);
  }
  const likesShortcut=$('.nav-item[data-view="likes"]');
  const divider=document.createElement('span');
  divider.className='rail-divider';
  divider.setAttribute('aria-hidden','true');
  likesShortcut.querySelector('.nav-icon').classList.add('shortcut-cover');
  likesShortcut.querySelector('.nav-icon').insertAdjacentHTML('afterend','<i class="tile-outline" aria-hidden="true"></i>');
  $('.nav').append(divider);
  window.byazenModules.mountRailLibrary($('.nav'),likesShortcut,$('#shortcuts'));
  $('#prev-button').before($('#dislike-button'));
  $('#next-button').after($('.action-like'));
  $('#fs-prev').before($('#fs-dislike'));
  $('#fs-next').after($('#fs-like'));
  $('#player-cover').onkeydown=event=>{
    if (event.key==='Enter'||event.key===' ') {
      event.preventDefault();
      event.currentTarget.click();
    }
  };
  const backdropBars = $('.wave-bars');
  backdropBars.id='player-spectrum';
  backdropBars.replaceChildren(...Array.from({length:97},()=>document.createElement('i')));
  backdropBars.style.setProperty('--spectrum-columns',String(backdropBars.childElementCount));
  $('#player').prepend(backdropBars);
  $('.side-card').insertAdjacentHTML('beforeend',icon('history'));
  for (const button of $$('button[title]')) {
    if (!button.textContent.trim() && !button.hasAttribute('aria-label')) button.setAttribute('aria-label', button.title);
  }
  $('#desk-queue').onclick = showQueue;
  $('.side-card').title = 'История прослушивания';
  $('.side-card').onclick = () => switchView('history');
  const railToggle=$('#rail-toggle');
  const railKey='ByAzen:expandedSidebar';

  let expandedOnStart=false;
  try { expandedOnStart=localStorage.getItem(railKey)==='1'; }catch{}
  showSidebarLabels(expandedOnStart);
  railToggle.onclick=()=>{
    const expanded=!shell.classList.contains('rail-open');
    showSidebarLabels(expanded);
    try { localStorage.setItem(railKey,expanded?'1':'0'); }catch{}
  };
  $('.side-card').insertAdjacentHTML('beforeend','<span class="rail-history">История</span>');
  $('.side-logo').onclick = () => switchView('home');
  $('.side-card').setAttribute('role','button');
  $('.side-card').tabIndex = 0;
  $('.side-card').onkeydown = e => { if (e.key === 'Enter') switchView('history'); };

  // Store references to the selected catalog entry, not snapshots of the playing queue.
  let routes = [], cursor = -1;
  const routeKeys = ['catalogItem','catalogTracks','artistPage','catalogListName'];

  goBack.onclick = () => travel(-1);
  goForward.onclick = () => travel(1);
  window.addEventListener('mouseup', e => {
    if ((e.button === 3 || e.button === 4) && !state.fullscreenOpen && !$('#overlay-host').children.length) travel(e.button === 3 ? -1 : 1);
  });

  let account;

  hooks.markShortcut = markShortcut;
  let warmTimer, lastShortcuts;
  $('#shortcuts').addEventListener('pointerover',e=>{
    const button=e.target.closest('[data-shortcut]');
    clearTimeout(warmTimer);
    if (button) warmTimer=setTimeout(()=>{
      if (button.matches(':hover')) hooks.warmPlaylist(button.dataset.shortcut);
    },180);
  });
  $('#shortcuts').addEventListener('pointerleave',()=>clearTimeout(warmTimer));

  $('#shortcuts').onclick = e => {
    const btn = e.target.closest('[data-shortcut]');
    if (btn) hooks.openPlaylist(btn.dataset.shortcut);
  };

  // Daily ordering is deterministic for a given date, account and track set.

  let mixes = [];
  // Prefer mood cues in the track metadata, then use style and artist.
  const moods = [
    ['Тихий час', /lo[\s-]?fi|ambient|chill|relax|sleep|спокой|медитац|колыбельн|акустик|acoustic|piano|classical|instrumental/],
    ['Меланхолия', /sad|heartbreak|lonely|груст|разлук|тоск[аи]|сл[её]зы|одинок|печал|emo\b|slowed/],
    ['На танцпол', /dance|disco|house|techno|trance|edm|club|party|танц|вечерин|drum.?and.?bass|electronic/],
    ['На максимуме', /metal|hardcore|punk|rock|phonk|drift|workout|драйв|рок\b|спорт|speed up|sped up/],
    ['После полуночи', /night|ноч[ьи]|midnight|jazz|blues|soul|r.?n.?b|r&b|downtempo|dark/],
    ['Влюблённость', /love|romantic|любов|люблю|влюбл|поцелу/],
    ['В ритме улиц', /^(?:rus)?rap$|\brap\b|hip.?hop|drill|trap|рэп|хип.?хоп/],
    ['Лёгкое утро', /morning|утро|солнц|лето|summer|happy|indie|pop|reggae|folk|latin/]
  ];

  let discovery;
  // At most six similarity lookups per 12-hour cycle, independent of the radio queue.

  const mixPeriod=12*60*60*1000;
  let mixTimer, mixCycle, vibeRequest=0;

  document.addEventListener('visibilitychange',()=>{if(!document.hidden && state.booted)checkCycle()});
  window.addEventListener('focus',()=>{if(state.booted)checkCycle()});

  const vibes=[
    ['Спокойный вечер','Инди, дрим-поп и чилл',/chill|dream.?pop|indie|acoustic|downtempo|soft|calm|relax|lo.?fi|инди|спокой|акустик|романт/],
    ['В движении','Дэнс и электроника',/dance|electro|edm|house|phonk|techno|drum.?n|dubstep|trance|workout|энерги|танц|электро/],
    ['Для концентрации','Эмбиент и инструментал',/ambient|instrumental|piano|lo.?fi|focus|classical|soundtrack|neoclass|эмбиент|инструментал|фортепиано|без слов/],
    ['Новые имена','Незнакомые исполнители',null]
  ];

  view.addEventListener('click',e=>{
    const button=e.target.closest('[data-vibe]');
    if(button&&!button.hasAttribute('aria-busy'))openVibe(button).catch(()=>toast('Не удалось собрать подборку',true));
  });

  const colors = ['#136582','#998025','#505584','#615565','#2c3777','#996043'];

  // Match position and slope at the seam so each ribbon can drift continuously.

  const bannerArtwork=bannerRibbon(false)+bannerRibbon(true);

  const popup = document.createElement('div');
  popup.className = 'desk-menu';
  popup.setAttribute('popover','auto');
  document.body.append(popup);

  hooks.startPersonalWave=async()=>{
    if (state.loadingHome) return;
    const heard=new Set(played.flat());
    for (const track of state.history) {
      heard.add(identity(track));
      heard.add(recording(track));
    }
    // Returning from an album or a playlist must not restart the old wave.
    const remaining=state.myWave.filter(t=>!heard.has(identity(t)) && !heard.has(recording(t)) &&
      t.available!==false && !app.isDisliked(t) && !(state.settings.hideAiMusic && hooks.isAi(t)));
    if (remaining.length) state.myWave=remaining;
    else {
      const session=account, previous=state.current;
      if (state.waveSeed) {
        const seed=state.waveSeed;
        return app.startSeedWave(seed.type,seed.id,seed);
      }
      await app.loadHome();
      if (account!==session || previous!==state.current || state.loadingHome) return;
    }
    if (!state.myWave.length) return toast(state.guest&&state.publicUnavailable?'Audius недоступен. Проверьте сеть или добавьте музыку в папку загрузок.':'Новых треков пока нет. Измените настройки волны.');
    if (state.view==='home') desktopHome();
    playTrack(state.myWave[0],state.myWave,{force:true,keepOrder:true});
  };

  view.addEventListener('click', e => {
    const btn = e.target.closest('[data-mix],[data-desk]');
    if (!btn) return;
    if (btn.dataset.mix != null) {
      state.openMix = mixes[Number(btn.dataset.mix)];
      switchView('mix');
    }
    else if (btn.dataset.desk === 'mix-play') {
      const tracks = state.openMix.tracks;
      playTrack(tracks[0],tracks,{force:true,keepOrder:true});
    } else if (btn.dataset.desk === 'play') playWave();
    else if (btn.dataset.desk === 'history') switchView('history');
    else if (btn.dataset.desk === 'tune') radioDialog();
  });

  Object.assign(hooks,{desktopHome, desktopRoute, desktopAccount, desktopPlayback, refreshMixes, refreshShortcuts, showMix, openMusicLink});

  hooks.readLrc = text => {
    const rows = [];
    for (const raw of text.split(/\r?\n/)) {
      const marks = [...raw.matchAll(/\[(\d{1,3}):(\d{2}(?:[.:]\d{1,3})?)\]/g)];
      const line = raw.replace(/\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]/g,'').trim();
      if (!line) continue;
      for (const mark of marks) {
        rows.push({time:Number(mark[1])*60 + Number(mark[2].replace(':','.')), text:line});
      }
    }
    return rows.sort((a,b)=>a.time-b.time);
  };

  hooks.confirmStatsReset = submit => {
    const node=dialog('Сбросить статистику?',
      '<p id="reset-description">Все данные о прослушиваниях за всё время на этом устройстве будут удалены. История и любимые треки сохранятся.</p>'+
      '<footer><button class="button" autofocus>Отмена</button><button class="primary-button">Сбросить</button></footer>');
    node.classList.add('stats-confirm');
    node.setAttribute('aria-labelledby','reset-heading');
    node.querySelector('h2').id='reset-heading';
    node.setAttribute('aria-describedby','reset-description');
    node.querySelector('footer button').onclick=()=>node.close();
    node.querySelector('.primary-button').onclick=()=>{node.close();submit()};
  };
  hooks.askName = (title, value, submit) => {
    const node = dialog(title, '<form><input class="text-input" maxlength="100" required placeholder="Название" value="'+attr(value)+'"><button class="wave-play">Сохранить</button></form>');
    const input = node.querySelector('input');
    input.select();
    node.querySelector('form').onsubmit = event => {
      event.preventDefault();
      if (!input.value.trim()) return;
      node.close();
      submit(input.value.trim());
    };
  };

  // Per-account presentation stays local. The remote profile is never changed.
  const profileKey = () => 'ByAzen:profile:'+(state.user?.uid || 'guest');

  let lastPhotoKey, syncInFlight;
  const avatarCacheKey = ()=>'ByAzen:photo:' + state.user?.uid;

  hooks.refreshProfile=()=>syncPhoto(true);
  hooks.localProfile=profile;
  hooks.selectAvatar=()=>{
    const prefs=profile();
    if(!prefs.avatar)return;
    prefs.photoSource=prefs.photoSource==='local'?'yandex':'local';
    localStorage.setItem(profileKey(),JSON.stringify(prefs));
    hooks.openAccountModal();
  };
  hooks.paintProfile = () => {
    const prefs=profile();
    const card=$('.account-card-modal');
    paintAvatar();
    syncPhoto();
    if (!card || card.nextElementSibling?.classList.contains('edit-local-profile')) return;
    if (prefs.name) card.querySelector('.account-name').firstChild.textContent = prefs.name;

    if (prefs.banner) {
      card.style.backgroundImage = 'url("'+prefs.banner+'")';
      card.classList.add('has-banner');
    }
    if (prefs.bio) {
      const bio = document.createElement('p');
      bio.textContent = prefs.bio;
      card.querySelector('.account-login').after(bio);
    }
    const edit = document.createElement('button');
    edit.className = 'small-button edit-local-profile';
    edit.textContent = 'Оформить профиль';
    edit.onclick = editProfile;
    card.after(edit);
  };

  // Match playlist exports by artist and title and show the result before saving.

  hooks.importRows = text => {
    const lines = text.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    if (!lines.length) return [];
    if (lines[0].startsWith('#EXTM3U')) return lines.filter(x=>x.startsWith('#EXTINF:')).map(x=>x.slice(x.indexOf(',')+1));
    const sep = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
    const headers = csvRow(lines[0],sep).map(x=>x.toLowerCase());
    const title = headers.findIndex(x=>['track name','track title','title','название','трек'].includes(x));
    const artist = headers.findIndex(x=>['artist name(s)','artist name','artists','artist','исполнитель','артист'].includes(x));
    if (title < 0) return lines.filter(x=>!x.startsWith('#'));
    return lines.slice(1).map(row=>{
      const fields = csvRow(row,sep);
      return [fields[artist],fields[title]].filter(Boolean).join(' ');
    }).filter(Boolean);
  };
  hooks.importPlaylist = () => {
    const ctx = account;
    const node = dialog('Импорт плейлиста',
      '<p>Выберите экспорт CSV, M3U или TXT со строками «Исполнитель — Трек». Поиск по названиям выполнит Яндекс Музыка.</p>'+
      '<input type="file" accept=".csv,.m3u,.m3u8,.txt"><input class="text-input" placeholder="Название плейлиста" maxlength="100">'+
      '<output role="status"></output><section></section><button class="wave-play" disabled>Сохранить в коллекции</button>');
    const file = node.querySelector('[type=file]'), title = node.querySelector('.text-input');
    const status = node.querySelector('output'), results = node.querySelector('section'), save = node.querySelector('.wave-play');
    const matched = new Map();
    let created;
    file.onchange = async () => {
      const input = file.files[0];
      if (!input) return;
      file.disabled = save.disabled = true;
      results.replaceChildren();
      matched.clear();
      title.value = input.name.replace(/\.[^.]+$/,'').slice(0,100);
      try {
        if (input.size > 2*1024*1024) throw Error('Размер файла превышает 2 МБ');
        const queries = [...new Set(hooks.importRows(await input.text()))];
        if (!queries.length) throw Error('Нет названий треков');
        for (const [i,query] of queries.entries()) {
          if (!node.open || ctx !== account) return;
          status.textContent = 'Поиск '+(i+1)+' из '+queries.length;
          const response = await api.search(query);
          const track = response.ok && response.tracks?.[0];
          if (track && !matched.has(track.id)) {
            const row = document.createElement('label');
            const check = document.createElement('input');
            check.type = 'checkbox'; check.checked = true;
            row.append(check,document.createTextNode(track.artist+' — '+track.title));
            row.title = query;
            results.append(row);
            matched.set(track.id,check);
          }
          await new Promise(done=>setTimeout(done,150));
        }
        status.textContent = 'Найдено '+matched.size+' из '+queries.length+'. Проверьте совпадения перед сохранением.';
        save.disabled = !matched.size;
      } catch(error) { status.textContent = error.message; }
      finally { file.disabled = false; }
    };
    save.onclick = async () => {
      const ids = [...matched].filter(([,box])=>box.checked).map(([id])=>id);
      if (!ids.length || !title.value.trim()) { status.textContent = 'Укажите название и выберите треки'; return; }
      if (ctx !== account) return node.close();
      save.disabled = file.disabled = true;
      try {
        if (!created) {
          const result = await api.createPlaylist({title:title.value.trim(),visibility:'private'});
          if (!result.ok || !result.value?.kind) throw Error(result.error || 'Не удалось создать плейлист');
          created = result.value.kind;
          title.disabled = true;
        }
        if (ctx !== account) return node.close();
        const result = await api.playlistTracks({kind:created,trackIds:ids.reverse(),action:'add'});
        if (!result.ok) throw Error(result.error || 'Ошибка добавления треков');
        node.close();
        switchView('library');
        toast('Плейлист сохранён');
      } catch(error) {
        status.textContent = (created ? 'Плейлист создан. ' : '') + error.message;
        save.disabled = false; file.disabled = !!created;
      }
    };
  };

  // Personal preferences are scoped to the currently signed-in account.
  const keyFor = name => 'ByAzen:' + name + ':' + (state.authed ? state.user?.uid || state.user?.login : 'guest');

  const same = (a,b) => !!a && !!b && String(a.id) === String(b.id);
  const identity = track => String(track.id).split(':')[0];
  const artistOf = track => String(track.artistId || track.artist || '').toLocaleLowerCase().split(',')[0];
  const trackName = track => artistOf(track) + '/' + String(track.title || '').trim().toLocaleLowerCase();
  let initialWave, radio, pins, queries, collectionView, likeSort, rawWave = [];
  let libraryFilter = '', librarySort = 'default', resultTab = 'all';

  const genreKey = genre => String(genre || '').trim().toLowerCase();
  const recording = t => String(t.artist || t.artistId || '').split(',')[0].trim().toLowerCase()
    + '/' + String(t.title || '').toLowerCase().replace(/\s*(?:\(|\[|- )?(?:remaster(?:ed)?|radio edit|explicit|clean version)\b.*$/i,'').replace(/\s+/g,' ').trim();
  const matchesGenre = (t, prefs) => !prefs.genre || genreKey(t.genre) === genreKey(prefs.genre);
  const recentKey = t => [identity(t), recording(t)];
  let played = [], offered = [];
  hooks.winter?.init({hash, artistOf, recentKey, read, save, keyFor, source:()=>rawWave, heard:()=>played});

  // Keep unused recommendations for subsequent pages and short network outages.

  // Keep the station's order for ties. Recent votes weigh more, even on a cold start.

  hooks.reorderGuestWave=()=>{
    if(!state.guest||!state.waveQueue||state.waveSeed||state.settings.shuffle)return;
    const start=state.queueIndex+1;
    const tail=guestRank(state.queue.slice(start),state.likes,state.library.dislikes);
    state.queue.splice(start,tail.length,...tail);
    state.queueSource=state.queue.slice();
  };
  let guestPage=0;

  hooks.requestWaveBatch=requestWaveBatch;

  const genreLabels={
    rusrap:'Русский рэп',rap:'Рэп',ruspop:'Русская поп-музыка',pop:'Поп-музыка',electronics:'Электроника',
    alternative:'Альтернатива','local-indie':'Русское инди',phonkgenre:'Фонк',dance:'Танцевальная',
    rusrock:'Русский рок',punk:'Панк',indie:'Инди',foreignrap:'Зарубежный рэп',rnb:'Ритм-н-блюз',
    caucasian:'Кавказская музыка',hyperpopgenre:'Гиперпоп',rock:'Рок',metal:'Метал',jazz:'Джаз',blues:'Блюз',
    folk:'Фолк',classical:'Классика',ambient:'Эмбиент',soundtrack:'Саундтреки',house:'Хаус',techno:'Техно',
    reggae:'Регги',soul:'Соул',hiphop:'Хип-хоп',phonk:'Фонк',instrumental:'Инструментальная',estrada:'Эстрада',
    chanson:'Шансон',ruschanson:'Русский шансон',foreignpop:'Зарубежная поп-музыка',foreignrock:'Зарубежный рок',
    country:'Кантри',trance:'Транс',dubstep:'Дабстеп',hardrock:'Хард-рок',newage:'Нью-эйдж',world:'Музыка мира'
  };

  $('#shortcuts').addEventListener('contextmenu', e=>{
    const target=e.target.closest('[data-shortcut]');
    if (!target) return;
    e.preventDefault();
    const id=target.dataset.shortcut;
    menu(target,[[pins.includes(id)?'Открепить':'Закрепить наверху',()=>flipPin(id)],['Открыть плейлист',()=>hooks.openPlaylist(id)]]);
  });

  const orderLabels = {default:'По умолчанию',title:'По названию',artist:'По исполнителю',long:'Сначала длинные',short:'Сначала короткие'};
  const collator = new Intl.Collator('ru',{sensitivity:'base',numeric:true});

  let filterTimer;
  view.addEventListener('input',e=>{
    if (e.target.id!=='library-filter') return;
    clearTimeout(filterTimer);
    const input=e.target;
    filterTimer=setTimeout(()=>{
      if (!input.isConnected || state.view!=='library') return;
      const position=input.selectionStart;
      libraryFilter=input.value;
      const focus = document.activeElement===input;
      renderCurrentView();
      if (focus && $('#library-filter')) {
        $('#library-filter').focus({preventScroll:true});
        $('#library-filter').setSelectionRange(position,position);
      }
    },120);
  });

  view.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if (!button) return;
    const data=button.dataset;
    if (data.pin) flipPin(data.pin);
    if (button.matches('.layout-options [data-layout]')) {
      collectionView=data.layout;
      save('collectionView',collectionView);
      renderCurrentView();
    }
    if (data.sort) {
      const likes=data.sort==='likes', tracks=likes || ['tracks','dislikes'].includes(state.libraryTab);
      menu(button,Object.entries(orderLabels).filter(([id])=>tracks || id==='default'||id==='title'||(id==='artist'&&state.libraryTab==='albums')).map(([id,label])=>[label,()=>{
        if (likes) { likeSort=id;save('likesSort',id); }
        else librarySort=id;
        renderCurrentView();
      }]));
    }
    if (data.result) { resultTab=data.result;renderCurrentView();view.scrollTop=0; }
    if (data.queryIndex!=null) {
      search.value=queries[Number(data.queryIndex)];
      search.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    }
    if (data.clearSearch!=null || data.removeQuery!=null) {
      queries=data.clearSearch!=null?[]:queries.filter((_,i)=>i!==Number(data.removeQuery));
      save('queries',queries);
      renderCurrentView();
    }
  });
  Object.assign(hooks,{
    searchPage, rememberQuery, resetResults:()=>{resultTab='all';},
    sortLikes:list=>ordered(list,likeSort), sortButton, filterLibrary, libraryTools, pinButton,
    libraryLayout:()=>collectionView, clearFilter:()=>{libraryFilter='';librarySort='default';},
    recordPlay, prepareWave, refreshRecent
  });

  const trackForms = new Intl.PluralRules('ru');
  hooks.countTracks = value => {
    const n=Number(value)||0;
    return n.toLocaleString('ru-RU')+' '+({one:'трек',few:'трека'}[trackForms.select(n)]||'треков');
  };
  hooks.compactPlaylistActions = () => {
    if (libraryFilter.trim() && !view.querySelector('.library-list .library-item,.track-row,.artist-tile')) {
      const blank=view.querySelector('.empty-state,.artist-cards-grid');
      const message=document.createElement('p');
      message.className='no-matches';
      message.textContent='Совпадений нет. Попробуйте другой запрос.';
      if (blank) blank.replaceWith(message);
      else view.querySelector('.catalog-tools')?.after(message);
    }
    for (const btn of view.querySelectorAll('.library-title-button')) btn.title=btn.textContent;
    for (const group of view.querySelectorAll('.collection-page .library-item .library-actions')) {
      const controls=[...group.querySelectorAll('button:not([data-extra-action="playlist-play"],.collection-like)')];
      if (!controls.length || group.querySelector('[data-options]')) continue;
      const more=document.createElement('button');
      more.type='button';
      more.className='route';
      more.dataset.options='';
      more.title='Действия с плейлистом';
      more.setAttribute('aria-label',more.title);
      more.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
      more.onclick=()=>menu(more,controls.map(el=>[el.textContent.trim(),()=>el.click()]));
      controls.forEach(el=>el.hidden=true);
      group.append(more);
    }
  };
  hooks.refineWave = () => {
    if (state.waveQueue || !state.likes.length || state.myWave!==initialWave) return;
    state.myWave=waveBatch(rawWave);
    rememberWave(state.myWave);
    if (state.view==='home' && !rawWave.length && state.myWave.length) {desktopHome();return;}
  };
  view.addEventListener('click',event=>{
    if (!event.target.closest('[data-more-catalog]')) return;
    state.catalogVisible=(state.catalogVisible || 300)+300;
    renderCurrentView();
  });

  const drawer = document.createElement('aside');
  drawer.id = 'queue-drawer';
  drawer.inert = true;
  drawer.setAttribute('aria-label','Очередь воспроизведения');
  shell.append(drawer);
  $('#desk-queue').setAttribute('aria-controls',drawer.id);
  $('#desk-queue').setAttribute('aria-expanded','false');
  hooks.toggleQueue=showQueue;
  let pageSize = 60, moving = -1;

  drawer.onclick = event => {
    const btn=event.target.closest('button');
    if (!btn) return;
    const index=Number(btn.closest('[data-position]')?.dataset.position);

    if (btn.hasAttribute('data-extend')) {pageSize+=60;refreshDrawer();}
    if (!state.queue[index]) return;
    if (btn.hasAttribute('data-up')) moveQueued(index,state.queueIndex+1);
    if (btn.hasAttribute('data-jump')) playTrack(state.queue[index],state.queue,{keepOrder:true});
    if (btn.hasAttribute('data-remove')) app.onAction('queue-remove',{dataset:{trackId:state.queue[index].id,queueIndex:index}});
  };
  drawer.ondragstart = e=>{
    moving=Number(e.target.closest('[data-position]')?.dataset.position);
    if (!(moving>state.queueIndex)) return e.preventDefault();
    e.dataTransfer.effectAllowed='move';
  };
  drawer.ondragover = e=>{
    const row=e.target.closest('[data-position]');
    if (moving<=state.queueIndex || !row || Number(row.dataset.position)<=state.queueIndex) return;
    e.preventDefault();
    for (const el of drawer.querySelectorAll('.drop-here')) el.classList.remove('drop-here');
    row.classList.add('drop-here');
  };
  drawer.ondrop = e=>{
    e.preventDefault();
    const row=e.target.closest('[data-position]');
    if (row) moveQueued(moving,Number(row.dataset.position));
    moving=-1;
  };
  drawer.ondragend = ()=>{moving=-1; drawer.querySelector('.drop-here')?.classList.remove('drop-here');};
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && !drawer.inert && !state.fullscreenOpen && !document.querySelector(':popover-open,dialog[open],#overlay-host .modal')) closeDrawer();
  });
  const volume=$('#volume');
  let previousVolume=70;

  for(const area of $$('.volume-wrap,.fs-volume')) {
    const speaker=area.querySelector('svg');
    const btn=document.createElement('button');
    btn.className='mute-control';
    btn.title='Включить или выключить звук';
    btn.setAttribute('aria-label',btn.title);
    speaker.before(btn);
    btn.append(speaker);
    btn.onclick=mute;
    if(area.contains(volume))window.byazenModules.mountVolumePanel(area,btn,volume);
    area.addEventListener('wheel',event=>{
      event.preventDefault();
      adjustVolume(Number(volume.value)-Math.sign(event.deltaY)*(event.shiftKey?1:4));
    },{passive:false});
  }

  const speedButton = document.createElement('button');
  speedButton.title='Скорость воспроизведения';
  speedButton.id='quick-speed';
  $('#desk-queue').before(speedButton);

  speedButton.onclick = ()=> menu(speedButton,[.5,.75,1,1.15,1.25,1.5,1.75,2,2.5,3].map(rate=>[
    (rate===Number(state.settings.speed)?'✓  ':'')+rate+'×',()=>{
      state.settings.speed=rate;
      app.applyAudioSettings();
      app.scheduleSettingsSave();
      if (state.view==='settings') renderCurrentView();
    }
  ]));
  const tooltip=document.createElement('output');
  tooltip.className='timeline-hint';
  tooltip.hidden=true;
  document.body.append(tooltip);
  for(const input of [$('#progress'),$('#fs-progress')]) {
    input.onpointermove = event=>{
      if (!state.current) return;
      const rect=input.getBoundingClientRect();
      const f=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
      const ms=Number.isFinite(app.audio.duration)?app.audio.duration*1000:state.current.duration;
      tooltip.textContent=formatTime(ms*f);
      tooltip.hidden=false;
      tooltip.style.left=event.clientX+'px';
      tooltip.style.top=rect.top-32+'px';
    };
    input.onpointerleave=input.onpointercancel=input.onblur=()=>{tooltip.hidden=true;};
  }

  view.addEventListener('contextmenu',event=>{
    const row=event.target.closest('.track-row');
    const track=row && rowTrack(row);
    if (!track) return;
    event.preventDefault();
    const {clientX:left,clientY:top}=event;
    trackMenu({getBoundingClientRect:()=>({left,top,bottom:top})},track);
  });
  view.addEventListener('click',event=>{
    const row=event.target.closest('.track-row');
    if (!row || event.target.closest('button,input,a,select,[data-extra-action]')) return;
    const t=rowTrack(row);
    if (event.target.closest('.row-album') && t?.albumId) hooks.openAlbum(t.albumId);
    else row.querySelector('.row-play')?.click();
  });
  $('#player-title').onclick=()=>state.current?.albumId?hooks.openAlbum(state.current.albumId):hooks.openFullscreen(true);
  $('#player-artist').onclick=()=>{if (state.current?.artistId) hooks.openArtist(state.current.artistId);};
  $('#player').addEventListener('contextmenu',e=>{
    if (!state.current || !e.target.closest('.player-track')) return;
    e.preventDefault();
    trackMenu($('.player-track'),state.current);
  });
  Object.assign(hooks,{refreshDrawer,volumeState,speedState});

  const keys=window.byazenHotkeys;
  let bindings=keys.normalize(), unavailable=[], editor=null;

  hooks.hotkeySummary=()=>{
    if(unavailable.length) return 'Windows не удалось назначить сочетаний: '+unavailable.length+'. Откройте настройки клавиш.';
    const count=scope=>Object.values(bindings[scope]).filter(Boolean).length;
    return 'В приложении · '+count('local')+'　 В фоновом режиме · '+count('global');
  };
  hooks.loadHotkeys=()=>{
    bindings=keys.normalize(state.settings.hotkeys);
    refreshKeyHints();
    api.hotkeyStatus().then(result=>{
      if(!Array.isArray(result) || !result.length) return;
      unavailable=result;
      refreshKeyHints();
      toast('Часть горячих клавиш занята. Проверьте раздел «Горячие клавиши».',true);
    }).catch(()=>{});
  };

  const commands={
    play:()=>app.togglePlayPause(), prev:()=>app.playNext(-1), next:()=>app.playNext(1),
    backward:()=>seekBy(-10), forward:()=>seekBy(10),
    volumeDown:()=>adjustVolume(Number(volume.value)-5), volumeUp:()=>adjustVolume(Number(volume.value)+5),
    mute, shuffle:()=>app.toggleShuffleMode(), repeat:()=>app.cycleRepeatMode(),
    like:()=>$('.action-like').click(), dislike:()=>$('#dislike-button').click(),
    wave:()=>app.onAction('play-my-wave'),
    search:()=>inView(()=>{switchView('search');search.focus();search.select();}),
    settings:()=>inView(()=>switchView('settings')),
    lyrics:()=>state.fullscreenOpen?$('#fs-text').click():hooks.openFullscreen(true,true),
    fullscreen:()=>hooks.openFullscreen(!state.fullscreenOpen),
    queue:()=>inView(showQueue),
    pageBack:()=>inView(()=>travel(-1)), pageForward:()=>inView(()=>travel(1))
  };

  document.addEventListener('keydown',localKey);
  if(api.onHotkey) api.onHotkey(payload=>{
    const action=payload?.action;
    if(!Object.hasOwn(commands,action)) return;
    if(editor?.node.open){
      if(editor.recording && payload.combo) editor.assign(payload.combo);
      return;
    }
    if(!document.hasFocus()||document.hidden)state.hooks.keySound?.();
    commands[action]();
  });
  view.addEventListener('click',event=>{
    if(event.target.closest('[data-keys-open]')) openKeys();
  });

})();

window.__byazenApp.boot();
