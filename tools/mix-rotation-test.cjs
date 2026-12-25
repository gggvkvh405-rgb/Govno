const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const period = 12 * 3600000;
let now = 1700000000000;
const window = {byazenModules:{}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../web/modules/api/mixes.js','utf8'),{
  window, Date:{now:()=>now}, setTimeout(){}, clearTimeout(){}
});
const genres = ['phonk','trap','indie','alternative','techno','hyperpop','ambient','funk'];
const tracks = type => genres.flatMap(genre=>Array.from({length:35},(_,i)=>({
  id:type+genre+i, artist:genre+i, genre
})));
const store = new Map();
const state = {likes:tracks('liked'),myWave:tracks('new'),guest:true,history:[],settings:{},favorites:[]};
const mw = {
  mixPeriod:period,state,played:[],moods:[],rawWave:[],colors:[],keyFor:k=>k,
  read:k=>store.get(k),save:(k,v)=>store.set(k,v),
  identity:t=>t.id,recording:t=>t.id,recentKey:t=>[t.id],artistOf:t=>t.artist,genreKey:s=>s,
  hooks:{trackPolicy:t=>t},app:{isDisliked:()=>false},api:{getSimilarTracks:async()=>({ok:true,value:[]})},
  $:()=>({}),esc:s=>s,attr:s=>s,coverStyle:()=>''
};
const api = window.byazenModules.createApiMixes(mw);
async function snapshot(){
  api.checkCycle();
  await new Promise(resolve=>setImmediate(resolve));
  api.refreshMixes();
  assert.equal(mw.mixes.length,5);
  return mw.mixes.map(m=>({mood:m.mood,ids:m.tracks.map(t=>t.id)}));
}
(async()=>{
  let last=await snapshot();
  for(let i=0;i<5;i++){
    now+=period-1;
    assert.deepEqual(await snapshot(),last);
    now++;
    const next=await snapshot();
    assert(next.some(m=>!last.some(p=>p.mood===m.mood)));
    const ids=new Set(last.flatMap(m=>m.ids));
    assert(next.flatMap(m=>m.ids).every(id=>!ids.has(id)));
    last=next;
  }
  console.log('5 mix rotations OK');
})();
