'use strict';
const assert=require('node:assert/strict'),{E,S}=require('./tests/ready-fixture.cjs')();
// Existing purchase/equip regressions use an isolated synthetic ready catalog. Actual readiness tested in test-emporium.cjs.
const clone=x=>JSON.parse(JSON.stringify(x));
const stats=s=>E.cosmeticStats(s),size=E.WORLD_SIZE;
const storage=()=>{const data=new Map();return {data,fail:false,getItem:k=>data.get(k)??null,setItem(k,v){if(this.fail)throw Error('quota');data.set(k,v)}}};
const complete=(s,w)=>{for(let z=w*size;z<(w+1)*size;z++)s.clears[z]=1};
const restore=(s,w)=>{complete(s,w);assert(E.restoreWorld(s,w))};
const seed=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const caseRun=(name,f)=>{f();console.log('PASS '+name)};
caseRun('new save, first restoration, unchanged original rewards, repeated and incomplete worlds',()=>{
 const s=E.initial();assert.deepEqual(stats(s),{earned:0,spent:0,available:0,lifetime:0,owned:0,migrationWarnings:0});
 for(let z=0;z<size-1;z++)s.clears[z]=1;
 assert(!E.restoreWorld(s,0));s.clears[size-1]=1;const gold=s.gold,crystals=s.crystals;
 assert(E.restoreWorld(s,0));assert.equal(s.gold-gold,25000);assert.equal(s.crystals-crystals,100);assert.equal(stats(s).available,1);
 assert(!E.restoreWorld(s,0));assert(!E.restoreWorld(s,1));assert(!E.restoreWorld(s,-1));assert(!E.restoreWorld(s,Number.MAX_SAFE_INTEGER));
 assert.equal(stats(s).earned,1);assert(E.valid(s));assert(s.log.some(x=>x.text.includes('+1 World-Shard')));
});
caseRun('real v0.45 save retrocredit, partial and false/noncanonical history, legacy migration, no reward replay',()=>{
 const s=E.initial();delete s.cosmetics;complete(s,0);complete(s,2);s.restoredWorlds={0:true,1:true,2:true,3:false,'04':true,'garbage':true};s.unlocked=5*size;
 const g=s.gold,c=s.crystals,original=clone(s.restoredWorlds);assert(E.valid(s));E.migrate(s);
 assert.deepEqual(s.restoredWorlds,original);assert.equal(stats(s).earned,2);assert.equal(stats(s).migrationWarnings,4);assert.equal(s.gold,g);assert.equal(s.crystals,c);
 const once=clone(s);E.migrate(s);assert.deepEqual(s,once);assert.deepEqual(E.migrate(clone(s)),once);
 const old=E.initial();delete old.cosmetics;delete old.cosmosVersion;delete old.restoredWorlds;old.unlocked=size-1;complete(old,0);
 E.migrate(old);assert.equal(stats(old).earned,1);assert.equal(old.gold,0);assert.equal(old.crystals,0);assert(E.valid(old));
 const frontier=E.initial();delete frontier.cosmetics;frontier.unlocked=size*3;E.migrate(frontier);assert.equal(stats(frontier).earned,0);
});
caseRun('purchase plans, immediate atomic persistence, duplicate clicks, quota failure, stale slot and trial isolation',()=>{
 const st=storage(),s=S.startNew(st,1,false,1),other=S.startNew(st,2,false,1);assert(s&&other);
 assert.equal(S.purchaseCosmetic(st,1,s,'solar-vanguard',2).reason,'insufficient-shards');
 restore(s,0);const before=clone(s);assert.equal(E.cosmeticPurchase(s,'solar-vanguard').ok,true);assert.deepEqual(s,before);
 assert.equal(S.purchaseCosmetic(st,null,s,'solar-vanguard',2).reason,'unsaved-trial');
 assert.equal(S.purchaseCosmetic(st,1,s,'solar-phoenix',2).reason,'unavailable');
 assert.equal(S.purchaseCosmetic(st,1,s,'__proto__',2).reason,'unavailable');
 const raw=st.getItem(S.slotKey(1));st.fail=true;assert.equal(S.purchaseCosmetic(st,1,s,'solar-vanguard',2).reason,'save-failed');
 assert.deepEqual(s,before);assert.equal(st.getItem(S.slotKey(1)),raw);st.fail=false;
 const result=S.purchaseCosmetic(st,1,s,'solar-vanguard',2);assert(result.ok);assert.equal(result.price,1);assert.equal(stats(s).available,0);assert.equal(stats(s).spent,1);
 assert.equal(S.purchaseCosmetic(st,1,s,'solar-vanguard',3).reason,'owned');assert.equal(stats(S.read(st,2)).earned,0);assert.equal(stats(S.read(st,1)).spent,1);
 restore(s,1);assert.equal(S.purchaseCosmetic(st,1,before,'solar-arcanist',3).reason,'stale-save');assert(!S.write(st,1,before,3));assert.equal(stats(S.read(st,1)).spent,1);
 assert(S.purchaseCosmetic(st,1,s,'solar-arcanist',3).ok);
 assert.equal(S.purchaseCosmetic(st,2,other,'solar-vanguard',4).reason,'insufficient-shards');
});
caseRun('39-shard provisional collection, one free reward, equip/unequip compatibility, unknown-ID retention and save export/import',()=>{
 const st=storage(),s=S.startNew(st,1,false,1);
 for(let w=0;w<39;w++)restore(s,w);
 assert.equal(stats(s).earned,39);assert.equal(E.COSMETIC_CATALOG.filter(x=>x.price>0).reduce((a,x)=>a+x.price,0),39);
 let count=0,now=2;
 for(const item of E.COSMETIC_CATALOG.filter(x=>x.price>0)){const p=S.purchaseCosmetic(st,1,s,item.id,now++);assert(p.ok,item.id);count+=p.granted.length}
 assert.equal(count,1);assert.equal(stats(s).owned,13);assert.equal(stats(s).spent,39);assert.equal(stats(s).available,0);
 const target={hero:'mage',job:'sword'},bad={hero:'mage',job:'mage'};
 assert.equal(S.equipCosmetic(st,1,s,bad,'palette','solar-vanguard',now++).reason,'incompatible');
 assert(S.equipCosmetic(st,1,s,target,'palette','solar-vanguard',now++).ok);
 assert(S.equipCosmetic(st,1,s,{hero:'mage'},'pet','solar-phoenix',now++).ok);
 assert(S.equipCosmetic(st,1,s,{},'theme','solar-sanctuary',now++).ok);
 assert.equal(E.cosmeticEquipped(s,target,'palette').id,'solar-vanguard');assert.equal(E.cosmeticEquipped(s,bad,'palette'),null);
 assert.equal(E.cosmeticEquipped(s,{hero:'mage'},'pet').id,'solar-phoenix');assert.equal(E.cosmeticEquipped(s,{},'theme').id,'solar-sanctuary');
 assert(S.equipCosmetic(st,1,s,target,'palette',null,now++).ok);assert.equal(E.cosmeticEquipped(s,target,'palette'),null);assert.equal(stats(s).spent,39);
 restore(s,39);s.cosmetics.purchases['future-item']=1;s.cosmetics.equipped['hero:sword:aura']='future-item';
 assert(E.valid(s));assert.equal(E.cosmeticEquipped(s,{hero:'sword'},'aura'),null);
 const exported=JSON.stringify(s);assert(S.write(st,3,JSON.parse(exported),now++,true));const imported=S.read(st,3);
 assert.deepEqual(imported.cosmetics,s.cosmetics);assert.equal(stats(imported).spent,40);assert.equal(stats(imported).owned,14);
 const once=clone(imported);E.migrate(imported);assert.deepEqual(imported,once);
 const forged=clone(imported);forged.cosmetics.purchases['future-extra']=1;assert(!E.valid(forged));
 const fakeCredit=clone(imported);fakeCredit.cosmetics.credited[4000]=true;assert(!E.valid(fakeCredit));
 const fakeGrant=E.initial();fakeGrant.cosmetics.grants['solar-phoenix']=true;assert(!E.valid(fakeGrant));
});
caseRun('actual last-dungeon boss completion via online ticks and capped offline simulation',()=>{
 const s=E.initial();s.unlocked=size-1;for(let z=0;z<size-1;z++)s.clears[z]=1;
 s.phase='rest';s.phaseLeft=1;s.phaseTotal=1;
 for(const h of s.heroes){h.level=1000;h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h)}
 const online=clone(s),offline=clone(s);const oldRandom=Math.random;
 try{
  const a=seed(420),b=seed(420);Math.random=a;for(let t=0;t<28800;t++)E.tick(online,a);
  Math.random=b;const out=E.simulate(offline,50000,b);assert.equal(out.seconds,28800);assert.equal(out.worldShards,1);
 }finally{Math.random=oldRandom}
 assert.equal(stats(online).earned,1);assert.equal(offline.clears[size-1]>0,true);assert.deepEqual(online,offline);assert(E.valid(offline));
});
caseRun('cosmetic equipment cannot alter combat, loot, XP, economy or Dominion: seeded parity run',()=>{
 const s=E.initial();restore(s,0);const st=storage();assert(S.write(st,1,s,1));const copy=clone(s);assert(S.purchaseCosmetic(st,1,s,'solar-vanguard',2).ok);
 assert(S.equipCosmetic(st,1,s,{hero:'sword',job:'sword'},'palette','solar-vanguard',3).ok);
 const oldRandom=Math.random,a=seed(777),b=seed(777);
 try{Math.random=a;E.simulate(copy,1800,a);Math.random=b;E.simulate(s,1800,b)}finally{Math.random=oldRandom}
 const strip=x=>{const y=clone(x);delete y.cosmetics;delete y.savedAt;return y};
 assert.deepEqual(strip(s),strip(copy));
});
if(process.argv[2])caseRun('verified v0.45 runtime vs candidate, deterministic progression parity',()=>{
 const B=require(process.argv[2]),oldRandom=Math.random;
 const previous=B.initial();complete(previous,0);assert(B.restoreWorld(previous,0));
 const st=storage();st.setItem(B.SAVE_KEY,JSON.stringify(previous));
 assert.equal(S.migrateLegacy(st).status,'migrated');const migrated=S.read(st,1);
 assert.equal(stats(migrated).earned,1);assert.equal(migrated.gold,previous.gold);
 assert.equal(migrated.savedAt,previous.savedAt);assert.equal(S.migrateLegacy(st).status,'already');
 assert(S.purchaseCosmetic(st,1,migrated,'solar-vanguard',previous.savedAt+1).ok);
 assert.equal(stats(S.read(st,1)).spent,1);
 try{
  const r=seed(811),q=seed(811);Math.random=r;const a=B.initial();Math.random=q;const b=E.initial();
  Math.random=r;B.simulate(a,5400,r);Math.random=q;E.simulate(b,5400,q);
  delete b.cosmetics;delete a.savedAt;delete b.savedAt;assert.deepEqual(b,a);
 }finally{Math.random=oldRandom}
});
console.log('COS-001 targeted scenarios passed.');
