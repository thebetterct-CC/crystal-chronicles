(async()=>{
const {roundTick}=require('./test-round-helper.cjs');
const assert=require('node:assert/strict'),E=require('./dist/engine');
const LAST=E.DUNGEONS.length-1,FIRST_BIOME=E.biomeZones(0);assert.equal(E.DUNGEONS.length,232);
const freshInitial=E.initial;function fullyLearned(roster){const state=freshInitial(roster);for(const h of state.heroes)for(const a of E.activeAbilities(h))h.abilityRanks[a.id]=1;return state}
const unlockAll=s=>{for(const h of s.heroes)for(const a of E.activeAbilities(h))h.abilityRanks[a.id]=1;return s};
assert.equal(E.BIOMES.length,13);
const Atlas=require('./dist/atlas');
let atlasTotal=0;
for(let biome=0;biome<E.BIOMES.length;biome++){
 const ids=E.biomeZones(biome),route=Atlas.biomeRoute(biome,ids.length);
 assert.equal(route.length,ids.length+1);assert.deepEqual(route,Atlas.biomeRoute(biome,ids.length));
 for(let i=1;i<route.length;i++){
  const [x,y]=route[i];assert(x>=35&&x<=350&&y>=25&&y<=185);
  assert.equal(E.DUNGEONS[ids[i-1]].localIndex,i-1);
  for(let j=1;j<i;j++)assert(Math.hypot(x-route[j][0],y-route[j][1])>=30,'Atlas markers must not overlap');
 }
 atlasTotal+=route.length-1;
}
assert.equal(atlasTotal,232);
assert.equal(Atlas.markerState({clears:{4:true},unlocked:2},4),'cleared');
assert.equal(Atlas.markerState({clears:{},unlocked:2},2),'open');
assert.equal(Atlas.markerState({clears:{},unlocked:2},3),'locked');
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
// Reproduce procedural floor layouts alongside the seeded combat rolls.
const defaultLayoutRandom=Math.random;let layoutSeed23=19239;
Math.random=()=>((layoutSeed23=(Math.imul(layoutSeed23,1664525)+1013904223)>>>0)/4294967296);
let s=fullyLearned();assert(E.valid(s));assert.equal(s.phase,'travel');assert(!E.selectBiome(s,0));
let phases=new Set();for(let i=0;i<1000;i++){phases.add(s.phase);E.tick(s,()=>.5)}for(const p of ['travel','explore','fight','loot','exit','rest'])assert(phases.has(p),'Phase missing '+p);
assert(s.totalKills>0);assert(s.unlocked>=1);assert(s.crystals>=5);assert(s.heroes.every(h=>h.level>1));assert(s.trips>0);
assert(E.buySkill(s,'sword',0));assert(E.buyBless(s,'might'));{const h=s.heroes[1],cost=E.trainCost(h,'power'),gold=s.gold,atk=E.stats(s,h).atk;assert(E.train(s,h.id,'power'));assert.equal(s.gold,gold-cost);assert(E.stats(s,h).atk>atk);}
// Complete the first biome before requesting scaled biome farming.
let rs=19239;const earlyRand=()=>((rs=(Math.imul(rs,1664525)+1013904223)>>>0)/4294967296);
while(!E.biomeCompleted(s,0)&&s.seconds<72000){if(s.seconds%10===0){for(const h of s.heroes)for(const id of ['power','guard','vitality'])if(E.trainingRank(h,id)<3&&s.gold>=E.trainCost(h,id))E.train(s,h.id,id);if(s.stall&&s.expeditionMode==='recovery'&&s.phase==='rest')E.resumeProgression(s)}E.tick(s,earlyRand)}
assert(E.biomeCompleted(s,0));const old=s.zone,stage=s.stage,trips=s.trips;assert(E.selectBiome(s,0));assert.equal(s.zone,old);assert.equal(s.stage,stage);assert.equal(s.farmBiome,0);assert(!s.autoRoute);
for(let i=0;i<10000&&s.trips===trips;i++)E.tick(s,()=>.5);assert.equal(E.DUNGEONS[s.zone].terrain,0);assert.notEqual(s.zone,old);assert.equal(s.expeditionMode,'farm');assert.equal(s.expeditionLevel,E.partyLevel(s));assert(s.enemy.level>=E.partyLevel(s));
E.setAutoRoute(s,true);assert(s.autoRoute);
Math.random=defaultLayoutRandom;
s.running=false;s.speed=4;let beforeSeconds=s.seconds;E.simulate(s,120);assert.equal(s.seconds,beforeSeconds+120);assert.equal(s.running,true);assert.equal(s.speed,1);
let n=s.totalKills;E.simulate(s,500);assert(s.totalKills>n);
// v0.2 save migration, preserve character/item/currency and current room
const copy=JSON.parse(JSON.stringify(s));assert(E.valid(copy));delete copy.layout;delete copy.layoutVersion;delete copy.floor;delete copy.roomsDone;delete copy.floorsDone;copy.stage=3;copy.phase='fight';let oldGold=copy.gold,oldLevel=copy.heroes[0].level,oldKills=copy.totalKills;assert(E.valid(copy));E.migrate(copy);assert.equal(copy.phase,'fight');assert.equal(copy.stage,3);assert.equal(copy.gold,oldGold);assert.equal(copy.heroes[0].level,oldLevel);assert.equal(copy.totalKills,oldKills);assert(E.valid(copy));assert.equal(E.totalRooms(copy),5);assert(!E.valid({version:1}));
// High-strength expedition through the final three-floor location, including ascent.
let big=fullyLearned();big.unlocked=LAST;big.heroes.forEach(h=>{h.level=250;h.skills=[100,100,100];h.trainingRanks={power:30,vitality:30,guard:30,focus:20};h.hp=E.stats(big,h).maxHP});big.phase='rest';big.phaseTotal=1;big.phaseLeft=1;E.DUNGEONS.slice(0,LAST).forEach(d=>big.clears[d.id]=1);E.tick(big,()=>.5);assert.equal(big.zone,LAST);assert.equal(big.layout.floors.length,3);const seedBefore=big.layout.seed,floorCounts=big.layout.floors.map(f=>f.order.length),planned=E.totalRooms(big);
const down=new Set(),up=new Set();let saveVerified=false;
for(let i=0;i<10000&&big.phase!=='rest';i++){if(big.phase==='exit')up.add(big.floor);else down.add(big.floor);E.tick(big,()=>.5);if(!saveVerified&&big.floor===1){big=JSON.parse(JSON.stringify(big));assert(E.valid(big));assert.equal(big.layout.seed,seedBefore);E.migrate(big);saveVerified=true}}
assert.equal(big.phase,'rest');assert.equal(big.roomsDone,planned);assert.equal(big.floorsDone,3);assert.equal(big.clears[LAST],1);assert.equal(big.kills[E.DUNGEONS[LAST].boss],1);assert.equal(down.size,3);assert.equal(up.size,3);
s.autoEquip=false;s.autoSell=false;E.simulate(s,1800,()=>.5);assert(s.bag.length>0);assert(E.equip(s,s.bag[0].id));if(s.bag.length)assert(E.sell(s,s.bag[0].id));
const result=E.simulate(s,50000,()=>.5);assert.equal(result.seconds,28800);assert(s.bag.length<=E.BAG_CAPACITY);assert(E.valid(s));
console.log('69,600 generated layouts verified; range 5–24 rooms, connected branching floors, 3-floor ascent/descent, routing, save migration, upgrades, loot, fixed-time and offline cap passed.');
// Individual combatants: legacy encounter migration, target selection,
// ranged vs melee movement, cooldown, healing, rewards, and persistence.
const combat=fullyLearned();combat.phase='fight';combat.round=0;
const oldEnemy={...combat.enemy,hp:65};combat.enemy=oldEnemy;delete combat.combat;E.migrate(combat);
assert.equal(combat.combat.enemies.length,1);assert.equal(combat.combat.enemies[0].hp,65);
const unit=combat.combat.enemies[0];unit.maxHP=unit.hp=3000;unit.atk=10;unit.def=0;
const [kael,lyra,finn,mira]=combat.combat.party;
Object.assign(kael,{x:20,y:34});Object.assign(lyra,{x:20,y:15});Object.assign(finn,{x:20,y:54});Object.assign(mira,{x:12,y:34});
Object.assign(unit,{x:75,y:34,range:9});
let step=roundTick(combat,()=>.5);assert(kael.x>20);assert.equal(kael.action,'Advancing');assert.equal(step.damage,0);
combat.heroes[0].hp=20;E.setAbilityAuto(combat,'sword','iron_aegis',false);
Object.assign(kael,{x:54,y:34});Object.assign(lyra,{x:48,y:20});Object.assign(finn,{x:45,y:54});Object.assign(mira,{x:35,y:34});Object.assign(unit,{x:61,y:34});
step=roundTick(combat,()=>.5);
assert(step.used.includes('Guard Break'));assert(step.used.includes('Starfire'));assert(step.used.includes('Twin Shot'));assert(step.used.includes('Dawnlight'));
assert(step.events.some(e=>e.type==='heal'&&e.to==='sword'&&e.amount>0));assert(unit.taunt>0);assert(kael.guard>0);assert(mira.cd>0);
const restored=JSON.parse(JSON.stringify(combat));assert(E.valid(restored));E.migrate(restored);assert.deepEqual(restored.combat,combat.combat);
step=roundTick(combat,()=>.5);assert(!step.used.includes('Guard Break'));assert(!step.used.includes('Twin Shot'));
// A clustered pair with distinct individual HP: ranged attack on weakest ratio,
// area damage, and a single bestiary/reward increment per defeated unit.
const multi=fullyLearned();multi.phase='fight';const first=multi.combat.enemies[0];Object.assign(first,{id:'e0',x:59,y:28,hp:400,maxHP:400,atk:0,def:0,weight:.5});
const second={...first,id:'e1',name:E.DUNGEONS[0].enemies[1],x:60,y:45,hp:30,maxHP:400,weight:.5};multi.combat.enemies=[first,second];
multi.combat.party.forEach((u,i)=>Object.assign(u,{x:49-i*2,y:20+i*8,cd:0}));
const hit=roundTick(multi,()=>.5);assert(hit.events.some(x=>x.from==='mage'&&x.to==='e0'));assert(hit.events.some(x=>x.from==='mage'&&x.to==='e1'));assert(hit.events.some(x=>x.from==='ranger'&&x.to==='e1'));assert(second.hp===0);assert(second.rewarded);assert.equal(multi.totalKills,1);assert.equal(multi.roomsDone,0);assert.equal(multi.phase,'fight');
for(let i=0;i<20&&multi.phase==='fight';i++)roundTick(multi,()=>.5);
assert.equal(multi.totalKills,2);assert.equal(multi.roomsDone,1);assert.equal(multi.phase,'loot');
console.log('Independent AI movement, melee/ranged range, role skills, healing, cooldowns, AoE, weak-target selection, per-enemy rewards and mid-fight save verified.');
// Paper doll: ownership, exact comparisons, swap/unequip, full-bag protection, per-hero automation.
const armory=fullyLearned(),hero=armory.heroes[0];armory.autoEquip=false;armory.autoSell=false;
const oldWeapon={id:1001,hero:'sword',slot:'weapon',name:'Old Blade',rarity:'common',level:1,atk:3,def:0,hp:0};
const newWeapon={...oldWeapon,id:1002,name:'New Blade',atk:11};
const other={...newWeapon,id:1003,hero:'mage'};
hero.gear.weapon=oldWeapon;armory.bag=[newWeapon,other];
const difference=E.gearComparison(armory,hero,newWeapon);assert.deepEqual(difference,{atk:8,def:0,maxHP:0});assert.deepEqual(E.gearComparison(armory,hero,other),difference);
assert(E.equip(armory,1003,'sword'));assert(E.equip(armory,1002,'sword'));assert.equal(hero.gear.weapon.id,1002);assert(armory.bag.some(g=>g.id===1001));
assert(E.unequip(armory,'sword','weapon'));assert.equal(hero.gear.weapon,null);assert(armory.bag.some(g=>g.id===1002));assert(!E.unequip(armory,'sword','weapon'));
assert(E.equip(armory,1002,'sword'));while(armory.bag.length<E.BAG_CAPACITY)armory.bag.push({...other,id:2000+armory.bag.length});
assert(!E.unequip(armory,'sword','weapon'));assert.equal(hero.gear.weapon.id,1002);
assert(!E.autoEquipEnabled(armory,hero));assert(E.setHeroAutoEquip(armory,hero.id,true));assert(E.autoEquipEnabled(armory,hero));assert(!E.autoEquipEnabled(armory,armory.heroes[1]));
const copyArmory=JSON.parse(JSON.stringify(armory));assert(E.valid(copyArmory));assert(E.autoEquipEnabled(copyArmory,copyArmory.heroes[0]));
assert(E.setHeroAutoEquip(armory,hero.id,null));assert(!E.autoEquipEnabled(armory,hero));armory.autoEquip=true;assert(E.autoEquipEnabled(armory,hero));
console.log('Paper doll ownership, precise stat deltas, gear swapping, unequip, bag capacity protection, and per-hero auto-equip persistence verified.');
const forage=fullyLearned();forage.autoEquip=false;E.setHeroAutoEquip(forage,'sword',true);E.simulate(forage,500,()=>.04);assert(forage.heroes[0].gear.weapon);assert(forage.heroes.slice(1).every(h=>!h.gear.weapon&&!h.gear.armor));console.log('Loot generation respects individual auto-equip overrides.');
// Seven functional gear types, capacity 700, legacy-save migration, independent slot persistence.
assert.equal(E.BAG_CAPACITY,700);assert.equal(E.EQUIPMENT_SLOTS.length,7);
const legacyGear=fullyLearned();legacyGear.heroes[0].gear={weapon:oldWeapon,armor:null};delete legacyGear.heroes[0].name;delete legacyGear.heroes[0].classId;const legacyStats=E.stats(legacyGear,legacyGear.heroes[0]);
E.migrate(legacyGear);assert.equal(legacyGear.heroes[0].gear.weapon,oldWeapon);assert.equal(Object.keys(legacyGear.heroes[0].gear).length,7);assert.deepEqual(E.stats(legacyGear,legacyGear.heroes[0]),legacyStats);
const gearState=fullyLearned(),gHero=gearState.heroes[0],baseStats=E.stats(gearState,gHero);let id=3000;for(const slot of E.EQUIPMENT_SLOTS){const g=E.generateGear(id++,gHero.id,slot.id,20,'rare');assert(g.name&&g.atk+g.def+g.hp>0);gearState.bag.push(g);assert(E.equip(gearState,g.id,gHero.id));assert.equal(gHero.gear[slot.id].id,g.id)}
assert(E.stats(gearState,gHero).atk>baseStats.atk);assert(E.stats(gearState,gHero).def>baseStats.def);assert(E.stats(gearState,gHero).maxHP>baseStats.maxHP);assert(E.unequip(gearState,gHero.id,'head'));assert.equal(gHero.gear.head,null);
const lootState=fullyLearned();lootState.autoEquip=false;lootState.autoSell=false;E.simulate(lootState,28800);assert(lootState.bag.length<=E.BAG_CAPACITY);assert(lootState.lootCount>200);assert(new Set(lootState.bag.map(g=>g.slot)).size===7);
const allTypes=new Set(Array.from({length:100},(_,i)=>E.chooseGearSlot(()=>i/100)));assert.equal(allTypes.size,7);
const Saves=require('./dist/saves'),SH=require('./test-save-harness.cjs'),{storage,data:memory}=SH.memoryStorage(),locks=SH.lockManager();
const legacy=fullyLearned();legacy.gold=4321;legacy.savedAt=123456789;legacy.heroes[0].gear={weapon:oldWeapon,armor:null};delete legacy.heroes[0].name;delete legacy.heroes[0].classId;storage.setItem(E.SAVE_KEY,JSON.stringify(legacy));
assert.equal(Saves.migrateLegacy(storage).status,'available');assert.equal(Saves.read(storage,1).gold,4321);assert.equal(Saves.read(storage,1).savedAt,123456789);assert.equal(Saves.read(storage,1).heroes[0].gear.weapon.id,oldWeapon.id);assert.equal(Saves.inspect(storage,2).status,'empty');assert.equal(Saves.inspect(storage,3).status,'empty');
const slot1=await SH.open(storage,1,locks);assert.equal((await Saves.startNew(slot1)).reason,'replacement_confirmation_required');const activated=await Saves.activate(slot1);assert(activated.ok);assert.equal(activated.state.version,2);assert.equal(activated.state.gold,4321);await SH.close(slot1);
const slot2=await SH.open(storage,2,locks);
const roster=[{name:'Aster',classId:'mage'},{name:'Iris',classId:'mage'},{name:'Orin',classId:'sword'},{name:'Lumen',classId:'healer'}];
assert(E.validRoster(roster));assert(!E.validRoster([{name:'X',classId:'bad'}]));const created=await Saves.startNew(slot2,false,555,roster);assert(created.ok,created.reason);const custom=unlockAll(created.state);assert.equal(custom.heroes[0].hp,70);assert.equal(E.def(custom.heroes[0]).job,'Arcanist');assert.equal(E.def(custom.heroes[2]).job,'Vanguard');assert.equal(E.def(custom.heroes[0]).name,'Aster');assert.equal(new Set(custom.heroes.map(h=>h.id)).size,4);
custom.phase='fight';const cEnemy=custom.combat.enemies[0];Object.assign(cEnemy,{hp:4000,maxHP:4000,x:60,y:34,def:0,atk:5,range:9});custom.combat.enemies=[cEnemy];custom.combat.party.forEach(a=>Object.assign(a,{x:53,y:34,cd:0}));custom.heroes[2].hp=30;
E.setAbilityAuto(custom,'ranger','iron_aegis',false);const skills=roundTick(custom,()=>.5);assert(skills.events.some(e=>e.from==='sword'&&e.skill==='Starfire'));assert(skills.events.some(e=>e.from==='mage'&&e.skill==='Starfire'));assert(skills.events.some(e=>e.from==='ranger'&&e.skill==='Guard Break'));assert(skills.events.some(e=>e.from==='healer'&&e.skill==='Dawnlight'));assert.equal(cEnemy.tauntedBy,'ranger');
const classGear=E.generateGear(4444,custom.heroes[0].id,'weapon',10,'rare',custom.heroes[0].classId);assert.equal(classGear.name,'Dewfall Weapon');assert.equal(classGear.hero,'sword');
custom.gold=999;assert(Saves.write(slot2,custom,777).ok);assert.equal(Saves.read(storage,2).heroes[0].name,'Aster');assert.equal(Saves.read(storage,2).gold,999);assert.equal(Saves.read(storage,1).gold,4321);assert.equal(Saves.read(storage,2).savedAt,777);const slot3=await SH.open(storage,3,locks);assert((await Saves.startNew(slot3,false,888)).ok);await SH.close(slot3);assert.equal(Saves.slots(storage).filter(s=>s.status==='saved').length,3);
assert.equal((await Saves.startNew(slot2,false,999)).reason,'replacement_confirmation_required');assert((await Saves.startNew(slot2,true,999)).ok);await SH.close(slot2);assert.equal(Saves.read(storage,2).gold,0);assert.equal(Saves.read(storage,1).gold,4321);assert.equal(Saves.migrateLegacy(storage).status,'already');assert(memory.has(E.SAVE_KEY));
console.log('Seven gear types, 700-item limit, duplicate-class combat, biome loot, legacy migration, custom party persistence, three independent save slots and overwrite protection verified.');

// Auto-sell uses each owner's slot and the established gear score, not item level.
const merchant=fullyLearned(),mHero=merchant.heroes[0],mOther=merchant.heroes[1];
const blade=(id,atk,hero='sword',level=1)=>({id,hero,slot:'weapon',name:'Blade '+id,rarity:'common',level,atk,def:0,hp:0});
const original=blade(6000,6),weak=blade(6001,3,'sword',99),equal=blade(6002,6),better=blade(6003,10);
assert(merchant.autoSell);assert(E.receiveGear(merchant,original));assert.equal(mHero.gear.weapon.id,6000);
assert(E.receiveGear(merchant,weak));assert(E.receiveGear(merchant,equal));assert.equal(merchant.autoSellCount,2);assert.equal(merchant.bag.length,0);
assert.equal(merchant.gold,E.value(weak)+E.value(equal));assert.equal(merchant.gold,merchant.totalGold);
assert(E.receiveGear(merchant,better));assert.equal(mHero.gear.weapon.id,6003);assert.equal(merchant.autoSellCount,3);assert.equal(merchant.gold,E.value(weak)+E.value(equal)+E.value(original));
assert(E.receiveGear(merchant,blade(6004,2,'mage')));assert.equal(mOther.gear.weapon.id,6004);assert.equal(merchant.bag.length,0);
assert(E.setHeroAutoEquip(merchant,'sword',false));assert(E.receiveGear(merchant,blade(6005,11)));assert(E.receiveGear(merchant,blade(6006,12)));assert(E.receiveGear(merchant,blade(6007,11)));assert(E.receiveGear(merchant,blade(6008,12)));
assert.equal(mHero.gear.weapon.id,6003);assert.deepEqual(merchant.bag.map(g=>g.id),[6006]);
assert(E.setHeroAutoEquip(merchant,'sword',true));assert.equal(mHero.gear.weapon.id,6006);assert.equal(merchant.bag.length,0);
assert(E.unequip(merchant,'sword','weapon'));assert(merchant.bag[0].kept);assert(E.receiveGear(merchant,blade(6009,20)));assert.equal(mHero.gear.weapon.id,6009);assert.equal(merchant.bag[0].id,6006);assert(merchant.bag[0].kept);
assert(E.equip(merchant,6006,'sword'));assert.equal(mHero.gear.weapon.id,6006);assert(!mHero.gear.weapon.kept);assert.equal(merchant.bag[0].id,6009); // Manual downgrade doesn't destroy the stronger item.
E.setAutoSell(merchant,false);assert(E.receiveGear(merchant,blade(6010,2)));assert(merchant.bag.some(g=>g.id===6010));const salesBefore=merchant.autoSellCount;E.setAutoSell(merchant,true);assert(!merchant.bag.some(g=>g.id===6010));assert.equal(merchant.autoSellCount,salesBefore+1);
E.setPartyAutoEquip(merchant,false);assert(E.setHeroAutoEquip(merchant,'sword',null));assert(E.receiveGear(merchant,blade(6011,25)));assert.equal(mHero.gear.weapon.id,6006);
E.setPartyAutoEquip(merchant,true);assert.equal(mHero.gear.weapon.id,6011);assert.equal(merchant.bag.length,0);
assert.equal(merchant.autoSellGold,merchant.gold);assert.equal(merchant.lootCount,12);
// Old campaign cleanup: protect equipped equipment and keep upgrades for manual heroes.
const older=fullyLearned();delete older.autoSell;delete older.autoSellCount;delete older.autoSellGold;older.autoEquip=false;older.heroes[0].gear.weapon=blade(6100,8);
older.bag=[blade(6101,4),blade(6102,9),blade(6103,11),blade(6104,11),blade(6105,3,'mage')];
const oldCopy=JSON.parse(JSON.stringify(older));E.migrate(oldCopy);assert.equal(oldCopy.heroes[0].gear.weapon.id,6100);assert.equal(oldCopy.autoSellCount,3);assert.equal(oldCopy.gold,36);assert.deepEqual(oldCopy.bag.map(g=>g.id),[6103,6105]);E.migrate(oldCopy);assert.equal(oldCopy.gold,36);
const autoCopy=JSON.parse(JSON.stringify(older));autoCopy.autoEquip=true;E.migrate(autoCopy);assert.equal(autoCopy.heroes[0].gear.weapon.id,6103);assert.equal(autoCopy.heroes[1].gear.weapon.id,6105);assert.equal(autoCopy.bag.length,0);
const persisted=JSON.parse(JSON.stringify(merchant));E.migrate(persisted);assert.deepEqual(persisted,merchant);
// Offline and live use the same drop path; with auto-equip on, no ordinary trash remains.
const idle=fullyLearned();const idleSummary=E.simulate(idle,28800,()=>.5);assert(idle.lootCount>0);assert(idleSummary.sold>0);assert.equal(idleSummary.sold,idle.autoSellCount);assert.equal(idleSummary.saleGold,idle.autoSellGold);assert(idle.bag.every(g=>!E.autoSellRarity(idle,g.rarity)||g.kept));
const manual=fullyLearned();E.setPartyAutoEquip(manual,false);E.simulate(manual,28800);assert(manual.bag.length<=E.BAG_CAPACITY);assert(manual.autoSellCount>0);const sellable=manual.bag.filter(g=>E.autoSellRarity(manual,g.rarity));assert.equal(new Set(sellable.map(g=>g.hero+':'+g.slot+':'+g.setId)).size,sellable.length);
console.log('Auto-sale, equal gear, per-owner/slot isolation, upgrades, manual overrides, protected unequip, old-save migration, gold accounting and offline loot verified.');

// Class ability system: independent toggles, cooldowns, actual effects, save compatibility.
assert.equal(Object.values(E.ABILITIES).flat().length,12);assert.equal(new Set(Object.values(E.ABILITIES).flat().map(a=>a.id)).size,12);
function scenario(classId,only,foes=1){
 const s=fullyLearned();s.phase='fight';s.round=0;s.autoEquip=false;
 const h=s.heroes.find(h=>h.classId===classId),u=s.combat.party.find(a=>a.id===h.id);
 for(const hero of s.heroes)for(const a of E.activeAbilities(hero))assert(E.setAbilityAuto(s,hero.id,a.id,hero===h&&a.id===only));
 for(const hero of s.heroes)if(hero!==h){hero.hp=classId==='healer'?E.stats(s,hero).maxHP:0;s.combat.party.find(a=>a.id===hero.id).stun=999;}
 Object.assign(u,{x:52,y:34,px:52,py:34});
 const first=s.combat.enemies[0];Object.assign(first,{id:'e0',hp:5000,maxHP:5000,atk:10,def:0,x:59,y:34,px:59,py:34,range:9,weight:1/foes,boss:false,elite:false,mark:0,chill:0});
 s.combat.enemies=Array.from({length:foes},(_,i)=>({...first,id:'e'+i,x:59+i*3,y:34+i*3}));
 return {s,h,u,e:s.combat.enemies[0]};
}
let q=scenario('sword','guard_break');let r=roundTick(q.s,()=>.5);assert.deepEqual(r.used,['Guard Break']);assert.equal(q.u.guard,3);assert.equal(q.e.taunt,3);assert.equal(q.e.tauntedBy,q.h.id);assert.equal(E.abilityCooldown(q.s,q.h,'guard_break'),3);assert.equal(q.h.abilityUses.guard_break,1);
r=roundTick(q.s,()=>.5);assert(!r.used.length);assert(r.events.some(x=>x.from===q.h.id&&x.type==='attack'&&!x.skill));assert.equal(E.abilityCooldown(q.s,q.h,'guard_break'),2);
// An off/on toggle does not reset a running cooldown.
assert(E.setAbilityAuto(q.s,q.h.id,'guard_break',false));assert(E.setAbilityAuto(q.s,q.h.id,'guard_break',true));assert.equal(E.abilityCooldown(q.s,q.h,'guard_break'),2);r=roundTick(q.s,()=>.5);assert(!r.used.length);r=roundTick(q.s,()=>.5);assert(r.used.includes('Guard Break'));
q=scenario('sword','iron_aegis');q.h.hp=40;const buddy=q.s.heroes[1];buddy.hp=E.stats(q.s,buddy).maxHP;Object.assign(q.s.combat.party[1],{x:52,y:40,stun:0});r=roundTick(q.s,()=>.5);assert(r.used.includes('Iron Aegis'));assert.equal(q.u.guard,4);assert.equal(q.s.combat.party[1].ward,3);assert(r.events.some(x=>x.type==='buff'&&x.to===buddy.id));assert.equal(q.u.cooldowns.iron_aegis,6);
q=scenario('sword','crescent_slash',2);r=roundTick(q.s,()=>.5);assert(r.used.includes('Crescent Slash'));assert.equal(r.events.filter(x=>x.skill==='Crescent Slash'&&x.type==='attack').length,2);
q=scenario('sword','crescent_slash',1);r=roundTick(q.s,()=>.5);assert(!r.used.includes('Crescent Slash'));
q=scenario('mage','starfire',2);r=roundTick(q.s,()=>.5);assert.equal(r.events.filter(x=>x.skill==='Starfire').length,2);
q=scenario('mage','frostbind');const normal=scenario('mage',null);r=roundTick(q.s,()=>.5);const normalR=roundTick(normal.s,()=>.5);assert(r.used.includes('Frostbind'));assert.equal(q.e.chill,3);assert(r.events.find(x=>x.type==='hurt').amount<normalR.events.find(x=>x.type==='hurt').amount);
q=scenario('mage','rift_bolt');r=roundTick(q.s,()=>.5);assert(r.used.includes('Rift Bolt'));assert(r.damage>E.stats(q.s,q.h).atk);
q=scenario('ranger','twin_shot');r=roundTick(q.s,()=>.5);assert.equal(r.events.filter(x=>x.skill==='Twin Shot').length,2);assert.equal(q.h.abilityUses.twin_shot,1);
q=scenario('ranger','hunters_mark');r=roundTick(q.s,()=>.5);assert(r.used.includes('Hunter’s Mark'));assert.equal(q.e.mark,4);const marked=roundTick(q.s,()=>.5);const unmarked=roundTick(scenario('ranger',null).s,()=>.5);assert(marked.damage>unmarked.damage);
q=scenario('ranger','volley',2);r=roundTick(q.s,()=>.5);assert.equal(r.events.filter(x=>x.skill==='Volley').length,2);
q=scenario('healer','dawnlight');q.h.hp=40;r=roundTick(q.s,()=>.5);assert(r.used.includes('Dawnlight'));assert(r.events.some(x=>x.type==='heal'&&x.to===q.h.id));assert.equal(q.u.cooldowns.dawnlight,2);
q=scenario('healer','sanctuary');q.h.hp=40;q.s.heroes[0].hp=50;Object.assign(q.s.combat.party[0],{x:50,y:30});r=roundTick(q.s,()=>.5);assert(r.used.includes('Sanctuary'));assert.equal(r.events.filter(x=>x.skill==='Sanctuary'&&x.type==='heal').length,2);
q=scenario('healer','radiant_ward');q.h.hp=55;r=roundTick(q.s,()=>.5);assert(r.used.includes('Radiant Ward'));assert.equal(q.u.ward,3);assert(r.events.some(x=>x.type==='buff'&&x.to===q.h.id));
q=scenario('healer',null);q.h.hp=40;r=roundTick(q.s,()=>.5);assert.equal(r.used.length,0);assert(r.events.some(x=>x.type==='attack'&&x.from===q.h.id));assert(!E.setAbilityAuto(q.s,q.h.id,'starfire',true));assert(!E.setAbilityAuto(q.s,q.h.id,'dawnlight','false'));
// Priorities and one action per hero per round, independent duplicate-class settings.
const twins=fullyLearned([{name:'A',classId:'mage'},{name:'B',classId:'mage'},{name:'C',classId:'sword'},{name:'D',classId:'healer'}]);twins.phase='fight';const foe=twins.combat.enemies[0];Object.assign(foe,{hp:10000,maxHP:10000,atk:2,def:0,x:60,y:34,boss:true});twins.combat.enemies=[foe];twins.combat.party.forEach(a=>Object.assign(a,{x:53,y:34}));
E.setAbilityAuto(twins,'sword','starfire',false);assert(!E.abilityEnabled(twins.heroes[0],'starfire'));assert(E.abilityEnabled(twins.heroes[1],'starfire'));r=roundTick(twins,()=>.5);assert(!r.events.some(x=>x.from==='sword'&&x.skill==='Starfire'));assert(r.events.some(x=>x.from==='mage'&&x.skill==='Starfire'));assert(r.events.some(x=>x.from==='sword'&&x.skill==='Frostbind'));
for(const h of twins.heroes){const names=new Set(r.events.filter(e=>e.from===h.id&&e.skill).map(e=>e.skill));assert(names.size<=1)}
const savedTwins=JSON.parse(JSON.stringify(twins));E.migrate(savedTwins);assert.deepEqual(savedTwins,twins);
const legacyAbilities=JSON.parse(JSON.stringify(twins));for(const h of legacyAbilities.heroes){delete h.abilityAuto;delete h.abilityUses}for(const a of legacyAbilities.combat.party){delete a.cooldowns;delete a.ward;a.cd=1}for(const e of legacyAbilities.combat.enemies){delete e.chill;delete e.mark}
E.migrate(legacyAbilities);assert.equal(legacyAbilities.combat.party[0].cooldowns.starfire,1);assert.equal(legacyAbilities.combat.party[2].cooldowns.guard_break,1);assert(E.abilityEnabled(legacyAbilities.heroes[0],'starfire'));assert.deepEqual(legacyAbilities.heroes[0].gear,twins.heroes[0].gear);assert(E.valid(legacyAbilities));
const offlineAbilities=fullyLearned();for(const h of offlineAbilities.heroes)for(const a of E.activeAbilities(h))E.setAbilityAuto(offlineAbilities,h.id,a.id,false);E.simulate(offlineAbilities,1200,()=>.5);assert(offlineAbilities.totalKills>0);assert(offlineAbilities.heroes.every(h=>Object.values(h.abilityUses).every(n=>n===0)));
E.setAbilityAuto(offlineAbilities,'mage','rift_bolt',true);E.simulate(offlineAbilities,1200,()=>.5);assert(offlineAbilities.heroes[1].abilityUses.rift_bolt>0);assert.equal(offlineAbilities.heroes[1].abilityUses.starfire,0);
console.log('All 12 active abilities, triggered effects, per-hero toggles, actual cooldowns, fallback attacks, duplicate classes, migration and offline use verified.');

// v0.9: deterministic large packs, pacing, boss adds, one-time rewards
// and preservation of the victory hold across save/load.
const oldRandom=Math.random;let randomSeed=123456;
const rand09=()=>((randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0)/4294967296);
Math.random=rand09;
try{
 const timings={encounter:[],elite:[],boss:[],stairs:[]};let sawEight=false;
 for(let trial=0;trial<18;trial++){
  let fresh=fullyLearned(),fightRound=0,packSize=0;
  for(let secs=0;secs<4500&&fresh.totalClears<4;secs++){
   const was=fresh.phase,r=E.currentRoom(fresh),kind=r.kind;
   if(was==='fight'){
    const pack=fresh.combat.enemies;
    if(fresh.round===0){
     fightRound=0;packSize=pack.length;
     if(kind==='boss'){assert(packSize>=4&&packSize<=6);assert.equal(pack.filter(e=>e.boss).length,1)}
     else if(['elite','stairs'].includes(kind)){assert(packSize>=6&&packSize<=8);if(packSize===8){sawEight=true;const copy=JSON.parse(JSON.stringify(fresh));assert(E.valid(copy));E.migrate(copy);assert.deepEqual(copy.combat,fresh.combat)}}
     else assert(packSize>=4&&packSize<=6);
     assert.equal(new Set(pack.map(e=>e.id)).size,pack.length)
    }
    fightRound++;
   }
   E.tick(fresh,rand09);
   if(was==='fight'&&fresh.phase==='loot'){
    timings[kind]?.push(fightRound);assert.equal(fresh.phaseLeft,3);
    assert(fresh.combat.enemies.every(e=>e.hp===0&&e.rewarded));
    const kills=fresh.totalKills,gold=fresh.gold,copy=JSON.parse(JSON.stringify(fresh));assert(E.valid(copy));E.migrate(copy);E.tick(copy,rand09);assert.equal(copy.totalKills,kills);assert.equal(copy.gold,gold);assert.equal(copy.phaseLeft,2);
   }
  }
  assert(fresh.totalClears>=1,'Fresh party should clear Mosslight');
 }
 assert(sawEight,'Encounter generation should reach eight enemies');
 const avg=a=>a.reduce((n,v)=>n+v,0)/a.length;
 assert(avg(timings.encounter)>8);assert(avg(timings.boss)>20);
 console.log('Large pack ranges, boss retinues, eight-enemy save/load, one-time rewards, early encounter pacing and three-tick victory hold verified.');
}finally{Math.random=oldRandom}

// v0.10: all skill purchases are real, independent, point-gated, and persisted.
const tree=freshInitial(),tank=tree.heroes[0];
assert.equal(tank.points,1);assert.equal(E.activeAbilities(tank).filter(a=>E.abilityUnlocked(tank,a.id)).length,0);
assert(!E.setAbilityAuto(tree,tank.id,'crescent_slash',true));assert(!E.buySkill(tree,tank.id,0));
assert(E.buyAbility(tree,tank.id,'crescent_slash'));assert.equal(tank.points,0);assert(E.abilityEnabled(tank,'crescent_slash'));assert(!E.buyAbility(tree,tank.id,'guard_break'));
tank.points=3;assert(!E.buyAbility(tree,tank.id,'crescent_slash'),'Technique requires job rank 4');
assert(!E.buySkill(tree,tank.id,1));const atkBefore=E.stats(tree,tank).atk;assert(E.buySkill(tree,tank.id,0));assert.equal(E.stats(tree,tank).atk,atkBefore+3);
tank.level=4;tank.jobWins=18;assert(E.buyAbility(tree,tank.id,'crescent_slash'));assert.equal(tank.points,0);assert.equal(E.abilityRoundCooldown(tank,'crescent_slash'),3);assert(!E.buyAbility(tree,tank.id,'crescent_slash'));
tree.phase='fight';tree.combat.enemies.forEach((e,i)=>Object.assign(e,{x:39+i%2,y:30+i%3*3,atk:1,hp:10000,maxHP:10000}));Object.assign(tree.combat.party[0],{x:35,y:34});
const skillRound=roundTick(tree,()=>.5);assert(skillRound.used.includes('Crescent Slash'));assert.equal(E.abilityCooldown(tree,tank,'crescent_slash'),3);assert(!skillRound.used.some(a=>a!=='Crescent Slash'),'Locked abilities never cast');
assert(E.setAbilityAuto(tree,tank.id,'crescent_slash',false));const savedTree=E.migrate(JSON.parse(JSON.stringify(tree)));assert.deepEqual(savedTree.heroes[0].abilityRanks,tank.abilityRanks);assert.equal(E.abilityEnabled(savedTree.heroes[0],'crescent_slash'),false);
const recommended=['guard_break','starfire','twin_shot','dawnlight'],roster10=E.HEROES.map((h,i)=>({name:h.name,classId:h.id,abilityId:recommended[i]}));
assert(E.validRoster(roster10));assert(!E.validRoster(roster10.map((h,i)=>({...h,abilityId:i===0?'starfire':h.abilityId}))));
const chosen=freshInitial(roster10);chosen.heroes.forEach((h,i)=>{assert.equal(h.points,0);assert(E.abilityUnlocked(h,recommended[i]));assert.equal(E.activeAbilities(h).filter(a=>E.abilityUnlocked(h,a.id)).length,1)});
const counts=E.BIOMES.map((_,i)=>E.DUNGEONS.filter(d=>d.terrain===i).length);
assert.deepEqual(counts,[14,15,16,17,18,18,18,18,19,19,20,20,20]);assert.equal(new Set(E.DUNGEONS.map(d=>d.name)).size,232);assert.equal(new Set(E.DUNGEONS.map(d=>d.boss)).size,52);assert.equal(new Set(E.DUNGEONS.flatMap(d=>[...d.enemies,d.boss])).size,91);
const v09=freshInitial();delete v09.worldVersion;delete v09.progressionVersion;delete v09.routeVersion;delete v09.expeditionLevel;delete v09.expeditionMode;v09.ember=100;delete v09.crystals;v09.autoRoute=false;v09.zone=6;v09.unlocked=7;v09.pinnedZone=6;v09.queuedZone=7;v09.clears={0:2,1:1,5:1,6:1};v09.heroes.forEach(h=>{delete h.abilityRanks;h.level=20;h.points=8;h.xp=Math.floor(36*Math.pow(h.level,1.34)/2);h.skills=[3,4,5]});v09.heroes[0].abilityAuto.guard_break=false;
const oldLayout=JSON.stringify(v09.layout),oldGold10=v09.gold;assert(E.valid(v09));E.migrate(v09);assert.equal(v09.zone,E.LEGACY_ZONE_MAP[6]);assert.equal(v09.unlocked,E.LEGACY_ZONE_MAP[7]);assert.equal(v09.farmBiome,null);assert(v09.autoRoute);assert.equal(v09.crystals,100);assert(!Object.hasOwn(v09,"ember"));assert.deepEqual(v09.clears,{[E.LEGACY_ZONE_MAP[0]]:2,[E.LEGACY_ZONE_MAP[1]]:1,[E.LEGACY_ZONE_MAP[5]]:1,[E.LEGACY_ZONE_MAP[6]]:1});assert.equal(JSON.stringify(v09.layout),oldLayout);assert.equal(v09.gold,oldGold10);assert.equal(v09.heroes[0].level,20);assert.equal(v09.heroes[0].points,8);assert.deepEqual(v09.heroes[0].skills,[3,4,5]);assert(E.abilityUnlocked(v09.heroes[0],'guard_break'));assert(!E.abilityEnabled(v09.heroes[0],'guard_break'));assert(Math.abs(v09.heroes[0].xp/E.xpNeed(v09.heroes[0])-.5)<.01);const stable=JSON.stringify(v09);E.migrate(v09);assert.equal(JSON.stringify(v09),stable);
// The difficulty curve must stop an uninvested company, but a managed company
// must be able to finish the *entire* campaign without arbitrary progression gates.
const originalRandom10=Math.random;let seed10=2077;const rand10=()=>((seed10=(Math.imul(seed10,1664525)+1013904223)>>>0)/4294967296);
Math.random=rand10;try{
 const idleCampaign=freshInitial(roster10);
 for(let i=0;i<60000&&!idleCampaign.stall;i++)E.tick(idleCampaign,rand10);
 assert(idleCampaign.stall,'uninvested company should stall');assert.equal(idleCampaign.stall.zone,3);assert.equal(E.currentRoom(idleCampaign).kind,'boss');assert.equal(Object.keys(idleCampaign.clears).length,3);assert(idleCampaign.gold>0);assert(idleCampaign.retreats>0);const stalledZone=idleCampaign.stall.zone,cleared=Object.keys(idleCampaign.clears).length;
 for(let i=0;i<5000;i++)E.tick(idleCampaign,rand10);
 assert(idleCampaign.stall?['recovery','progression'].includes(idleCampaign.expeditionMode):idleCampaign.clears[stalledZone]>0);if(idleCampaign.stall){assert(idleCampaign.stall.zone>=stalledZone);assert(idleCampaign.stall.autoRetries<=E.EXPEDITION_RULES.maxAutoRetries);assert(Object.keys(idleCampaign.clears).length>=cleared);assert(E.resumeProgression(idleCampaign));assert(!idleCampaign.stall)}else assert(Object.keys(idleCampaign.clears).length>cleared);
 seed10=2077;const full=freshInitial(roster10);let levels=[],before=0;
 for(let i=0;i<604800&&!full.clears[LAST];i++){
  if(i%10===0){
   for(const h of full.heroes){for(const a of E.activeAbilities(h))if(!E.abilityUnlocked(h,a.id)&&E.canBuyAbility(h,a.id))E.buyAbility(full,h.id,a.id);for(const k of [0,1,2])if(h.points&&E.canBuyPassive(h,k))E.buySkill(full,h.id,k);}
   for(const id of ['might','life','wealth'])if(full.bless[id]<10&&full.crystals>=E.blessingCost(full,id))E.buyBless(full,id);
   for(const h of full.heroes)for(const id of ['power','guard','vitality','focus'])if(E.trainingRank(h,id)<(id==='focus'?3:Math.min(26,Math.ceil(h.level/2)))&&full.gold>=E.trainCost(h,id))E.train(full,h.id,id);
   if(!E.autoSellRarity(full,'rare'))E.setAutoSellRarity(full,'rare',true);
   if(full.stall&&full.expeditionMode==='recovery'&&full.phase==='rest')E.resumeProgression(full);
  }
  E.tick(full,rand10);
  if(full.totalClears!==before){if(full.expeditionMode==='progression'){assert.equal(full.expeditionBaseXP,E.expeditionBudget(full.zone));levels.push(full.heroes[0].level)}before=full.totalClears}
 }
 assert.equal(Object.keys(full.clears).length,232);assert.equal(E.liberatedCount(full),13);assert.equal(Object.keys(full.liberated).length,13);assert(full.trainingGold>0);assert(full.heroes.every(h=>E.trainingRank(h,'power')>5));assert.deepEqual(levels.slice(0,3),[2,3,4]);assert(levels.slice(3,6).every((v,i)=>v>=5+i&&v<=7+i),'Early dungeon XP is consistent; recovery farming may add levels');assert(E.valid(full));console.log('Invested campaign completed in '+full.seconds+' game seconds; uninvested party stalled at dungeon '+(stalledZone+1)+'.')
}finally{Math.random=originalRandom10}
console.log('Skill trees, all 232 conquests, gold training, real progression stalls and safe recovery farming verified.');

// v0.11: crystal migration, six castle build tiers, biome-only farming,
// recovery from party-wide stuns and a persistent manual rally.
const legacy11=freshInitial();legacy11.ember=47;delete legacy11.crystals;delete legacy11.routeVersion;legacy11.autoRoute=false;legacy11.pinnedZone=1;legacy11.unlocked=FIRST_BIOME.length;legacy11.clears=Object.fromEntries(FIRST_BIOME.map(z=>[z,1]));
const originalExpedition=JSON.stringify(legacy11.layout);assert(E.valid(legacy11));E.migrate(legacy11);assert.equal(legacy11.crystals,47);assert.equal(legacy11.farmBiome,0);assert(!legacy11.autoRoute);assert.equal(JSON.stringify(legacy11.layout),originalExpedition);assert(!Object.hasOwn(legacy11,'ember'));E.migrate(legacy11);assert.equal(legacy11.crystals,47);
const castle=freshInitial();castle.crystals=100000;assert.equal(E.castleStage(castle).index,0);const castleVisited=new Set([0]);
for(const b of E.BLESSINGS)for(let rank=0;rank<b.max;rank++){let cost=E.blessingCost(castle,b.id),before=castle.crystals;assert(E.buyBless(castle,b.id));assert.equal(castle.crystals,before-cost);castleVisited.add(E.castleStage(castle).index)}
assert.equal(castleVisited.size,6);assert.equal(E.castleStage(castle).ranks,160);assert.equal(E.castleStage(castle).index,5);assert(!E.buyBless(castle,'might'));
const farm=fullyLearned();farm.clears=Object.fromEntries(FIRST_BIOME.slice(0,-1).map(z=>[z,1]));farm.unlocked=FIRST_BIOME.length;assert(!E.selectBiome(farm,0));farm.clears[FIRST_BIOME.at(-1)]=1;assert(E.selectBiome(farm,0));assert(!E.selectBiome(farm,1));assert.equal(farm.farmBiome,0);farm.heroes.forEach(h=>{h.level=26;h.hp=E.stats(farm,h).maxHP});farm.phase='rest';farm.phaseLeft=1;E.tick(farm,()=>.5);
assert.equal(farm.expeditionMode,'farm');assert.equal(farm.expeditionLevel,26);assert.equal(farm.enemy.level,26);assert.equal(E.currentBudget(farm),Math.round(E.xpNeed(farm.heroes[0])/4));assert.equal(E.DUNGEONS[farm.zone].terrain,0);
const farmZone=farm.zone, farmTrips=farm.trips, farmXP=farm.totalXP, budget=E.currentBudget(farm);farm.heroes.forEach(h=>{h.skills=[40,40,40];h.hp=E.stats(farm,h).maxHP});
for(let i=0;i<10000&&farm.phase!=='rest';i++)E.tick(farm,()=>.5);
assert.equal(farm.totalXP-farmXP,budget);assert.equal(farm.clears[farmZone],2);assert.equal(farm.unlocked,FIRST_BIOME.length);assert(farm.heroes.some(h=>Object.values(h.gear).some(g=>g?.level>=26)));
for(let i=0;i<10&&farm.trips===farmTrips;i++)E.tick(farm,()=>.5);assert.notEqual(farm.zone,farmZone);assert.equal(E.DUNGEONS[farm.zone].terrain,0);assert(E.setAutoRoute(farm,true));assert(farm.autoRoute);assert.equal(farm.farmBiome,null);
const recovery=fullyLearned();recovery.phase='fight';const ra=recovery.combat.party[0],rh=recovery.heroes[0],healer=recovery.heroes[3],healerUnit=recovery.combat.party[3];recovery.combat.enemies=[{...recovery.combat.enemies[0],hp:100000,maxHP:100000,atk:1,def:0,x:55,y:34,range:9}];recovery.combat.party.forEach(a=>Object.assign(a,{x:48,y:34}));rh.hp=0;ra.stun=4;
const healed=roundTick(recovery,()=>.5);assert(healed.events.some(x=>x.from===healer.id&&x.to===rh.id&&x.type==='heal'));assert(rh.hp>0);assert(ra.stun>0);assert(!healed.events.some(x=>x.from===rh.id&&x.type==='attack'));assert.equal(recovery.phase,'fight');
const recoverSaved=JSON.parse(JSON.stringify(recovery));assert(E.valid(recoverSaved));E.migrate(recoverSaved);assert.equal(recoverSaved.combat.party[0].stun,ra.stun);
const allDown=fullyLearned();allDown.phase='fight';allDown.combat.enemies=[{...allDown.combat.enemies[0],hp:100000,maxHP:100000,atk:1,def:0,x:55,y:34,range:9}];allDown.combat.party.forEach((a,i)=>{a.stun=4;allDown.heroes[i].hp=0});const oldEnemyHP=allDown.combat.enemies[0].hp,layoutBefore=JSON.stringify(allDown.layout);for(let i=0;i<3;i++)roundTick(allDown,()=>.5);assert(allDown.heroes.every(h=>h.hp===0));assert.equal(allDown.combat.enemies[0].hp,oldEnemyHP);roundTick(allDown,()=>.5);assert(allDown.heroes.every(h=>h.hp>0));assert.equal(allDown.phase,'fight');assert.equal(allDown.retreats,0);assert.equal(JSON.stringify(allDown.layout),layoutBefore);
allDown.round=59;assert(!E.rallyParty(allDown));roundTick(allDown,()=>.5);const pre=E.stats(allDown,allDown.heroes[0]);assert(E.rallyParty(allDown));const post=E.stats(allDown,allDown.heroes[0]);assert.equal(post.atk,Math.round(pre.atk*1.6));assert.equal(post.def,Math.round(pre.def*1.35));assert(!E.rallyParty(allDown));let rallySaved=JSON.parse(JSON.stringify(allDown));E.migrate(rallySaved);assert(rallySaved.combat.rallied);assert(!E.rallyParty(rallySaved));
rallySaved.phase='loot';assert.equal(E.stats(rallySaved,rallySaved.heroes[0]).atk,pre.atk);rallySaved.phaseLeft=1;E.tick(rallySaved,()=>.5);assert(!rallySaved.combat.rallied);assert(!E.rallyParty(rallySaved));
console.log('Crystal balance migration, 6 castle tiers / 80 upgrades, complete-biome gates, scaled enemies and loot, farm XP budget, no repeated first-clear reward, healer recovery, party-wide stun recovery, persisted rally and room reset verified.');

// v0.12: old numeric IDs, current expedition budget, mana costs and recovery.
const old12=freshInitial();old12.worldVersion=2;old12.zone=6;old12.unlocked=7;old12.expeditionLevel=4;old12.clears={0:1,1:1,2:1,6:2};old12.expeditionBaseXP=100;old12.crystals=123;old12.heroes.forEach(h=>delete h.mp);const old12Layout=JSON.stringify(old12.layout);assert(E.valid(old12));E.migrate(old12);assert.equal(old12.zone,E.V11_ZONE_MAP[6]);assert.equal(old12.unlocked,E.V11_ZONE_MAP[7]);assert.equal(old12.clears[E.V11_ZONE_MAP[6]],2);assert.equal(old12.expeditionBaseXP,100);assert.equal(E.currentBudget(old12),1156);assert.equal(old12.crystals,123);assert.equal(JSON.stringify(old12.layout),old12Layout);assert(old12.heroes.every(h=>h.mp===E.maxMP(h)));const stable12=JSON.stringify(old12);E.migrate(old12);assert.equal(JSON.stringify(old12),stable12);
const mana=scenario('mage','rift_bolt');mana.h.mp=E.MP_COST.rift_bolt;const firstCast=roundTick(mana.s,()=>.5);assert(firstCast.used.includes('Rift Bolt'));assert.equal(mana.h.mp,0);let secondCast=roundTick(mana.s,()=>.5);assert(!secondCast.used.includes('Rift Bolt'));assert(secondCast.events.some(e=>e.from===mana.h.id&&e.type==='attack'&&!e.skill));assert.equal(mana.h.mp,2);
for(let i=0;i<25;i++){roundTick(mana.s,()=>.5);assert(mana.h.mp>=0&&mana.h.mp<=E.maxMP(mana.h))}assert(mana.h.abilityUses.rift_bolt>1);assert(mana.h.abilityUses.rift_bolt<7);
const manaSaved=JSON.parse(JSON.stringify(mana.s));E.migrate(manaSaved);assert.equal(manaSaved.heroes[1].mp,mana.h.mp);manaSaved.phase='rest';manaSaved.phaseLeft=1;E.tick(manaSaved,()=>.5);assert(manaSaved.heroes.every(h=>h.mp===E.maxMP(h)));
const deplete=scenario('healer','dawnlight');deplete.h.mp=0;deplete.s.heroes[0].hp=0;deplete.s.combat.party[0].stun=4;assert(!roundTick(deplete.s,()=>.5).used.includes('Dawnlight'));assert(deplete.h.mp>=0);assert.equal(deplete.s.phase,'fight');
console.log('All ability MP costs, depletion, basic attack regeneration, no negative MP, save persistence, castle refill, old dungeon IDs, legacy XP budget, sector sizes and 232 unique destinations verified.');

// v0.14: persistent economy, rarity whitelists, actual affix effects, and one-time liberation.
const aState=fullyLearned(),aHero=aState.heroes[0];let rollout=0,seed14=199;const rng14=()=>((seed14=(Math.imul(seed14,1664525)+1013904223)>>>0)/4294967296);
for(const rarity of E.RARITIES)for(let n=0;n<100;n++){
 const g=E.generateGear(7000+rollout++,aHero.id,'weapon',20,rarity.id,'sword',rng14);
 assert(g.affixes.length>=rarity.min&&g.affixes.length<=rarity.max);
 assert.equal(new Set(g.affixes.map(a=>a.id)).size,g.affixes.length);
 assert(g.affixes.every(a=>a.value>0&&a.tier>=1&&a.tier<=3));
 for(const d of E.AFFIXES){assert.equal(g[d.id]||0,(g.base[d.id]||0)+g.affixes.filter(a=>a.id===d.id).reduce((n,a)=>n+a.value,0))}
}
assert.equal(E.lootRarity(()=>0,false,30),'legendary');assert.equal(E.lootRarity(()=>0,false,1),'rare');
const originalA=E.generateGear(9000,aHero.id,'weapon',5,'rare','sword',rng14),betterA={...originalA,id:9001,atk:originalA.atk+100};
E.receiveGear(aState,originalA);E.receiveGear(aState,betterA);assert(aState.bag.some(g=>g.id===9000));assert(!E.autoSellRarity(aState,'rare'));let goldA=aState.gold;
assert(E.setAutoSellRarity(aState,'rare',true));assert(!aState.bag.some(g=>g.id===9000));assert.equal(aState.gold,goldA+E.value(originalA));assert.equal(aHero.gear.weapon.id,9001);
assert(E.setAutoSellRarity(aState,'rare',false));E.receiveGear(aState,{...originalA,id:9002});assert(E.setGearKept(aState,9002,true));E.setAutoSellRarity(aState,'rare',true);assert(aState.bag.some(g=>g.id===9002));E.setGearKept(aState,9002,false);assert(!aState.bag.some(g=>g.id===9002));
const training=fullyLearned();training.gold=10000;const th=training.heroes[0],sp=th.points;for(const t of E.TRAININGS){const before=training.gold,cost=E.trainCost(th,t.id),rank=E.trainingRank(th,t.id);assert(E.train(training,th.id,t.id));assert.equal(training.gold,before-cost);assert.equal(E.trainingRank(th,t.id),rank+1);assert(E.trainCost(th,t.id)>cost)}assert.equal(th.points,sp);assert(training.trainingGold>0);assert(!E.train(training,th.id,'invalid'));training.gold=0;assert(!E.train(training,th.id,'power'));
const lib=fullyLearned(),reward=E.liberationReward(0);assert(!E.liberate(lib,0));for(const z of FIRST_BIOME)lib.clears[z]=1;assert(E.liberate(lib,0));assert.equal(lib.gold,reward.gold);assert.equal(lib.crystals,reward.crystals);assert(!E.liberate(lib,0));assert.equal(lib.gold,reward.gold);assert.equal(E.liberatedCount(lib),1);
const old14=fullyLearned();delete old14.economyVersion;old14.heroes[0].gear.weapon={...blade(9003,10),rarity:'rare'};old14.clears=Object.fromEntries(FIRST_BIOME.map(z=>[z,1]));const old14Gold=old14.gold;E.migrate(old14);assert.equal(old14.heroes[0].gear.weapon.base.atk,10);assert(old14.heroes[0].gear.weapon.affixes.length>=3);assert.equal(old14.gold,old14Gold);assert(old14.liberated[0]);const stable14=JSON.stringify(old14);E.migrate(old14);assert.equal(JSON.stringify(old14),stable14);
const blocked=fullyLearned();blocked.phase='fight';blocked.round=E.retreatLimit(blocked)-1;blocked.combat.enemies=[{...blocked.combat.enemies[0],hp:100000000,maxHP:100000000,atk:1,def:0,x:55,y:34,range:9}];let res=roundTick(blocked,()=>.5);assert(res.retreated);assert.equal(blocked.phase,'exit');assert(blocked.stall);assert.equal(blocked.totalClears,0);assert.equal(blocked.retreats,1);const blockedSaved=JSON.parse(JSON.stringify(blocked));E.migrate(blockedSaved);assert.deepEqual(blockedSaved.stall,blocked.stall);assert(E.resumeProgression(blockedSaved));assert(!blockedSaved.stall);
console.log('500 randomized affix items, unique rolls and stat totals, per-rarity autosell, protection, four training paths, restored biome rewards, migration and safe retreat verified.');

assert.equal(E.SHARDS.length,13);assert.equal(new Set(E.SHARDS.map(s=>s.name)).size,13);assert.equal(new Set(E.SHARDS.map(s=>s.color)).size,13);
const oldRandom14=Math.random;try{for(const start of [3,11,44,126,2077,4519,7001,278912]){let seed=start;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Math.random=rand;const u=E.initial(roster10);for(let i=0;i<10000&&!u.stall;i++)E.tick(u,rand);assert.equal(u.stall?.zone,3,'seed '+start);assert.equal(E.currentRoom(u).kind,'boss');assert.equal(Object.keys(u.clears).length,3)}}finally{Math.random=oldRandom14}
console.log('Eight uninvested starting parties stall at the fourth dungeon boss; 13 distinct Sunheart shard themes verified.');

// v0.15: one world is a shard of reality; no fixed map endpoint.
const generatedCosmos=new Set();
for(const w of [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,20,30,50,100,1000]){
 const worlds=E.worldDungeons(w);assert.equal(worlds.length,E.WORLD_SIZE);assert.equal(new Set(worlds.map(d=>d.name)).size,E.WORLD_SIZE);assert.equal(new Set(worlds.map(d=>d.boss)).size,52);
 for(const d of worlds){assert.equal(E.worldIndex(d.id),w);assert.equal(E.dungeonAt(d.id).id,d.id);assert(!generatedCosmos.has(d.id));generatedCosmos.add(d.id);assert(E.layoutValid(E.generateLayout(d.id,12345)));assert(d.lvl>E.DUNGEONS.at(-1).lvl);assert(Number.isFinite(d.xpBudget)&&d.xpBudget>0);}
 for(let b=0;b<E.BIOMES.length;b++)assert.equal(E.biomeZones(b,w).length,E.BIOME_COUNTS[b]);
}
const deterministicName=E.dungeonAt(E.WORLD_SIZE+3).name;for(let w=21;w<40;w++)E.worldDungeons(w);assert.equal(E.dungeonAt(E.WORLD_SIZE+3).name,deterministicName);
const oldCosmos=fullyLearned();delete oldCosmos.cosmosVersion;delete oldCosmos.restoredWorlds;oldCosmos.unlocked=LAST;for(let z=0;z<=LAST;z++)oldCosmos.clears[z]=1;const goldBeforeCosmos=oldCosmos.gold;E.migrate(oldCosmos);assert.equal(E.worldsRestored(oldCosmos),1);assert.equal(oldCosmos.unlocked,E.WORLD_SIZE);assert.equal(oldCosmos.gold,goldBeforeCosmos);assert(E.valid(oldCosmos));
const cosmos=fullyLearned();for(let z=0;z<E.WORLD_SIZE-1;z++)cosmos.clears[z]=1;assert(!E.restoreWorld(cosmos,0));assert.equal(E.worldsRestored(cosmos),0);cosmos.clears[LAST]=1;assert(E.restoreWorld(cosmos,0));assert.equal(E.worldsRestored(cosmos),1);assert.equal(E.worldClearCount(cosmos,1),0);assert(!E.restoreWorld(cosmos,0));assert.equal(cosmos.gold,E.worldShardReward(0).gold);
cosmos.unlocked=E.WORLD_SIZE;cosmos.phase='rest';cosmos.phaseLeft=1;E.tick(cosmos,()=>.5);assert.equal(cosmos.zone,E.WORLD_SIZE);assert.equal(cosmos.expeditionLevel,E.dungeonAt(cosmos.zone).lvl);assert.equal(cosmos.expeditionMode,'progression');assert(E.valid(cosmos));assert(!E.selectBiome(cosmos,E.dungeonAt(cosmos.zone).terrain,1));assert(E.selectBiome(cosmos,0,0));cosmos.phase='rest';cosmos.phaseLeft=1;E.tick(cosmos,()=>.5);assert.equal(E.worldIndex(cosmos.zone),0);assert.equal(cosmos.expeditionMode,'farm');assert.equal(E.worldsRestored(cosmos),1);assert(E.setAutoRoute(cosmos,true));cosmos.phase='rest';cosmos.phaseLeft=1;E.tick(cosmos,()=>.5);assert.equal(cosmos.zone,E.WORLD_SIZE);
const high=fullyLearned();high.heroes[0].level=1000;assert(E.stats(high,high.heroes[0]).atk>1e5);assert(E.trainingCap(high.heroes[0],'power')>30);assert(E.valid(JSON.parse(JSON.stringify(high))));
console.log('Infinite world definitions, 4,640 distinct generated destinations, stable generation, shard reward idempotence, legacy save expansion, next-world travel, cross-world farming and high-number scaling verified.');

// v0.16: point-to-point expeditions, field resting, and discovery-based dungeon maps.
const direct=E.planJourney(0,5),p0=E.mapLocation(0),p5=E.mapLocation(5);
assert.equal(direct.legs.length,1);assert.deepEqual(direct.legs[0].from,p0.point);assert.deepEqual(direct.legs[0].to,p5.point);
assert.equal(direct.total,Math.max(3,Math.ceil(Math.hypot(p5.point[0]-p0.point[0],p5.point[1]-p0.point[1])/20)));
assert.notDeepEqual(direct.legs[0].from,E.regionPoints(0,0)[0]);
const across=E.planJourney(FIRST_BIOME.at(-1),FIRST_BIOME.length);assert.equal(across.legs.length,2);assert.equal(across.legs[0].region,0);assert.equal(across.legs[1].region,1);assert.deepEqual(across.legs[1].to,E.mapLocation(FIRST_BIOME.length).point);
const crossing=E.planJourney(LAST,E.WORLD_SIZE);assert.equal(crossing.legs[0].world,0);assert.equal(crossing.legs.at(-1).world,1);
const traveller=fullyLearned();traveller.zone=5;traveller.unlocked=5;traveller.journey=direct;traveller.phase='travel';traveller.phaseTotal=direct.total;traveller.phaseLeft=direct.total/2;
const midway=E.travelPosition(traveller);assert.deepEqual(midway.point,p0.point.map((n,i)=>(n+p5.point[i])/2));
const loadTravel=JSON.parse(JSON.stringify(traveller));assert(E.valid(loadTravel));E.migrate(loadTravel);assert.deepEqual(E.travelPosition(loadTravel),midway);
const crossSave={...traveller,zone:FIRST_BIOME.length,unlocked:FIRST_BIOME.length,journey:across,phaseTotal:across.total,phaseLeft:across.total-across.legs[0].duration};assert.equal(E.travelPosition(crossSave).region,1);
const legacyTrip=fullyLearned();delete legacyTrip.roamVersion;delete legacyTrip.journey;legacyTrip.phase='travel';legacyTrip.phaseTotal=20;legacyTrip.phaseLeft=10;legacyTrip.log.unshift({text:'Company leaves Sunheart Castle for Mosslight Hollow · 1 floor(s), 5 rooms.'},{text:'Entered Mosslight Hollow · Floor 1 of 1.'});
E.migrate(legacyTrip);assert.equal(legacyTrip.roamVersion,1);assert.equal(legacyTrip.phase,'travel');assert(legacyTrip.journey&&legacyTrip.phaseLeft<=legacyTrip.phaseTotal);assert(!legacyTrip.log.some(l=>/floor\(s\)|Floor 1 of/i.test(l.text)));
const legacyReturn=fullyLearned();delete legacyReturn.roamVersion;legacyReturn.phase='return';legacyReturn.phaseLeft=10;E.migrate(legacyReturn);assert.equal(legacyReturn.phase,'rest');
const walker=fullyLearned();walker.heroes.forEach(h=>{h.level=25;h.skills=[70,70,70];h.hp=E.stats(walker,h).maxHP});let from=walker.zone,fieldCamp=false,returns=0;for(let i=0;i<2000&&walker.zone===from;i++){if(walker.phase==='rest')fieldCamp=true;if(walker.phase==='return')returns++;E.tick(walker,()=>.5)}assert(fieldCamp);assert.equal(returns,0);assert.equal(walker.zone,1);assert.equal(walker.journey.from,0);assert.equal(walker.journey.to,1);assert.deepEqual(walker.journey.legs[0].from,E.mapLocation(0).point);assert(E.valid(walker));
const fog=fullyLearned();assert.equal(E.revealedRoomIds(fog).length,1);assert.equal(E.revealedRoomIds(fog)[0],0);fog.stage=2;assert.deepEqual(E.revealedRoomIds(fog),E.floorPlan(fog).order.slice(0,3));assert(!E.revealedRoomIds(fog).includes(E.floorPlan(fog).order.at(-1)));
console.log('Direct journeys, region/world crossings, field camps, saved mid-path interpolation, legacy travel migration and hidden room discovery verified.');

// v0.17: legacy 1×/2×/4× and paused saves normalize, without changing progress.
for(const speed of [1,2,4])for(const running of [false,true]){
 const legacy=E.initial();delete legacy.timeVersion;legacy.speed=speed;legacy.running=running;
 const gold=legacy.gold,seconds=legacy.seconds,zone=legacy.zone;assert(E.valid(legacy));
 E.migrate(legacy);assert.equal(legacy.speed,1);assert.equal(legacy.running,true);
 assert.equal(!!legacy.skipLegacyOffline,!running);assert.equal(legacy.gold,gold);assert.equal(legacy.zone,zone);assert.equal(legacy.seconds,seconds);
 E.migrate(legacy);assert.equal(!!legacy.skipLegacyOffline,!running);
 E.simulate(legacy,3,()=>.5);assert.equal(legacy.seconds,seconds+3);
}
const fs17=require('node:fs'), html17=fs17.readFileSync(__dirname+'/dist/index.html','utf8'), ui17=fs17.readFileSync(__dirname+'/dist/game.js','utf8');
for(const removed of ['pauseBtn','speedBtn','worldPause','worldSpeed'])assert(!html17.includes(removed)&&!ui17.includes(removed));
assert(ui17.includes('quantum=1000;'));assert(ui17.includes('continuing&&!skipOffline'));assert(!ui17.includes('state.speed'));
console.log('Fixed 1× realtime simulation, former paused/speed save migration, no retroactive pause rewards, and removed time controls verified.');
// Job collection, old-save reconciliation, shared jobs, tactics and replay.
{
 const s=E.initial(roster10);assert.equal(E.JOBS.length,17);assert(!E.changeJob(s,'sword','grove'));
 for(let b=0;b<13;b++){for(const z of E.biomeZones(b))s.clears[z]=1;assert(E.liberate(s,b));assert(!E.liberate(s,b))}
 const legacy=JSON.parse(JSON.stringify(s));delete legacy.jobCrystals;E.migrate(legacy);assert.deepEqual(legacy.jobCrystals,s.jobCrystals);
 const h=s.heroes[0],gear=h.gear,name=h.name,ranks={...h.abilityRanks};h.target='Support';
 for(const j of E.JOBS.slice(4)){assert(E.changeJob(s,h.id,j.id));assert(E.changeJob(s,'mage',j.id));assert.equal(E.def(h).job,j.name);assert.equal(s.jobCrystals[j.id],1);assert(E.valid(s));E.migrate(s);assert.equal(h.name,name);assert.equal(h.gear,gear);assert.equal(h.target,'Support')}
 assert(E.changeJob(s,h.id,'sword'));assert.deepEqual(h.abilityRanks,ranks);
 const enemies=[{x:3,y:1,hp:10,boss:true},{x:10,y:1,hp:2,role:'Shaman'}];
 assert.equal(E.priority({x:1,y:1},h,enemies),enemies[1]);h.target='Boss';assert.equal(E.priority({x:1,y:1},h,enemies),enemies[0]);
 for(const formation of E.FORMATIONS){const t=E.initial(roster10);t.formation=formation;E.simulate(t,500,()=>.5);assert(t.lastBattle);assert(E.valid(t))}
 console.log('17 job crystals, shared unlocks, skill transfer, old saves, equipment, targeting, formations and reports passed.');
}
// v0.21. Job rank gates, independent trees and all 51 distinct active arts.
{
 const q=E.initial(),h=q.heroes[0],ids=new Set(),passives=new Set();
 for(const j of E.JOBS.slice(4))q.jobCrystals[j.id]=1;
 for(const j of E.JOBS){
  if(E.jobOf(h)!==j)assert(E.changeJob(q,h.id,j.id));
  const [a,b,c]=E.activeAbilities(h).map(x=>x.id);
  for(const art of E.activeAbilities(h)){assert(!ids.has(art.id));ids.add(art.id)}
  for(const sk of E.def(h).skills){assert(!passives.has(sk[0]));passives.add(sk[0])}
  assert.equal(E.knownArts(h),0);assert.equal(h.points,1);assert(E.buyAbility(q,h.id,a));h.points=100;
  h.jobWins=65;assert(!E.buyAbility(q,h.id,b));h.jobWins=66;assert(E.buyAbility(q,h.id,b));assert.equal(h.points,97);
  h.jobWins=185;assert(!E.buyAbility(q,h.id,c));h.jobWins=186;assert(E.buyAbility(q,h.id,c));assert.equal(h.points,92);
  for(const k of [0,1,2])assert(E.buySkill(q,h.id,k));
  assert.equal(E.knownArts(h),3);assert.equal(E.jobRank(q.heroes[1]),1);
 }
 assert.equal(ids.size,51);assert.equal(passives.size,51);
 const saved=E.migrate(JSON.parse(JSON.stringify(q)));
 for(const j of E.JOBS){assert(E.changeJob(saved,h.id,j.id));const x=saved.heroes[0];assert.equal(E.jobRank(x),32);assert.equal(x.points,89);assert.deepEqual(x.skills,[1,1,1]);assert.equal(E.knownArts(x),3)}
 console.log('51 distinct arts and linked passive names, 66/186 victory gates, save round-trip and SP accounting verified.');
}
// Legacy active and inactive job progress migrates by family slot and retired talents refund precisely.
{
 const q=E.initial(),h=q.heroes[0];q.jobCrystals.grove=1;q.jobCrystals.ash=1;assert(E.changeJob(q,h.id,'grove'));delete q.jobKitVersion;
 h.abilityRanks={sanctuary:2,dawnlight:1,radiant_ward:0};h.abilityAuto={sanctuary:false,dawnlight:true,radiant_ward:true};
 h.abilityUses={sanctuary:30,dawnlight:50,radiant_ward:0};h.points=3;h.skills=[6,4,2];h.jobWins=90;h.talents={force:10,reserve:4,signature:3,heritage:1};
 h.jobBook.ash={points:2,skills:[0,0,0],abilityRanks:{starfire:1,frostbind:0,rift_bolt:0},abilityAuto:{starfire:false},abilityUses:{starfire:20},jobWins:24,talents:{flow:4,precision:5}};
 q.combat.party[0].cooldowns={sanctuary:3,dawnlight:1,radiant_ward:0};
 const m=E.migrate(JSON.parse(JSON.stringify(q))),x=m.heroes[0];
 assert.deepEqual(x.abilityRanks,{verdant_circle:2,lifebloom:1,briar_covenant:0});assert.equal(x.abilityAuto.verdant_circle,false);assert.equal(m.combat.party[0].cooldowns.verdant_circle,3);
 assert.deepEqual(x.skills,[6,4,2]);assert.equal(x.points,3+18+4+7+2);assert(!x.talents);
 E.migrate(m);assert.equal(x.points,34);assert(E.changeJob(m,x.id,'ash'));assert.equal(x.points,12);assert.equal(x.abilityRanks.inferno,1);assert.equal(x.abilityAuto.inferno,false);
 assert(E.changeJob(m,x.id,'grove'));assert.equal(x.points,34);assert.equal(x.abilityRanks.verdant_circle,2);
 console.log('Retired talents refund active and inactive jobs once; learned arts, rank, SP, auto-use, cooldowns and invested passives survive.');
}
// Exercise every crystal art independently with scoped conditions allowing its AI to cast.
function artTest21(j,art,setId,enhance=false){
 const q=E.initial(),h=q.heroes[0];q.jobCrystals[j.id]=1;
 if(setId!=null)for(const {id} of E.EQUIPMENT_SLOTS.slice(0,4))h.gear[id]={slot:id,setId,atk:0,def:0,hp:0,affixes:[]};
 if(j.id!==E.jobOf(h).id)assert(E.changeJob(q,h.id,j.id));assert(E.buyAbility(q,h.id,art.id));
 if(enhance)h.artPaths={[art.id]:[3,3,1]};
 q.phase='fight';q.round=0;h.mp=E.maxMP(h);
 for(const [i,x] of q.heroes.entries()){
  x.hp=Math.ceil(E.stats(q,x).maxHP*.35);if(i!==0){x.mp=0;for(const a of E.activeAbilities(x))x.abilityAuto[a.id]=false}
  Object.assign(q.combat.party[i],{x:40+i,y:30,cd:0});
 }
 const e=q.combat.enemies[0];Object.assign(e,{x:47,y:30,hp:2000,maxHP:4000,atk:1,def:30,boss:true,mark:0,chill:0,cd:5,role:'Shaman'});
 const second={...e,id:'e99',boss:false,x:48,y:38,role:'Guardian'};q.combat.enemies=[e,second];
 const before=h.mp,out=roundTick(q,()=>.5);
 assert(out.used.includes(art.name),j.name+' did not cast '+art.name);assert.equal(h.abilityUses[art.id],1);
 assert(h.mp>=0&&h.mp<=E.maxMP(h));if(!enhance)assert(h.mp>=before-art.mp&&h.mp<=before-art.mp+((art.id==='comet_mend'||art.id==='astral_benediction')?4:art.id==='riptide_renewal'?3:0),art.name+' MP');
 assert(E.valid(q));
 return {q,h,e,second,out}
}
{
 for(const j of E.JOBS.slice(4))for(const art of E.activeAbilities({jobId:j.id,classId:j.base}))artTest21(j,art);
 const art=(job,id)=>{const j=E.JOBS.find(x=>x.id===job);return artTest21(j,E.activeAbilities({jobId:j.id,classId:j.base}).find(a=>a.id===id))};
 const fire=art('ash','inferno');assert(fire.e.burn>0);const bh=fire.e.hp;roundTick(fire.q,()=>.5);assert(fire.e.hp<bh);assert(fire.q.combat.events.some(e=>e.skill==='Burning'));
 const poison=art('spore','needleburst');assert(poison.e.poison>0||poison.second.poison>0);
 const hex=art('marsh','bog_hex');assert(hex.e.root>0&&hex.second.root>0&&hex.e.chill>0);
 const brand=art('moon','lunar_brand');assert(brand.e.mark>0||brand.second.mark>0);
 const prism=art('prism','prism_bulwark');assert(prism.q.combat.party.every(a=>a.ward>0));
 const bloom=art('grove','verdant_circle');assert(bloom.q.combat.party.every(a=>a.regenRounds>0));
 const star=art('star','constellation');assert(star.q.heroes.slice(1).every(h=>h.mp>=8));assert(star.q.combat.party.slice(1).every(a=>a.inspired>0));
 const voidArt=art('void','nullfield');assert(voidArt.e.silence>0&&voidArt.second.silence>0);
 const expose=art('sand','dune_spike');assert(expose.e.expose>0||expose.second.expose>0);
 let copy=E.migrate(JSON.parse(JSON.stringify(fire.q)));assert.deepEqual(copy.combat,fire.q.combat);
 console.log('All 39 crystal arts cast, with burn, poison, root, mark, ward, regrowth, inspiration, silence, exposure and mid-battle save persistence verified.');
}
// Area generation: names and map identities are deterministic, distinct within worlds, and no world prefixes on dungeon names.
{
 const worlds=new Set();
 for(let w=0;w<100;w++){
  const d=E.worldDungeons(w);assert.equal(d.length,E.WORLD_SIZE);assert.equal(new Set(d.map(q=>q.name)).size,E.WORLD_SIZE);
  assert.equal(new Set(d.map(q=>q.land)).size,13);
  assert(!worlds.has(E.worldName(w)));worlds.add(E.worldName(w));
  for(const q of d){assert.equal(q.land,E.biomeName(q.terrain,w));assert(q.name.length<85)}
 }
 console.log('23,200 named dungeon instances and 1,300 thematic region instances verified.');
}
// Exercise upgraded effects, toggles, depleted mana and mixed-job campaigns.
{
 const j=E.JOBS.find(j=>j.id==='ash'),art=E.activeAbilities({jobId:j.id,classId:j.base})[0];
 const fire=artTest21(j,art),q=fire.q,h=fire.h,k=E.skillBranches(h).find(x=>x.ability.id===art.id).passive;
 h.points=10;for(let i=0;i<5;i++)assert(E.buySkill(q,h.id,k));assert.equal(E.branchRank(h,art.id),5);
 assert(E.setAbilityAuto(q,h.id,art.id,false));q.combat.party[0].cooldowns[art.id]=0;h.mp=E.maxMP(h);
 const count=h.abilityUses[art.id];roundTick(q,()=>.5);assert.equal(h.abilityUses[art.id],count);
 assert(E.setAbilityAuto(q,h.id,art.id,true));h.mp=0;roundTick(q,()=>.5);assert.equal(h.abilityUses[art.id],count);
 const voidJob=E.JOBS.find(j=>j.id==='void'),decay=artTest21(voidJob,E.activeAbilities({jobId:voidJob.id,classId:voidJob.base})[1]);
 assert(decay.e.decay>0||decay.second.decay>0);roundTick(decay.q,()=>.5);assert(decay.q.combat.events.some(x=>x.skill==='Decay'));
 for(const jobs of [['grave','ash','moon','grove'],['sand','ice','spore','tide'],['prism','void','shade','star'],['grave','marsh','moon','tide']]){
  const s=E.initial();
  jobs.forEach((key,i)=>{const x=s.heroes[i];s.jobCrystals[key]=1;assert(E.changeJob(s,x.id,key));x.jobWins=186;x.points=35;for(const a of E.activeAbilities(x))assert(E.buyAbility(s,x.id,a.id));for(const k of [0,1,2])for(let n=0;n<4;n++)assert(E.buySkill(s,x.id,k));x.hp=E.stats(s,x).maxHP;x.mp=E.maxMP(x)});
  for(let n=0;n<2500;n++){E.tick(s,()=>.37);if(n%100===0){assert(E.valid(s));for(const x of s.heroes){assert(Number.isFinite(x.hp)&&x.hp>=0);assert(Number.isFinite(x.mp)&&x.mp>=0&&x.mp<=E.maxMP(x))}}}
  assert(s.totalKills>0&&s.totalClears>0);
 }
 console.log('Independent toggles, mana depletion, passive upgrades, decay and four mixed-job expeditions verified.');
}

{
 const s=E.initial(),h=s.heroes[0];s.setHunter=h.id;s.autoEquip=false;
 assert.equal(E.SETS.length,E.BIOMES.length);
 for(const set of E.SETS){
  s.zone=s.unlocked=E.biomeZones(set.id,1)[0];
  const pieces=Array.from({length:7},()=>E.awardSet(s,22));
  assert.equal(new Set(pieces.map(g=>g.slot)).size,7);
  for(const g of pieces){assert.equal(g.hero,h.id);assert.equal(g.setId,set.id);assert(g.affixes.length)}
 }
 assert.equal(E.inventory(s).length,91);
 const blind=E.inventory(s).filter(g=>g.setId===5);
 for(const g of blind.slice(0,4))assert(E.equip(s,g.id,h.id));
 assert.equal(E.setCount(h,5),4);assert.equal(E.setCount(s.heroes[1],5),0);
 assert.equal(E.setHit(h,{},{blind:1},true),1.2);assert.equal(E.setHit(h,{},{},true),1);
 for(const g of E.inventory(s).filter(g=>g.setId===1&&!h.gear[g.slot]).slice(0,2))assert(E.equip(s,g.id,h.id));
 assert.equal(E.setHit(h,{},{mark:3,blind:1},false),1.15*1.2);
 const copy=E.migrate(JSON.parse(JSON.stringify(s)));assert(E.valid(copy));assert.equal(E.setCount(copy.heroes[0],5),4);assert.equal(E.inventory(copy).length,85);
 assert(E.unequip(s,h.id,blind[0].slot));assert.equal(E.setCount(h,5),3);assert(E.sell(s,blind[0].id));
 const v=E.initial(),who=v.heroes[0];v.setHunter=who.id;v.autoEquip=false
 const piece=E.awardSet(v,3);assert(E.inventory(v).includes(piece))
 const old=who.gear[piece.slot]=E.generateGear(v.nextId++,who.id,piece.slot,4,'rare')
 assert(E.equip(v,piece.id));assert.equal(who.gear[piece.slot],piece);assert(E.inventory(v).includes(old))
 const q=E.initial();q.autoEquip=false;q.autoSell=false;E.simulate(q,1500,()=>.45)
 assert(q.bag.length&&q.bag.every(g=>Number.isFinite(g.level)&&Number.isFinite(g.atk)&&E.SETS[g.setId]))
 console.log('13 biome sets, 91 pieces, mixed bonuses, full bags, auto-equip, boss rewards and persistence verified.');
}
{
 const cast=(job,id,setId)=>{const j=E.JOBS.find(x=>x.id===job);return artTest21(j,E.activeAbilities({jobId:job,classId:j.base}).find(a=>a.id===id),setId)};
 const fire=cast('ash','inferno',3),base=cast('ash','inferno');
 assert.equal(fire.e.burn,base.e.burn+2);assert(fire.e.burnDamage>base.e.burnDamage);
 for(const [job,id,set,status] of [['moon','lunar_brand',5,'blind'],['marsh','bog_hex',6,'root']]){
  const duration=x=>Math.max(x.e[status]||0,x.second[status]||0);
  assert.equal(duration(cast(job,id,set)),duration(cast(job,id))+2)
 }
 const poison=cast('spore','needleburst',10);assert([poison.e,poison.second].some(e=>e.poison&&e.mark));
 const decay=cast('void','entropy_brand',12);assert([decay.e,decay.second].some(e=>e.decay&&e.silence));
 assert.equal(cast('grove','verdant_circle',0).q.combat.party[0].regenRounds,cast('grove','verdant_circle').q.combat.party[0].regenRounds+2);
 assert.equal(cast('prism','prism_bulwark',9).q.combat.party[0].ward,cast('prism','prism_bulwark').q.combat.party[0].ward+2);
 console.log('Set effects confirmed in combat for blind, root, burn, poison, decay, regrowth and ward.');
}

{
 const D=require('./dist/dominion.js'),s=E.initial()
 delete s.dominion
 s.bless.might=3
 assert(E.valid(s))
 E.migrate(s)
 assert.equal(s.bless.might,3)
 const d=s.dominion
 assert.equal(D.free(d),3)
 assert(!D.action(s,'up',0))
 assert(!D.action(s,'move',0,8))
 assert(D.action(s,'work',0,1))
 assert.equal(D.output(d,0),6.25)
 assert(D.action(s,'move',0,3))
 assert.equal(D.output(d,3),5)
 s.gold=8000
 assert(D.action(s,'build',2,0))
 assert(D.action(s,'up',2))
 const before=d.stock[0]
 E.simulate(s,600,()=>.45)
 assert.equal(d.stock[0],before+200)
 assert.equal(d.pop,18)
 assert(D.action(s,'expand',2))
 assert(D.action(s,'move',3,8))
 assert(D.action(s,'art',0))
 const m=D.board(d);m.cells.fill(2)
 const a=d.stock[4]
 D.dig(d,20);assert.equal(d.stock[4],a+666)
 const copy=E.migrate(JSON.parse(JSON.stringify(s)))
 assert(E.valid(copy));assert.deepEqual(copy.dominion,d)
 for(let i=0;i<9;i++)D.dig(d,i)
 assert.equal(d.depth,1);assert(d.best>=1296)
 s.heroes[0].mp=0
 assert(D.action(s,'cargo',0));assert(s.heroes[0].mp>0);assert(!D.action(s,'cargo',0))
 E.simulate(s,120,()=>.41);assert.equal(d.delay,0)
 copy.dominion.mine.cells[2]=9;assert(!E.valid(copy))
 console.log('Dominion migration, worker output, moving, building, expansion, offline growth, cargo, mining, persistence and invalid saves passed.')
}

{
 const T=require('./dist/trades'),D=require('./dist/dominion'),s=E.initial(),d=s.dominion
 delete d.trades
 d.depth=4;D.board(d);d.mine.moves=7
 assert(E.valid(s));E.migrate(s);assert.equal(d.trades[2].xp,200);assert.equal(d.mine.moves,7)
 const t=d.trades
 assert(!T.craft(d,0,'tool'))
 for(let i=0;i<80;i++)T.passive(d)
 assert(t.every(x=>x.goods===1&&x.passive===0))
 for(let i=0;i<7;i++)D.dig(d,0)
 assert.equal(t[2].rounds,5)
 for(let n=0;n<40;n++){
  const g=T.board(d,0)
  const options=[0,1,2]
  const solution=options.flatMap(a=>options.flatMap(b=>options.map(c=>[a,b,c]))).find(path=>path.reduce((sum,k)=>sum+g.cuts[k],0)===g.target)
  for(const k of solution)T.play(d,0,k)
  assert.equal(t[0].rounds,n+1)
 }
 const pair=T.board(d,1)
 for(let j=0;j<6;j++){
  const slots=pair.c.map((v,k)=>v===j?k:-1).filter(x=>x>=0)
  for(const k of slots)T.play(d,1,k)
 }
 assert.equal(t[1].best,6);assert.equal(t[1].goods,4)
 const farm=T.board(d,3);farm.c.fill(4)
 T.play(d,3,0);assert.equal(farm.c[1],5);assert.equal(farm.c[5],4)
 assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(s))).dominion,d)
 for(let k=1;k<=5;k++)T.play(d,3,k)
 assert.equal(t[3].rounds,1)
 for(let n=0;n<12;n++){
  const g=T.board(d,4)
  for(let mask=1;mask<512&&t[4].game;mask++){
   T.play(d,4,-1)
   for(let k=0;k<9&&t[4].game;k++)if(mask&(1<<k))T.play(d,4,k)
  }
  assert.equal(t[4].rounds,n+1)
 }
 const h=s.heroes[0];h.level=40
 const before=E.stats(s,h)
 d.stock.fill(1e6)
 for(const x of t){x.xp=T.need(50);x.goods=500}
 for(let i=0;i<5;i++)for(const kind of ['tool','project']){
  for(let j=1;j<=5;j++){assert(T.craft(d,i,kind));assert.equal(t[i][kind],j)}
  assert.equal(T.order(d,i,kind).n,6)
 }
 const after=E.stats(s,h)
 for(const key of ['atk','def','maxHP','crit'])assert(after[key]>before[key])
 assert.equal(T.boost(t[0]),148);assert(E.valid(s));t[0].tool=16;assert(!E.valid(s))
 console.log('Guilds migration, crew goods, all five minigames, mid-round persistence, 50 workshop ranks, job stats and save validation passed.')
}
// Royal Forge and art paths
{
 const F=require('./dist/smith'),s=E.initial(),h=s.heroes[0],f=F.init(s)
 assert(!F.smith(s,'start'))
 s.dominion.stock.fill(10000);s.gold=1e7
 s.dominion.trades.forEach(t=>t.goods=100)
 function solve(heat,target,steps){
  if(heat===target)return []
  if(steps&&heat>=0&&heat<=12)for(const [k,v] of [['heat',3],['cool',-2]]){
   const path=solve(heat+v,target,steps-1)
   if(path)return [k,...path]
  }
 }
 for(let n=0;n<12;n++){
  assert(F.smith(s,'start'));assert(!F.smith(s,'quick'))
  assert(E.valid(s));assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(s))).forge,f)
  for(let j=0;j<5;j++){
   for(const move of solve(f.batch.heat,f.batch.goal,3))assert(F.smith(s,move))
   assert(F.smith(s,'strike'))
  }
  assert.equal(f.perfect,n+1)
 }
 assert(F.smith(s,'quick'));f.bars=200
 for(const slot of E.EQUIPMENT_SLOTS){
  const g=F.make(s,h.id,slot.id,4)
  assert(g.kept&&s.bag.includes(g));assert.equal(g.affixes.length,6)
 }
 const g=E.fieldGear(s,h,"hands",18,"rare",()=>.5);s.bag.push(g);assert(E.equip(s,g.id,h.id))
 const key=E.AFFIXES.find(x=>!g.affixes.some(a=>a.id===x.id)).id
 const before=g.setId,other=g.affixes.slice(1),q=F.quote(g,0,key)
 assert(q);assert(!F.rework(s,s.heroes[1].id,g.id,0,key))
 assert(F.rework(s,h.id,g.id,0,key));assert.equal(g.setId,before);assert.deepEqual(other,g.affixes.slice(1));assert.deepEqual(g.affixes[0],q.affix)
 const copy=E.migrate(JSON.parse(JSON.stringify(s)));assert(E.valid(copy))
 const names=new Set()
 for(const j of E.JOBS){
  s.jobCrystals[j.id]=1
  if(j.id!==E.jobOf(h).id)assert(E.changeJob(s,h.id,j.id))
  h.points=100;h.jobWins=E.rankCost(42)
  for(const a of E.activeAbilities(h)){
   if(!E.abilityUnlocked(h,a.id))assert(E.buyAbility(s,h.id,a.id))
   assert(!E.investPath(s,h.id,a.id,1))
   for(const [k,node] of E.pathNodes(h,a.id).entries()){
    names.add(node.name)
    for(let r=0;r<node.max;r++)assert(E.investPath(s,h.id,a.id,k))
    assert(!E.investPath(s,h.id,a.id,k))
   }
   if(j.biome!=null&&j.biome>=0)artTest21(j,a,null,j.id!=='moon')
  }
 }
 assert.equal(names.size,81)
 assert(E.changeJob(s,h.id,'sword'));assert.deepEqual(E.pathNodes(h,'guard_break'),[])
 assert(E.valid(JSON.parse(JSON.stringify(s))))
 console.log('Perfect batches, all slots, affix isolation, set identity, all 81 remaining legacy job upgrades and re-equipped paths passed.')
}
{
 const q=E.initial(),h=q.heroes[0],seen=new Set()
 for(const j of E.JOBS){
  q.jobCrystals[j.id]=1
  if(E.jobOf(h).id!==j.id)assert(E.changeJob(q,h.id,j.id))
  h.points=20
  for(const gate of [8,22,52,75]){
   h.jobWins=E.rankCost(gate)-1;assert(!E.raiseInstinct(q,h.id))
   h.jobWins++;assert(E.raiseInstinct(q,h.id))
  }
  assert.equal(h.points,6);assert(!E.raiseInstinct(q,h.id))
  const n=E.instinct(h);seen.add(n.name)
  q.phase='fight';q.round=4
  for(const x of q.heroes){x.hp=Math.ceil(E.stats(q,x).maxHP*.4);x.mp=0}
  for(const u of q.combat.party)Object.assign(u,{guard:5,ward:4,regenRounds:2,stun:0})
  for(const e of q.combat.enemies)Object.assign(e,{hp:1e6,maxHP:1e6,atk:1,cd:20,taunt:5,blind:4,chill:4,root:4,silence:4,mark:4})
  const event=roundTick(q,()=>.5)
  assert(E.valid(q));assert(Number.isFinite(event.damage))
  if(j.id==='sword')assert(q.combat.events.some(x=>x.skill===n.name))
  if(j.id==='void')assert(q.combat.enemies.every(e=>e.decay>0))
 }
 assert.equal(seen.size,17);assert(E.changeJob(q,h.id,'sword'));assert.equal(E.instinct(h).rank,4)
 console.log('17 distinct instincts, four gates, SP costs, fifth-round triggers and job switching passed.')
}

{
 const fx=require('./dist/arts');
 assert.deepEqual([...fx.ids].sort(),E.JOBS.flatMap(j=>E.activeAbilities({jobId:j.id,classId:j.base}).map(a=>a.id)).sort());
 const traces=new Set();
 for(const id of fx.ids){
  const calls=[],c=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}})},{get(o,k){return o[k]??((...args)=>{assert(args.every(v=>typeof v!=='number'||Number.isFinite(v)),id);calls.push([k,...args])})}});
  for(const t of [.08,.25,.4,.6,.8,.96])fx.draw(c,id,t,[45,100],[220,130],[[230,110]]);
  assert(calls.length>36,id);traces.add(JSON.stringify(calls))
 }
 assert.equal(traces.size,51);
 const st=fullyLearned(),h=st.heroes[0],j=E.jobOf(h);
 h.appearance={[j.id]:{aura:false}};
 const copy=JSON.parse(JSON.stringify(st));E.migrate(copy);assert(E.valid(copy));assert.equal(copy.heroes[0].appearance[j.id].aura,false);
 let count=0;
 for(let i=0;i<150;i++){E.tick(copy,()=>.5);for(const cast of copy.combat?.casts||[]){assert(fx.ids.includes(cast.id));assert(cast.end<=copy.combat.events.length);count++}}
 assert(count);console.log('Radiance animation traces, save migration and cast events OK')
}

{
 const game=fullyLearned(),hero=game.heroes[0],original=E.jobOf(hero)
 hero.jobWins=E.rankCost(99)-1;game.restoredWorlds={0:true,1:true,2:true}
 const base=E.stats(game,hero)
 for(let n=0;n<2000&&!E.mastered(hero).length;n++)E.tick(game,()=>.5)
 assert.equal(hero.jobWins,E.MAX_JOB_WINS);assert.equal(E.jobRank(hero),99)
 assert.equal(E.stats(game,hero).def,Math.round(E.stats(game,{...hero,jobWins:0}).def*1.06))
 for(let n=0;n<250;n++)E.tick(game,()=>.5)
 assert.equal(hero.jobWins,E.MAX_JOB_WINS)
 assert.equal(game.log.filter(l=>l.text.includes('mastered '+original.name)).length<=1,true)
 delete game.rankCurve;hero.jobWins=2222;hero.points=450
 assert(E.changeJob(game,hero.id,'mage'))
 assert.equal(E.jobRank(hero),1)
 assert.equal(E.masteryBonus(hero).def,6)
 hero.jobWins=1333
 const save=JSON.parse(JSON.stringify(game));E.migrate(save);E.migrate(save)
 const x=save.heroes[0]
 assert.equal(x.jobBook[original.id].jobWins,E.MAX_JOB_WINS);assert.equal(x.jobWins,E.MAX_JOB_WINS)
 assert.deepEqual(E.masteryBonus(x),{hp:0,atk:4,def:6})
 assert(E.changeJob(save,x.id,original.id));assert.equal(x.points,450)
 assert.equal(E.mastered(x).length,2);assert.equal(E.mastered(save.heroes[1]).length,0)
 for(const j of E.JOBS){assert(E.reward(j).stat);save.jobCrystals[j.id]=1;E.changeJob(save,x.id,j.id);x.jobWins=E.MAX_JOB_WINS}
 assert.equal(E.mastered(x).length,17)
 assert.deepEqual(E.masteryBonus(x),{hp:24,atk:24,def:30})
 console.log('Mastery cap, migration, SP retention and all 17 cross-job bonuses passed')
}
{
 const s=fullyLearned(),h=s.heroes[0]
 assert.equal(E.rankCost(99)-E.rankCost(32),672)
 for(let n=1;n<99;n++)assert.equal(E.jobRank({jobWins:E.rankCost(n)}),n)
 h.jobWins=E.rankCost(99)-1
 for(let i=0;i<2000&&h.jobWins<E.rankCost(99);i++)E.tick(s,()=>.5)
 assert.equal(h.jobWins,E.MAX_JOB_WINS);assert.equal(E.jobRank(h),99);assert.equal(E.worldsRestored(s),0)
 assert(!E.knightUnlocked(h));assert(E.changeJob(s,h.id,'mage'))
 for(let w=0;w<3;w++){
  for(const d of E.worldDungeons(w))s.clears[d.id]=1
  assert(E.restoreWorld(s,w));assert.equal(E.mastered(h).length,1)
 }
 assert.equal(E.jobRank(h),1)
 assert(E.changeJob(s,h.id,'sword'));assert.equal(E.jobRank(h),99)
 for(const j of E.JOBS.slice(1)){
  s.jobCrystals[j.id]=1;assert(E.changeJob(s,h.id,j.id));assert(!E.knightUnlocked(h));h.jobWins=E.MAX_JOB_WINS
 }
 assert(E.knightUnlocked(h));assert(!E.knightUnlocked(s.heroes[1]))
 const legacy=fullyLearned();delete legacy.rankCurve
 legacy.heroes[0].jobWins=6*74+3;legacy.heroes[1].jobWins=588
 E.migrate(legacy);E.migrate(legacy)
 assert.equal(E.jobRank(legacy.heroes[0]),75);assert.equal(E.jobRank(legacy.heroes[1]),99)
 console.log('Training-only mastery, stored job retention, legacy ranks and Rainbow Crystal Knight passed')
}

{
 const M=require('./dist/motion')
 const keys=[...E.JOBS.map(j=>j.id),'knight',...Array.from({length:9},(_,n)=>'e'+n)]
 assert.deepEqual(Object.keys(M.rigs),keys)
 for(const id of keys){
  const [style,x,y,mask]=M.rigs[id]
  assert(style&&x&&y&&mask.length%2===0&&mask.length>=6)
  assert(mask.every(v=>v>=0&&v<=100))
 }
 const at=t=>M.pose(t,0,t*1000,0,true,true,true)
 assert.equal(at(.24).pull,1);assert.equal(at(.40).push,1)
 assert.equal(at(.2).recoil,0);assert(at(.56).recoil>.95)
 assert.equal(at(.94).push,0);assert.equal(at(.85).focus,0)
 for(let i=0;i<=120;i++){
  const p=at(i/120)
  for(const v of Object.values(p))if(typeof v==='number')assert(Number.isFinite(v))
 }
 assert.equal(M.pose(1,1,140,0,false,false,false,true).step,0)
 console.log('27 battle rigs, stride, windup, casting, contact, recoil and recovery passed')
}

// Shared armory and fixed exploration rolls
{
 const s=E.initial(),[a,b]=s.heroes,F=require('./dist/smith')
 const g=E.fieldGear(s,a,'hands',50,'legendary',()=>0)
 assert.equal(g.name,'Dewfall Gloves');assert.equal(E.t0Count(g),6)
 assert.equal(new Set(g.affixes.map(x=>x.id)).size,6)
 const stats=JSON.stringify(g.affixes)
 for(const [i,x] of g.affixes.entries()){
  const def=E.AFFIXES.find(m=>m.id===x.id)
  assert(x.value>Math.round((def.base+50*def.scale)*1.34))
  for(const y of E.AFFIXES)assert(!F.quote(g,i,y.id))
 }
 for(const r of E.RARITIES)E.setAutoSellRarity(s,r.id,true)
 s.bag=Array.from({length:E.BAG_CAPACITY},()=>({...E.generateGear(s.nextId++,b.id,'weapon',1,'common'),kept:true}))
 assert(E.receiveGear(s,g));assert(s.vault.includes(g));assert(!E.sell(s,g.id));assert(!E.setGearKept(s,g.id,false))
 assert(E.equip(s,g.id,b.id));assert.equal(b.gear.hands,g)
 const second=a.gear.hands=E.generateGear(s.nextId++,a.id,'hands',2,'rare')
 assert(E.exchange(s,a.id,b.id,'hands',g.id));assert.equal(b.gear.hands,second)
 assert.equal(a.gear.hands,g);assert.equal(E.setCount(a,0),1);assert.equal(E.setCount(b,0),1)
 assert(!E.exchange(s,a.id,b.id,'hands',g.id))
 assert(E.unequip(s,a.id,'hands'));assert(E.valid(s))
 s.heroes.forEach(h=>h.level=200);const save=E.migrate(JSON.parse(JSON.stringify(s)))
 assert.equal(JSON.stringify(save.vault[0].affixes),stats);assert.equal(save.vault[0].level,50)
 assert(E.sell(save,g.id,true))
 for(let t=0;t<13;t++){
  s.zone=E.biomeZones(t)[0]
  for(const r of E.RARITIES){
   const item=E.fieldGear(s,a,'hands',15,r.id,()=>.67)
   assert.equal(item.setId,t);assert.equal(E.t0Count(item),0)
   assert.equal(item.name,E.SETS[t].name+' Gloves')
  }
 }
 const old=E.initial();delete old.armoryVersion
 const oldItem=E.generateGear(3,'sword','armor',3,'rare');delete oldItem.setId;old.bag=[oldItem]
 old.vault=[E.generateGear(4,'mage','head',4,'rare','mage',()=>.3,7)]
 old.heroes[0].jobWins=E.rankCost(99)
 old.heroes[1].jobBook={ash:{jobWins:E.rankCost(99)}}
 E.migrate(old);E.migrate(old)
 assert.deepEqual(E.inventory(old).map(x=>x.setId),[0,7]);assert(E.valid(old))
 assert.equal(E.jobRank(old.heroes[0]),99);assert.equal(E.jobRank(old.heroes[1].jobBook.ash),99)
 console.log('Universal transfers, perfect T0 rolls, full storage, locked forge, fixed stats, 65 biome/rarity combinations and migration passed')
}
{
 const D=require('./dist/dominion'),s=E.initial(),d=s.dominion
 delete d.arcana
 assert(E.valid(s));E.migrate(s)
 s.gold=1e5;d.stock.fill(1e5)
 assert(D.action(s,'expand',2))
 assert(D.action(s,'build',2,0))
 const cap=D.capacity(d)
 assert(D.action(s,'convert',2,6));assert.equal(D.capacity(d),cap)
 assert(!D.action(s,'build',5,6))
 assert(D.action(s,'build',5,7));assert(D.action(s,'build',8,8))
 assert(D.action(s,'work',2,1))
 E.simulate(s,180)
 const a=d.arcana
 assert.equal(a.insight,6);assert.equal(a.ink,3)
 const h=s.heroes[1],gear=JSON.stringify(h.gear),before=E.stats(s,h)
 assert(D.arc(d,'bind',1,1));assert.equal(E.stats(s,h).critPower,before.critPower+12)
 assert.equal(JSON.stringify(h.gear),gear)
 assert(D.arc(d,'study',1));assert.equal(E.stats(s,h).resist,before.resist+1)
 assert(!D.arc(d,'study',1))
 for(let n=0;n<100;n++){
  const c=D.lattice()
  assert(D.lit(c).size<16)
  assert.equal(c.reduce((count,m)=>count+m.toString(2).split('1').length-1,0),30)
 }
 a.grid=D.lattice(()=>0)
 assert(E.valid(s));assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(s))).dominion,d)
 for(let i=0;i<3;i++)assert(D.arc(d,'turn',0))
 assert.equal(a.echo,1);assert.equal(a.solved,1)
 assert(E.valid(s));a.grid[3]=16;assert(!E.valid(s))
 console.log('Arcana migration, conversion, offline output, research, hero runes, resonance rewards and save validation passed.')
}
{
 const book=E.fieldGuide.flat(),names=new Set(book.map(x=>x.name))
 assert.equal(names.size,91)
 for(const [i,page] of E.fieldGuide.entries()){
  assert.equal(page.filter(x=>x.boss).length,4)
  assert.equal(new Set(page.filter(x=>x.boss).map(E.pattern)).size,4)
  for(const w of [0,1,12]){
   const zones=E.worldDungeons(w).filter(d=>d.terrain===i)
   assert.deepEqual(new Set(zones.flatMap(d=>[...d.enemies,d.boss])),new Set(page.map(x=>x.name)))
  }
 }
 const s=E.initial();delete s.guideVersion
 const d=E.worldDungeons(1).find(x=>x.terrain===0&&x.bossKind===0)
 s.kills={Rootwarden:10,[d.legacy.boss]:15,Brambleling:6,'Leaf Stalker':4}
 s.claimed.Rootwarden10=true
 E.migrate(s)
 assert.equal(s.kills['Old Knuckle'],25);assert.equal(s.kills.Brambleling,10)
 assert.equal(s.crystals,3+2+4-1+8+1+1)
 const r=E.initial();delete r.guideVersion
 r.kills=Object.fromEntries(book.map(x=>[x.name,25000]))
 E.migrate(r);assert.equal(r.guideGold,13)
 const total=book.reduce((v,x)=>v+E.discoveryValue(x)+E.huntTrack(x).reduce((n,a)=>n+a[1],0),0)+130+E.discoverySteps.reduce((n,a)=>n+a[1],0)
 assert.equal(r.crystals,total)
 const copy=E.migrate(JSON.parse(JSON.stringify(r)));assert.equal(copy.crystals,total);assert(E.valid(copy))
 console.log('91 species, 52 bosses, world rosters, old claims, all reward tiers and save idempotence passed')
}

// Crown and Craft
{
 const D=require('./dist/dominion'),T=require('./dist/trades'),F=require('./dist/smith')
 const s=E.initial(),d=s.dominion
 delete d.arcana.engravings
 assert(E.valid(s));E.migrate(s);assert.deepEqual(d.arcana.engravings,[0,0,0])
 d.stock.fill(1e12);s.gold=1e12
 assert(D.action(s,'expand',2))
 for(const [n,id] of [2,5,8].entries())assert(D.action(s,'build',id,6+n))
 for(let i=0;i<9;i++){
  while(d.plots[i].lv<10)assert(D.action(s,'up',i))
  const old=JSON.stringify(d.stock);assert(!D.action(s,'up',i));assert.equal(JSON.stringify(d.stock),old)
 }
 for(const [tier,lv] of T.gates.entries()){
  for(const t of d.trades)t.xp=T.need(lv)
  const timber=T.board(d,0)
  assert.equal(timber.left,3+tier);assert(E.valid(s))
  function findCut(n,left){
   if(!n)return left===0?[]:null
   for(const [i,x] of timber.cuts.entries()){
    const rest=findCut(n-1,left-x);if(rest)return [i,...rest]
   }
  }
  for(const j of findCut(timber.left,timber.target))T.play(d,0,j)
  assert.equal(d.trades[0].rounds,tier+1)
  const stones=T.board(d,1)
  for(let k=0;k<6+2*tier;k++)for(let j=0;j<stones.c.length;j++)if(stones.c[j]===k)T.play(d,1,j)
  for(let j=0;j<10+2*tier;j++){D.dig(d,j);assert(E.valid(s))}
  for(let j=0;j<6+2*tier;j++){T.play(d,3,j);assert(E.valid(s))}
  const stars=T.board(d,4);assert.equal(stars.c.length,(3+tier)**2)
  T.play(d,4,1);if(d.trades[4].game)T.play(d,4,-1)
  assert(E.valid(s));delete d.trades[4].game
  for(const t of d.trades.slice(0,4))assert.equal(t.rounds,tier+1)
 }
 for(const t of d.trades){t.xp=T.need(99);t.goods=100000}
 for(let i=0;i<5;i++)for(const type of ['tool','project']){
  for(let n=1;n<=15;n++)assert(T.craft(d,i,type))
  assert(!T.craft(d,i,type))
 }
 for(let i=0;i<9;i++){
  for(let lv=10;lv<30;lv++)assert(D.action(s,'up',i))
  assert(!D.action(s,'up',i))
 }
 assert.equal(D.capacity(d),146)
 assert.equal(T.crewRate(d,0),10)
 d.pop=146;d.plots[0].w=32;const count=d.trades[0].goods
 T.passive(d);assert.equal(d.trades[0].goods,count+4)
 const a=d.arcana
 a.insight=a.ink=a.echo=1e10
 for(let i=0;i<3;i++){
  for(let n=0;n<20;n++)assert(D.arc(d,'study',i))
  for(let n=0;n<10;n++)assert(D.arc(d,'engrave',i))
  assert(!D.arc(d,'study',i));assert(!D.arc(d,'engrave',i))
 }
 assert(D.arc(d,'bind',1,0));assert.equal(E.stats(s,s.heroes[0]).critPower,122)
 for(const size of [4,5,6]){
  a.grid=D.lattice(()=>0,size);const old=a.echo
  assert(E.valid(s));assert.equal(a.grid.length,size*size)
  for(let j=0;j<3;j++)D.arc(d,'turn',0)
  assert(a.echo>old);assert.equal(a.grid.length,36)
 }
 const f=F.init(s);f.xp=F.threshold(49)
 assert(F.smith(s,'start'));assert.equal(f.batch.steps,5)
 assert(E.valid(s));assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(s))).dominion,d)
 while(f.batch)F.smith(s,'strike')
 for(let i=0;i<180;i++)assert(F.smith(s,'quick'))
 assert.equal(F.level(f),50);assert(E.valid(s))
 console.log('Four guild difficulties, crew rates, rank caps, building gates, engraving, research, larger circuits, smithing and late saves passed')
}

})().catch(e=>{console.error(e);process.exitCode=1});
