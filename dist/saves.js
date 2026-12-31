/* TRN-013B: slot-local, exclusive adventure activation and durable transactions.
   The native v1 reader remains read-only; v2 writes must hold a Web Lock. */
(function(root){
'use strict';
const E=typeof module!=='undefined'?require('./engine.js'):root.EmberEngine;
const A=typeof module!=='undefined'?require('./ascension.js'):root.CrystalAscension;
const SLOT_COUNT=3,PREFIX='crystalchronicles.save.slot.',MIGRATION_KEY='crystalchronicles.save.migrated.v1';
const validSlot=n=>Number.isInteger(n)&&n>=1&&n<=SLOT_COUNT;
const slotKey=n=>PREFIX+n,fail=reason=>({ok:false,reason}),copy=s=>structuredClone(s);
const sessions=new WeakMap(),ID=/^[a-f0-9]{32}$/,HASH=/^[a-f0-9]{64}$/;
const keyFor=(n,id,digest,kind='pre-ascension')=>slotKey(n)+'.'+kind+'.'+id+'.'+digest;
function sourceRaw(storage,n){
 const raw=storage.getItem(slotKey(n));
 if(raw!==null)return {raw,key:slotKey(n)};
 if(n===1&&storage.getItem(MIGRATION_KEY)!=='1'){const old=storage.getItem(E.SAVE_KEY);if(old!==null)return {raw:old,key:E.SAVE_KEY}}
 return {raw:null,key:slotKey(n)};
}
function parse(raw,{forActivation=false}={}){
 let data;try{data=JSON.parse(raw)}catch{return fail('invalid_json')}
 if(!data||typeof data!=='object')return fail('invalid_save');
 if(data.version!==1&&data.version!==2)return fail('unsupported_save_version');
 let upgraded=false;
 if(data.version===1){
  const check=A.validateRawLegacy(data);
  // Valid finite but uncreditable native wallets remain inspectable/exportable.
  if(!check.ok&&!(check.reason==='unsafe_crystal_credit'&&!forActivation))return check;
 }else if(!Object.hasOwn(data.ascension||{},'combatVersion')){const c=A.upgradeBSave(data);if(!c.ok)return c;data=c.state;upgraded=true}
 else if(!E.valid(data))return fail('invalid_ascension_save');
 try{const migrated=E.migrate(data);if(!E.valid(migrated))return fail('invalid_native_migration');return {ok:true,state:migrated,upgraded,activationBlock:data.version===1&&!A.validateRawLegacy(migrated).ok?A.validateRawLegacy(migrated).reason:null}}catch{return fail('invalid_native_migration')}
}
function inspect(storage,n){
 if(!validSlot(n))return {status:'invalid',state:null};
 try{
  const {raw}=sourceRaw(storage,n);if(raw===null)return {status:'empty',state:null};
  const parsed=parse(raw);
  return parsed.ok?{status:'saved',state:parsed.state,reason:parsed.activationBlock||null}:{status:'damaged',state:null,reason:parsed.reason};
 }catch{return {status:'unavailable',state:null,reason:'storage_unavailable'}}
}
// Read-only native legacy discovery: no implicit single-slot copy or marker.
function migrateLegacy(storage){
 try{const x=sourceRaw(storage,1);return {status:x.key===E.SAVE_KEY?'available':'already'}}catch{return {status:'unavailable'}}
}
function read(storage,n){const x=inspect(storage,n);return x.status==='saved'?x.state:null}
function rawExport(storage,n){try{return validSlot(n)?sourceRaw(storage,n).raw:null}catch{return null}}
function slots(storage){return Array.from({length:SLOT_COUNT},(_,i)=>({slot:i+1,...inspect(storage,i+1)}))}
function sessionInfo(session){const c=sessions.get(session);return c&&c.active&&!c.failed?c:null}
function ownership(c){
 if(!c||!c.active||c.failed)return fail(c?.failed||'slot_not_owned');
 try{
  if(c.storage.getItem(slotKey(c.slot))!==c.expectedRaw){c.failed='stale_slot';return fail(c.failed)}
  if(c.sourceKey===E.SAVE_KEY&&c.expectedRaw===null&&c.storage.getItem(E.SAVE_KEY)!==c.sourceBytes){c.failed='stale_legacy_source';return fail(c.failed)}
  return {ok:true};
 }catch{c.failed='storage_unavailable';return fail(c.failed)}
}
// Cross-tab CAS cannot be implemented by localStorage read+write alone. Hold
// a cooperative exclusive origin Web Lock for the *entire active adventure*.
// Missing or denied Web Locks fail closed; separate slots use separate locks.
function openSession(storage,n,locks=root.navigator?.locks){
 if(!validSlot(n))return Promise.resolve(fail('invalid_slot'));
 if(!locks||typeof locks.request!=='function')return Promise.resolve(fail('exclusive_lock_unavailable'));
 return new Promise(resolve=>{
  let done=false;const finish=x=>{if(!done){done=true;resolve(x)}};
  try{
   Promise.resolve(locks.request(slotKey(n),{mode:'exclusive',ifAvailable:true},async lock=>{
    if(!lock){finish(fail('slot_in_use'));return}
    let c;
    try{
     const expectedRaw=storage.getItem(slotKey(n)),src=sourceRaw(storage,n);
     let release;const held=new Promise(r=>release=r),session=Object.freeze({slot:n});
     c={storage,slot:n,expectedRaw,sourceKey:src.key,sourceBytes:src.raw,active:true,failed:null,release,adventureId:null,revision:null,verifiedBackup:null};
     sessions.set(session,c);finish({ok:true,session});await held;
    }catch{finish(fail('storage_unavailable'))}finally{if(c)c.active=false}
   })).catch(()=>finish(fail('exclusive_lock_unavailable')));
  }catch{finish(fail('exclusive_lock_unavailable'))}
 });
}
function closeSession(session){const c=sessions.get(session);if(c?.active){c.active=false;c.release()}return true}
function current(session,state){const c=sessionInfo(session);if(!c)return fail(sessions.get(session)?.failed||'slot_not_owned');const own=ownership(c);if(!own.ok)return own;
 const t=A.token(state);return t&&t.adventureId===c.adventureId&&t.revision===c.revision?{ok:true}:fail('stale_adventure_revision');
}
const activationKey=n=>slotKey(n)+'.ascension-activation';
function identity(digest){const bytes=new Uint8Array(16);root.crypto.getRandomValues(bytes);return {adventureId:Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''),revision:0,backupDigest:digest}}
async function digest(raw){
 const bytes=new TextEncoder().encode(raw),hash=await root.crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
function durableBackup(c,key,raw){
 try{
  const present=c.storage.getItem(key);
  if(present!==null&&present!==raw)return fail('backup_identity_collision');
  if(present===null)c.storage.setItem(key,raw);
  return c.storage.getItem(key)===raw?{ok:true}:fail('backup_verification_failed');
 }catch{return fail('backup_write_failed')}
}
function verifyBackup(c,state){
 const i=state.ascension.identity;
 if(i.backupDigest===null)return state.ascension.status==='pending'?fail('pending_backup_required'):{ok:true};
 const key=keyFor(c.slot,i.adventureId,i.backupDigest);
 try{return c.verifiedBackup?.key===key&&c.storage.getItem(key)===c.verifiedBackup.raw?{ok:true}:fail('backup_missing_or_changed')}catch{return fail('backup_verification_failed')}
}
function priorNativeBackups(c,raw,state){
 let old;try{old=JSON.parse(raw)}catch{return {ok:true}}
 if(old?.version!==1)return {ok:true};
 for(const [needed,suffix] of [[old.combatClockVersion===undefined&&state.combatClockVersion===1,'.pre-combat-clock'],[old.chronicle===undefined&&state.chronicle?.version===E.CHRONICLE_VERSION,'.pre-chronicle']])if(needed){
  const key=slotKey(c.slot)+suffix;
  try{if(c.storage.getItem(key)===null){const r=durableBackup(c,key,raw);if(!r.ok)return r}}catch{return fail('backup_write_failed')}
 }
 return {ok:true};
}
function writePayload(c,data,now,{replace=false}={}){
 const own=ownership(c);if(!own.ok)return own;
 if(!Number.isFinite(now)||now<0||!E.valid(data)||data.version!==2)return fail('invalid_save_candidate');
 const i=data.ascension.identity;
 if(!replace&&(i.adventureId!==c.adventureId||i.revision!==c.revision))return fail('stale_adventure_revision');
 if(i.revision>=Number.MAX_SAFE_INTEGER)return fail('revision_exhausted');
 // Stage serialization; the persisted payload owns marker, rank archive,
 // HP transform and wallet together. Never mutate caller on failed writes.
 const next={...data,savedAt:now,ascension:{...data.ascension,identity:{...i,revision:i.revision+1}}};
 let raw;
 try{raw=JSON.stringify(next);if(!E.valid(JSON.parse(raw)))return fail('invalid_serialized_candidate')}catch{return fail('save_serialization_failed')}
 try{
  // One atomic localStorage slot write under the held origin Web Lock.
  c.storage.setItem(slotKey(c.slot),raw);
 }catch{try{if(c.storage.getItem(slotKey(c.slot))!==c.expectedRaw){c.failed='save_commit_uncertain';return fail(c.failed)}}catch{c.failed='save_commit_uncertain';return fail(c.failed)}return fail('slot_write_failed')}
 try{
  if(c.storage.getItem(slotKey(c.slot))!==raw){c.failed='save_commit_uncertain';return fail(c.failed)}
 }catch{c.failed='save_commit_uncertain';return fail(c.failed)}
 c.expectedRaw=raw;c.sourceKey=slotKey(c.slot);c.sourceBytes=raw;c.adventureId=i.adventureId;c.revision=next.ascension.identity.revision;
 data.savedAt=now;data.ascension.identity=next.ascension.identity;
 return {ok:true,state:data};
}
function bindExisting(c,state,raw){c.adventureId=state.ascension.identity.adventureId;c.revision=state.ascension.identity.revision;c.sourceBytes=raw;return {ok:true,state}}
function activationIdentity(c,hash){
 const key=activationKey(c.slot);
 try{
  const value=c.storage.getItem(key);let previous;try{previous=JSON.parse(value)}catch{}
  if(previous?.hash===hash&&ID.test(previous.id))return {ok:true,identity:{adventureId:previous.id,revision:0,backupDigest:hash}};
  const i=identity(hash),raw=JSON.stringify({hash,id:i.adventureId});
  c.storage.setItem(key,raw);
  return c.storage.getItem(key)===raw?{ok:true,identity:i}:fail('backup_verification_failed');
 }catch{return fail('backup_write_failed')}
}
function retireActivation(c){try{if(typeof c.storage.removeItem==='function')c.storage.removeItem(activationKey(c.slot));else c.storage.setItem(activationKey(c.slot),'')}catch{/* Committed v2 is authoritative; explicit restoration resets plan. */}}
async function activateInternal(session){
 const c=sessionInfo(session);if(!c)return fail('slot_not_owned');
 const own=ownership(c);if(!own.ok)return own;
 if(c.sourceBytes===null)return fail('empty_slot');
 const raw=c.sourceBytes,p=parse(raw,{forActivation:true});if(!p.ok)return p;
 const s=p.state;
 try{
  if(s.version===2){
   const i=s.ascension.identity;
   if(i.backupDigest!==null){
    const key=keyFor(c.slot,i.adventureId,i.backupDigest),backup=c.storage.getItem(key);
    if(backup!==null&&await digest(backup)===i.backupDigest)c.verifiedBackup={key,raw:backup};
    else if(s.ascension.status==='pending')return fail('backup_missing_or_changed');
   }
   if(!ownership(c).ok)return fail(c.failed);
   // Read-only inspection may stage an upgrade; active play must durably
   // retain the exact B input and write the new marker before ticking.
   if(p.upgraded){
    const b=await backupDestination(c,i.adventureId);if(!b.ok)return b;
    if(!ownership(c).ok)return fail(c.failed);bindExisting(c,s,raw);
    return writePayload(c,s,s.savedAt);
   }
   // Reopening a current save never applies credit again.
   return bindExisting(c,s,raw);
  }
  const hash=await digest(raw);if(!ownership(c).ok)return fail(c.failed);
  const plan=activationIdentity(c,hash);if(!plan.ok)return plan;
  const i=plan.identity,key=keyFor(c.slot,i.adventureId,hash);
  const backup=durableBackup(c,key,raw);if(!backup.ok)return backup;
  const old=priorNativeBackups(c,raw,s);if(!old.ok)return old;
  const staged=A.stageLegacy(s,i);if(!staged.ok)return staged;
  c.verifiedBackup={key,raw};
  const result=writePayload(c,staged.state,s.savedAt,{replace:true});
  if(result.ok)retireActivation(c);
  if(result.ok&&c.slot===1){try{if(c.storage.getItem(E.SAVE_KEY)!==null)c.storage.setItem(MIGRATION_KEY,'1')}catch{/* Slot payload is authoritative; legacy source remains intact. */}}
  return result.ok?{...result,conversionCredit:staged.credit}:result;
 }catch{return fail('activation_failed')}
}
async function backupDestination(c,id){
 if(c.sourceBytes===null)return {ok:true};
 const raw=c.sourceBytes,hash=await digest(raw);
 if(!ownership(c).ok)return fail(c.failed);
 return durableBackup(c,keyFor(c.slot,id,hash,'pre-replacement'),raw);
}
async function startNewInternal(session,replace=false,now=Date.now(),roster){
 const c=sessionInfo(session);if(!c)return fail('slot_not_owned');
 if(!ownership(c).ok)return fail(c.failed);
 if(c.sourceBytes!==null&&!replace)return fail('replacement_confirmation_required');
 if(roster!==undefined&&!E.validRoster(roster))return fail('invalid_roster');
 try{
  const i=identity(null),b=await backupDestination(c,i.adventureId);if(!b.ok)return b;
  const s=E.initial(roster),staged=A.stageLegacy(s,i);if(!staged.ok)return staged;
  const result=writePayload(c,staged.state,now,{replace:true});
  if(result.ok){retireActivation(c);c.verifiedBackup=null;if(c.slot===1)try{c.storage.setItem(MIGRATION_KEY,'1')}catch{}}
  return result;
 }catch{return fail('new_adventure_failed')}
}
async function importSaveInternal(session,state,raw,expected,now=Date.now()){
 const c=sessionInfo(session);if(!c)return fail('slot_not_owned');
 if(!current(session,state).ok||!A.sameToken(A.token(state),expected))return fail('stale_adventure_revision');
 const p=parse(raw,{forActivation:true});if(!p.ok)return p;
 try{
  const hash=await digest(raw),i=identity(hash),key=keyFor(c.slot,i.adventureId,hash);
  if(!current(session,state).ok||!A.sameToken(A.token(state),expected))return fail('stale_adventure_revision');
  const dst=await backupDestination(c,i.adventureId);if(!dst.ok)return dst;
  if(!current(session,state).ok||!A.sameToken(A.token(state),expected))return fail('stale_adventure_revision');
  const src=durableBackup(c,key,raw);if(!src.ok)return src;
  const old=p.state.version===1?priorNativeBackups(c,raw,p.state):{ok:true};if(!old.ok)return old;
  const staged=p.state.version===1?A.stageLegacy(p.state,i):{ok:true,state:{...p.state,ascension:{...p.state.ascension,identity:i}},credit:0};
  if(!staged.ok)return staged;
  // Preserve the imported credited timestamp; normal capped catch-up runs on
  // launch, not inside the import write. No legacy credit reapplied to v2.
  const result=writePayload(c,staged.state,p.state.savedAt,{replace:true});
  if(result.ok){retireActivation(c);c.verifiedBackup={key,raw}}
  return result.ok?{...result,conversionCredit:staged.credit}:result;
 }catch{return fail('import_failed')}
}
function write(session,data,now=Date.now()){
 const c=sessionInfo(session);if(!c)return fail(sessions.get(session)?.failed||'slot_not_owned');
 if(c.operation)return fail('slot_operation_in_progress');
 const own=current(session,data);if(!own.ok)return own;
 if(data.ascension.status==='pending'){const b=verifyBackup(c,data);if(!b.ok)return b}
 return writePayload(c,data,now);
}
function commitConversion(c,source,candidate,at){
 const b=verifyBackup(c,source);if(!b.ok)return b;
 return writePayload(c,candidate,at);
}
function step(session,state,at,rand=Math.random){
 const c=sessionInfo(session),own=current(session,state);if(!own.ok)return {blocked:true,reason:own.reason};if(c.operation)return {blocked:true,reason:'slot_operation_in_progress'};
 if(state.ascension.status==='pending'){const b=verifyBackup(c,state);if(!b.ok)return {blocked:true,reason:b.reason}}
 return E.tick(state,rand,{commit:next=>commitConversion(c,state,next,at)});
}
function simulate(session,state,seconds,anchor,rand=Math.random){
 const c=sessionInfo(session),own=current(session,state);if(!own.ok)return {seconds:0,blocked:true,reason:own.reason};if(c.operation)return {seconds:0,blocked:true,reason:'slot_operation_in_progress'};
 if(state.ascension.status==='pending'){const b=verifyBackup(c,state);if(!b.ok)return {seconds:0,blocked:true,reason:b.reason}}
 return E.simulate(state,seconds,rand,{commit:(next,offset)=>commitConversion(c,state,next,anchor+offset*1000)});
}
function creditElapsed(session,state,anchor,now,rand=Math.random,{persist=true}={}){
 if(!Number.isFinite(anchor)||!Number.isFinite(now))return {...fail('invalid_clock'),anchor};
 const start=now<anchor?now:anchor,seconds=Math.floor((now-start)/1000);
 const own=current(session,state);if(!own.ok)return {...own,anchor};
 let report=null,end=start;
 if(seconds>0){
  report=simulate(session,state,seconds,start,rand);
  end=start+(report.blocked?report.seconds:seconds)*1000;
  if(report.blocked)return {...fail(report.reason),anchor:end,report,elapsed:seconds};
 }
 if(persist){const saved=write(session,state,end);if(!saved.ok)return {...saved,anchor:end,report,elapsed:seconds}}
 return {ok:true,anchor:end,report,elapsed:seconds};
}
function transact(session,state,request,anchor,now=Date.now(),rand=Math.random){
 if(!current(session,state).ok||!A.sameToken(A.token(state),request))return {...fail('stale_adventure_revision'),anchor};
 // Credit elapsed exactly once and persist it first. A new persisted revision
 // caused by this command's own credit is allowed; external/replayed tokens
 // are not. Then re-quote all ownership, phase, job, price and wallet facts.
 const elapsed=creditElapsed(session,state,anchor,now,rand);
 if(!elapsed.ok)return elapsed;
 const planned=A.planCommand(state,{...request,...A.token(state)});
 if(!planned.ok)return {...planned,anchor:elapsed.anchor,report:elapsed.report};
 const outcome=write(session,planned.state,elapsed.anchor);
 if(!outcome.ok)return {...outcome,anchor:elapsed.anchor,report:elapsed.report};
 return {...planned,anchor:elapsed.anchor,report:elapsed.report};
}
function backups(storage,n){
 if(!validSlot(n))return [];
 try{
  const prefix=slotKey(n)+'.',out=[];
  for(let k=0;k<storage.length;k++){const key=storage.key(k);if(typeof key!=='string'||!key.startsWith(prefix))continue;
   const [kind,id,hash,...rest]=key.slice(prefix.length).split('.');
   if(rest.length||!['pre-ascension','pre-replacement'].includes(kind)||!ID.test(id)||!HASH.test(hash))continue;
   const raw=storage.getItem(key);if(raw!==null){let stamp=null;try{stamp=JSON.parse(raw).savedAt}catch{}out.push({key,kind,adventureId:id,hash,savedAt:stamp,bytes:raw.length})}
  }
  return out.sort((a,b)=>(b.savedAt||0)-(a.savedAt||0)||a.key.localeCompare(b.key));
 }catch{return []}
}
function backupExport(storage,n,key){try{return backups(storage,n).some(x=>x.key===key)?storage.getItem(key):null}catch{return null}}
async function restoreBackupInternal(session,key,{confirmed=false}={}){
 const c=sessionInfo(session);if(!c||!confirmed)return fail('restore_confirmation_required');
 if(!ownership(c).ok)return fail(c.failed);
 try{
  const item=backups(c.storage,c.slot).find(x=>x.key===key),raw=item&&c.storage.getItem(item.key);
  if(!item||raw===null||await digest(raw)!==item.hash)return fail('backup_missing_or_changed');
  let parsed;try{parsed=JSON.parse(raw)}catch{}
  if(parsed?.version===2&&parsed.ascension?.status==='pending'){
   const v=parsed.ascension.identity,original=A.validIdentity(v)&&v.backupDigest?c.storage.getItem(keyFor(c.slot,v.adventureId,v.backupDigest)):null;
   if(original===null||await digest(original)!==v.backupDigest)return fail('pending_backup_missing_use_import');
  }
  if(!ownership(c).ok)return fail(c.failed);
  const i=identity(null),currentBackup=await backupDestination(c,i.adventureId);if(!currentBackup.ok)return currentBackup;
  if(!ownership(c).ok)return fail(c.failed);
  // Explicit rollback restores exact raw bytes, not a downgraded converted
  // payload. Close the session; the next launch must re-activate as usual.
  try{c.storage.setItem(activationKey(c.slot),'');if(c.storage.getItem(activationKey(c.slot))!=='')return fail('backup_verification_failed');c.storage.setItem(slotKey(c.slot),raw)}catch{return fail('slot_write_failed')}
  if(c.storage.getItem(slotKey(c.slot))!==raw){c.failed='save_commit_uncertain';return fail(c.failed)}
  c.expectedRaw=raw;closeSession(session);return {ok:true};
 }catch{c.failed='restore_failed';return fail(c.failed)}
}
function exclusiveOperation(session,operation,args){
 const c=sessionInfo(session);if(!c)return Promise.resolve(fail('slot_not_owned'));
 if(c.operation)return Promise.resolve(fail('slot_operation_in_progress'));
 c.operation=true;
 return Promise.resolve().then(()=>operation(session,...args)).finally(()=>{c.operation=false});
}
const activate=(session)=>exclusiveOperation(session,activateInternal,[]);
const startNew=(session,...args)=>exclusiveOperation(session,startNewInternal,args);
const importSave=(session,...args)=>exclusiveOperation(session,importSaveInternal,args);
const restoreBackup=(session,...args)=>exclusiveOperation(session,restoreBackupInternal,args);
const api={SLOT_COUNT,slotKey,inspect,read,slots,migrateLegacy,rawExport,openSession,closeSession,activate,startNew,importSave,write,current,step,simulate,creditElapsed,transact,backups,backupExport,restoreBackup};
if(typeof module!=='undefined')module.exports=api;else root.CrystalSaves=api;
})(globalThis);
