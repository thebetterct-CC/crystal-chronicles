'use strict';
const assert=require('node:assert/strict'),E=require('./dist/engine'),S=require('./dist/saves'),EM=require('./dist/emporium-core'),P=require('./dist/solar-palettes');
const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
const s=S.startNew(storage,1,false,1),other=S.startNew(storage,2,false,1);
for(let w=0;w<4;w++){for(let z=w*E.WORLD_SIZE;z<(w+1)*E.WORLD_SIZE;z++)s.clears[z]=1;assert(E.restoreWorld(s,w))}
assert(S.write(storage,1,s,2));
const ready=E.COSMETIC_CATALOG.filter(x=>x.ready);assert.deepEqual(ready.map(x=>x.id),Object.values(P.IDS));
assert.equal(EM.catalog(s,{filter:'affordable'}).length,4);
for(let i=0;i<4;i++){
 const item=ready[i],target={hero:s.heroes[i].id,job:item.job};
 const before=E.stats(s,s.heroes[i]);assert.equal(EM.quote(s,item.id).remaining,3-i);
 assert.equal(S.purchaseCosmetic(storage,null,s,item.id,3+i*3).reason,'unsaved-trial');
 assert(S.purchaseCosmetic(storage,1,s,item.id,3+i*3).ok);
 assert(!E.cosmeticEquipped(s,target,'palette'));assert.equal(S.purchaseCosmetic(storage,1,s,item.id,3+i*3).reason,'owned');
 assert.equal(S.equipCosmetic(storage,1,s,{hero:target.hero,job:ready[(i+1)%4].job},'palette',item.id,4+i*3).reason,'incompatible');
 assert(S.equipCosmetic(storage,1,s,target,'palette',item.id,4+i*3).ok);
 assert.equal(E.cosmeticEquipped(S.read(storage,1),target,'palette').id,item.id);
 assert.deepEqual(E.stats(s,s.heroes[i]),before);
}
assert.equal(E.cosmeticStats(s).available,0);assert.equal(E.cosmeticStats(s).spent,4);
assert.equal(EM.collection(s,E.COSMETIC_COLLECTIONS[0]).progress,4);assert(!EM.collection(s,E.COSMETIC_COLLECTIONS[0]).claimed);
assert.equal(E.cosmeticStats(S.read(storage,2)).spent,0);
const target={hero:s.heroes[0].id,job:'sword'};assert(S.equipCosmetic(storage,1,s,target,'palette',null,20).ok);assert.equal(E.cosmeticEquipped(s,target,'palette'),null);
assert.equal(E.cosmeticStats(s).spent,4);assert(S.equipCosmetic(storage,1,s,target,'palette',P.IDS.sword,21).ok);
assert.equal(E.cosmeticEquipped(s,{hero:target.hero,job:'mage'},'palette'),null);
assert(S.write(storage,3,JSON.parse(JSON.stringify(s)),22,true));assert.deepEqual(S.read(storage,3).cosmetics,s.cosmetics);
for(const item of E.COSMETIC_CATALOG.filter(x=>!x.ready))assert.equal(S.purchaseCosmetic(storage,1,s,item.id,23).reason,'unavailable');
console.log('PASS 4 real ready palettes: 4 shards, confirm quote, no auto-equip, hero/job isolation, free equip/unequip, save/import, trial and pending gate, stats unchanged');
