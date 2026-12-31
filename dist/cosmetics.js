/* COS-001: cosmetic-only campaign ledger. No rendering or combat dependencies. */
(function(root){
'use strict';
const VERSION=1, SHARDS_PER_WORLD=1;
const make=(id,name,slot,price,job=null,ready=false)=>Object.freeze({id,name,slot,price,job,collection:'solar-ascension',status:'private-pilot',ready});
// Working prices only. Gate each item until its actual renderer and asset are verified.
const CATALOG=Object.freeze([
 make('solar-vanguard','Sunforged Vanguard','palette',1,'sword',true),
 make('solar-arcanist','Solar Arcanist','palette',1,'mage',true),
 make('solar-wayfarer','Dawnstrider Wayfarer','palette',1,'ranger',true),
 make('solar-luminary','Radiant Luminary','palette',1,'healer',true),
 make('solar-crown','Crown of Dawn','frame',2),
 make('solar-standard','Standard of the Sun','banner',2),
 make('solar-halo','Solar Halo','aura',5),
 make('solar-embers','Embers of Dawn','aura',5),
 make('solar-dawnbringer','Dawnbringer Vanguard','weapon',3,'sword'),
 make('solar-sunshard','Sunshard','crystal',3),
 make('solar-regalia','Solar Regalia Vanguard','skin',5,'sword'),
 make('solar-sanctuary','Golden Sanctuary','theme',10),
 Object.freeze({...make('solar-phoenix','Phoenix of the First Dawn','pet',0),status:'collection-reward'})
]);
const byId=new Map(CATALOG.map(x=>[x.id,x]));
const COLLECTIONS=Object.freeze([Object.freeze({id:'solar-ascension',requires:Object.freeze(CATALOG.filter(x=>x.price>0).map(x=>x.id)),reward:'solar-phoenix'})]);
const own=(o,k)=>Object.hasOwn(o,k);
const dict=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const safe=n=>Number.isSafeInteger(n)&&n>=0;
const idOK=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(x)&&!['constructor','prototype'].includes(x);
const worldOK=(w,size)=>Number.isSafeInteger(w)&&w>=0&&w<=Math.floor((Number.MAX_SAFE_INTEGER-size+1)/size);
const worldKey=(k,size)=>/^(0|[1-9]\d*)$/.test(k)&&worldOK(Number(k),size)&&String(Number(k))===k;
const empty=()=>({version:VERSION,credited:{},purchases:{},grants:{},equipped:{},migrationWarnings:0});
const heroSlots=new Set(['frame','aura','crystal','pet']),jobSlots=new Set(['palette','skin','weapon']),campaignSlots=new Set(['theme','banner']);
const keyOK=k=>/^(campaign:[a-z0-9-]+|hero:[a-z0-9-]+:[a-z0-9-]+|job:[a-z0-9-]+:[a-z0-9-]+:[a-z0-9-]+)$/.test(k)&&k.length<=160;
function complete(s,w,size){
 if(!worldOK(w,size)||!dict(s.clears))return false;
 const first=w*size;
 for(let i=0;i<size;i++){const n=s.clears[first+i];if(!own(s.clears,first+i)||!Number.isFinite(n)||n<=0)return false}
 return true;
}
function migrate(s,size){
 if(s.cosmetics!==undefined)return s.cosmetics;
 const c=empty(),history=s.restoredWorlds;
 if(!dict(history))c.migrationWarnings=1;
 else for(const [k,v] of Object.entries(history)){
  if(v===true&&worldKey(k,size)&&complete(s,Number(k),size))c.credited[k]=true;
  else c.migrationWarnings++;
 }
 s.cosmetics=c;return c;
}
function credit(s,w,size){
 const c=migrate(s,size),k=String(w);
 if(c.version!==VERSION||!worldOK(w,size)||own(c.credited,k)||s.restoredWorlds?.[k]!==true||!complete(s,w,size))return false;
 c.credited[k]=true;return true;
}
function totals(c){
 const earned=Object.keys(c.credited).length*SHARDS_PER_WORLD;
 const spent=Object.values(c.purchases).reduce((sum,n)=>sum+n,0);
 return {earned,spent,available:earned-spent};
}
function stats(s){
 const c=s.cosmetics??empty(),t=totals(c);
 return {...t,lifetime:Object.keys(c.credited).length,owned:Object.keys(c.purchases).length+Object.keys(c.grants).length,migrationWarnings:c.migrationWarnings};
}
const owned=(c,id)=>idOK(id)&&(own(c.purchases,id)||own(c.grants,id));
function valid(s,size){
 const c=s.cosmetics;if(c===undefined)return true; // v0.45/older
 if(!dict(c)||c.version!==VERSION||!safe(c.migrationWarnings)||!['credited','purchases','grants','equipped'].every(k=>dict(c[k])))return false;
 if(!Object.entries(c.credited).every(([k,v])=>v===true&&worldKey(k,size)&&dict(s.restoredWorlds)&&own(s.restoredWorlds,k)&&s.restoredWorlds[k]===true&&complete(s,Number(k),size)))return false;
 if(!Object.entries(c.purchases).every(([k,v])=>idOK(k)&&safe(v)&&v>0&&!own(c.grants,k)&&byId.get(k)?.status!=='collection-reward'))return false;
 if(!Object.entries(c.grants).every(([k,v])=>idOK(k)&&v===true&&(!byId.has(k)||byId.get(k).status==='collection-reward')))return false;
 if(!Object.entries(c.equipped).every(([k,v])=>keyOK(k)&&owned(c,v)))return false;
 for(const set of COLLECTIONS)if(own(c.grants,set.reward)&&!set.requires.every(id=>own(c.purchases,id)))return false;
 const t=totals(c);return safe(t.earned)&&safe(t.spent)&&safe(t.available);
}
function purchasePlan(s,id,size){
 if(!valid(s,size)||!s.cosmetics)return {ok:false,reason:'invalid-ledger'};
 const c=s.cosmetics,item=byId.get(id);
 if(!item||item.status!=='private-pilot'||!item.price)return {ok:false,reason:'unavailable'};
 if(owned(c,id))return {ok:false,reason:'owned'};
 if(item.ready!==true)return {ok:false,reason:'unavailable'};
 if(totals(c).available<item.price)return {ok:false,reason:'insufficient-shards'};
 const next={...c,purchases:{...c.purchases,[id]:item.price},grants:{...c.grants}},granted=[];
 for(const set of COLLECTIONS)if(!owned(next,set.reward)&&set.requires.every(k=>own(next.purchases,k))){next.grants[set.reward]=true;granted.push(set.reward)}
 return {ok:true,cosmetics:next,price:item.price,granted};
}
function equipKey(s,target,slot,jobOpen){
 if(!target||!idOK(slot))return null;
 if(campaignSlots.has(slot))return target.hero==null&&target.job==null?'campaign:'+slot:null;
 const h=s.heroes.find(h=>h.id===target.hero);if(!h)return null;
 if(heroSlots.has(slot))return target.job==null?'hero:'+h.id+':'+slot:null;
 if(jobSlots.has(slot)&&jobOpen(target.job))return 'job:'+h.id+':'+target.job+':'+slot;
 return null;
}
function equipmentPlan(s,target,slot,id,size,jobOpen){
 if(!valid(s,size)||!s.cosmetics)return {ok:false,reason:'invalid-ledger'};
 const key=equipKey(s,target,slot,jobOpen);
 if(!key)return {ok:false,reason:'incompatible'};
 const c=s.cosmetics,next={...c,equipped:{...c.equipped}};
 if(id===null){delete next.equipped[key];return {ok:true,cosmetics:next}}
 const item=byId.get(id);
 if(!item||!owned(c,id)||item.slot!==slot||(item.job!==null&&item.job!==target.job))return {ok:false,reason:'incompatible'};
 if(item.ready!==true)return {ok:false,reason:'unavailable'};
 next.equipped[key]=id;return {ok:true,cosmetics:next};
}
// Known, owned, compatible selections only. Unknown IDs stay in the save, but resolve to base art.
function equipped(s,target,slot,jobOpen){
 const key=equipKey(s,target,slot,jobOpen),c=s.cosmetics;
 if(!key||!c)return null;
 const id=c.equipped[key],item=byId.get(id);
 return item&&item.ready===true&&owned(c,id)&&item.slot===slot&&(item.job===null||item.job===target.job)?item:null;
}
const api={VERSION,SHARDS_PER_WORLD,CATALOG,COLLECTIONS,empty,migrate,credit,stats,valid,purchasePlan,equipmentPlan,equipped,worldOK};
if(typeof module!=='undefined')module.exports=api;else root.CrystalCosmetics=api;
})(globalThis);
