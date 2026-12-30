'use strict';
// Run with node balance-vanguard.cjs /path/to/v0.35/dist/engine.js
const E=require('./dist/engine'),B=require(process.argv[2]||'/tmp/vg-foundation/dist/engine.js'),assert=require('node:assert/strict');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function probe(engine,branch,kind,seed){
 const s=engine.initial(),h=s.heroes[0],u=s.combat.party[0],random=rng(seed);s.phase='travel';const peer=['mage','ranger','grave','sand','prism','star'].includes(branch);if(peer){s.jobCrystals[branch]=1;assert(engine.changeJob(s,h.id,branch))}h.level=30;h.jobWins=engine.MAX_JOB_WINS;h.points=75-29;h.instincts={[engine.jobOf(h).id]:4};for(const a of engine.activeAbilities(h))h.abilityRanks[a.id]=2;
 if(branch==='foundation'||peer){h.artPaths=Object.fromEntries(engine.activeAbilities(h).map(a=>[a.id,[3,3,1]]));h.points-=39;h.skills=[3,2,2];h.points-=7}
 else {for(let i=0;i<7;i++)for(let k=0;k<engine.VG_MAX[i];k++)assert(engine.investSpecialization(s,h.id,branch,i));h.skills=[7,6,6];h.points-=19}
 assert.equal(h.points,0);
 const count=kind==='pack'||kind==='vulnerable'||kind==='interception'?4:1,allies=kind!=='solo',original=s.combat.enemies[0];s.phase='fight';s.round=0;s.combat.guardian=-1;
 for(const [i,x] of s.heroes.entries()){
  x.level=30;if(i){x.skills=[3,2,2];for(const a of engine.activeAbilities(x))x.abilityRanks[a.id]=2}
  const a=s.combat.party[i];Object.assign(a,{x:29-i*4,y:34+i*4,px:29-i*4,py:34+i*4,stun:i&&!allies?999:0,guard:0,ward:0});
  x.hp=engine.stats(s,x).maxHP;x.mp=engine.maxMP(x);
 }
 s.combat.enemies=Array.from({length:count},(_,i)=>({...original,id:'e'+i,name:kind==='boss'?'Fixture boss':'Fixture foe',boss:kind==='boss',elite:false,attackCount:0,taunt:0,role:['vulnerable','interception'].includes(kind)?'Assassin':null,hp:1e8,maxHP:1e8,atk:kind==='vulnerable'?100:kind==='interception'?65:kind==='pack'?30:50,def:30,x:40+i*4,y:34+i*3,px:40+i*4,py:34+i*3,range:9,cd:0,weight:1/count,rewarded:false}));
 s.enemy.hp=s.enemy.maxHP=1e8*count;s.enemy.boss=kind==='boss';
 if(['vulnerable','interception'].includes(kind)){const x=s.heroes[1],a=s.combat.party[1];x.hp=Math.ceil(engine.stats(s,x).maxHP*.28);a.x=20;a.y=34;u.x=28;u.y=34;for(const e of s.combat.enemies){e.x=22;e.y=34;e.range=22}}
 if(kind==='interception')h.abilityAuto.guard_break=false;
 const metrics={personal:0,party:0,allyTaken:0,tankTaken:0,guard:0,resolve:0,cap:0,intercepts:0,counters:0,rallyRounds:0,gb:0,slash:0,aegis:0,stuns:0,mp:0,allyConsciousRounds:0,allyWardRounds:0,healed:0};
 for(let i=0;i<60;i++){
  const out=engine.tick(s,random);assert.equal(s.phase,'fight');
  for(const ev of out.events||[]){
   if(ev.type==='attack'){metrics.party+=ev.amount;if(ev.from===h.id)metrics.personal+=ev.amount}
   if(ev.type==='hurt'){if(ev.to===h.id)metrics.tankTaken+=ev.amount;else metrics.allyTaken+=ev.amount}
   if(ev.skill==="Guardian's Oath"||ev.skill==='Last Rampart')metrics.intercepts++;
   if(ev.skill==='Vengeful Spirit')metrics.counters++;
   if(ev.type==='buff'&&ev.from===h.id&&ev.to===h.id&&['The Unbreakable Wall','Supreme Commander','Eye of the Storm'].includes(ev.skill))metrics.cap++;
  }
  metrics.allyConsciousRounds+=s.combat.party.slice(1).filter(a=>!a.stun&&s.heroes.find(h=>h.id===a.id).hp>0).length;metrics.allyWardRounds+=s.combat.party.slice(1).filter(a=>a.ward>0).length;metrics.guard+=Number(u.guard>0);metrics.resolve+=u.vanguard?.resolve||0;
  metrics.rallyRounds+=s.combat.party.slice(1).filter(a=>a.battleRally?.until>s.round).length;
 }
 metrics.healed=s.combat.metrics.healed;metrics.gb=h.abilityUses.guard_break||0;metrics.slash=h.abilityUses.crescent_slash||0;metrics.aegis=h.abilityUses.iron_aegis||0;metrics.mp=h.mp;metrics.stuns=s.combat.metrics.stuns;
 return metrics;
}
const report={baseline:'5a7e4529ffe8e9c398c7cd508573a66e75aaffa8',rounds:60,seeds:12,sp:75,notes:'All arts rank 2, rank 4 instinct, equal 75 SP (Foundation 39 legacy + 7 passive; branches 27 + 19 passive; both 29 arts/instinct), level 30, no gear/training; artificial durable foes, no kills or rewards. solo: three allies stunned; boss and pack: conscious native party; vulnerable: 4 high-ATK assassins, mage starts at 28% HP. Interception: same assassin placement, ATK65, Guard Break disabled to isolate protective mechanics. Peer replacements use current unchanged jobs with the Foundation SP distribution. Fixed passives by distribution, not optimized. Means and ranges; not campaign balance proof.',cases:{}};
for(const kind of ['solo','boss','pack','vulnerable','interception']){
 report.cases[kind]={};
 for(const branch of (kind==='interception'?['foundation','bastion']:kind==='boss'?['foundation','bastion','commander','retaliator','star','grave','sand','prism']:kind==='pack'?['foundation','bastion','commander','retaliator','mage','ranger']:['foundation','bastion','commander','retaliator'])){
  const rows=Array.from({length:12},(_,i)=>probe(branch==='foundation'?B:E,branch,kind,i+1));
  report.cases[kind][branch]=Object.fromEntries(Object.keys(rows[0]).map(k=>{const list=rows.map(x=>x[k]);return [k,{mean:+(list.reduce((a,b)=>a+b,0)/list.length).toFixed(2),min:Math.min(...list),max:Math.max(...list)}]}));
 }
}
console.log(JSON.stringify(report,null,2))
