const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('web/modules/visualizer3d/contour.js','utf8');
let devices=[],saves=0;
const ctx={sinkId:'',sampleRate:48000,destination:{},audioWorklet:{async addModule(path){assert(fs.existsSync('web/'+path))}}};
const state={settings:{}};
const graph={context:ctx,analyser:{connect(){},disconnect(){}}};
const test=vm.createContext({
  state,outputQueue:Promise.resolve(),generation:0,
  AudioWorkletNode: class {port={close(){}};connect(){} disconnect(){}},
  api:{listOutputs:async()=>devices,selectOutput:async({id})=>{
    if(id==='bad')return {ok:false};
    ctx.sinkId=id;
    return {ok:true};
  }},
  applyAudioGraph:()=>graph,$:()=>null,scheduleSettingsSave(){saves++},toast(){}
});
Object.assign(test,require('./module-test.cjs')('audio/output',test));
const device=id=>({kind:'audiooutput',deviceId:id,label:'Headphones'});
(async()=>{
 devices=[device('a')];await test.refreshOutputs(devices[0]);
 assert.equal(ctx.sinkId,'a');assert.equal(state.settings.audioOutputLabel,'Headphones');
 devices=[];await test.refreshOutputs();assert.equal(ctx.sinkId,'');assert.equal(state.settings.audioOutputId,'a');
 devices=[device('b')];await test.refreshOutputs();assert.equal(ctx.sinkId,'b');
 devices.push(device('bad'));await test.refreshOutputs(device('bad'));assert.equal(ctx.sinkId,'');assert.equal(state.settings.audioOutputId,'b');
 await test.refreshOutputs({deviceId:''});assert.equal(state.settings.audioOutputId,'');
 assert.equal(saves,3);
 console.log('output selection, unplug, reconnect, failure and reset OK');
 const code=src.slice(src.indexOf('    const direction=rotation;'),src.indexOf('      const j=Math.floor(band);'));
 const band=new Function('rotation','x','y','ringDrift','const outline={points:[{x,y,radius:1}]};'+code+'return band;}');
 for(const drift of [0,1,3,5])for(const a of [0,.45,1.5,Math.PI]){
   for(const base of [0,Math.PI/2,Math.PI]){
     const value=band(a,Math.sin(base+a),Math.cos(base+a),drift);
     assert(Math.abs(value-base*95/Math.PI)<.001);
   }
 }
 console.log('bass, midrange and treble positions stable');
})();
