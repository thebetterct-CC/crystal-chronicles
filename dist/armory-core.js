/* Refined Horizons — view-only selectors and explicitly validated inventory actions. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ArmoryCore=factory()})(globalThis,()=> {
 const defaults=()=>({search:'',slot:'',rarity:'',min:'',max:'',set:'',affix:'',tier:'',protection:'',sort:'new',view:'all'});
 function entries(E,s,view){const stored=E.inventory(s).map(g=>({g,owner:null})),worn=s.heroes.flatMap(h=>E.EQUIPMENT_SLOTS.map(x=>h.gear[x.id]).filter(Boolean).map(g=>({g,owner:h})));return view==='equipped'?worn:stored}
 function query(E,s,h,f){
  const lower=v=>String(v??'').toLocaleLowerCase(),words=lower(f.search).trim().split(/\s+/).filter(Boolean);
  const score=g=>E.gearScore(g,h),delta=g=>score(g)-score(h.gear[g.slot]);
  const rows=entries(E,s,f.view).filter(({g,owner})=>{
   const aff=g.affixes||[],t0=E.t0Count(g),set=E.SETS[g.setId],kept=!!g.kept||!!t0;
   if(f.view==='upgrades'&&delta(g)<=0||f.view==='vault'&&!t0||f.view==='protected'&&!kept||f.view==='sets'&&!set)return false;
   if(f.slot&&g.slot!==f.slot||f.rarity&&g.rarity!==f.rarity||f.min!==''&&g.level<Number(f.min)||f.max!==''&&g.level>Number(f.max)||f.set!==''&&String(g.setId)!==f.set)return false;
   if((f.affix||f.tier!=='')&&!aff.some(a=>(!f.affix||a.id===f.affix)&&(f.tier===''||String(a.tier)===f.tier)))return false;
   if(f.protection==='kept'&&!kept||f.protection==='unprotected'&&kept)return false;
   const hay=lower([g.name,set?.name,E.EQUIPMENT_SLOTS.find(x=>x.id===g.slot)?.name,g.rarity,owner&&E.def(owner).name,...aff.map(a=>E.AFFIXES.find(x=>x.id===a.id)?.label)].join(' '));
   return words.every(w=>hay.includes(w))
  });
  const rank=g=>E.RARITIES.findIndex(x=>x.id===g.rarity),sort={new:g=>g.id,level:g=>g.level,rarity:rank,score,upgrade:delta,value:g=>E.value(g)}[f.sort]||score;
  return rows.sort((a,b)=>sort(b.g)-sort(a.g)||b.g.id-a.g.id)
 }
 function eligible(E,s,ids){const wanted=new Set(ids);return E.inventory(s).filter(g=>wanted.has(g.id)&&!g.kept&&!E.t0Count(g))}
 function quote(E,s,ids){const items=eligible(E,s,ids);return {ids:items.map(g=>g.id).sort((a,b)=>a-b),count:items.length,gold:items.reduce((n,g)=>n+E.value(g),0)}}
 // Revalidate exact IDs AND value before any destructive action. No new matching items.
 function sell(E,s,expected){const q=quote(E,s,expected.ids);if(q.count!==expected.count||q.gold!==expected.gold||q.ids.some((id,i)=>id!==expected.ids[i]))return {ok:false,...q};for(const id of q.ids)if(!E.sell(s,id,false))throw new Error('Validated sale failed');return {ok:true,...q}}
 function compare(E,s,h,g){const next={...h,gear:{...h.gear,[g.slot]:g}},projected={...s,heroes:s.heroes.map(x=>x===h?next:x)};const snapshot=(state,x)=>{const maxMP=E.maxMP(x);return {...E.stats(state,x),maxMP,...(E.resourceName(x)==='Blood'?{bloodMax:E.resourceMax(x),bloodBasic:10+E.bloodBonus(x)}:E.resourceName(x)==='Heat'?{heatMax:E.resourceMax(x),heatEfficiency:Math.min(20,Math.max(0,maxMP-60-Math.min(20,Math.floor((x.level-1)/2))))}:{})}};return {before:snapshot(s,h),after:snapshot(projected,next)}}
 return {defaults,entries,query,eligible,quote,sell,compare}
});
