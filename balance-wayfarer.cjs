'use strict';
// Run with node balance-arcanist.cjs /path/to/v0.36-rc1/dist/engine.js
const E=require('./dist/engine'),B=require(process.argv[2]||'../../baseline/dist/engine.js'),assert=require('node:assert/strict');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function probe(engine,branch,kind,seed,options={}){
 const s=engine.initial(),h=s.heroes[0],u=s.combat.party[0],random=rng(seed);s.phase='travel';const peer=['ranger','moon','shade','spore'].includes(branch);const job=peer?branch:'ranger';s.jobCrystals[job]=1;if(job!=='sword')assert(engine.changeJob(s,h.id,job));h.level=30;h.jobWins=engine.MAX_JOB_WINS;h.points=75-29;h.instincts={[engine.jobOf(h).id]:4};for(const a of engine.activeAbilities(h))h.abilityRanks[a.id]=2;
 if(peer){h.artPaths=Object.fromEntries(engine.activeAbilities(h).map(a=>[a.id,[3,3,1]]));h.points-=39;h.skills=[3,2,2];h.points-=7}
 else {for(let i=0;i<7;i++)for(let k=0;k<engine.VG_MAX[i];k++)assert(engine.investSpecialization(s,h.id,branch,i));h.skills=options.matched?[3,2,2]:[7,6,6];h.points-=options.matched?7:19}
 assert.equal(h.points,options.matched&&!peer?12:0);if(options.arts)for(const a of engine.activeAbilities(h))h.abilityAuto[a.id]=options.arts.includes(a.id);
 if(options.gear){const gRand=rng(seed+1059);for(const slot of engine.EQUIPMENT_SLOTS){h.gear[slot.id]=engine.generateGear(s.nextId++,h.id,slot.id,30,'rare',engine.jobOf(h).id,gRand,options.gear==='quiver'?1:8)}}
 const count=kind==='largePack'?8:kind==='duo'?2:kind==='pack'||kind==='vulnerable'||kind==='interception'?4:1,allies=kind!=='solo',original=s.combat.enemies[0];s.phase='fight';s.round=0;s.combat.guardian=-1;
 for(const [i,x] of s.heroes.entries()){
  x.level=30;if(i){x.skills=[3,2,2];for(const a of engine.activeAbilities(x))x.abilityRanks[a.id]=2}
  const a=s.combat.party[i];Object.assign(a,{x:29-i*4,y:34+i*4,px:29-i*4,py:34+i*4,stun:i&&!allies?999:0,guard:0,ward:0});
  x.hp=engine.stats(s,x).maxHP;x.mp=engine.maxMP(x);
 }
 s.combat.enemies=Array.from({length:count},(_,i)=>({...original,id:'e'+i,name:kind==='boss'?'Fixture boss':'Fixture foe',boss:['boss','stressedBoss','armorBoss'].includes(kind),elite:false,attackCount:0,taunt:0,role:['vulnerable','interception'].includes(kind)?'Assassin':null,hp:1e8,maxHP:1e8,atk:kind==='stressedBoss'?125:kind==='vulnerable'?100:kind==='interception'?65:['pack','largePack','duo'].includes(kind)?30:50,def:kind==='armorBoss'?145:30,x:40+i*4,y:34+i*3,px:40+i*4,py:34+i*3,range:9,cd:0,weight:1/count,rewarded:false}));
 s.enemy.hp=s.enemy.maxHP=1e8*count;s.enemy.boss=['boss','stressedBoss','armorBoss'].includes(kind);if(options.gear==='quiver')for(const e of s.combat.enemies)e.mark=60;
 if(['vulnerable','interception'].includes(kind)){const x=s.heroes[1],a=s.combat.party[1];x.hp=Math.ceil(engine.stats(s,x).maxHP*.28);a.x=20;a.y=34;u.x=28;u.y=34;for(const e of s.combat.enemies){e.x=22;e.y=34;e.range=22}}
 if(kind==='interception')h.abilityAuto.guard_break=false;
 const metrics={resonanceRequested:0,resonanceGained:0,resonanceClipped:0,resonanceSpent:0,capstones:0,empowered:0,delaysApplied:0,delaysTriggered:0,mitigatedAttacks:0,cooldownAid:0,threadsConsumed:0,dualWeaves:0,threadsCreated:0,discountMP:0,overflowMP:0,gearMP:0,personal:0,party:0,allyTaken:0,tankTaken:0,guard:0,resolve:0,cap:0,intercepts:0,counters:0,rallyRounds:0,gb:0,slash:0,aegis:0,stuns:0,mp:0,allyConsciousRounds:0,allyWardRounds:0,healed:0};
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
 Object.assign(metrics,s.combat.wayfarerMetrics?.[h.id]||{});metrics.healed=s.combat.metrics.healed;metrics.gb=h.abilityUses.guard_break||0;metrics.slash=h.abilityUses.crescent_slash||0;metrics.aegis=h.abilityUses.iron_aegis||0;metrics.starfire=h.abilityUses.starfire||0;metrics.frostbind=h.abilityUses.frostbind||0;metrics.rift=h.abilityUses.rift_bolt||0;metrics.mp=h.mp;metrics.stuns=s.combat.metrics.stuns;metrics.twin=h.abilityUses.twin_shot||0;metrics.mark=h.abilityUses.hunters_mark||0;metrics.volley=h.abilityUses.volley||0;
 return metrics;
}
const summarize=rows=>Object.fromEntries([...new Set(rows.flatMap(Object.keys))].map(k=>{const l=rows.map(x=>x[k]||0);return[k,{mean:+(l.reduce((a,b)=>a+b,0)/l.length).toFixed(2),min:Math.min(...l),max:Math.max(...l)}]}));
const report={rounds:60,seeds:12,sp:75,notes:'Private Wayfarer evaluation, matched baseline from combined RC1; these are synthetic immortal fixtures, not native farm performance.',cases:{},matchedPassives:{},gear:{},peers:{},rotation:{}};
for(const kind of ['solo','boss','pack','duo','largePack','stressedBoss','armorBoss']){report.cases[kind]={};for(const b of ['ranger','deadeye','pathfinder','windrunner'])report.cases[kind][b]=summarize(Array.from({length:12},(_,i)=>probe(b==='ranger'?B:E,b,kind,i+1)))}
for(const kind of ['boss','pack']){report.matchedPassives[kind]={};report.peers[kind]={};for(const b of ['deadeye','pathfinder','windrunner'])report.matchedPassives[kind][b]=summarize(Array.from({length:12},(_,i)=>probe(E,b,kind,i+1,{matched:true})));for(const b of ['moon','shade','spore'])report.peers[kind][b]=summarize(Array.from({length:12},(_,i)=>probe(B,b,kind,i+1)))}
for(const kind of ['boss','pack']){report.gear[kind]={};for(const b of ['ranger','deadeye','pathfinder','windrunner'])report.gear[kind][b]=summarize(Array.from({length:12},(_,i)=>probe(b==='ranger'?B:E,b,kind,i+1,{gear:'quiver'})))}
console.log(JSON.stringify(report,null,2));
