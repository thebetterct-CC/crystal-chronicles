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
