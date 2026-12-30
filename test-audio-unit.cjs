/* WebAudio and UI control contract; fake context, no physical audio device. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const elements=new Map(),handlers=new Map(),windowHandlers=new Map(),storage=new Map(),calls=[],listeners=new Map();
let stamp=100;
function elm(id){if(!elements.has(id))elements.set(id,{id,checked:false,value:'',textContent:'',open:false,addEventListener(k,fn){listeners.set(id+':'+k,fn)},showModal(){this.open=true},close(){this.open=false}});return elements.get(id)}
function param(){return {value:0,cancelScheduledValues(){},setTargetAtTime(v,t,tau){assert(tau>0);this.value=v},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v}}}
let ac;
class AudioContext{constructor(){ac=this;this.state='suspended';this.currentTime=0;this.destination={};}
 resume(){this.state='running';return Promise.resolve()}
 suspend(){this.state='suspended';return Promise.resolve()}
 createGain(){return {gain:param(),connect(){}}}
 createBufferSource(){const node={buffer:null,loop:false,connect(){},start(){calls.push({type:'start',loop:this.loop,buffer:this.buffer})},stop(){calls.push({type:'stop',loop:this.loop,buffer:this.buffer})}};return node}
 async decodeAudioData(a){return a}
}
const document={hidden:false,getElementById:elm,addEventListener(k,f){handlers.set(k,f)}};
const window={AudioContext,addEventListener(k,f){windowHandlers.set(k,f)}};
const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
const ctx={window,document,localStorage,AudioContext,fetch:async url=>({ok:true,arrayBuffer:async()=>url}),performance:{now:()=>stamp+=100},console};
vm.runInNewContext(fs.readFileSync('dist/audio.js','utf8'),ctx);
const api=window.CrystalAudio;
const settle=()=>new Promise(r=>setTimeout(r,5));
const change=(id,event,value)=>{const el=elm(id);if(event==='change')el.checked=value;else el.value=value;listeners.get(id+':'+event)({target:el})};
(async()=>{
 assert.equal(api.debug().unlocked,false);assert.equal(ac,undefined); // no autoplay
 handlers.get('click')({isTrusted:true,target:{closest:()=>null}});await settle();
 assert.equal(api.debug().playing,'sanctuary');assert.equal(ac.state,'running');
 api.scene('march');await settle();assert.equal(api.debug().playing,'march');
 assert(calls.some(x=>x.type==='stop'&&x.buffer.includes('sanctuary')));
 change('musicMute','change',true);await settle();assert.equal(api.debug().playing,null);
 change('effectsMute','change',true);change('musicVolume','input','23');change('effectsVolume','input','42');
 assert.deepEqual(JSON.parse(storage.get('crystalchronicles.audio.v1')),{music:23,effects:42,musicMuted:true,effectsMuted:true});
 let count=calls.length;api.tick({levels:[1],loot:0},{heroes:[{level:2}],lootCount:1});await settle();assert.equal(calls.length,count);
 change('effectsMute','change',false);api.tick({levels:[1],loot:0},{heroes:[{level:2}],lootCount:1});await settle();assert(calls.some(x=>x.buffer==='audio/level-up.wav'));
 api.tick({levels:[2],loot:1},{heroes:[{level:2}],lootCount:2});await settle();assert(calls.some(x=>x.buffer==='audio/loot.wav'));
 change('musicMute','change',false);await settle();assert.equal(api.debug().playing,'march');
 document.hidden=true;handlers.get('visibilitychange')();await settle();assert.equal(api.debug().playing,null);assert.equal(ac.state,'suspended');
 count=calls.length;api.tick({levels:[1],loot:0},{heroes:[{level:2}],lootCount:9});await settle();assert.equal(calls.length,count);
 document.hidden=false;handlers.get('visibilitychange')();await settle();assert.equal(api.debug().playing,'march');
 api.scene(null);await settle();assert.equal(api.debug().playing,null);
 console.log('PASS: gesture gating, track transition, independent volume/mute, storage, reward effects, hidden-page suppression, return/close.');
})().catch(e=>{console.error(e);process.exitCode=1});
