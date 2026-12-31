'use strict';
const A=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),E=require('./dist/engine'),S=require('./dist/saves');
const source=fs.readFileSync(require.resolve('./dist/game.js'),'utf8');
const extract=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function harness(seed,initial=E.initial()){
 const storage=new Map(),ls={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},r=rng(seed),handlers={},winHandlers={},reports=[];
 let now=1000000,interval;const ctx={state:structuredClone(initial),activeSlot:1,lastTick:now,lastSave:now,hiddenAt:0,animAt:0,lastResult:null,activeTab:'camp',floorView:false,S,storage:ls,Date:{now:()=>now},E:{...E,tick:s=>E.tick(s,r),simulate:(s,n)=>E.simulate(s,n,r)},combatPresentation:{clear(){}},CrystalCombatPresentation:{capstoneState:()=>[]},window:{addEventListener:(id,f)=>winHandlers[id]=f},document:{hidden:false,addEventListener:(id,f)=>handlers[id]=f},setInterval:f=>interval=f,render(){},notify:m=>{throw Error(m)},offlineSnapshot:()=>({}),offlineReport:(res,b,a,elapsed)=>reports.push({seconds:res.seconds,elapsed})};
 vm.createContext(ctx);
 vm.runInContext(extract('function save(){','function offlineSnapshot')+extract('function backendElapsed(','function renderTitle')+extract("document.addEventListener('visibilitychange',()=>{if(!state)",'},60);')+'},60);',ctx);
 return {ctx,ls,reports,get now(){return now},step(ms){now+=ms;interval()},hide(ms){now+=ms;ctx.document.hidden=true;handlers.visibilitychange()},show(ms){now+=ms;ctx.document.hidden=false;handlers.visibilitychange()},pagehide(ms){now+=ms;winHandlers.pagehide()},save(){vm.runInContext('save()',ctx)},reload(ms){now+=ms;ctx.state=S.read(ls,1);ctx.lastTick=ctx.state.savedAt;vm.runInContext('backendElapsed(Date.now());save()',ctx)},jump(ms){now+=ms;vm.runInContext('backendElapsed(Date.now());save()',ctx)}};
}
const norm=s=>{const p=structuredClone(s);delete p.savedAt;return p};
const originalRandom=Math.random;Math.random=rng(Number(process.env.INIT_SEED||1));const base=E.initial();Math.random=originalRandom;const ref=(seconds,seed)=>{const x=structuredClone(base),r=rng(seed);for(let i=0;i<seconds;i++)E.tick(x,r);return norm(x)};
let h=harness(912,base);
h.step(700);h.hide(600);h.show(800);h.step(900);A.equal(h.ctx.state.seconds,3);A.deepEqual(norm(h.ctx.state),ref(3,912));console.log('PASS background transition retains pre-hide and fractional seconds');
h=harness(913,base);h.step(1600);h.save();A.equal(S.read(h.ls,1).savedAt,1001000);h.reload(400);A.equal(h.ctx.state.seconds,2);h.reload(500);h.reload(500);A.equal(h.ctx.state.seconds,3);A.deepEqual(norm(h.ctx.state),ref(3,913));console.log('PASS repeated sub-second reload and save anchors');
h=harness(914,base);h.pagehide(1800);h.reload(200);A.deepEqual(norm(h.ctx.state),ref(2,914));console.log('PASS visible pagehide persistence');
h=harness(915,base);h.hide(1800);h.pagehide(1100);h.reload(100);A.deepEqual(norm(h.ctx.state),ref(3,915));console.log('PASS hidden pagehide does not double-credit');
h=harness(916,base);h.step(20800);h.step(200);A.deepEqual(norm(h.ctx.state),ref(21,916));console.log('PASS long foreground timer catch-up preserves remainder');
h=harness(917,base);h.hide(400);h.show(12*3600000+400);A.equal(h.ctx.state.seconds,28800);A.deepEqual(h.reports,[{seconds:28800,elapsed:43200}]);h.step(200);A.equal(h.ctx.state.seconds,28801);A.deepEqual(norm(h.ctx.state),ref(28801,917));h.pagehide(0);A.equal(S.read(h.ls,1).savedAt, h.ctx.lastTick);h.reload(0);A.deepEqual(norm(h.ctx.state),ref(28801,917));console.log('PASS 8h cap discards excess; exact native state before and after normal pagehide/reload');
// A hard process kill can skip pagehide. Recover credited time from the last saved anchor;
// the unsaved combat second is replayed with a new live RNG stream, not the uninterrupted stream.
h=harness(917,base);h.hide(400);h.show(12*3600000+400);h.step(200);A.equal(S.read(h.ls,1).seconds,28800);h.reload(0);A.equal(h.ctx.state.seconds,28801);A.equal(S.read(h.ls,1).seconds,28801);h.reload(0);A.equal(h.ctx.state.seconds,28801);console.log('PASS abrupt process-loss recovery credits the unsaved second once');
h=harness(918,base);h.jump(-3000);h.step(1000);A.deepEqual(norm(h.ctx.state),ref(1,918));console.log('PASS backward wall-clock correction');
