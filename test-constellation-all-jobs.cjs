'use strict';
const assert=require('node:assert/strict'),E=require('./dist/engine'),C=require('./dist/constellation'),fs=require('node:fs');
const specTables={sword:'VANGUARD',mage:'ARCANIST',ranger:'WAYFARER',healer:'LUMINARY',grove:'GROVEKEEPER',moon:'MOONSTALKER',grave:'GRAVE_KNIGHT',ash:'PYROMANCER'};
const resetKeys={sword:'vanguard',mage:'arcanist',ranger:'wayfarer',healer:'healer',grove:'grove',moon:'moon',grave:'grave',ash:'pyromancer'};
const clone=x=>JSON.parse(JSON.stringify(x)),node=(m,id)=>m.nodes.find(n=>n.id===id),hero=s=>s.heroes[0];
let models=0,checks=0,allocations=0,branches=0,paths=0,nodeCount=0,edgeCount=0;
function fresh(j,rank=99,points=100){
 const s=E.initial(),h=hero(s);s.phase='travel';s.jobCrystals=Object.fromEntries(E.JOBS.map(j=>[j.id,1]));
 if(j.id!==E.jobOf(h).id)assert(E.changeJob(s,h.id,j.id),j.id);
 h.jobWins=E.rankCost(rank);h.points=points;return s;
}
function dispatch(s,n){const h=hero(s),a=n.action.attr;
 if(a['data-buy-ability'])return E.buyAbility(s,h.id,a['data-buy-ability']);
 if(a['data-skill'])return E.buySkill(s,h.id,+a['data-skill'].split(':')[1]);
 if(a['data-instinct'])return E.raiseInstinct(s,h.id);
 if(a['data-invest'])return E.investPath(s,h.id,a['data-invest'],+a['data-node']);
 if(a['data-vanguard-branch'])return E.investSpecialization(s,h.id,a['data-vanguard-branch'],+a['data-vanguard-node']);
 throw Error('unknown control '+JSON.stringify(a));
}
function compare(s,geometry=false){
 const h=hero(s),j=E.jobOf(h),before=JSON.stringify(s),m=C.buildModel(E,s,h),table=specTables[j.id],exclusive=!!table,defs=exclusive?Object.entries(E[table]):E.activeAbilities(h).map(a=>[a.id,{name:a.name,art:a.id}]);
 assert.equal(m.jobId,j.id);assert.equal(m.jobName,j.name);assert.equal(m.exclusive,exclusive);assert.equal(m.selected,h.specializations?.[j.id]?.branch||null);
 assert.equal(m.points,h.points);assert.equal(m.rank,E.jobRank(h));assert.equal(m.branches.length,3);
 const count=7+defs.reduce((n,[id,b])=>n+(exclusive?E.specializationNodes(h,id):E.pathNodes(h,b.art)).length,0);
 assert.equal(m.nodes.length,count);assert.equal(m.edges.length,count-4);
 assert.equal(new Set(m.nodes.map(n=>n.id)).size,count);assert.equal(new Set(m.edges.map(e=>e.from+'>'+e.to)).size,m.edges.length);
 for(const {ability:a,passive:k} of E.skillBranches(h)){
  const n=node(m,'art:'+a.id),p=node(m,'passive:'+k);
  assert.equal(n.name,a.name);assert.equal(n.rank,h.abilityRanks[a.id]||0);assert.equal(n.gate,E.requiredRank(h,a.id));assert.equal(n.cost,E.abilityCost(h,a.id));assert.equal(n.can,E.canBuyAbility(h,a.id));assert.equal(n.cooldown,E.abilityRoundCooldown(h,a.id));
  assert.equal(n.auto,E.abilityEnabled(h,a.id));assert.equal(n.resource,E.resourceName(h));
  assert.equal(n.resourceCost,E.resourceCost(h,a.id,s.combat.party.find(u=>u.id===h.id),s.round));
  assert.equal(p.rank,h.skills[k]);assert.equal(p.desc,E.def(h).skills[k][1]);assert.equal(p.can,E.canBuyPassive(h,k));assert.equal(p.cost,1);
  assert.equal(m.edges.filter(e=>e.from===n.id&&e.to===p.id).length,1);
  assert(C.inspector(m,n.id).includes('data-ability-cost="'+a.id+'"'));
  assert.equal(C.inspector(m,n.id).includes('data-ability-auto="'+a.id+'"'),n.rank>0);
 }
 for(const [id,b] of defs){
  const branch=m.branches.find(x=>x.id===id),ns=exclusive?E.specializationNodes(h,id):E.pathNodes(h,b.art);
  assert.equal(branch.total,ns.reduce((n,x)=>n+x.max*x.cost,0));assert.equal(branch.spent,ns.reduce((n,x)=>n+x.rank*x.cost,0));
  ns.forEach((x,i)=>{
   const n=node(m,id+':'+i);
   for(const field of ['name','desc','rank','max','gate','cost'])assert.equal(n[field],x[field],j.id+' '+n.id+' '+field);
   assert.equal(m.edges.filter(e=>e.to===n.id&&e.from===(i?id+':'+(i-1):'art:'+b.art)).length,1);
   assert.equal(n.requires,i?ns[i-1].name+' · rank '+(exclusive&&ns.length===7?1:2):E.activeAbilities(h).find(a=>a.id===b.art).name+' · learned');
   if(!exclusive)assert(!C.inspector(m,n.id).includes('locks the other specializations'));
  });
 }
 const ins=E.instinct(h),n=node(m,'instinct');for(const field of ['name','desc','rank','gate','cost'])assert.equal(n[field],ins[field]);assert.equal(n.can,ins.available);
 for(const n of m.nodes){
  const c=JSON.parse(before),p=hero(c).points,ok=dispatch(c,n);
  assert.equal(n.can,ok,j.id+' '+n.id+' '+s.phase+' eligibility');
  if(ok){assert.equal(p-hero(c).points,n.cost);assert.equal(node(C.buildModel(E,c,hero(c)),n.id).rank,n.rank+1)}
  else assert.equal(hero(c).points,p);
  const html=C.inspector(m,n.id),mastered=n.max!==null&&n.rank===n.max;
  assert.equal((html.match(/class="primary wide cc-purchase"/g)||[]).length,mastered?0:1);
  if(!mastered)assert.equal(html.includes('class="primary wide cc-purchase"'+Object.entries(n.action.attr).map(([k,v])=>' '+k+'="'+v+'"').join('')+(n.can?'':' disabled')),true);
  checks++;
 }
 if(geometry){
  nodeCount+=count;edgeCount+=m.edges.length;
  const p=C.layout(m);
  for(const [id,a] of Object.entries(p)){
   assert(a.x-a.size/2>=0&&a.y-a.size/2>=0&&a.x+a.size/2<=C.W&&a.y+a.size/2<=C.H,id+' bounds');
   assert(a.size>=49);
   for(const [id2,b] of Object.entries(p))if(id<id2)assert(Math.hypot(a.x-b.x,a.y-b.y)>=(a.size+b.size)/2,j.id+' overlap '+id+' '+id2);
  }
  for(const e of m.edges){
   const a=node(m,e.from),b=node(m,e.to);assert(a&&b);const d=C.edgePath(m,p,e);assert(!d.includes('NaN'));
   if(a.branch!==b.branch){
    const v=d.match(/-?\d+(?:\.\d+)?/g).map(Number);assert.equal(v.length,6);
    for(let k=1;k<100;k++){const t=k/100,x=(1-t)**2*v[0]+2*(1-t)*t*v[2]+t*t*v[4],y=(1-t)**2*v[1]+2*(1-t)*t*v[3]+t*t*v[5];
     for(const [id,o] of Object.entries(p))if(id!==e.from&&id!==e.to)assert(Math.hypot(x-o.x,y-o.y)>o.size/2,'cross-link touches unrelated node '+id);
    }
   }
  }
  const seen=new Set(['instinct']),queue=['instinct'];
  while(queue.length){const id=queue.shift();for(const dir of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']){const next=C.directionalNode(p,id,dir);if(next&&!seen.has(next)){seen.add(next);queue.push(next)}}}
  assert.equal(seen.size,count,j.id+' keyboard reachability');
  for(const html of [C.graphMarkup(m,p,null),C.listMarkup(m,null)])assert.equal((html.match(/data-cc-node=/g)||[]).length,count);
 }
 assert.equal(JSON.stringify(s),before,'render mutated state '+j.id);
 assert.equal(!!C.manageMarkup(m),!!m.selected);
 if(m.selected){const resource=C.resourceMarkup(m);assert(resource.includes(j.id==='grave'?'data-grave-status':'data-vanguard-resolve'));assert(C.manageMarkup(m).includes('data-vanguard-reset'))}
 else assert.equal(C.resourceMarkup(m),'');
 models++;return m;
}
for(const j of E.JOBS){
 const table=specTables[j.id],defs=table?Object.entries(E[table]):null;
 for(const rank of [1,2,4,8,12,14,22,32,42,52,60,75,99]){
  const s=fresh(j,rank,60),h=hero(s);compare(s,rank===1);
  for(const a of E.activeAbilities(h)){if(E.canBuyAbility(h,a.id))assert(E.buyAbility(s,h.id,a.id));if(E.canBuyAbility(h,a.id))assert(E.buyAbility(s,h.id,a.id))}
  compare(s);
  if(defs){const combat=clone(s);combat.phase='fight';compare(combat);if(rank===99){const warn=clone(s);hero(warn)[resetKeys[j.id]+'MigrationWarning']=true;assert(compare(warn).warning)}}
  const empty=clone(s);hero(empty).points=0;compare(empty);
  if(defs)for(const [id,b] of defs){
   const c=clone(s),x=hero(c);if(!E.investSpecialization(c,x.id,id,0))continue;
   compare(c);c.phase='fight';compare(c);c.phase='travel';
   // Advance across the gates and verify previous-rank restrictions after every purchase.
   for(let i=0;i<E.specializationNodes(x,id).length;i++)while(E.investSpecialization(c,x.id,id,i)){allocations++;compare(c)}
   c.phase='fight';assert(E.resetSpecialization(c,x.id));assert(C.buildModel(E,c,x).queued);compare(c);c.phase='travel';E.migrate(c);assert(!C.buildModel(E,c,x).selected);
  }
 }
 const s=fresh(j,99,1000),h=hero(s);
 for(const a of E.activeAbilities(h)){assert(E.buyAbility(s,h.id,a.id));assert(E.buyAbility(s,h.id,a.id))}
 for(const a of E.activeAbilities(h)){const old=E.abilityEnabled(h,a.id);assert(E.setAbilityAuto(s,h.id,a.id,!old));assert.equal(node(C.buildModel(E,s,h),'art:'+a.id).auto,!old)}
 for(const b of E.skillBranches(h))assert(E.buySkill(s,h.id,b.passive));
 while(E.raiseInstinct(s,h.id)){}
 if(defs){
  for(const [id,b] of defs){const c=clone(s),x=hero(c),start=x.points,ns=E.specializationNodes(x,id);for(let i=0;i<ns.length;i++)for(let r=0;r<ns[i].max;r++)assert(E.investSpecialization(c,x.id,id,i));
   const m=compare(c),spent=ns.reduce((n,x)=>n+x.max*x.cost,0);assert.equal(start-x.points,spent);assert.equal(m.branches.find(a=>a.id===id).spent,spent);
   assert(E.valid(c));const save=E.migrate(clone(c));assert.deepEqual(C.buildModel(E,save,hero(save)),m);assert(E.resetSpecialization(c,x.id));assert.equal(x.points,start);branches++;
   // Exact one-for-one exchange from the initial signature art, including its passive refund.
   const q=fresh(j,99,1000),z=hero(q),arts=E.activeAbilities(z);assert(E.buyAbility(q,z.id,b.art));assert(E.investSpecialization(q,z.id,id,0));const other=arts.find(a=>a.id!==b.art);const sk=E.skillBranches(z).find(a=>a.ability.id===b.art).passive;assert(E.buySkill(q,z.id,sk));const points=z.points,refund=E.specializationNodes(z,id)[0].cost;
   assert(C.buildModel(E,q,z).exchanges.some(e=>e.value===b.art+':'+other.id));assert(E.resetSpecialization(q,z.id,{from:b.art,to:other.id}));assert.equal(z.points,points+refund+1);assert(E.abilityUnlocked(z,other.id));compare(q);
  }
 }else{
  for(const a of E.activeAbilities(h)){
   const start=h.points,ns=E.pathNodes(h,a.id);
   for(let i=0;i<ns.length;i++)for(let r=0;r<ns[i].max;r++){assert(E.investPath(s,h.id,a.id,i));compare(s)}
   assert.equal(start-h.points,ns.reduce((n,x)=>n+x.max*x.cost,0));paths++;
  }
  assert(E.valid(s));const m=compare(s),save=E.migrate(clone(s));assert.deepEqual(C.buildModel(E,save,hero(save)),m);
 }
 // Previously learned and mastered skills remain isolated by job, including save round trip.
 const before=C.buildModel(E,s,h),other=j.id==='sword'?'star':'sword';assert(E.changeJob(s,h.id,other));compare(s);
 assert(E.changeJob(s,h.id,j.id));assert.deepEqual(C.buildModel(E,s,h),before,j.id+' switch restoration');
}
assert.equal(nodeCount,320);assert.equal(edgeCount,252);assert.equal(branches,24);assert.equal(paths,27);
const game=fs.readFileSync('dist/game.js','utf8');assert(game.includes('if(window.CrystalConstellation)return'));assert(game.includes('E.investPath(state,selectedHero,d.invest,+d.node)'));
console.log(JSON.stringify({jobs:17,nodes:nodeCount,edges:edgeCount,models,eligibilityChecks:checks,intermediateAllocations:allocations,fullSpecializations:branches,fullIndependentPaths:paths}));
console.log('TAL-004 PASS — all jobs, unique shared arts, exact actions and SP, gate/combat/reset parity, save and job switching, keyboard and geometry.');
