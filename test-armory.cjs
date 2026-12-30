'use strict';
const assert=require('node:assert/strict'),E=require('./dist/engine'),A=require('./dist/armory-core');
let s=E.initial(),h=s.heroes[0],next=1000;
const item=(slot,rarity,level,set=0)=>E.generateGear(next++,h.id,slot,level,rarity,h.classId,()=>.63,set);
s.bag=Array.from({length:E.BAG_CAPACITY},(_,i)=>item(E.EQUIPMENT_SLOTS[i%7].id,E.RARITIES[i%5].id,i%99+1,i%13));
s.vault=Array.from({length:80},(_,i)=>{const g=item(E.EQUIPMENT_SLOTS[i%7].id,'legendary',50,i%13);g.affixes=g.affixes.map((a,j)=>({...a,tier:j===0?0:a.tier}));g.kept=true;return g});
for(const hero of s.heroes)for(const slot of E.EQUIPMENT_SLOTS)hero.gear[slot.id]=item(slot.id,'rare',15,1);
s.bag[0].kept=true;const before=JSON.stringify(s);
const query=(f)=>A.query(E,s,h,{...A.defaults(),...f});
assert.equal(query({}).length,780);assert.equal(query({view:'vault'}).length,80);
assert.equal(query({view:'equipped'}).length,28);assert.equal(query({view:'protected'}).length,81);
assert(query({slot:'hands',rarity:'rare',min:'20',max:'50',set:'1'}).every(({g})=>g.slot==='hands'&&g.rarity==='rare'&&g.level>=20&&g.level<=50&&g.setId===1));
for(const slot of E.EQUIPMENT_SLOTS)assert(query({slot:slot.id}).every(({g})=>g.slot===slot.id));
for(const rarity of E.RARITIES)assert(query({rarity:rarity.id}).every(({g})=>g.rarity===rarity.id));
for(const tier of [0,1,2,3])assert(query({tier:String(tier)}).every(({g})=>g.affixes.some(a=>a.tier===tier)));
const a=s.vault[0].affixes[0];assert(query({affix:a.id,tier:'0'}).every(({g})=>g.affixes.some(x=>x.id===a.id&&x.tier===0)));
assert(query({search:'Dewfall'}).every(({g})=>E.SETS[g.setId].name==='Dewfall'));
assert(query({view:'upgrades'}).every(({g})=>E.gearScore(g)>E.gearScore(h.gear[g.slot])));
for(const sort of ['new','level','rarity','score','value','upgrade'])assert.equal(query({sort}).length,780);
assert.equal(JSON.stringify(s),before,'browsing never mutates save');
const g=s.bag[7],q=A.quote(E,s,[s.bag[0].id,g.id,s.vault[0].id,h.gear.weapon.id,g.id]);
assert.deepEqual(q.ids,[g.id]);assert.equal(q.gold,E.value(g));
g.kept=true;let gold=s.gold;assert.equal(A.sell(E,s,q).ok,false);assert.equal(s.gold,gold);assert(s.bag.includes(g));
delete g.kept;const unrelated=s.bag[8];assert(A.sell(E,s,q).ok);assert.equal(s.gold,gold+q.gold);assert(s.bag.includes(unrelated));assert(!s.bag.includes(g));assert(!A.sell(E,s,q).ok);
 s.autoSell=false;const target=s.bag.find(g=>g.slot==='weapon'&&!g.kept);s.dominion.arcana.runes[0]=1;const pre=JSON.stringify(s),cmp=A.compare(E,s,h,target);
assert.equal(JSON.stringify(s),pre);assert(E.equip(s,target.id,h.id));assert.deepEqual(cmp.after,{...E.stats(s,h),maxMP:E.maxMP(h)});
assert.equal(s.bag.length,699);assert.equal(s.vault.length,80);
console.log('Armory: 700 ordinary + 80 T0 + 28 equipped, all slots/rarities/tiers, combined search/filter, view/sort, read-only browsing, exact quote/duplicate ID exclusion, kept/T0/equipped safety, stale selection and actual equip preview passed.');
for(const [job,branch,resource] of [['grave','bloodreaver','Blood'],['ash','phoenix','Heat']]){
 const t=E.initial(),u=t.heroes[0];t.jobCrystals[job]=1;assert(E.changeJob(t,u.id,job));u.jobWins=E.rankCost(99);u.points=30;for(const a of E.activeAbilities(u))u.abilityRanks[a.id]=2;assert(E.investSpecialization(t,u.id,branch,0));assert.equal(E.resourceName(u),resource);
 const item=E.generateGear(8000,u.id,'weapon',30,'rare',u.classId,()=>.63,1);t.bag.push(item);
 const prev=JSON.stringify(t),projected=A.compare(E,t,u,item);assert.equal(JSON.stringify(t),prev);assert(E.equip(t,item.id,u.id));
 if(resource==='Blood'){assert.equal(projected.after.bloodMax,E.resourceMax(u));assert.equal(projected.after.bloodBasic,10+E.bloodBonus(u));assert(!('heatMax' in projected.after));}
 else {assert.equal(projected.after.heatMax,E.resourceMax(u));assert.equal(projected.after.heatEfficiency,Math.min(20,Math.max(0,E.maxMP(u)-60-Math.min(20,Math.floor((u.level-1)/2)))));assert(!('bloodMax' in projected.after));}
}
console.log('Blood and Heat equipment preview matches equipped resource statistics.');
