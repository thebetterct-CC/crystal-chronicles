'use strict';
const assert=require('node:assert/strict'),E=require('./dist/engine'),C=require('./dist/constellation'),fs=require('node:fs');
const snap=s=>JSON.stringify(s),node=(m,id)=>m.nodes.find(n=>n.id===id),model=(s,h=s.heroes[0])=>C.buildModel(E,s,h);
function fresh(rank=99,points=100){
 const s=E.initial(),h=s.heroes[0];s.phase='travel';h.jobWins=E.rankCost(rank);h.points=points;return {s,h};
}
function compare(s,h){
 const before=snap(s),m=model(s,h);
 assert.equal(snap(s),before,'model is read-only');
 assert.equal(m.nodes.length,28);assert.equal(new Set(m.nodes.map(n=>n.id)).size,28);assert.equal(m.edges.length,24);
 const p=C.layout(m);
 for(const [k,a] of Object.entries(p)){
  assert(a.x-a.size/2>=0&&a.y-a.size/2>=0&&a.x+a.size/2<=C.W&&a.y+a.size/2<=C.H,'node fits '+k);
  for(const [l,b] of Object.entries(p))if(k<l)assert(Math.hypot(a.x-b.x,a.y-b.y)>=(a.size+b.size)/2,'no overlap '+k+' '+l);
 }
 assert.equal((C.graphMarkup(m,p,null).match(/data-cc-node=/g)||[]).length,28);
 assert.equal((C.listMarkup(m,null).match(/data-cc-node=/g)||[]).length,28);
 for(const b of E.skillBranches(h)){
  const a=b.ability,n=node(m,'art:'+a.id),p=node(m,'passive:'+b.passive);
  assert.equal(n.can,E.canBuyAbility(h,a.id));assert.equal(n.cost,E.abilityCost(h,a.id));assert.equal(n.gate,E.requiredRank(h,a.id));assert.equal(n.rank,h.abilityRanks[a.id]||0);
  assert.equal(p.can,E.canBuyPassive(h,b.passive));assert.equal(p.rank,h.skills[b.passive]);
  assert(C.inspector(m,n.id).includes('data-buy-ability="'+a.id+'"')===n.rank<2);
  assert(C.inspector(m,p.id).includes('data-skill="'+h.id+':'+b.passive+'"'));
  assert(m.edges.some(e=>e.from===n.id&&e.to===p.id));
 }
 for(const [key,b] of Object.entries(E.VANGUARD)){
  const spec=E.specializationNodes(h,key),selected=E.vgBranch(h);
  assert.equal(m.branches.find(x=>x.id===key).total,27);
  for(const [i,actual] of spec.entries()){
   const n=node(m,key+':'+i);
   for(const field of ['name','desc','cost','rank','max','gate'])assert.equal(n[field],actual[field]);
   const copy=JSON.parse(before),expected=E.investSpecialization(copy,h.id,key,i);
   assert.equal(n.can,expected,'matches actual engine eligibility '+n.id);
   assert(m.edges.some(e=>e.from===(i?key+':'+(i-1):'art:'+b.art)&&e.to===n.id));
   if(n.rank<n.max)assert(C.inspector(m,n.id).includes('data-vanguard-branch="'+key+'" data-vanguard-node="'+i+'"'));
  }
 }
 const i=E.instinct(h),inNode=node(m,'instinct');assert.equal(inNode.can,i.available);assert.equal(inNode.desc,i.desc);assert.equal(inNode.cost,i.cost);
 assert.equal(snap(s),before,'rendering is read-only');
 return m;
}
for(const rank of [1,2,4,8,12,14,22,32,42,52,60,75,99]){
 const {s,h}=fresh(rank);compare(s,h);
 for(const b of E.skillBranches(h))if(E.canBuyAbility(h,b.ability.id))assert(E.buyAbility(s,h.id,b.ability.id));
 compare(s,h);
 for(const key of Object.keys(E.VANGUARD)){
  const c=JSON.parse(snap(s)),hero=c.heroes[0];if(!E.investSpecialization(c,hero.id,key,0))continue;
  compare(c,hero);c.phase='fight';compare(c,hero);
  for(let j=1;j<7;j++)while(E.investSpecialization(c,hero.id,key,j))compare(c,hero);
  assert(E.resetSpecialization(c,hero.id));assert(model(c,hero).queued);compare(c,hero);
  c.phase='travel';E.migrate(c);assert(!E.vgBranch(hero));compare(c,hero);
 }
}
for(const branch of Object.keys(E.VANGUARD)){
 const {s,h}=fresh();const b=E.VANGUARD[branch];
 for(const a of E.activeAbilities(h)){assert(E.buyAbility(s,h.id,a.id));assert(E.buyAbility(s,h.id,a.id))}
 const before=h.points;for(let i=0;i<7;i++)for(let r=0;r<E.VG_MAX[i];r++)assert(E.investSpecialization(s,h.id,branch,i));
 assert.equal(before-h.points,27);assert.equal(compare(s,h).branches.find(x=>x.id===branch).spent,27);
 assert(E.resetSpecialization(s,h.id));assert.equal(h.points,before);assert(!model(s,h).selected);
 assert(E.investSpecialization(s,h.id,branch,0));h.points=0;const m=compare(s,h);assert.equal(node(m,branch+':1').can,false);assert.equal(C.nodeState(node(m,branch+':1'),0),'Need 1 more SP');
 assert(E.valid(s));const save=JSON.parse(snap(s));E.migrate(save);assert.deepEqual(model(save),model(s));
}
{
 const {s,h}=fresh(99);const b=E.VANGUARD.bastion;assert(E.buyAbility(s,h.id,b.art));assert(E.investSpecialization(s,h.id,'bastion',0));const m=compare(s,h);assert.equal(m.exchanges.length,2);
 assert(C.manageMarkup(m).includes('data-vanguard-swap="iron_aegis:guard_break"'));assert(E.resetSpecialization(s,h.id,{from:'iron_aegis',to:'guard_break'}));assert(E.abilityUnlocked(h,'guard_break'));compare(s,h);
 const other=s.heroes[1];assert.equal(C.buildModel(E,s,other).jobId,'mage');
}
const game=fs.readFileSync('dist/game.js','utf8');assert(game.includes("if(window.CrystalConstellation)"));assert(game.includes('window.CrystalConstellation.update(constellation,E,state,h,mastery19(h))'));
console.log('TAL-002 PASS — 28 nodes, 24 dependency edges, geometry, read-only model, exact engine eligibility over 13 job ranks and all branches, art/mastery/passive/instinct, reset/exchange, SP, save roundtrip and other-job handoff.');
