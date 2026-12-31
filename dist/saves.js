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
  const data=JSON.parse(raw);if(!E.valid(data))return {status:'damaged',state:null};const migrated=E.migrate(data);return E.valid(migrated)?{status:'saved',state:migrated}:{status:'damaged',state:null};
 }catch{return {status:'damaged',state:null}}
}
function write(storage,n,data,now=Date.now()){
 if(!validSlot(n)||!E.valid(data))return false;
 try{const old=storage.getItem(slotKey(n));if(old!==null){let previous;try{previous=JSON.parse(old)}catch{}if(previous&&E.valid(previous)&&previous.combatClockVersion===undefined&&data.combatClockVersion===1){const key=slotKey(n)+'.pre-combat-clock';if(storage.getItem(key)===null)storage.setItem(key,old)}if(previous&&E.valid(previous)&&previous.chronicle===undefined&&data.chronicle?.version===E.CHRONICLE_VERSION){const key=slotKey(n)+'.pre-chronicle';if(storage.getItem(key)===null)storage.setItem(key,old)}}storage.setItem(slotKey(n),JSON.stringify({...data,savedAt:now}));data.savedAt=now;return true}catch{return false}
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
 if(roster!==undefined&&!E.validRoster(roster))return null;const data=E.initial(roster);return write(storage,n,data,now)?data:null
}
function slots(storage){return Array.from({length:SLOT_COUNT},(_,i)=>({slot:i+1,...inspect(storage,i+1)}))}
const api={SLOT_COUNT,slotKey,inspect,write,migrateLegacy,read,startNew,slots};
if(typeof module!=='undefined')module.exports=api;else root.CrystalSaves=api;
})(globalThis);
