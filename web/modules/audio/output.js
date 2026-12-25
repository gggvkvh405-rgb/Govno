'use strict';

window.byazenModules.createAudioOutput = function createAudioOutput(mw) {
  async function routeOutput(id){
    const graph=mw.applyAudioGraph(),ctx=graph?.context;
    if(!ctx){if(id)throw Error('audio graph');return}
    const old=graph.output;
    if((old?.id||'')===id)return;
    const token=++mw.generation;
    let node;
    if(id){
      if(!graph.workletReady){
        await ctx.audioWorklet.addModule('output-worklet.js');
        graph.workletReady=true;
      }
      node=new AudioWorkletNode(ctx,'windows-output',{channelCount:2,channelCountMode:'explicit',processorOptions:{generation:token}});
    }
    const result=await mw.api.selectOutput({id,generation:token,rate:ctx.sampleRate});
    if(!result?.ok)throw Error('output');
    if(old){
      graph.analyser.disconnect(old.node);
      old.node.disconnect();
      old.node.port.close();
      graph.output=null;
    }else graph.analyser.disconnect(ctx.destination);
    if(!id){graph.analyser.connect(ctx.destination);return}
    const fallback=()=>{
      if(graph.output?.node!==node)return;
      node.port.onmessage=null;
      mw.outputQueue=mw.outputQueue.then(async()=>{
        if(graph.output?.node!==node)return;
        await routeOutput('');
        mw.toast('Устройство отключено. Звук переключён на системный выход.');
        const select=mw.$('#sound-output');
        if(select){select.value='';mw.syncThemedSelect(select)}
      }).catch(()=>{});
    };
    node.onprocessorerror=fallback;
    node.port.onmessage=async({data})=>{
      const ok=await mw.api.outputPacket(data).catch(()=>false);
      if(!ok)fallback();
      else node.port.postMessage(true);
    };
    graph.output={node,id};
    graph.analyser.connect(node);
    node.connect(ctx.destination);
  }

  function refreshOutputs(choice){
    mw.outputQueue=mw.outputQueue.then(async()=>{
      const outputs=await mw.api.listOutputs();
      if(!Array.isArray(outputs))throw Error('devices');
      const preferred=choice?.deviceId ?? mw.state.settings.audioOutputId ?? '';
      const savedLabel=mw.state.settings.audioOutputLabel;
      let target=outputs.find(d=>d.deviceId===preferred);
      if(!target && preferred && !choice && savedLabel){
        const matches=outputs.filter(d=>d.label===savedLabel);
        if(matches.length===1)target=matches[0];
      }
      let wanted=target?.deviceId || '';
      let failed=false;
      try{await routeOutput(wanted)}
      catch{
        failed=true;
        await routeOutput('');
        wanted='';
        mw.toast('Устройство недоступно. Используется системный выход.',true);
      }
      if(!failed && (choice && (!preferred||wanted) || wanted && wanted!==preferred)){
        mw.state.settings.audioOutputId=wanted;
        mw.state.settings.audioOutputLabel=target?.label||'';
        mw.scheduleSettingsSave();
      }
      const select=mw.$('#sound-output');
      if(!select)return;
      if(mw.openSelectTrigger===select.__themedTrigger)mw.closeSelectMenu();
      select.replaceChildren(new Option('Системное по умолчанию',''),
        ...outputs.map((d,i)=>new Option(d.label||'Устройство '+(i+1),d.deviceId)));
      select.add(new Option('Микшер Windows…','@mixer'));
      select.value=wanted;
      mw.syncThemedSelect(select);
      select.closest('.setting-row').querySelector('.setting-hint').textContent=
        preferred && !wanted ? 'Выбранный выход недоступен. Пока играет системный.' :
        outputs.length?'Для музыки в ByAzen':'Откройте список для выбора устройства';
    }).catch(()=>{
      const select=mw.$('#sound-output');
      if(select){
        if(!select.querySelector('option[value="@mixer"]'))select.add(new Option('Микшер Windows…','@mixer'));
        mw.syncThemedSelect(select);
      }
      mw.toast('Не удалось получить доступ к устройствам вывода',true);
    });
    return mw.outputQueue;
  }

  async function chooseOutput(select){
    const id=select.value;
    if(id!=='@mixer')return refreshOutputs({deviceId:id});
    select.value=mw.state.settings.audioOutputId||'';
    if(select.selectedIndex<0)select.value='';
    mw.syncThemedSelect(select);
    if(id==='@mixer'){
      const result=await mw.api.openMixer();
      if(!result?.ok)mw.toast('Не удалось открыть микшер Windows',true);
      return;
    }
  }

  return { refreshOutputs, chooseOutput };
};
