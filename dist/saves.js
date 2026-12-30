/* Independent local adventure slots. The previous single-slot key is retained as a recovery backup. */
(function(root){
'use strict';
const E=typeof module!=='undefined'?require('./engine.js'):root.EmberEngine;
const SLOT_COUNT=3, PREFIX='crystalchronicles.save.slot.', MIGRATION_KEY='crystalchronicles.save.migrated.v1';
const validSlot=n=>Number.isInteger(n)&&n>=1&&n<=SLOT_COUNT;
const slotKey=n=>PREFIX+n;
function inspect(storage,n){
 if(!validSlot(n))return {status:'invalid',state:null};
 try{const raw=storage.getItem(slotKey(n));if(raw===null)return {status:'empty',state:null};
  const data=JSON.parse(raw);return E.valid(data)?{status:'saved',state:E.migrate(data)}:{status:'damaged',state:null};
 }catch{return {status:'damaged',state:null}}
}
function write(storage,n,data,now=Date.now(),replace=false){
 if(!validSlot(n)||!E.valid(data)||!Number.isFinite(now))return false;
 try{
  // Ordinary autosaves may not overwrite a newer adventure in another tab.
  // Explicit new-game replacement/import remains allowed after its confirmation.
  const raw=storage.getItem(slotKey(n));
  if(!replace&&raw!==null){
   const previous=JSON.parse(raw);if(!E.valid(previous)||previous.savedAt!==data.savedAt)return false;
   if(previous.cosmetics){
    const c=data.cosmetics;if(!c)return false;
    for(const k of ['credited','purchases','grants'])for(const id of Object.keys(previous.cosmetics[k]))if(c[k][id]!==previous.cosmetics[k][id])return false;
   }
  }
  storage.setItem(slotKey(n),JSON.stringify({...data,savedAt:now}));data.savedAt=now;return true
 }catch{return false}
}
function migrateLegacy(storage){
 try{
  if(storage.getItem(MIGRATION_KEY)==='1')return {status:'already'};
  const legacy=storage.getItem(E.SAVE_KEY);
  if(legacy!==null&&storage.getItem(slotKey(1))===null){
   let data;try{data=JSON.parse(legacy)}catch{return {status:'damaged'}}
   if(!E.valid(data))return {status:'damaged'};
   // Keep original savedAt, so offline elapsed is not lost or counted twice.
   storage.setItem(slotKey(1),JSON.stringify(E.migrate(data)));
   storage.setItem(MIGRATION_KEY,'1');return {status:'migrated'};
  }
  storage.setItem(MIGRATION_KEY,'1');return {status:'already'};
 }catch{return {status:'unavailable'}}
}
function read(storage,n){const entry=inspect(storage,n);return entry.status==='saved'?E.migrate(entry.state):null}
function startNew(storage,n,replace=false,now=Date.now(),roster){
 if(!validSlot(n))return null;
 const status=inspect(storage,n).status;
 if(status!=='empty'&&!replace)return null;
 if(roster!==undefined&&!E.validRoster(roster))return null;const data=E.initial(roster);return write(storage,n,data,now,replace)?data:null
}
// A purchase/equip plan never mutates the live state. Persist the complete candidate
// first; only then replace its cosmetic ledger and timestamp. Null is the unsaved trial.
function cosmeticTransaction(storage,n,data,plan,now=Date.now()){
 if(!validSlot(n))return {ok:false,reason:'unsaved-trial'};
 if(!E.valid(data)||!Number.isFinite(now))return {ok:false,reason:'invalid-save'};
 if(!plan.ok)return plan;
 try{
  const raw=storage.getItem(slotKey(n));if(raw===null)return {ok:false,reason:'missing-save'};
  const persisted=JSON.parse(raw);if(!E.valid(persisted)||persisted.savedAt!==data.savedAt)return {ok:false,reason:'stale-save'};
  E.migrate(persisted);
  // Existing save slots have no cross-tab lock; reject a stale cosmetic transaction.
  // Newly restored worlds may legitimately be in memory since the last autosave.
  for(const k of ['purchases','grants','equipped'])if(JSON.stringify(persisted.cosmetics[k])!==JSON.stringify(data.cosmetics[k]))return {ok:false,reason:'stale-save'};
  if(Object.keys(persisted.cosmetics.credited).some(k=>data.cosmetics.credited[k]!==true))return {ok:false,reason:'stale-save'};
  const candidate={...data,cosmetics:plan.cosmetics};
  if(!write(storage,n,candidate,now))return {ok:false,reason:'save-failed'};
  data.cosmetics=candidate.cosmetics;data.savedAt=candidate.savedAt;
  const {cosmetics,...result}=plan;return result;
 }catch{return {ok:false,reason:'save-failed'}}
}
function purchaseCosmetic(storage,n,data,id,now=Date.now()){
 if(!validSlot(n))return {ok:false,reason:'unsaved-trial'};
 if(!data||!E.valid(data))return {ok:false,reason:'invalid-save'};
 return cosmeticTransaction(storage,n,data,E.cosmeticPurchase(data,id),now)
}
function equipCosmetic(storage,n,data,target,slot,id,now=Date.now()){
 if(!validSlot(n))return {ok:false,reason:'unsaved-trial'};
 if(!data||!E.valid(data))return {ok:false,reason:'invalid-save'};
 return cosmeticTransaction(storage,n,data,E.cosmeticEquip(data,target,slot,id),now)
}
function slots(storage){return Array.from({length:SLOT_COUNT},(_,i)=>({slot:i+1,...inspect(storage,i+1)}))}
const api={SLOT_COUNT,slotKey,inspect,write,migrateLegacy,read,startNew,slots,purchaseCosmetic,equipCosmetic};
if(typeof module!=='undefined')module.exports=api;else root.CrystalSaves=api;
})(globalThis);
