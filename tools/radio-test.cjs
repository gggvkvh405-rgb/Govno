const assert=require('node:assert/strict'),vm=require('node:vm');
const tracks=start=>Array.from({length:60},(_,i)=>({id:String(i+start),title:'song'+(i+start),artist:'artist'+(i%48),genre:i%2?'pop':'rap'}));
const state={likes:tracks(1),settings:{},favorites:new Set(['2:dislikes']),remoteBans:new Set(['101']),history:[],queue:[],myWave:[]};
const ctx=vm.createContext({state,genreKey:s=>String(s||'').toLowerCase(),identity:t=>t.id,recording:t=>t.title,artistOf:t=>t.artist,cycle:()=>({seed:'test'}),played:[],offered:[],matchesGenre:(t,p)=>!p.genre||p.genre===t.genre});
for(const name of ['api/favorites','audio/transport','api/actions','api/mixes','api/radio']) Object.assign(ctx, require('./module-test.cjs')(name,ctx));
ctx.app=ctx;
for(const [variety,count] of [['familiar',18],['balanced',4],['fresh',0]]){
 state.history=state.likes.slice(0,4);
 const batch=ctx.waveBatch(tracks(101).map((t,i)=>({...t,genre:'rap',artist:'artist'+(2*i%48)})),false,{variety,genre:'rap'});
 assert.equal(batch.length,24);
 assert.equal(batch.filter(t=>+t.id<100).length,count);
 assert(batch.every(t=>t.genre==='rap'&&!ctx.isDisliked(t)));
 console.log(variety,count);
}
const foreign=tracks(101).map(t=>({...t,artist:'other',mood:'soft'}));
const pref={variety:'familiar'};
assert(ctx.waveBatch(foreign,false,pref).every(t=>+t.id>=100));
state.likes.forEach(t=>t.mood='hard');
assert(ctx.waveBatch(foreign.map(t=>({...t,artist:'artist0'})),false,pref).every(t=>+t.id>=100));
state.likes.forEach(t=>t.mood='soft');
assert(ctx.waveBatch(foreign,false,pref).some(t=>+t.id<100));
console.log('related likes OK');
let paused=false;
Object.assign(ctx,{saveFavorites(){},updatePlayer(){},$:()=>null,$$:()=>[],isFavorite:()=>false,resetPrimedAudio(){},audio:{pause(){paused=true}},async playNext(d,r){const i=ctx.nextTrackIndex(d,r);if(i>=0)state.current=state.queue[state.queueIndex=i]}});
(async()=>{
state.queue=state.likes.slice(0,3);state.queueIndex=0;state.current=state.queue[0];
const first=state.current;
ctx.toggleDislike(first);await Promise.resolve();
assert(paused);assert.equal(state.current.id,'3');assert.equal(state.queueIndex,1);assert(!state.queue.includes(first));
ctx.toggleDislike(first);assert(!ctx.isDisliked(first));
state.settings.repeat='one';ctx.toggleDislike(state.current);await Promise.resolve();
assert.equal(ctx.nextTrackIndex(1,'dislike'),-1);
console.log('dislike OK')
})();
