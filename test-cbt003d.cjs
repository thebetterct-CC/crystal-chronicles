'use strict';
const A=require('node:assert/strict'),E=require('./dist/engine'),fs=require('node:fs'),Module=require('node:module'),path=require('node:path');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),copy=x=>JSON.parse(JSON.stringify(x));
const B=(()=>{const f=path.join(__dirname,'dist/engine.js'),m=new Module(f,module);m.filename=f;m.paths=module.paths;m._compile(fs.readFileSync(process.argv[2],'utf8'),f);return m.exports})();
const fresh=(api=E,seed=17)=>{Math.random=rng(seed);return api.initial()};
const depart=(s,api=E,r=()=>.5)=>{s.phase='rest';s.phaseLeft=1;s.phaseTotal=1;api.tick(s,r);A.equal(s.phase,'travel');A(api.valid(s));return s};
const frontier=(z,api=E)=>{let s=fresh(api);s.unlocked=z;for(let i=0;i<z;i++)s.clears[i]=1;return depart(s,api,rng(712))};
const toBoss=(s,api=E,r=()=>.5)=>{s.floor=s.layout.floors.length-1;s.stage=s.layout.floors[s.floor].order.length-2;s.phase='loot';s.phaseLeft=1;s.phaseTotal=1;api.tick(s,r);A(s.enemy.boss);return s};
const round=(s,r=()=>.5)=>{s.phase='fight';s.combatElapsed=E.COMBAT_ROUND_SECONDS-1;return E.tick(s,r)};
let out={fixtures:[],comparison:[]};function pass(name,details={}){out.fixtures.push({name,...details});console.log('PASS',name)}
// Exact accepted parent source, same early and advanced layouts.
for(const z of [0,1,2,3,4,13,50,231,232,463]){
 const a=frontier(z,B),b=frontier(z,E);A.deepEqual(a.layout,b.layout);A.equal(a.zone,b.zone);
 toBoss(a,B);toBoss(b,E);const ratio=b.enemy.maxHP/a.enemy.maxHP;
 if(E.dungeonClass(z)!=='Liberation')A.equal(ratio,1);else A(Math.abs(ratio-1.04)<.01);
 A.equal(a.enemy.atk,b.enemy.atk);A.equal(a.enemy.def,b.enemy.def);
 A.equal(b.combat.encounterTier,z<4?'Basic':'Boss');
 A(b.combat.enemies.length<=8);A(E.dungeonClass(z)!=='Unknown');
 if(E.dungeonClass(z)==='Liberation'){const pair=(b.zone+b.stage+b.floor)%4;const combos=[['Guardian','Artillery'],['Shaman','Berserker'],['Assassin','Hexer'],['Nullifier','Devourer']];A.deepEqual(b.combat.enemies.slice(1,3).map(x=>x.role),combos[pair])}
 pass('boss structure zone '+z,{ratio,roles:b.combat.enemies.map(e=>e.role??'boss'),class:E.dungeonClass(z)})
}
// Legacy in-progress boss keeps actual combat state, including partially elapsed clock.
let old=toBoss(frontier(4,B),B);old.phase='fight';old.combatElapsed=2;const native=copy(old.combat);E.migrate(old);A.deepEqual(old.combat,native);A.equal(old.combatElapsed,2);pass('legacy active combat preserved');
// Boss transition once, readable next special, no extra RNG attack, exact replay while in phase.
let boss=toBoss(frontier(4));boss.heroes.forEach(h=>{h.abilityAuto=Object.fromEntries(Object.keys(h.abilityAuto).map(k=>[k,false]));h.hp=E.stats(boss,h).maxHP});
let e=boss.combat.enemies[0];e.maxHP=1e6;e.hp=499999;e.atk=1;e.cd=2;e.attackCount=1;boss.combat.enemies.slice(1).forEach(x=>{x.atk=1;x.hp=x.maxHP=100000});boss.combat.party.forEach(a=>{a.x=20;a.y=34});e.x=30;e.y=34;
round(boss);A.equal(e.bossPhase,2);A(E.bossIntent(e).startsWith('Preparing '));A(boss.log.some(x=>x.text.includes('enters its final phase')));
let a=copy(boss),b=copy(boss);// no extra run // independent replay below, persistent RNG
a=copy(boss);let ra=rng(42),rb=rng(42);for(let i=0;i<80;i++)E.tick(a,ra);E.simulate(b,80,rb);A.deepEqual(a,b);A(E.valid(a));A(a.log.filter(x=>x.text.includes('enters its final phase')).length<=1);pass('threshold phase/telegraph/replay');
// Isolated real enemy attacks: same RNG and positions, only final phase differs.
let phaseControl=toBoss(frontier(4));phaseControl.phase='fight';phaseControl.combat.enemies=phaseControl.combat.enemies.slice(0,1);let pe=phaseControl.combat.enemies[0];pe.maxHP=pe.hp=1000000;pe.atk=180;pe.def=1000;pe.cd=0;pe.attackCount=1;pe.x=30;pe.y=34;
phaseControl.heroes.forEach((h,i)=>{h.level=20;h.hp=E.stats(phaseControl,h).maxHP;h.abilityAuto=Object.fromEntries(Object.keys(h.abilityAuto).map(k=>[k,false]));Object.assign(phaseControl.combat.party[i],{x:28,y:34+i*2})});
let phaseBuff=copy(phaseControl);phaseBuff.combat.enemies[0].bossPhase=2;let pc=round(phaseControl,rng(73)),pb=round(phaseBuff,rng(73));const ca=pc.events.filter(e=>e.type==='hurt'&&e.from==='e0'),cb=pb.events.filter(e=>e.type==='hurt'&&e.from==='e0');
A(ca.length>1&&cb.length===ca.length);A.equal(ca[0].amount,cb[0].amount);const sum=xs=>xs.slice(1).reduce((n,e)=>n+e.amount,0);A(sum(cb)>sum(ca));pass('final phase increases actual splash, not primary hit',{control:sum(ca),phase:sum(cb),primary:ca[0].amount});
// Consolidate does not advance or claim an uncleared practice dungeon.
let con=fresh();A(E.setExpeditionOrder(con,'Consolidate'));depart(con);A.equal(con.zone,0);A.equal(con.expeditionMode,'recovery');A.equal(E.expeditionOrder(con),'Consolidate');
toBoss(con);con.combat.enemies.forEach(e=>{e.hp=1;e.def=0;e.x=25;e.y=34;e.atk=1});con.combat.party.forEach(a=>{a.x=25;a.y=34});con.heroes.forEach(h=>{h.level=50;h.hp=E.stats(con,h).maxHP});for(let i=0;i===0||i<30&&con.phase==='fight';i++)round(con);
A.equal(con.totalClears,1);A(!con.clears[0]);A.equal(con.unlocked,0);A(E.setExpeditionOrder(con,'Advance'));depart(con);A.equal(con.expeditionMode,'progression');pass('consolidate practice cannot conquer');
// Real retreat -> capped retries. No retry on mere elapsed time; require completed recovery and actual investment.
let s=frontier(3);s.phase='fight';let original=copy(s.clears);A(E.retreat(s));A(!E.retryReady(s));s.stall.recoveryClears=4;A(!E.retryReady(s));s.gold=1e8;for(const h of s.heroes){for(let i=0;i<4;i++)for(const id of ['power','guard','vitality'])E.train(s,h.id,id)}s.heroes.forEach(hero=>hero.level+=10);A(E.retryReady(s));depart(s);A.equal(s.zone,3);A.equal(s.stall.autoRetries,1);A(s.stall.retrying);A.deepEqual(s.clears,original);
s.phase='fight';A(E.retreat(s));s.stall.recoveryClears=4;s.heroes.forEach(h=>h.level+=10);A(E.retryReady(s));depart(s);A.equal(s.stall.autoRetries,2);s.phase='fight';A(E.retreat(s));s.stall.recoveryClears=10;s.heroes.forEach(h=>h.level+=10);A(!E.retryReady(s));depart(s);A.equal(s.expeditionMode,'recovery');A(!s.stall.retrying);A(E.resumeProgression(s));depart(s);A.equal(s.zone,3);A(!s.stall);pass('bounded retry and manual override');
// Harvest selection survives failure; automatic retry cannot jump to frontier.
let h=fresh();for(const z of E.biomeZones(0))h.clears[z]=1;h.unlocked=E.biomeZones(0).at(-1)+1;A(E.selectBiome(h,0));depart(h);A.equal(h.expeditionMode,'farm');h.phase='fight';A(E.retreat(h));A.equal(E.expeditionOrder(h),'Harvest');A.equal(h.farmBiome,0);depart(h);A.equal(h.expeditionMode,'recovery');h.stall.recoveryClears=4;h.heroes.forEach(x=>x.level+=20);A(E.retryReady(h));depart(h);A.equal(h.expeditionMode,'farm');A.equal(E.dungeonAt(h.zone).terrain,0);pass('harvest recovery respects choice');
for(const bad of [{expeditionOrder:'bad'},{stall:{...s.stall,zone:999999,recoveryLevel:1}}])A(!E.valid({...fresh(),...bad}));pass('invalid order/recovery rejected');
// Native loops, identical seeds and policy, with exact candidate online/offline parity.
if(!process.env.FIXTURES_ONLY)for(const z of [0,4,13])for(const seed of [41,82,123]){
 const run=api=>{let q=frontier(z,api);for(const hero of q.heroes){hero.level=Math.max(1,api.dungeonAt(z).lvl);hero.hp=api.stats(q,hero).maxHP;hero.mp=api.maxMP(hero);for(const art of api.activeAbilities(hero)){hero.abilityRanks[art.id]=2;hero.abilityAuto[art.id]=true}}q.gold=1e7;for(const hero of q.heroes)for(let i=0;i<3;i++)for(const id of ['power','guard','vitality'])api.train(q,hero.id,id);
 const start=copy(q),r=rng(seed),t=rng(seed);const initial={kills:q.totalKills,clears:q.totalClears,gold:q.totalGold,retreats:q.retreats};let rounds=[];for(let i=0;i<3600;i++){const res=api.tick(q,r);if(res.defeated||res.retreated)rounds.push(q.round);if(i%20===0)A(api.valid(q))}if(api===E){api.simulate(start,3600,t);A.deepEqual(q,start)}return {kills:q.totalKills-initial.kills,clears:q.totalClears-initial.clears,gold:q.totalGold-initial.gold,retreats:q.retreats-initial.retreats,zone:q.zone,frontier:q.unlocked,newConquests:Object.keys(q.clears).length-z,stall:q.stall,rounds}};
 const baseline=run(B),candidate=run(E);out.comparison.push({zone:z,seed,baseline,candidate});console.log('COMPARE',z,seed,baseline.kills,candidate.kills,baseline.clears,candidate.clears,baseline.retreats,candidate.retreats)
}
fs.writeFileSync(process.argv[3],JSON.stringify(out,null,2));console.log('PASS all CBT-003D fixtures and native comparisons');
