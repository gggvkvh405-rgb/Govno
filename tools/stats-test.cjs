const vm=require('node:vm'),assert=require('node:assert/strict');
const storage=new Map();
let now=0;
const audio={paused:false,playbackRate:1,currentTime:0};
const state={hooks:{}};
const ctx=vm.createContext({audio,state,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>now}});
Object.assign(ctx,{statsKey:()=> 'byazen:stats',statsSample:null,countedDay:'',uncountedSeconds:0});
Object.assign(ctx,require('./module-test.cjs')('api/statistics',ctx));
function start(id,duration=180000){
 ctx.newStatsPlay();audio.currentTime=0;state.current={id,duration};ctx.beginStats();
}
function play(seconds){now+=seconds*1000;audio.currentTime+=seconds*audio.playbackRate;ctx.recordStats()}
const day=()=>ctx.readStats()[ctx.statsDate()];
for(let i=0;i<20;i++){start(i);play(2)}
assert.equal(day(),undefined);
start(50);play(15);ctx.stopStats();now+=100000;audio.currentTime=110;ctx.beginStats();play(14);
assert.equal(day(),undefined);play(1);assert.equal(day().seconds,30);assert.equal(day().tracks,1);
play(3);assert.equal(day().tracks,1);
start(51,20000);play(10);assert.equal(day().tracks,2);assert.equal(day().seconds,43);
start(53);audio.playbackRate=2;play(16);ctx.stopStats();assert.equal(day().tracks,2);
console.log('stats OK: 20 skips, pause, seek, threshold, short tracks and 2x speed');
