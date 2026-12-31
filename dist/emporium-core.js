/* COS-002AB: read-only catalog projection; all mutations go through CrystalSaves. */
(function(root){
'use strict';
const E=typeof module!=='undefined'?require('./engine'):root.EmberEngine;
const owns=(s,id)=>Object.hasOwn(s.cosmetics.purchases,id)||Object.hasOwn(s.cosmetics.grants,id);
const jobSlots=new Set(['palette','skin','weapon']),campaignSlots=new Set(['banner','theme']);
function targets(s,item){
 if(campaignSlots.has(item.slot))return [{key:'campaign:'+item.slot,label:'Entire campaign',target:{}}];
 if(jobSlots.has(item.slot)){
  const j=E.JOBS.find(j=>j.id===item.job);
  if(!j||!E.jobOpen(s,j))return [];
  return s.heroes.map(h=>({key:'job:'+h.id+':'+j.id+':'+item.slot,label:E.def(h).name+' · '+j.name,target:{hero:h.id,job:j.id}}));
 }
 return s.heroes.map(h=>({key:'hero:'+h.id+':'+item.slot,label:E.def(h).name,target:{hero:h.id}}));
}
function itemView(s,item,trial=false){
 const owned=owns(s,item.id),balance=E.cosmeticStats(s).available,ready=item.ready===true;
 const equipped=Object.values(s.cosmetics.equipped).includes(item.id),reward=item.status==='collection-reward';
 const affordable=ready&&!owned&&!reward&&balance>=item.price;
 return {...item,owned,ready,equipped,reward,affordable,canBuy:affordable&&!trial,
  status:!ready?(owned?'Owned · asset pending':'In development'):equipped?'Equipped':owned?'Owned':reward?'Collection reward':affordable?'Available':'Need '+(item.price-balance)+' more'};
}
function catalog(s,{view='collections',query='',filter='all',trial=false}={}){
 const q=query.trim().toLowerCase();
 return E.COSMETIC_CATALOG.map(i=>itemView(s,i,trial)).filter(i=>
  (view!=='wardrobe'||i.owned)&&
  (filter!=='owned'||i.owned)&&(filter!=='affordable'||i.affordable)&&
  (!q||(i.name+' '+i.slot+' '+(E.JOBS.find(j=>j.id===i.job)?.name||'')).toLowerCase().includes(q)));
}
function collection(s,set){
 const progress=set.requires.filter(id=>owns(s,id)).length;
 return {progress,total:set.requires.length,reward:E.COSMETIC_CATALOG.find(i=>i.id===set.reward),claimed:owns(s,set.reward)};
}
function quote(s,id,trial=false){
 const item=E.COSMETIC_CATALOG.find(i=>i.id===id);
 if(!item||!itemView(s,item,trial).canBuy)return null;
 return {id,price:item.price,remaining:E.cosmeticStats(s).available-item.price};
}
function equipOptions(s,item,trial=false){
 return targets(s,item).map(t=>({...t,equipped:s.cosmetics.equipped[t.key]===item.id,
  canEquip:!trial&&item.ready===true&&owns(s,item.id)&&s.cosmetics.equipped[t.key]!==item.id,
  canRemove:!trial&&s.cosmetics.equipped[t.key]===item.id}));
}
const api={owns,itemView,catalog,collection,quote,equipOptions};
if(typeof module!=='undefined')module.exports=api;else root.CrystalEmporium=api;
})(globalThis);
