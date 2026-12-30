/* Crystal Chronicles private audio candidate. Presentation only; no gameplay or save-schema changes. */
(function(){
'use strict';
const KEY='crystalchronicles.audio.v1', DEFAULT={music:35,effects:55,musicMuted:false,effectsMuted:false};
const files={sanctuary:'crystal-sanctuary.mp3',march:'shardbound-march.mp3',select:'select.wav',confirm:'confirm.wav',cancel:'cancel.wav',loot:'loot.wav',level:'level-up.wav'};
const clamp=x=>Math.max(0,Math.min(100,Number(x)||0));
let prefs={...DEFAULT};
try{const p=JSON.parse(localStorage.getItem(KEY)||'null');if(p){prefs.music=clamp(p.music??DEFAULT.music);prefs.effects=clamp(p.effects??DEFAULT.effects);prefs.musicMuted=p.musicMuted===true;prefs.effectsMuted=p.effectsMuted===true}}catch{}
let ctx,musicBus,effectBus,source=null,desired='sanctuary',playing=null,revision=0,unlocked=false,unavailable=false;
const buffers=new Map();let lastEffect=0;
const status=()=>document.getElementById('audioStatus');
function showStatus(message){if(status())status().textContent=message}
function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch{}}
function updateControls(){
 for(const k of ['music','effects']){
  const s=document.getElementById(k+'Volume'),m=document.getElementById(k+'Mute'),o=document.getElementById(k+'Value');
  if(s)s.value=prefs[k];if(m)m.checked=prefs[k+'Muted'];if(o)o.textContent=prefs[k]+'%';
 }
}
function volume(k){return prefs[k+'Muted']?0:prefs[k]/100*(k==='music'?.50:.56)}
function gains(){
 if(!ctx)return;const now=ctx.currentTime;
 for(const [bus,k] of [[musicBus,'music'],[effectBus,'effects']]){
  bus.gain.cancelScheduledValues(now);bus.gain.setTargetAtTime(volume(k),now,.035);
 }
}
function init(){
 if(ctx||unavailable)return;
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC){unavailable=true;showStatus('Audio is unavailable in this browser.');return}
 try{ctx=new AC();musicBus=ctx.createGain();effectBus=ctx.createGain();musicBus.gain.value=volume('music');effectBus.gain.value=volume('effects');musicBus.connect(ctx.destination);effectBus.connect(ctx.destination);}
 catch{unavailable=true;showStatus('Audio is unavailable in this browser.')}
}
function load(key){
 if(buffers.has(key))return buffers.get(key);
 const promise=fetch('audio/'+files[key]).then(r=>{if(!r.ok)throw Error('audio fetch');return r.arrayBuffer()}).then(a=>ctx.decodeAudioData(a)).catch(e=>{buffers.delete(key);throw e});
 buffers.set(key,promise);return promise;
}
function stopMusic(fade=.14){
 if(!source)return;const s=source;source=null;playing=null;
 try{const now=ctx.currentTime;s.gain.gain.cancelScheduledValues(now);if(fade>0)s.gain.gain.setTargetAtTime(0,now,fade/3);else s.gain.gain.setValueAtTime(0,now);s.node.stop(now+fade)}catch{}
}
async function syncMusic(){
 if(!ctx||!unlocked||document.hidden||!desired||volume('music')===0){revision++;stopMusic();return}
 if(playing===desired)return;
 const key=desired,request=++revision;
 try{
  const buffer=await load(key);
  if(request!==revision||desired!==key||document.hidden||volume('music')===0||ctx.state!=='running')return;
  const old=source,now=ctx.currentTime,node=ctx.createBufferSource(),gain=ctx.createGain();
  node.buffer=buffer;node.loop=true;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(1,now+.32);node.connect(gain);gain.connect(musicBus);
  source={node,gain};playing=key;node.start();
  if(old){try{old.gain.gain.cancelScheduledValues(now);old.gain.gain.setTargetAtTime(0,now,.09);old.node.stop(now+.32)}catch{}}
  showStatus('Audio ready. Music follows your current screen.');
 }catch{if(request===revision)showStatus('Music could not be loaded; gameplay is unaffected.')}
}
function unlock(){
 init();if(!ctx||document.hidden)return Promise.resolve(false);
 // resume() is invoked synchronously by a real click, including on mobile.
 return ctx.resume().then(()=>{unlocked=ctx.state==='running';if(unlocked){syncMusic();for(const k of ['select','confirm','cancel','loot','level'])load(k).catch(()=>{});}return unlocked;}).catch(()=>false);
}
async function effect(key){
 if(!ctx||!unlocked||document.hidden||ctx.state!=='running'||volume('effects')===0||!files[key])return;
 const now=performance.now();if(now-lastEffect<65)return;lastEffect=now;
 try{const buffer=await load(key);if(document.hidden||ctx.state!=='running'||volume('effects')===0)return;const n=ctx.createBufferSource();n.buffer=buffer;n.connect(effectBus);n.start();}catch{}
}
function scene(next){
 if(!['sanctuary','march',null].includes(next))return;
 if(next===desired)return;desired=next;
 if(!desired){revision++;stopMusic();return}
 syncMusic();
}
function tick(before,next){
 if(!before||!next||document.hidden)return;
 // Called only after visible live simulation ticks, never by offline catch-up.
 if(next.heroes.some((h,i)=>h.level>(before.levels[i]??h.level)))effect('level');
 else if(next.lootCount>before.loot)effect('loot');
}
document.addEventListener('click',event=>{
 if(!event.isTrusted)return;
 const b=event.target.closest?.('button');
 const kind=!b||b.disabled||b.id==='audioTest'?null:b.matches('#closeAudio,#closeSettings,#returnTitleBtn,[value="cancel"],[data-title-choice="home"],[data-title-choice="closed"]')?'cancel':b.matches('#beginAdventure,#trial40,[data-save-slot]')?'confirm':'select';
 if(ctx&&ctx.state==='running'&&unlocked){if(kind)effect(kind)}
 else unlock().then(ok=>{if(ok&&kind)effect(kind)});
},true);
document.addEventListener('visibilitychange',()=>{
 if(!ctx)return;
 if(document.hidden){revision++;stopMusic(0);ctx.suspend().catch(()=>{})}
 else if(unlocked)ctx.resume().then(syncMusic).catch(()=>{});
});
window.addEventListener('pagehide',()=>{revision++;stopMusic(0);if(ctx)ctx.suspend().catch(()=>{})});
window.addEventListener('pageshow',()=>{if(ctx&&unlocked&&!document.hidden)ctx.resume().then(syncMusic).catch(()=>{})});
function bind(){
 updateControls();
 const dialog=document.getElementById('audioDialog');if(!dialog)return;
 for(const id of ['titleAudio','settingsAudio'])document.getElementById(id)?.addEventListener('click',()=>{updateControls();dialog.showModal()});
 document.getElementById('closeAudio')?.addEventListener('click',()=>dialog.close());
 for(const key of ['music','effects']){
  document.getElementById(key+'Volume')?.addEventListener('input',e=>{prefs[key]=clamp(e.target.value);updateControls();gains();save();if(key==='music')syncMusic()});
  document.getElementById(key+'Mute')?.addEventListener('change',e=>{prefs[key+'Muted']=e.target.checked;gains();save();if(key==='music')syncMusic()});
 }
 document.getElementById('audioTest')?.addEventListener('click',()=>unlock().then(ok=>{if(ok)effect('confirm')}));
}
bind();
window.CrystalAudio=Object.freeze({scene,tick,debug:()=>({desired,playing,unlocked,context:ctx?.state,prefs:{...prefs}})});
})();
