'use strict';
(async()=>{
const H=require('./test-save-harness.cjs');
const A=require('node:assert/strict'),E=require('./dist/engine'),S=require('./dist/saves'),fs=require('fs');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),copy=x=>JSON.parse(JSON.stringify(x));
const result=[];
function make(w,route,invested=false){
 Math.random=rng(123+w);const s=E.initial();const biome=E.dungeonAt(w*232).terrain;const cleared=E.biomeZones(biome,w);const frontier=Math.max(...cleared)+1;
 for(let i=0;i<w*232;i++)s.clears[i]=1;
 for(const c of cleared)s.clears[c]=1;
 for(let i=0;i<w;i++)s.restoredWorlds[i]=true;
 for(let i=0;i<w*13;i++)s.liberated[i]=true;
 s.liberated[w*13+biome]=true;s.zone=frontier-1;s.unlocked=frontier;s.phase='rest';s.phaseLeft=1;s.phaseTotal=1;
 s.totalClears=Object.keys(s.clears).length;
 s.gold=E.worldShardReward(w).gold*10;
 const jobs=['grove','moon','grave','ash'];
 for(let i=0;i<4;i++){
  const h=s.heroes[i];h.level=E.dungeonAt(frontier).lvl+10;h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);
  s.jobCrystals[jobs[i]]=1;A(E.changeJob(s,h.id,jobs[i]));
  A.equal(E.jobRank(h),1);A.equal(h.points,1);
  E.buyAbility(s,h.id,E.activeAbilities(h)[0].id);
  if(invested){h.jobWins=E.rankCost(32);h.points=35;for(const a of E.activeAbilities(h)){h.abilityRanks[a.id]=2;h.abilityAuto[a.id]=true}h.skills=[8,8,8]}
  const gRand=rng(871+i);for(const slot of E.EQUIPMENT_SLOTS)h.gear[slot.id]=E.generateGear(s.nextId++,h.id,slot.id,h.level,invested?'legendary':'rare',h.classId,gRand,biome);
  h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);
  for(const id of ['power','guard','vitality'])for(let k=0;k<8;k++)E.train(s,h.id,id);
 }
 if(route==='Harvest')A(E.selectBiome(s,biome,w));else A(E.setExpeditionOrder(s,'Advance'));
 E.setAutoSellRarity(s,'rare',true);A(E.valid(s));return s;
}
for(const [w,seconds,invested] of [[1,7200,false],[9,7200,false],[1,7200,true]])for(const route of ['Harvest','Advance']){
 const s=make(w,route,invested),o=structuredClone(s),seed=8109+w,r=rng(seed),b=rng(seed);
 for(let i=0;i<seconds;i++)E.tick(s,r);
 E.simulate(o,seconds,b);A.deepEqual(s,o);A(E.valid(s));A(s.heroes.every(h=>h.hp>=0&&Number.isFinite(h.hp)&&Number.isFinite(h.xp)&&E.resourceValue(s,h)>=0&&E.resourceValue(s,h)<=E.resourceMax(h)));
 A(Number.isFinite(s.gold));A(Number.isFinite(s.totalGold));A(Number.isFinite(s.totalXP));
 const {storage}=H.memoryStorage();const Asc=require('./dist/ascension');s.savedAt=123456789;const x=await H.seedLegacy(storage,1,s);const expected=Asc.stageLegacy(E.migrate(copy(s)),x.state.ascension.identity);A(expected.ok);A.deepEqual(copy(H.native(x.state)),copy(H.native(expected.state)));A(S.write(x.session,x.state,123456789).ok);A.deepEqual(copy(S.read(storage,1)),copy(x.state));await H.close(x.session);
 const data={world:w+1,route,seconds,frontier:s.unlocked,invested,startFrontier:make(w,route,invested).unlocked,ranks:s.heroes.map(E.jobRank),credits:s.heroes.map(h=>(h.jobWins||0)+(h.jobHalf||0)/2-(invested?186:0)),retreats:s.retreats,kills:s.totalKills,gold:s.totalGold,rewardLedger:E.chronicleSummary(s).records};result.push(data);console.log(JSON.stringify(data));
}
for(const w of [99,999,1999]){
 const s=E.initial();for(const h of s.heroes){h.level=E.dungeonAt(w*232).lvl;const stat=E.stats(s,h);A(Object.values(stat).every(Number.isFinite));A(Number.isFinite(E.xpNeed(h)));A(Number.isFinite(E.trainCost(h,'power')))}
 A(Number.isFinite(E.worldShardReward(w).gold));result.push({syntheticWorld:w+1,level:s.heroes[0].level,finite:true});
}
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2));

})().catch(e=>{console.error(e);process.exitCode=1});
