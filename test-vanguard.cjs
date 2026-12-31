'use strict';
(async()=>{
const H=require('./test-save-harness.cjs');
const {roundTick}=require('./test-round-helper.cjs');
const assert=require('node:assert/strict'),E=require('./dist/engine');
const clone=x=>JSON.parse(JSON.stringify(x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const arts=Object.values(E.VANGUARD).map(x=>x.art);
function setup(branch,rank=99,max=true){
 const s=E.initial(),h=s.heroes[0];h.jobWins=E.rankCost(rank);h.points=75;h.level=30;h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const id of arts)h.abilityRanks[id]=2;
 assert(E.investSpecialization(s,h.id,branch,0));
 if(max)for(let i=1;i<7;i++)if(rank>=E.VG_GATES[i])for(let j=0;j<E.VG_MAX[i];j++)assert(E.investSpecialization(s,h.id,branch,i));
 return s;
}
function fight(s,n=1,{boss=false,atk=45}={}){
 s.phase='fight';s.round=0;s.combat.guardian=-1;
 const seed=s.combat.enemies[0];s.combat.enemies=Array.from({length:n},(_,i)=>({...seed,id:'e'+i,boss:boss&&i===0,elite:false,hp:1e7,maxHP:1e7,atk,def:5,x:37+i*2,y:34+i*2,px:37+i*2,py:34+i*2,range:9,cd:0,attackCount:0,taunt:0,tauntedBy:null,weight:1/n,role:null,rewarded:false}));
 for(const [i,h] of s.heroes.entries()){const u=s.combat.party[i];Object.assign(u,{x:29-i*2,y:34+i*2,px:29-i*2,py:34+i*2,guard:0,ward:0,stun:0});h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const a of E.activeAbilities(h))u.cooldowns[a.id]=0}
 s.enemy.hp=s.enemy.maxHP=1e7*n;s.enemy.boss=boss;s.enemy.atk=atk;
 return s;
}
function v(s,i=0){const u=s.combat.party[i];return u.vanguard??={resolve:0,gainRound:-1,gained:0,taunts:{},capReady:0,empoweredUntil:0,lastRampartReady:0,interceptedRound:-1,counterRound:-1,counterCount:0,opened:false}}
function disable(h){for(const a of E.activeAbilities(h))h.abilityAuto[a.id]=false}
function muteOthers(s){for(const u of s.combat.party.slice(1))u.stun=999}
for(const key of Object.keys(E.VANGUARD)){
 const s=setup(key),h=s.heroes[0];assert.equal(h.points,48);assert.deepEqual(h.specializations.sword.ranks,E.VG_MAX);
 for(const other of Object.keys(E.VANGUARD))assert(!E.investSpecialization(s,h.id,other,0));
 assert(E.valid(s));const hp=h.hp,mp=h.mp;
 assert(E.resetSpecialization(s,h.id));assert.equal(h.points,75);assert.equal(h.hp,hp);assert.equal(h.mp,mp);assert(!E.resetSpecialization(s,h.id));
 const early=setup(key,2,false),a=early.heroes[0];assert(!E.investSpecialization(early,a.id,key,1));a.jobWins=E.rankCost(8);assert(E.investSpecialization(early,a.id,key,1));
 early.phase='fight';assert(E.resetSpecialization(early,a.id));assert(a.vanguardReset);assert(!E.resetSpecialization(early,a.id));assert(E.vgBranch(a));early.phase='travel';E.migrate(early);assert.equal(a.points,75);assert(!E.vgBranch(a));
}
{
 const s=setup('bastion',2,false),h=s.heroes[0];h.abilityRanks.guard_break=0;h.abilityRanks.crescent_slash=0;h.skills[1]=4;h.abilityUses.iron_aegis=17;h.abilityAuto.iron_aegis=false;h.abilityAuto.guard_break=false;
 assert(E.resetSpecialization(s,h.id,{from:'iron_aegis',to:'guard_break'}));assert.equal(h.points,79);assert.equal(h.skills[1],0);assert.equal(h.abilityRanks.guard_break,2);assert.equal(h.abilityRanks.iron_aegis,0);assert.equal(h.abilityUses.iron_aegis,17);assert.equal(h.abilityAuto.guard_break,false);assert(E.investSpecialization(s,h.id,'commander',0));
}
{
 const s=E.initial(),h=s.heroes[0],a=s.heroes[1];delete s.vanguardVersion;h.artPaths={iron_aegis:[3,3,1],guard_break:[1,1,0],starfire:[2,1,0]};a.artPaths={crescent_slash:[3,3,1]};a.jobBook={sword:{points:7}};const old=h.points,combat=clone(s.combat),hp=h.hp,gold=s.gold;assert(E.valid(s));E.migrate(s);assert.equal(h.points,old+16);assert.equal(a.jobBook.sword.points,20);assert.deepEqual(h.artPaths,{starfire:[2,1,0]});assert.equal(h.hp,hp);assert.equal(s.gold,gold);assert.deepEqual(s.combat,combat);E.migrate(s);assert.equal(h.points,old+16);
 const bad=E.initial();delete bad.vanguardVersion;bad.heroes[1].artPaths={guard_break:[3,3,1]};const sp=bad.heroes[1].points;E.migrate(bad);assert(bad.heroes[1].vanguardMigrationWarning);assert.equal(bad.heroes[1].points,sp);assert.deepEqual(bad.heroes[1].artPaths.guard_break,[3,3,1]);
 const invalid=setup('commander');invalid.heroes[0].specializations.sword.ranks[1]=0;assert(!E.valid(invalid));invalid.heroes[0].specializations.sword.ranks[1]=3;invalid.heroes[0].points=-1;assert(!E.valid(invalid));
}
{
 const s=fight(setup('retaliator',2,false)),h=s.heroes[0],a=s.combat.party[0];muteOthers(s);h.abilityAuto.guard_break=false;h.abilityAuto.iron_aegis=false;v(s).resolve=25;
 const result=roundTick(s,()=>.5);assert(result.used.includes('Crescent Slash'));assert(a.guard);assert(result.events.some(x=>x.skill==='Vengeful Spirit'));assert.equal(v(s).counterCount,1);assert.equal(v(s).resolve,18);
}
{
 const s=fight(setup('retaliator'),4),h=s.heroes[0];muteOthers(s);h.abilityAuto.guard_break=false;h.abilityAuto.iron_aegis=false;v(s).resolve=100;
 const result=roundTick(s,()=>.5);assert(result.used.includes('Crescent Slash'));assert.equal(v(s).capReady,13);assert.equal(v(s).empoweredUntil,5);assert(v(s).counterCount<=2);assert(v(s).gained<=20);assert(result.events.some(x=>x.skill==='Eye of the Storm'));assert(E.valid(s));
 const saved=clone(s);assert(E.valid(saved));E.migrate(saved);const next=roundTick(s,rng(42)),replay=roundTick(saved,rng(42));assert.deepEqual(replay,next);assert.deepEqual(saved,s);
}
{
 const s=fight(setup('bastion',42)),h=s.heroes[0],a=s.combat.party[0],ally=s.heroes[1],b=s.combat.party[1];disable(h);a.guard=4;v(s).resolve=80;h.hp=E.stats(s,h).maxHP;ally.hp=Math.ceil(E.stats(s,ally).maxHP*.3);
 // No hero actions other than the tank; force enemy's primary target to the low-HP ally via position.
 for(const x of s.heroes.slice(1))disable(x);Object.assign(b,{x:39,y:34});Object.assign(s.combat.enemies[0],{x:39,y:34,px:39,py:34});const hp=ally.hp;
 const result=roundTick(s,()=>.5);assert(result.events.some(e=>e.skill==="Guardian's Oath"&&e.to===h.id));assert(result.events.some(e=>e.skill==='Oathkeeper'&&e.to===ally.id));assert.equal(ally.hp,hp);assert.equal(v(s).resolve,74);
}
{
 const s=fight(setup('commander')),h=s.heroes[0],a=s.combat.party[0];v(s).resolve=100;for(const x of s.heroes.slice(1)){x.level=30;x.mp=0;disable(x)};h.abilityAuto.iron_aegis=false;const res=roundTick(s,()=>.5);
 assert(res.used.includes('Guard Break'));assert.equal(v(s).capReady,13);assert(s.combat.party.slice(1).every(u=>u.battleRally?.until===7));assert(s.combat.party.slice(1).every(u=>u.rallyManaReady===5));assert(s.combat.enemies[0].expose>0);assert(!a.battleRally);assert(E.valid(s));
}
{
 const s=setup('commander'),h=s.heroes[0];s.jobCrystals.mage=1;assert(E.changeJob(s,h.id,'mage'));assert(!E.vgBranch(h));assert(E.changeJob(s,h.id,'sword'));assert.equal(E.vgBranch(h),'commander');assert.equal(h.points,48);fight(s);assert(!E.changeJob(s,h.id,'mage'));assert(E.valid(s));
}
// Full-strength Bastion Aegis and lethal rescue, including cooldown conservation.
{
 const s=fight(setup('bastion')),h=s.heroes[0],a=s.combat.party[0],ally=s.heroes[1];h.abilityAuto.guard_break=false;h.abilityAuto.crescent_slash=false;v(s).resolve=100;
 ally.hp=Math.ceil(E.stats(s,ally).maxHP*.30);h.hp=Math.ceil(E.stats(s,h).maxHP*.5);
 const result=roundTick(s,()=>.5);assert(result.used.includes('Iron Aegis'));assert(result.events.some(e=>e.skill==='The Unbreakable Wall'));assert.equal(v(s).capReady,13);assert(result.events.some(e=>e.type==='heal'&&e.from===h.id&&e.to===h.id));assert.equal(v(s).empoweredUntil,5);
}
{
 const s=fight(setup('bastion',75)),h=s.heroes[0],a=s.combat.party[0],ally=s.heroes[1],b=s.combat.party[1];disable(h);for(const x of s.heroes.slice(1))disable(x);v(s).resolve=0;ally.hp=1;Object.assign(b,{x:39,y:34});Object.assign(s.combat.enemies[0],{x:39,y:34,px:39,py:34});
 const result=roundTick(s,()=>.5);assert(result.events.some(e=>e.skill==='Last Rampart'&&e.to===h.id));assert.equal(ally.hp,1);assert.equal(v(s).lastRampartReady,17);assert.equal(v(s).resolve,12);
 assert(E.valid(s));
}
// Hit gain cap, per-round bookkeeping and no collateral Resolve.
{
 const s=fight(setup('retaliator',2,false),4),h=s.heroes[0],a=s.combat.party[0];muteOthers(s);disable(h);a.guard=4;v(s).resolve=0;
 roundTick(s,()=>.5);assert(v(s).gained<=20);assert(v(s).resolve>=0&&v(s).resolve<=100);assert(v(s).counterCount<=1);
 const t=fight(setup('commander',2,false),1,{boss:true}),x=t.heroes[0],b=t.combat.party[0],enemy=t.combat.enemies[0];disable(x);b.x=30;b.y=34;Object.assign(t.combat.party[1],{x:40,y:34});Object.assign(enemy,{x:40,y:34,attackCount:1});roundTick(t,()=>.5);assert.equal(v(t).resolve,0);
}
// Duplicate Commander: strongest nonstacking rally; recipient MP cooldown shared.
{
 const roster=[{name:'A',classId:'sword'},{name:'B',classId:'sword'},{name:'C',classId:'mage'},{name:'D',classId:'healer'}],s=E.initial(roster);
 for(const h of s.heroes.slice(0,2)){h.jobWins=E.rankCost(99);h.points=75;for(const id of arts)h.abilityRanks[id]=2;for(let k=0;k<7;k++)for(let i=0;i<E.VG_MAX[k];i++)assert(E.investSpecialization(s,h.id,'commander',k));h.abilityAuto.iron_aegis=false;h.abilityAuto.crescent_slash=false}
 fight(s);for(const x of s.heroes.slice(2)){disable(x);x.mp=0}v(s,0).resolve=v(s,1).resolve=100;
 roundTick(s,()=>.5);
 for(const i of [2,3]){const u=s.combat.party[i];assert(u.battleRally);assert(u.battleRally.base<=.28+1e-9);assert.equal(u.rallyManaReady,5);assert.equal(s.heroes[i].mp,4)} // 2 order + 2 basic
 assert(E.valid(s));
}
// Actual slot read/write with independent slots and imported old investment.
{
 const Saves=require('./dist/saves'),{storage:storage}=H.memoryStorage();
 for(let i=1;i<=3;i++){const s=E.initial();delete s.vanguardVersion;s.heroes[0].artPaths={guard_break:[3,3,1]};s.heroes[0].points=i;s.savedAt=12345;const x=await H.seedLegacy(storage,i,s);await H.close(x.session)}
 for(let i=1;i<=3;i++){const state=Saves.read(storage,i);assert.equal(state.heroes[0].points,13+i);assert.equal(state.savedAt,12345);const x=await H.activate(storage,i);assert(Saves.write(x.session,x.state,12345).ok);await H.close(x.session);assert.equal(Saves.read(storage,i).heroes[0].points,13+i)}
}
// Rank/gear smoke matrix: actual generated items, saved encounter parity, bounds.
for(const branch of Object.keys(E.VANGUARD))for(const rank of [2,14,32,42,60,75,99])for(const geared of [false,true]){
 const s=setup(branch,rank),h=s.heroes[0],rand=rng(rank+314);
 if(geared)for(const slot of E.EQUIPMENT_SLOTS){const g=E.fieldGear(s,h,slot.id,30,'rare',rand);if(g)h.gear[slot.id]=g}
 fight(s,4,{atk:50});h.instincts={sword:[8,22,52,75].filter(x=>rank>=x).length};
 for(let n=0;n<30;n++){roundTick(s,rand);const a=s.combat.party[0];assert(h.mp>=0&&h.mp<=E.maxMP(h));if(a.vanguard){assert(a.vanguard.resolve>=0&&a.vanguard.resolve<=100);assert(a.vanguard.gained<=20)}assert(E.valid(s))}
 const copy=E.migrate(clone(s));assert.deepEqual(roundTick(s,rng(555)),roundTick(copy,rng(555)));assert.deepEqual(s,copy);
}
// Tuned costs cannot affect the founding Vanguard or other jobs.
{
 const s=E.initial(),h=s.heroes[0];assert.equal(E.mpCost(h,'guard_break'),10);assert.equal(E.mpCost(h,'iron_aegis'),14);
 for(const [branch,id,mp] of [['bastion','iron_aegis',9],['commander','guard_break',7],['retaliator','crescent_slash',11]])assert.equal(E.mpCost(setup(branch).heroes[0],id),mp);
}
// Render actual specialization markup in isolation (not a browser layout test).
{
 const fs=require('node:fs'),vm=require('node:vm'),src=fs.readFileSync(require('node:path').join(__dirname,'dist/game.js'),'utf8');
 const body=src.slice(src.indexOf('function vanguardPanel('),src.indexOf('function renderAbilities('));
 const s=setup('commander'),h=s.heroes[0],context={E,state:s,esc:x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;')};vm.createContext(context);vm.runInContext(body,context);
 const html=context.vanguardPanel(h);assert(html.includes('vg-selected'));assert(html.includes('Reset specialization (free)'));assert(html.includes('40 Resolve'));assert(html.includes('Another branch')||html.includes('Locked'));assert(html.includes('7 MP'));
 fight(s);assert(E.resetSpecialization(s,h.id));assert(context.vanguardPanel(h).includes('Reset queued'));assert(context.vanguardPanel(h).includes('disabled'));
}
console.log('42 rank/gear scenarios, tuned MP scoping, saved replay, specialization markup and queued controls passed.');
console.log('Vanguard: all 21 nodes, costs/gates, exclusivity, reset queue, explicit art swap, active/archived migration, missing record, validation, single-target counter, capstones, interception, Rally and serialized parity passed.');

})().catch(e=>{console.error(e);process.exitCode=1});
