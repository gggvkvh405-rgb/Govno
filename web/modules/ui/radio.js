'use strict';

window.byazenModules.createUiRadio = function createUiRadio(mw) {
  function radioDialog() {
    const styles = new Map();
    const labels=new Map();
    for (const t of mw.rawWave.concat(mw.state.likes)) {
      const key=mw.genreKey(t.genre);
      if (!key) continue;
      if (!labels.has(key)) labels.set(key,t.genre.trim());
      const name=labels.get(key);
      styles.set(name,(styles.get(name)||0)+1);
    }
    const genres = [...styles].sort((a,b)=>b[1]-a[1]).slice(0,16).map(([name])=>name);
    if (mw.radio.genre && !genres.includes(mw.radio.genre)) {
      const index=genres.findIndex(g=>mw.genreKey(g)===mw.genreKey(mw.radio.genre));
      if (index<0) genres.push(mw.radio.genre); else genres[index]=mw.radio.genre;
    }
    const choices = [['familiar','Знакомое','До 75% из любимого'],['balanced','Баланс','До 20% любимых'],['fresh','Открытия','Без любимых']];
    const node = mw.dialog('Моя волна',`<form class="radio-settings">
      <h3>Что включать чаще</h3><div class="radio-options">${choices.map(([value,name,hint])=>
        `<label><input type="radio" name="variety" value="${value}" ${value===mw.radio.variety?'checked':''}><b>${name}</b><small>${hint}</small></label>`).join('')}</div>
      ${genres.length ? `<h3>Жанр треков</h3><div class="radio-styles">${['',...genres].map(g=>
        `<label><input type="radio" name="genre" value="${mw.attr(g)}" ${g===mw.radio.genre?'checked':''}>${mw.esc(mw.genreLabels[mw.genreKey(g)] || g || 'Все жанры')}</label>`).join('')}</div>` : ''}
      <p>Пропускаем недавно прослушанные песни. Если выбрать жанр, в очередь попадут только треки этого жанра.</p>
      <div class="radio-actions"><button class="wave-config" type="button" data-more-radio>Другие действия</button>
      <button class="wave-play">${mw.icon('play')}Применить и слушать</button></div></form>`);
    const form = node.querySelector('form');
    form.onsubmit = async event => {
      event.preventDefault();
      const prefs = {variety:form.elements.variety.value,genre:form.elements.genre?.value || ''};
      const session=mw.account, revision=++mw.state.waveRevision;
      mw.state.loadingHome=true;
      const submit=form.querySelector('.wave-play');
      form.inert=true;
      submit.disabled=true;
      submit.textContent='Подбираю треки…';
      const cancel=()=>{
        if (revision===mw.state.waveRevision) {
          mw.state.waveRevision++;
          mw.state.loadingHome=false;
        }
      };
      node.addEventListener('close',cancel,{once:true});
      const tracks=await mw.requestWaveBatch(false,revision,prefs).catch(()=>[]);
      node.removeEventListener('close',cancel);
      form.inert=false;
      submit.disabled=false;
      submit.textContent='Применить и слушать';
      if (session!==mw.account || revision!==mw.state.waveRevision) return;
      mw.state.loadingHome=false;
      if (!node.open) return;
      if (!tracks.length) {
        form.querySelector('p').textContent='Новых треков для этих настроек пока нет. Попробуйте другой жанр или режим.';
        return;
      }
      mw.radio=prefs;
      mw.save('radio',mw.radio);
      node.close();
      mw.state.desktopLoaded=true;
      mw.state.waveSeed=null;
      mw.state.myWave=tracks;
      mw.state.waveAutoLoadNextAt=0;
      mw.state.waveAutoLoadFailures=0;
      if (mw.state.view==='home') mw.desktopHome();
      mw.playTrack(tracks[0],tracks,{force:true,keepOrder:true});
    };
    node.querySelector('[data-more-radio]').onclick = () => {
      node.close();
      mw.waveActions(mw.$('.wave-config[data-desk=tune]'));
    };
  }

  return { radioDialog };
};
