(function(root){
'use strict';
function create(){let frame=null;return {
 clear(){frame=null},
 capture(state,result,now,resources=[],capstones=[]){frame=null;if(!result||!Array.isArray(result.events)||!['fight','loot'].includes(state.phase))return;frame={combat:state.combat,round:state.round,at:now,events:result.events.slice(0,256).map(e=>({...e})),casts:(state.combat.casts||[]).slice(0,64).map(e=>JSON.parse(JSON.stringify(e))),resources:resources.slice(0,4).map(r=>({...r})),capstones:capstones.slice(0,4).map(r=>({...r}))}},
 read(state,now,reduced=false){const f=frame;if(!f||f.combat!==state.combat||f.round!==state.round||!['fight','loot'].includes(state.phase)||now<f.at||now-f.at>=2400)return null;return {...f,t:reduced?.65:(now-f.at)/2400}}
}}
function progress(state,seconds){const elapsed=state.phase==='fight'?Math.max(0,Math.min(seconds,state.combatElapsed||0)):0;return {elapsed,remaining:seconds-elapsed,percent:100*elapsed/seconds}}
const branches=['vanguard','arcanist','wayfarer','luminary','grovekeeper','moonstalker','grave','pyromancer'];
function capstoneState(state){return (state.combat?.party||[]).flatMap(a=>branches.filter(k=>Number.isSafeInteger(a[k]?.capReady)).map(k=>({id:a.id,key:k,ready:a[k].capReady})))}
function capstoneChanges(before,state){return capstoneState(state).filter(a=>a.ready>state.round&&a.ready>(before.find(b=>b.id===a.id&&b.key===a.key)?.ready??0))}
function logKind(entry){return entry.type==='bad'?'danger':entry.type==='good'&&/ uses /.test(entry.text)?'art':entry.type==='good'?'success':'ordinary'}
const api={create,progress,capstoneState,capstoneChanges,logKind};if(typeof module==='object')module.exports=api;else root.CrystalCombatPresentation=api;
})(typeof globalThis!=='undefined'?globalThis:this);
