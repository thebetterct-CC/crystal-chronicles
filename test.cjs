const assert=require('node:assert/strict'),E=require('./dist/engine');
assert.equal(E.DUNGEONS.length,18);
assert.equal(E.BIOMES.length,13);
const layouts=new Set(),types=new Set();let max=0,min=Infinity,branch=false;
for(let z=0;z<E.DUNGEONS.length;z++){const d=E.DUNGEONS[z];for(let seed=0;seed<300;seed++){
 const l=E.generateLayout(z,seed);assert(E.layoutValid(l));assert(l.floors.length>=d.minFloors&&l.floors.length<=d.maxFloors);
 const total=l.floors.reduce((a,f)=>a+f.cells.length,0);min=Math.min(min,total);max=Math.max(max,total);
 for(const [i,f] of l.floors.entries()){
  assert(f.cells.length>=d.minRooms&&f.cells.length<=d.maxRooms);
  f.cells.forEach(r=>{types.add(r.kind);if(f.cells.filter(a=>a.parent===r.id).length>1)branch=true;});
  for(let j=1;j<f.order.length;j++){
   const path=E.roomPath(f,f.order[j-1],f.order[j]);assert.equal(path[0],f.order[j-1]);assert.equal(path.at(-1),f.order[j]);
   for(let k=1;k<path.length;k++){const a=f.cells[path[k-1]],b=f.cells[path[k]];assert.equal(Math.abs(a.x-b.x)+Math.abs(a.y-b.y),1);assert(a.parent===b.id||b.parent===a.id)}
  }
  assert.equal(f.cells[f.order.at(-1)].kind,i===l.floors.length-1?'boss':'stairs');
 }
 if(z===0)layouts.add(JSON.stringify(l.floors[0].cells.map(r=>[r.x,r.y,r.parent])));
 assert.deepEqual(l,E.generateLayout(z,seed));
}}
assert.equal(min,5);assert.equal(max,24);assert(layouts.size>20);assert(branch);for(const t of ['cache','shrine','elite','stairs','boss'])assert(types.has(t));
let s=E.initial();assert(E.valid(s));assert.equal(s.phase,'travel');assert(!E.selectZone(s,1));
let phases=new Set();for(let i=0;i<1000;i++){phases.add(s.phase);E.tick(s,()=>.5)}for(const p of ['travel','explore','fight','loot','exit','return','rest'])assert(phases.has(p),'Phase missing '+p);
assert(s.totalKills>0);assert(s.unlocked>=1);assert(s.ember>=5);assert(s.heroes.every(h=>h.level>1));assert(s.trips>0);
assert(E.buySkill(s,'sword',0));assert(E.buyBless(s,'might'));assert(E.train(s,'mage'));
const old=s.zone,stage=s.stage;assert(E.selectZone(s,1));assert.equal(s.zone,old);assert.equal(s.stage,stage);assert.equal(s.queuedZone,1);assert(!s.autoRoute);
for(let i=0;i<10000&&s.queuedZone!==null;i++)E.tick(s,()=>.5);assert.equal(s.zone,1);assert.equal(s.queuedZone,null);assert.equal(s.pinnedZone,1);
E.setAutoRoute(s,true);assert(s.autoRoute);
s.running=false;let n=s.totalKills;E.simulate(s,120);assert.equal(s.totalKills,n);
s.running=true;E.simulate(s,500);assert(s.totalKills>n);
// v0.2 save migration, preserve character/item/currency and current room
const copy=JSON.parse(JSON.stringify(s));assert(E.valid(copy));delete copy.layout;delete copy.layoutVersion;delete copy.floor;delete copy.roomsDone;delete copy.floorsDone;copy.stage=3;copy.phase='fight';let oldGold=copy.gold,oldLevel=copy.heroes[0].level,oldKills=copy.totalKills;assert(E.valid(copy));E.migrate(copy);assert.equal(copy.phase,'fight');assert.equal(copy.stage,3);assert.equal(copy.gold,oldGold);assert.equal(copy.heroes[0].level,oldLevel);assert.equal(copy.totalKills,oldKills);assert(E.valid(copy));assert.equal(E.totalRooms(copy),5);assert(!E.valid({version:1}));
// High-strength expedition through the final three-floor location, including ascent.
let big=E.initial();big.unlocked=17;big.heroes.forEach(h=>{h.level=250;h.skills=[100,100,100];h.hp=E.stats(big,h).maxHP});big.phase='rest';big.phaseTotal=1;big.phaseLeft=1;E.selectZone(big,17);E.tick(big,()=>.5);assert.equal(big.zone,17);assert.equal(big.layout.floors.length,3);const seedBefore=big.layout.seed,floorCounts=big.layout.floors.map(f=>f.order.length),planned=E.totalRooms(big);
const down=new Set(),up=new Set();let saveVerified=false;
for(let i=0;i<10000&&big.phase!=='rest';i++){if(big.phase==='exit')up.add(big.floor);else down.add(big.floor);E.tick(big,()=>.5);if(!saveVerified&&big.floor===1){big=JSON.parse(JSON.stringify(big));assert(E.valid(big));assert.equal(big.layout.seed,seedBefore);E.migrate(big);saveVerified=true}}
assert.equal(big.phase,'rest');assert.equal(big.roomsDone,planned);assert.equal(big.floorsDone,3);assert.equal(big.clears[17],1);assert.equal(big.kills[E.DUNGEONS[17].boss],1);assert.equal(down.size,3);assert.equal(up.size,3);
s.autoEquip=false;E.simulate(s,600,()=>.5);assert(s.bag.length>0);assert(E.equip(s,s.bag[0].id));if(s.bag.length)assert(E.sell(s,s.bag[0].id));
const result=E.simulate(s,50000,()=>.5);assert.equal(result.seconds,28800);assert(s.bag.length<=60);assert(E.valid(s));
console.log('5,400 generated layouts verified; range 5–24 rooms, connected branching floors, 3-floor ascent/descent, routing, save migration, upgrades, loot, pause and offline cap passed.');
// Individual combatants: legacy encounter migration, target selection,
// ranged vs melee movement, cooldown, healing, rewards, and persistence.
const combat=E.initial();combat.phase='fight';combat.round=0;
const oldEnemy={...combat.enemy,hp:65};combat.enemy=oldEnemy;delete combat.combat;E.migrate(combat);
assert.equal(combat.combat.enemies.length,1);assert.equal(combat.combat.enemies[0].hp,65);
const unit=combat.combat.enemies[0];unit.maxHP=unit.hp=3000;unit.atk=10;unit.def=0;
const [kael,lyra,finn,mira]=combat.combat.party;
Object.assign(kael,{x:20,y:34});Object.assign(lyra,{x:20,y:15});Object.assign(finn,{x:20,y:54});Object.assign(mira,{x:12,y:34});
Object.assign(unit,{x:75,y:34,range:9});
let step=E.tick(combat,()=>.5);assert(kael.x>20);assert.equal(kael.action,'Advancing');assert.equal(step.damage,0);
combat.heroes[0].hp=20;
Object.assign(kael,{x:54,y:34});Object.assign(lyra,{x:48,y:20});Object.assign(finn,{x:45,y:54});Object.assign(mira,{x:35,y:34});Object.assign(unit,{x:61,y:34});
step=E.tick(combat,()=>.5);
assert(step.used.includes('Guard Break'));assert(step.used.includes('Starfire'));assert(step.used.includes('Twin Shot'));assert(step.used.includes('Dawnlight'));
assert(step.events.some(e=>e.type==='heal'&&e.to==='sword'&&e.amount>0));assert(unit.taunt>0);assert(kael.guard>0);assert(mira.cd>0);
const restored=JSON.parse(JSON.stringify(combat));assert(E.valid(restored));E.migrate(restored);assert.deepEqual(restored.combat,combat.combat);
step=E.tick(combat,()=>.5);assert(!step.used.includes('Guard Break'));assert(!step.used.includes('Twin Shot'));
// A clustered pair with distinct individual HP: ranged attack on weakest ratio,
// area damage, and a single bestiary/reward increment per defeated unit.
const multi=E.initial();multi.phase='fight';const first=multi.combat.enemies[0];Object.assign(first,{id:'e0',x:59,y:28,hp:400,maxHP:400,atk:0,def:0,weight:.5});
const second={...first,id:'e1',name:E.DUNGEONS[0].enemies[1],x:60,y:45,hp:30,maxHP:400,weight:.5};multi.combat.enemies=[first,second];
multi.combat.party.forEach((u,i)=>Object.assign(u,{x:49-i*2,y:20+i*8,cd:0}));
const hit=E.tick(multi,()=>.5);assert(hit.events.some(x=>x.from==='mage'&&x.to==='e0'));assert(hit.events.some(x=>x.from==='mage'&&x.to==='e1'));assert(hit.events.some(x=>x.from==='ranger'&&x.to==='e1'));assert(second.hp===0);assert(second.rewarded);assert.equal(multi.totalKills,1);assert.equal(multi.roomsDone,0);assert.equal(multi.phase,'fight');
for(let i=0;i<20&&multi.phase==='fight';i++)E.tick(multi,()=>.5);
assert.equal(multi.totalKills,2);assert.equal(multi.roomsDone,1);assert.equal(multi.phase,'loot');
console.log('Independent AI movement, melee/ranged range, role skills, healing, cooldowns, AoE, weak-target selection, per-enemy rewards and mid-fight save verified.');
// Paper doll: ownership, exact comparisons, swap/unequip, full-bag protection, per-hero automation.
const armory=E.initial(),hero=armory.heroes[0];armory.autoEquip=false;
const oldWeapon={id:1001,hero:'sword',slot:'weapon',name:'Old Blade',rarity:'common',level:1,atk:3,def:0,hp:0};
const newWeapon={...oldWeapon,id:1002,name:'New Blade',atk:11};
const other={...newWeapon,id:1003,hero:'mage'};
hero.gear.weapon=oldWeapon;armory.bag=[newWeapon,other];
const difference=E.gearComparison(armory,hero,newWeapon);assert.deepEqual(difference,{atk:8,def:0,maxHP:0});assert.equal(E.gearComparison(armory,hero,other),null);
assert(!E.equip(armory,1003,'sword'));assert(E.equip(armory,1002,'sword'));assert.equal(hero.gear.weapon.id,1002);assert(armory.bag.some(g=>g.id===1001));
assert(E.unequip(armory,'sword','weapon'));assert.equal(hero.gear.weapon,null);assert(armory.bag.some(g=>g.id===1002));assert(!E.unequip(armory,'sword','weapon'));
assert(E.equip(armory,1002,'sword'));while(armory.bag.length<60)armory.bag.push({...other,id:2000+armory.bag.length});
assert(!E.unequip(armory,'sword','weapon'));assert.equal(hero.gear.weapon.id,1002);
assert(!E.autoEquipEnabled(armory,hero));assert(E.setHeroAutoEquip(armory,hero.id,true));assert(E.autoEquipEnabled(armory,hero));assert(!E.autoEquipEnabled(armory,armory.heroes[1]));
const copyArmory=JSON.parse(JSON.stringify(armory));assert(E.valid(copyArmory));assert(E.autoEquipEnabled(copyArmory,copyArmory.heroes[0]));
assert(E.setHeroAutoEquip(armory,hero.id,null));assert(!E.autoEquipEnabled(armory,hero));armory.autoEquip=true;assert(E.autoEquipEnabled(armory,hero));
console.log('Paper doll ownership, precise stat deltas, gear swapping, unequip, bag capacity protection, and per-hero auto-equip persistence verified.');
const forage=E.initial();forage.autoEquip=false;E.setHeroAutoEquip(forage,'sword',true);E.simulate(forage,500,()=>.01);assert(forage.heroes[0].gear.weapon);assert(forage.heroes.slice(1).every(h=>!h.gear.weapon&&!h.gear.armor));console.log('Loot generation respects individual auto-equip overrides.');
