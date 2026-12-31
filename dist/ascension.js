/* TRN-013A–C: immutable catalog, save validation, durable-command candidates
   and encounter-scoped combat kernel; saves.js exclusively owns persistence. */
(function(root){
'use strict';
const E=typeof module!=='undefined'?require('./engine.js'):root.EmberEngine;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
const VERSION=1,SAVE_VERSION=2,ENCOUNTER_VERSION=1,PRICE_VERSION=1;
const ASPECTS=freeze([
 {id:'might',name:'Might',training:'power',thresholds:[1,5,10,15,20,30]},
 {id:'life',name:'Life',training:'vitality',thresholds:[1,5,10,15,20,30]},
 {id:'aegis',name:'Aegis',training:'guard',thresholds:[1,5,10,15,20,30]},
 {id:'aether',name:'Aether',training:'focus',thresholds:[1,4,7,10,14,20]}
]);
const TIERS=freeze([
 {id:'touched',name:'Touched',deed:'first_conquest',count:1,crystals:5,goldAnchor:6000},
 {id:'awakened',name:'Awakened',deed:'world1_liberations',count:1,crystals:25,goldAnchor:9000},
 {id:'resonant',name:'Resonant',deed:'world1_liberations',count:3,crystals:75,goldAnchor:13000},
 {id:'exalted',name:'Exalted',deed:'world1_liberations',count:7,crystals:200,goldAnchor:18000},
 {id:'radiant',name:'Radiant',deed:'restored_worlds',count:1,crystals:500,goldAnchor:24000},
 {id:'ascendant',name:'Ascendant',deed:'restored_worlds',count:3,crystals:1000,goldAnchor:60000}
]);
const RANK_WEIGHTS=freeze([.5,1,2,4,8]);
const PROVISIONAL=freeze({priceVersion:PRICE_VERSION,rankWeights:RANK_WEIGHTS,directDamageCapPct:35,directHealingCapPct:35,mitigationCapPct:35,critChanceCapPct:55,critPowerCapPct:150,penetrationCapPct:75,visualDiscoveryStages:[1,4,8,16,24]});
const ranks=(values,key,extra={})=>values.map((v,i)=>({[key]:v,...Object.fromEntries(Object.entries(extra).map(([k,a])=>[k,Array.isArray(a)?a[i]:a]))}));
function gift(id,name,aspect,tier,effects,rule,resource='any'){
 const a=ASPECTS.find(x=>x.id===aspect),t=TIERS[tier-1];
 return {id,name,aspect,tier:t.id,tierIndex:tier-1,training:a.training,attunement:a.thresholds[tier-1],ranks:effects,rule,resource,
  disabledReason:resource==='mp_only'?'ordinary_mp_required':null,priceVersion:PRICE_VERSION,patternCrystals:t.crystals,goldRankPrices:RANK_WEIGHTS.map(w=>t.goldAnchor*w),provisional:true};
}
const CATALOG=freeze([
 gift('crystals_guidance',"Crystal's Guidance",'might',1,ranks([2,3,4,5,6],'critChancePp',{critPowerPp:[0,0,0,0,5]}),'Original direct hits; native crit and Moonfang marked-crit ceilings.'),
 gift('shattering_light','Shattering Light','might',2,ranks([3,5,7,9,12],'penetrationPp'),'Native stat, exposure/action and Guardian shield limits.'),
 gift('dawnstrike','Dawnstrike','might',3,ranks([10,15,20,25,30],'damagePct',{retainOnZeroHpDamage:[false,false,false,false,true]}),'First committed damaging original action, all direct targets, no proc packets.'),
 gift('revealing_light','Revealing Light','might',4,ranks([3,5,7,9,12],'damagePct'),'Pre-action mark/chill/burn/poison/decay/root/blind/silence/expose, not taunt.'),
 gift('unrelenting_radiance','Unrelenting Radiance','might',5,ranks([1,1.5,2,2.5,3],'damagePctPerStack',{actionsPerStack:3,maxStacks:[3,3,3,3,4]}),'Count productive original damaging actions once each; no incapacitated gain.'),
 gift('final_judgment','Final Judgment','might',6,ranks([8,12,16,20,25],'damagePct',{belowHpPct:[20,20,20,20,25]}),'Pre-action target HP; no execute or barrier bypass.'),
 gift('heart_of_crystal','Heart of Crystal','life',1,ranks([4,6,8,10,15],'incomingHealingPct'),'Allied direct ability healing, not self/fixed/passive/lifesteal/Gift.'),
 gift('living_light','Living Light','life',2,ranks([.5,.75,1,1.25,1.5],'maxHpPct',{completedConsciousRounds:5}),'Separate regeneration; no native resource/proc reward.'),
 gift('renewing_dawn','Renewing Dawn','life',3,ranks([2,3,4,5,7],'maxHpPct'),'Once on victory; conscious before native victory healing; never retreat.'),
 gift('purifying_radiance','Purifying Radiance','life',4,ranks([5,8,12,16,20],'mitigationPct'),'Direct hostile attack with active unsilenced Nullifier/Hexer rider; no drain/dispel change, standalone drain or Grave toll.'),
 gift('everlasting_bloom','Everlasting Bloom','life',5,ranks([3,5,7,9,12],'outgoingHealingPct'),'Direct allied ability healing, not self/fixed/recovery/lifesteal/Gift.'),
 gift('undying_light','Undying Light','life',6,ranks([5,7,9,12,15],'maxHpPct',{belowHpPct:25,delayedMaxHpPct:[0,0,0,0,5],delayRounds:[0,0,0,0,5]}),'Once on surviving enemy HP loss below threshold; no revival/zero damage/self cost.'),
 gift('crystal_ward','Crystal Ward','aegis',1,ranks([3,5,7,9,12],'barrierMaxHpPct'),'Opening wearer-owned independent Crystal barrier; no native absorb/depletion credit.'),
 gift('guardians_grace',"Guardian's Grace",'aegis',2,ranks([5,8,12,16,20],'mitigationPct',{minHitMaxHpPct:20,cooldownRounds:3}),'Committed post-native-mitigation pre-barrier damage; no preview consumption.'),
 gift('bastion_of_light','Bastion of Light','aegis',3,ranks([4,6,9,12,15],'mitigationPct'),'Tagged multi-target enemy special, not far single-target attack.'),
 gift('immutable_will','Immutable Will','aegis',4,ranks([22,24,26,28,30],'recoveryMaxHpPct',{stunRounds:4}),'First natural incapacitation recovery only; subsequent recovery remains native 20%.'),
 gift('unyielding_resolve','Unyielding Resolve','aegis',5,ranks([1,1.5,2,2.5,3],'mitigationPctPerStack',{completedConsciousRounds:3,maxStacks:[3,3,3,3,4]}),'Conscious completed rounds; keep stacks through stun, reset encounter.'),
 gift('divine_intervention','Divine Intervention','aegis',6,ranks([0,3,5,8,12],'barrierMaxHpPct',{surviveHp:1,barrierRounds:2}),'Once on lethal enemy hit after native lethal preference; stronger independent barrier max, not sum.'),
 gift('aetherflow','Aetherflow','aether',1,ranks([1,1.5,2,2.5,3],'maxMpPct',{completedConsciousRounds:5}),'Ordinary MP restoration after five conscious completed rounds.','mp_only'),
 gift('harmonic_casting','Harmonic Casting','aether',2,ranks([3,5,7,9,12],'costReductionPct',{minPositiveCost:1,carryDenominator:100}),'Actual ordinary MP payment only; bounded hundredths carry, pure preview.','mp_only'),
 gift('resonant_strikes','Resonant Strikes','aether',3,ranks([.5,.75,1,1.25,1.5],'maxMpPct'),'Successful original basic once per round.','mp_only'),
 gift('arcane_conduit','Arcane Conduit','aether',4,ranks([2,3,4,5,7],'maxMpPct'),'Once victorious, conscious before native victory recovery.','mp_only'),
 gift('wellspring','Wellspring','aether',5,ranks([8,12,16,20,25],'maxMpPct',{belowMpPct:20}),'Once after positive ordinary MP payment below threshold; not drain/free/preview.','mp_only'),
 gift('crystal_convergence','Crystal Convergence','aether',6,ranks([8,12,16,20,25],'directPayloadPct',{qualifyingArts:5,mpRefundPct:[0,0,0,0,20]}),'One successful qualifying original art/round; next productive original damage/heal/barrier empowered, no self-charge; rank V refund actual MP paid only.','any_art_mp_refund_only')
]);
const GIFTS=freeze(Object.fromEntries(CATALOG.map(g=>[g.id,g])));
const HERO_IDS=freeze(E.HEROES.map(h=>h.id)), JOB_IDS=freeze(E.JOBS.map(j=>j.id)), LEGACY_IDS=freeze(E.BLESSINGS.map(b=>b.id));
const IS_GIFT=k=>typeof k==='string'&&own(GIFTS,k);
const MAX_ZONE=Number.MAX_SAFE_INTEGER-1;
const canonicalKey=(k,max=MAX_ZONE)=>/^(0|[1-9]\d*)$/.test(k)&&int(Number(k),0,max)&&String(Number(k))===k;
const keysOf=o=>record(o)?Object.keys(o):[];
const entriesOf=o=>record(o)?Object.entries(o):[];
function deriveDeeds(s){
 // A conquest is a positive safe integer canonical dungeon-clear record. Native
 // dungeon IDs are contiguous per 232-zone world, so no generation/cache mutation.
 const positive=new Set(),counts=new Map();
 for(const [k,v] of entriesOf(s?.clears))if(canonicalKey(k)&&int(v,1)){
  const z=Number(k),w=Math.floor(z/E.WORLD_SIZE);positive.add(z);counts.set(w,(counts.get(w)||0)+1);
 }
 const world1Liberations=[];
 for(let b=0;b<E.BIOMES.length;b++)if(record(s?.liberated)&&own(s.liberated,b)&&s.liberated[b]===true&&E.biomeZones(b,0).every(z=>positive.has(z)))world1Liberations.push(b);
 const restoredWorlds=entriesOf(s?.restoredWorlds).filter(([k,v])=>v===true&&canonicalKey(k,Math.floor((MAX_ZONE-E.WORLD_SIZE+1)/E.WORLD_SIZE))&&counts.get(Number(k))===E.WORLD_SIZE).map(([k])=>Number(k)).sort((a,b)=>a-b);
 const firstConquest=positive.size>0;
 const achieved=TIERS.map(t=>t.deed==='first_conquest'?firstConquest:t.deed==='world1_liberations'?world1Liberations.length>=t.count:restoredWorlds.length>=t.count);
 return {firstConquest,world1Liberations,restoredWorlds,achieved};
}
function deriveHero(s,h,deeds=deriveDeeds(s)){
 const aspects=Object.fromEntries(ASPECTS.map(a=>{
  const v=h?.trainingRanks&&own(h.trainingRanks,a.training)?h.trainingRanks[a.training]:0;
  const rank=int(v)?v:0;
  const eligible=a.thresholds.map((n,i)=>rank>=n&&deeds.achieved[i]===true);
  return [a.id,{trainingRank:rank,eligible}];
 }));
 const all=Object.values(aspects);
 const slotCount=[0,1,2,3].filter(i=>all.some(a=>a.eligible[i])).length+(all.every(a=>a.eligible[4])?1:0);
 return {aspects,slotCount};
}
function giftEligibility(s,heroId,giftId){
 const g=IS_GIFT(giftId)?GIFTS[giftId]:null,h=Array.isArray(s?.heroes)?s.heroes.find(x=>x?.id===heroId):null;
 if(!g||!h||!HERO_IDS.includes(heroId))return {eligible:false,reason:'unknown_hero_or_gift'};
 const deeds=deriveDeeds(s),view=deriveHero(s,h,deeds);
 if(!deeds.achieved[g.tierIndex])return {eligible:false,reason:'deed_required'};
 if(view.aspects[g.aspect].trainingRank<g.attunement)return {eligible:false,reason:'attunement_required'};
 if(s?.version!==SAVE_VERSION||s?.ascension?.version!==VERSION||s.ascension.status!=='converted'||s.ascension.conversionMarker!==1)return {eligible:false,reason:'ascension_inactive'};
 if(!Array.isArray(s.ascension.knownPatterns)||!s.ascension.knownPatterns.includes(g.id))return {eligible:false,reason:'pattern_required'};
 return {eligible:true,reason:null};
}
function resourceCompatibility(h,giftId){
 if(!IS_GIFT(giftId)||!h||!HERO_IDS.includes(h.id)||!JOB_IDS.includes(h.jobId||h.classId))return {compatible:false,reason:'unknown_hero_or_gift'};
 const mp=E.resourceName(h)==='MP',g=GIFTS[giftId];
 return {compatible:g.resource!=='mp_only'||mp,reason:g.resource==='mp_only'&&!mp?g.disabledReason:null,mpRefundEligible:g.resource==='any_art_mp_refund_only'&&mp};
}
// Inspection only: the current job's *stored* choices, never a combat snapshot.
function manifestationView(s,heroId){
 const h=Array.isArray(s?.heroes)?s.heroes.find(x=>x?.id===heroId):null;
 if(!h||!HERO_IDS.includes(heroId))return null;
 const jobId=E.jobOf(h).id,slotCount=deriveHero(s,h).slotCount,n=s?.ascension;
 const entry=s?.version===SAVE_VERSION&&n?.version===VERSION&&n.status==='converted'&&n.conversionMarker===1&&record(n.heroes)&&own(n.heroes,heroId)?n.heroes[heroId]:null;
 const ids=record(entry?.manifests)&&own(entry.manifests,jobId)&&Array.isArray(entry.manifests[jobId])?entry.manifests[jobId]:[];
 const stored=ids.map(id=>({id,rank:record(entry?.awakened)&&own(entry.awakened,id)?entry.awakened[id]:0,...resourceCompatibility(h,id)}));
 return {jobId,slotCount,stored,combatEffectsEnabled:converted(s)&&s.ascension.combatVersion===COMBAT_VERSION};
}
function mastery(s,heroId){
 const h=Array.isArray(s?.heroes)?s.heroes.find(x=>x?.id===heroId):null,view=deriveHero(s,h),n=s?.ascension;
 const awakened=s?.version===SAVE_VERSION&&n?.version===VERSION&&n?.status==='converted'&&n.conversionMarker===1&&record(n.heroes)&&own(n.heroes,heroId)?n.heroes[heroId]?.awakened:null;
 const aspects=Object.fromEntries(ASPECTS.map(a=>[a.id,!!(h&&HERO_IDS.includes(heroId)&&view.aspects[a.id].eligible[5]&&record(awakened)&&CATALOG.filter(g=>g.aspect===a.id).every(g=>own(awakened,g.id)&&awakened[g.id]===5&&Array.isArray(n.knownPatterns)&&n.knownPatterns.includes(g.id)))]));
 return {aspects,crystalIncarnate:Object.values(aspects).every(Boolean)};
}
// Detached empty *fixture* data only. Never attached to a native save by this module.
function emptyCompany(){return {knownPatterns:[],heroes:Object.fromEntries(HERO_IDS.map(id=>[id,{awakened:{},manifests:{}}]))}}
function validation(){
 const errors=[];
 return {errors,fail:(p,m)=>errors.push({path:p,reason:m}),finish:kind=>({ok:errors.length===0,kind,errors})};
}
function fields(obj,allowed,path,fail){
 if(!record(obj)){fail(path,'expected_object');return false}
 for(const k of Object.keys(obj))if(!allowed.includes(k))fail(path+'.'+k,'unknown_field');
 for(const k of allowed)if(!own(obj,k))fail(path+'.'+k,'missing_field');
 return true;
}
function legacyRanks(obj,path,fail){
 if(!fields(obj,LEGACY_IDS,path,fail))return false;
 let ok=true;for(const id of LEGACY_IDS)if(!int(obj[id],0,40)){fail(path+'.'+id,'invalid_legacy_rank');ok=false}return ok;
}
function validateCompany(s,n,fail){
 const deeds=deriveDeeds(s);
 const patterns=new Set();
 if(!Array.isArray(n.knownPatterns)||n.knownPatterns.length>CATALOG.length)fail('ascension.knownPatterns','invalid_pattern_set');
 else for(const id of n.knownPatterns){
  if(!IS_GIFT(id)||patterns.has(id)){fail('ascension.knownPatterns','unknown_or_duplicate_pattern');continue}
  patterns.add(id);if(!deeds.achieved[GIFTS[id].tierIndex])fail('ascension.knownPatterns.'+id,'deed_required');
 }
 if(!fields(n.heroes,HERO_IDS,'ascension.heroes',fail))return;
 for(const id of HERO_IDS){
  const p='ascension.heroes.'+id,entry=n.heroes[id],h=s.heroes?.find(x=>x?.id===id);
  if(!h){fail(p,'unknown_hero');continue}
  if(!fields(entry,['awakened','manifests'],p,fail))continue;
  const view=deriveHero(s,h,deeds),awakened=entry.awakened;
  if(!record(awakened))fail(p+'.awakened','expected_object');
  else for(const [g,rank] of Object.entries(awakened)){
   if(!IS_GIFT(g)||!int(rank,1,5)){fail(p+'.awakened.'+g,'invalid_gift_or_rank');continue}
   const def=GIFTS[g];if(!patterns.has(g)||!view.aspects[def.aspect].eligible[def.tierIndex])fail(p+'.awakened.'+g,'unowned_or_ineligible');
  }
  if(!record(entry.manifests))fail(p+'.manifests','expected_object');
  else for(const [job,ids] of Object.entries(entry.manifests)){
   const q=p+'.manifests.'+job;
   if(!JOB_IDS.includes(job)){fail(q,'unknown_job');continue}
   if(!Array.isArray(ids)||ids.length>view.slotCount){fail(q,'invalid_or_excess_slots');continue}
   if(new Set(ids).size!==ids.length)fail(q,'duplicate_manifest');
   for(const g of ids)if(!IS_GIFT(g)||!record(awakened)||!own(awakened,g)||!int(awakened[g],1,5))fail(q,'unawakened_or_unknown_gift');
  }
 }
}
function validateEncounter(s,enc){
 const v=validation(),f=v.fail,p='ascension.encounter';
 if(enc===null)return v.finish('absent');
 if(!fields(enc,['version','round','heroes'],p,f))return v.finish('encounter');
 if(enc.version!==ENCOUNTER_VERSION)f(p+'.version','unsupported_version');
 if(!int(enc.round))f(p+'.round','invalid_round');
 if(s?.phase!=='fight'||s?.ascension?.status!=='converted')f(p,'encounter_requires_converted_fight');
 const round=int(enc.round)?enc.round:0,company=s?.ascension?.heroes;
 if(!fields(enc.heroes,HERO_IDS,p+'.heroes',f))return v.finish('encounter');
 for(const id of HERO_IDS){
  const q=p+'.heroes.'+id,u=enc.heroes[id],profile=record(company)&&own(company,id)?company[id]:null;
  if(!fields(u,['jobId','snapshot','state','barrier','delayedRecovery'],q,f))continue;
  const manifest=profile?.manifests&&own(profile.manifests,u.jobId)?profile.manifests[u.jobId]:[];
  if(!JOB_IDS.includes(u.jobId))f(q+'.jobId','unknown_job');
  if(!record(u.snapshot)||Object.keys(u.snapshot).length>5||!Array.isArray(manifest)||manifest.length!==keysOf(u.snapshot).length)f(q+'.snapshot','invalid_snapshot');
  else for(const [g,rank] of Object.entries(u.snapshot))if(!IS_GIFT(g)||!int(rank,1,5)||!manifest.includes(g)||!profile?.awakened||!own(profile.awakened,g)||profile.awakened[g]!==rank)f(q+'.snapshot.'+g,'invalid_snapshot_rank');
  // Only bounded encounter-local state shapes; no effect execution here.
  if(!record(u.state))f(q+'.state','expected_object');
  else for(const [g,state] of Object.entries(u.state)){
   const at=q+'.state.'+g,rank=record(u.snapshot)&&own(u.snapshot,g)?u.snapshot[g]:0;
   if(!IS_GIFT(g)||!int(rank,1,5)){f(at,'unmanifested_state');continue}
   const effect=GIFTS[g].ranks[rank-1];
   let spec;
   switch(g){
    case 'dawnstrike':case 'undying_light':case 'immutable_will':case 'divine_intervention':case 'wellspring':case 'renewing_dawn':case 'arcane_conduit':
     spec={used:x=>typeof x==='boolean'};break;
    case 'unrelenting_radiance':spec={stacks:x=>int(x,0,effect.maxStacks),progress:x=>int(x,0,2)};break;
    case 'unyielding_resolve':spec={stacks:x=>int(x,0,effect.maxStacks),progress:x=>int(x,0,2)};break;
    case 'living_light':case 'aetherflow':spec={progress:x=>int(x,0,4)};break;
    case 'guardians_grace':case 'resonant_strikes':spec={lastRound:x=>x===null||int(x,0,round)};break;
    case 'harmonic_casting':spec={remainder:x=>int(x,0,99)};break;
    case 'crystal_convergence':spec={charges:x=>int(x,0,5),lastChargeRound:x=>x===null||int(x,0,round)};break;
    default:spec={};break;
   }
   if(fields(state,Object.keys(spec),at,f))for(const [k,check] of Object.entries(spec))if(!check(state[k]))f(at+'.'+k,'out_of_bounds');
  }
  if(u.barrier!==null&&fields(u.barrier,['source','ownerId','amount','capacity','expiresRound'],q+'.barrier',f)){
   const b=u.barrier,rank=record(u.snapshot)&&own(u.snapshot,b.source)?u.snapshot[b.source]:0;
   if(!['crystal_ward','divine_intervention'].includes(b.source)||!int(rank,1,5)||b.ownerId!==id||!finite(b.amount)||!finite(b.capacity)||b.amount>b.capacity||b.capacity===0||(b.source==='divine_intervention'&&(rank===1||!int(b.expiresRound,round,Math.min(Number.MAX_SAFE_INTEGER,round+2))))||(b.source==='crystal_ward'&&b.expiresRound!==null))f(q+'.barrier','invalid_barrier');
  }
  if(u.delayedRecovery!==null&&fields(u.delayedRecovery,['remainingRounds','remainingHp'],q+'.delayedRecovery',f)){
   if(u.snapshot?.undying_light!==5||u.state?.undying_light?.used!==true||!int(u.delayedRecovery.remainingRounds,1,5)||!finite(u.delayedRecovery.remainingHp))f(q+'.delayedRecovery','invalid_delayed_recovery');
  }
 }
 return v.finish('encounter');
}
function nativeValid(s){try{return (E.validNative||E.valid)(s)}catch{return false}}
function validateSave(s,{playable=false,allowB=false}={}){
 // A structural fixture can omit the storage identity; a playable save cannot.
 // Native v0.50 rejects every v2 envelope. Exact wallet arithmetic is checked
 // only at debit/credit boundaries, not as a reason to discard native wealth.
 const v=validation(),f=v.fail;
 if(!record(s)){f('save','expected_object');return v.finish('invalid')}
 if(s.version===1&&!own(s,'ascension')){
  if(!nativeValid(s))f('save','invalid_native_save');
  if(playable)f('save','legacy_requires_activation');
  return v.finish('legacy');
 }
 if(s.version!==SAVE_VERSION){f('version','unsupported_or_mixed_save_version');return v.finish('invalid')}
 if(!nativeValid({...s,version:1}))f('save','invalid_native_payload');
 if(!finite(s.gold)||!finite(s.crystals))f('currency','invalid_currency');
 const n=s.ascension;
 if(!fields(n,['version','status','knownPatterns','heroes','archive','conversionMarker','encounter',...(playable||record(n)&&own(n,'identity')?['identity']:[]),...(record(n)&&own(n,'combatVersion')?['combatVersion']:[])],'ascension',f))return v.finish('candidate');
 if(n.version!==VERSION)f('ascension.version','unsupported_version');
 if(own(n,'combatVersion')&&n.combatVersion!==COMBAT_VERSION||playable&&!allowB&&!own(n,'combatVersion'))f('ascension.combatVersion','unsupported_or_missing_combat_version');
 if((playable||own(n,'identity'))&&!validIdentity(n.identity))f('ascension.identity','invalid_identity');
 if(playable&&n.status==='pending'&&!n.identity?.backupDigest)f('ascension.identity','pending_backup_required');
 if(!Array.isArray(s.heroes)||s.heroes.length!==HERO_IDS.length||!HERO_IDS.every(id=>s.heroes.filter(h=>h?.id===id).length===1))f('heroes','invalid_roster');
 else validateCompany(s,n,f);
 legacyRanks(s.bless,'bless',f);
 if(n.status==='pending'){
  if(s.phase!=='fight'||n.archive!==null||n.conversionMarker!==0||n.encounter!==null||!Array.isArray(n.knownPatterns)||n.knownPatterns.length!==0||
     valuesOf(n.heroes).some(h=>!record(h?.awakened)||keysOf(h.awakened).length||!record(h?.manifests)||keysOf(h.manifests).length))f('ascension','invalid_pending_state');
 }else if(n.status==='converted'){
  if(n.conversionMarker!==1||LEGACY_IDS.some(k=>s.bless?.[k]!==0))f('ascension','invalid_converted_marker_or_runtime_bless');
  if(fields(n.archive,['ranks','referenceCredit','castleStage'],'ascension.archive',f)){
   legacyRanks(n.archive.ranks,'ascension.archive.ranks',f);
   if(!int(n.archive.referenceCredit,0,17512)||!int(n.archive.castleStage,0,E.CASTLE_TIERS.length-1))f('ascension.archive','invalid_credit_or_stage');
   if(referenceCredit(n.archive.ranks)!==n.archive.referenceCredit||legacyCastleStage(n.archive.ranks)!==n.archive.castleStage)f('ascension.archive','archive_reference_mismatch');
  }
  // Empty is supported for foundation fixtures; C will require live fight snapshots.
  const result=n.combatVersion===COMBAT_VERSION?validateLiveEncounter(s,n.encounter):validateEncounter(s,n.encounter);v.errors.push(...result.errors);
  if(playable&&n.archive?.referenceCredit>0&&!n.identity?.backupDigest)f('ascension.identity','legacy_backup_reference_required');
  if(playable&&!own(n,'combatVersion')&&n.encounter!==null)f('ascension.encounter','pre_combat_save_cannot_have_encounter');
 }else f('ascension.status','unknown_status');
 return v.finish('candidate');
}
const ID_RE=/^[a-f0-9]{32}$/;
const DIGEST_RE=/^[a-f0-9]{64}$/;
function validIdentity(v){
 return record(v)&&Object.keys(v).length===3&&own(v,'adventureId')&&own(v,'revision')&&own(v,'backupDigest')&&typeof v.adventureId==='string'&&ID_RE.test(v.adventureId)&&int(v.revision)&&
 (v.backupDigest===null||typeof v.backupDigest==='string'&&DIGEST_RE.test(v.backupDigest));
}
const failure=reason=>({ok:false,reason});
const copy=v=>structuredClone(v);
const zeroRanks=()=>Object.fromEntries(LEGACY_IDS.map(id=>[id,0]));
function strictRanks(ranks){return record(ranks)&&Object.keys(ranks).length===LEGACY_IDS.length&&LEGACY_IDS.every(id=>own(ranks,id)&&int(ranks[id],0,40))}
function referenceCredit(ranks){
 if(!strictRanks(ranks))return null;
 let total=0;
 for(const b of E.BLESSINGS)for(let rank=0;rank<ranks[b.id];rank++)total+=b.cost+Math.floor(rank*1.8)+Math.max(0,rank-19)**2;
 return total;
}
function legacyCastleStage(ranks){
 if(!strictRanks(ranks))return null;
 const sum=LEGACY_IDS.reduce((t,id)=>t+ranks[id],0);
 return E.CASTLE_TIERS.reduce((i,t,k)=>sum>=t.min?k:i,0);
}
function exactCredit(wallet,credit){
 if(!finite(wallet)||!int(credit))return null;
 // No arithmetic is required for a zero investment. Never clamp large wallets.
 if(credit===0)return wallet;
 if(!int(wallet)||wallet>Number.MAX_SAFE_INTEGER-credit)return null;
 return wallet+credit;
}
function validateRawLegacy(s){
 if(!record(s)||s.version!==1||own(s,'ascension')||!nativeValid(s))return failure('invalid_legacy_save');
 if(!strictRanks(s.bless))return failure('invalid_legacy_rank');
 const wallet=own(s,'crystals')?s.crystals:s.ember;
 if(!finite(s.gold)||!finite(wallet))return failure('invalid_currency');
 if(exactCredit(wallet,referenceCredit(s.bless))===null)return failure('unsafe_crystal_credit');
 return {ok:true};
}
// Called only on a detached, native-migrated v1 payload after the storage
// gateway has established the original raw backup (or a brand-new adventure).
function stageLegacy(s,identity){
 if(!validIdentity(identity)||!validateRawLegacy(s).ok)return failure('invalid_legacy_activation');
 const candidate=copy(s);
 candidate.version=SAVE_VERSION;
 candidate.ascension={version:VERSION,combatVersion:COMBAT_VERSION,status:'pending',...emptyCompany(),archive:null,conversionMarker:0,encounter:null,identity:copy(identity)};
 if(candidate.phase!=='fight')return convertBoundary(candidate);
 const v=validateSave(candidate,{playable:true});
 return v.ok?{ok:true,state:candidate,credit:0}:failure('invalid_pending_candidate');
}
// Pure conversion. The caller must hold the adventure's durable activation
// context and write the returned candidate atomically before replacing state.
function convertBoundary(s){
 if(!record(s)||s.version!==SAVE_VERSION||s.ascension?.version!==VERSION||s.ascension?.status!=='pending'||s.ascension.conversionMarker!==0||
    s.phase==='fight'||s.ascension.archive!==null||s.ascension.encounter!==null||!validIdentity(s.ascension.identity)||!strictRanks(s.bless)||
    !Array.isArray(s.ascension.knownPatterns)||s.ascension.knownPatterns.length||!record(s.ascension.heroes)||
    Object.values(s.ascension.heroes).some(h=>!record(h?.awakened)||Object.keys(h.awakened).length||!record(h?.manifests)||Object.keys(h.manifests).length))
  return failure('not_safe_conversion_boundary');
 const ranks=copy(s.bless),credit=referenceCredit(ranks),wallet=exactCredit(s.crystals,credit);
 if(wallet===null)return failure('unsafe_crystal_credit');
 const candidate=copy(s),before=s.heroes.map(h=>E.stats(s,h).maxHP);
 candidate.crystals=wallet;candidate.bless=zeroRanks();
 candidate.ascension.status='converted';candidate.ascension.conversionMarker=1;
 candidate.ascension.archive={ranks,referenceCredit:credit,castleStage:legacyCastleStage(ranks)};
 for(let i=0;i<candidate.heroes.length;i++){
  const h=candidate.heroes[i],max=E.stats(candidate,h).maxHP,old=before[i];
  if(!Number.isFinite(old)||old<1||!Number.isFinite(max)||max<1||!finite(h.hp))return failure('invalid_hp_conversion');
  if(h.hp>0)h.hp=Math.max(1,Math.min(max,old===max?h.hp:Math.round(Math.min(1,h.hp/old)*max)));
  // Blessings never alter max ordinary MP, Heat or Blood; preserve their
  // existing values, native stun flags and all other combat/route state.
 }
 const v=validateSave(candidate,{playable:true});
 return v.ok?{ok:true,state:candidate,credit}:failure('invalid_converted_candidate');
}
function token(s){
 const i=s?.ascension?.identity;
 return validIdentity(i)?{adventureId:i.adventureId,revision:i.revision}:null;
}
function sameToken(a,b){return !!(a&&b&&a.adventureId===b.adventureId&&a.revision===b.revision)}
function sameArray(a,b){return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])}
function quote(s,q){
 if(!record(q)||!validateSave(s,{playable:true}).ok)return failure('invalid_command_or_save');
 if(!sameToken(q,token(s)))return failure('stale_adventure_revision');
 if(s.ascension.status!=='converted'||s.phase==='fight')return failure('safe_phase_required');
 if(q.priceVersion!==PRICE_VERSION)return failure('stale_price_version');
 const n=s.ascension,g=IS_GIFT(q.giftId)?GIFTS[q.giftId]:null;
 if(q.kind==='reveal'){
  if(!g)return failure('unknown_gift');
  if(q.expectedKnown!==false||n.knownPatterns.includes(g.id))return failure('pattern_already_known_or_stale');
  if(!deriveDeeds(s).achieved[g.tierIndex])return failure('deed_required');
  if(!int(s.crystals))return failure('unsafe_crystal_wallet');
  if(s.crystals<g.patternCrystals)return {ok:false,reason:'insufficient_crystals',currency:'crystals',cost:g.patternCrystals,steps:[g.patternCrystals]};
  return {ok:true,kind:q.kind,cost:g.patternCrystals,currency:'crystals',steps:[g.patternCrystals],provisional:true};
 }
 const h=HERO_IDS.includes(q.heroId)?s.heroes.find(x=>x.id===q.heroId):null;
 if(!h||!JOB_IDS.includes(q.jobId)||E.jobOf(h).id!==q.jobId)return failure('unknown_hero_or_stale_job');
 const profile=n.heroes[h.id];
 if(q.kind==='awaken'){
  if(!g)return failure('unknown_gift');
  const old=profile.awakened[g.id]||0;
  if(!int(q.expectedRank,0,4)||old!==q.expectedRank||!int(q.targetRank,old+1,5))return failure('stale_or_invalid_rank');
  const eligibility=giftEligibility(s,h.id,g.id);if(!eligibility.eligible)return failure(eligibility.reason);
  if(!int(s.gold))return failure('unsafe_gold_wallet');
  const steps=g.goldRankPrices.slice(old,q.targetRank);
  let cost=0;for(const price of steps){if(!int(price)||cost>Number.MAX_SAFE_INTEGER-price)return failure('unsafe_price');cost+=price}
  let affordable=old,remaining=s.gold;
  for(let i=old;i<5;i++){const price=g.goldRankPrices[i];if(!int(price)||remaining<price)break;remaining-=price;affordable=i+1}
  if(s.gold<cost)return {ok:false,reason:'insufficient_gold',cost,steps,maxAffordableRank:affordable};
  return {ok:true,kind:q.kind,currency:'gold',cost,steps,maxAffordableRank:affordable,provisional:true};
 }
 if(q.kind==='manifest'){
  const old=profile.manifests[q.jobId]||[];
  if(!sameArray(old,q.expectedManifest))return failure('stale_manifest');
  if(!Array.isArray(q.manifest)||q.manifest.length>deriveHero(s,h).slotCount||new Set(q.manifest).size!==q.manifest.length||
     q.manifest.some(id=>!IS_GIFT(id)||!own(profile.awakened,id)||!giftEligibility(s,h.id,id).eligible))return failure('invalid_manifest');
  if(sameArray(old,q.manifest))return failure('unchanged_manifest');
  return {ok:true,kind:q.kind,currency:null,cost:0,steps:[],provisional:true};
 }
 return failure('unknown_command');
}
function planCommand(s,q){
 const priced=quote(s,q);if(!priced.ok)return priced;
 const candidate=copy(s),n=candidate.ascension;
 if(q.kind==='reveal'){candidate.crystals-=priced.cost;n.knownPatterns.push(q.giftId)}
 else if(q.kind==='awaken'){candidate.gold-=priced.cost;n.heroes[q.heroId].awakened[q.giftId]=q.targetRank}
 else if(q.kind==='manifest'){n.heroes[q.heroId].manifests[q.jobId]=q.manifest.slice()}
 return validateSave(candidate,{playable:true}).ok?{...priced,state:candidate}:failure('invalid_transaction_candidate');
}
function valuesOf(o){return record(o)?Object.values(o):[]}
// TRN-013C. An encounter snapshot is separate from the paid, durable company
// profile. Only the actual explore -> fight boundary can initialize live Gifts.
const COMBAT_VERSION=1;
const ONCE=new Set(['dawnstrike','undying_light','immutable_will','divine_intervention','wellspring','renewing_dawn','arcane_conduit']);
const STACKS=new Set(['unrelenting_radiance','unyielding_resolve']);
const CLOCKS=new Set(['living_light','aetherflow']);
const LAST=new Set(['guardians_grace','resonant_strikes']);
const STATEFUL=g=>ONCE.has(g)||STACKS.has(g)||CLOCKS.has(g)||LAST.has(g)||g==='harmonic_casting'||g==='crystal_convergence';
const defaultState=g=>ONCE.has(g)?{used:false}:STACKS.has(g)?{stacks:0,progress:0}:CLOCKS.has(g)?{progress:0}:LAST.has(g)?{lastRound:null}:g==='harmonic_casting'?{remainder:0}:g==='crystal_convergence'?{charges:0,lastChargeRound:null}:null;
const STATUS_KEYS=['mark','chill','burn','poison','decay','root','blind','silence','expose'];
const converted=s=>s?.version===SAVE_VERSION&&s.ascension?.version===VERSION&&s.ascension.combatVersion===COMBAT_VERSION&&s.ascension.status==='converted';
const roomIdentity=s=>({zone:s.zone,floor:s.floor,stage:s.stage,seed:s.layout?.seed,trips:s.trips});
const unit=(s,h)=>s.combat?.party?.find(u=>u.id===h.id);
const conscious=(s,h)=>h.hp>0&&!!unit(s,h)&&!unit(s,h).stun;
const heroState=(s,h)=>s.ascension?.encounter?.mode==='live'?s.ascension.encounter.heroes[h.id]:null;
const entryEffect=(u,g)=>u&&IS_GIFT(g)&&own(u.snapshot||{},g)&&int(u.snapshot[g],1,5)?GIFTS[g].ranks[u.snapshot[g]-1]:null;
function effect(s,h,g){
 const u=heroState(s,h),e=entryEffect(u,g);
 return e&&conscious(s,h)&&(GIFTS[g].resource!=='mp_only'||u.entryResource==='MP'&&E.resourceName(h)==='MP')?e:null;
}
const pct=(max,p)=>max*(p/100);
const hpAmount=(max,p)=>Math.ceil(pct(max,p));
const barrierAmount=(max,p)=>p>0?Math.max(1,Math.floor(pct(max,p))):0;
function crystalBarrier(s,h,g,e,round){
 const basis=E.stats(s,h).maxHP,capacity=barrierAmount(basis,e.barrierMaxHpPct);
 return capacity>0?{source:g,ownerId:h.id,amount:capacity,capacity,basisMaxHP:basis,grantedRound:round,expiresRound:g==='crystal_ward'?null:round+e.barrierRounds-1}:null;
}
function startEncounter(s){
 if(!converted(s))return false;
 if(s.phase!=='fight'||s.round!==0||s.ascension.encounter!==null)throw Error('Invalid Ascension fight entry');
 const heroes={};
 for(const h of s.heroes){
  const jobId=E.jobOf(h).id,profile=s.ascension.heroes[h.id],ids=profile.manifests[jobId]||[];
  const snapshot=Object.fromEntries(ids.map(g=>[g,profile.awakened[g]]));
  const u=heroes[h.id]={jobId,entryResource:E.resourceName(h),entryMaxHP:E.stats(s,h).maxHP,snapshot,state:Object.fromEntries(ids.filter(STATEFUL).map(g=>[g,defaultState(g)])),barrier:null,delayedRecovery:null};
  const e=entryEffect(u,'crystal_ward');
  if(e&&conscious(s,h))u.barrier=crystalBarrier(s,h,'crystal_ward',e,0);
 }
 s.ascension.encounter={version:ENCOUNTER_VERSION,mode:'live',round:0,room:roomIdentity(s),heroes};
 return true;
}
// B had no live combat effects. An existing B fight cannot reconstruct its
// historical encounter-entry job, so it finishes exactly as B, with no Gift.
function upgradeBSave(s){
 if(s?.version!==SAVE_VERSION||own(s.ascension||{},'combatVersion')||!validateSave(s,{playable:true,allowB:true}).ok)return failure('invalid_pre_combat_save');
 const candidate=copy(s),n=candidate.ascension;n.combatVersion=COMBAT_VERSION;
 if(n.status==='converted'&&candidate.phase==='fight')n.encounter={version:ENCOUNTER_VERSION,mode:'deferred',round:candidate.round,room:roomIdentity(candidate),heroes:null};
 return validateSave(candidate,{playable:true}).ok?{ok:true,state:candidate}:failure('invalid_combat_upgrade');
}
function validateLiveEncounter(s,enc){
 const v=validation(),f=v.fail,p='ascension.encounter';
 if(enc===null){if(s.phase==='fight')f(p,'missing_fight_snapshot');return v.finish('absent')}
 if(!fields(enc,['version','mode','round','room','heroes'],p,f))return v.finish('encounter');
 if(enc.version!==ENCOUNTER_VERSION||!int(enc.round)||enc.round!==s.round||s.phase!=='fight'||s.ascension.status!=='converted')f(p,'invalid_round_or_phase');
 if(!fields(enc.room,['zone','floor','stage','seed','trips'],p+'.room',f)||Object.entries(roomIdentity(s)).some(([k,x])=>enc.room?.[k]!==x))f(p+'.room','wrong_encounter');
 if(enc.mode==='deferred'){if(enc.heroes!==null)f(p,'deferred_has_effects');return v.finish('deferred')}
 if(enc.mode!=='live'||!fields(enc.heroes,HERO_IDS,p+'.heroes',f))return v.finish('encounter');
 const round=enc.round;
 for(const id of HERO_IDS){
  const u=enc.heroes[id],q=p+'.heroes.'+id,profile=s.ascension.heroes?.[id];
  if(!fields(u,['jobId','entryResource','entryMaxHP','snapshot','state','barrier','delayedRecovery'],q,f))continue;
  const manifest=profile?.manifests?.[u.jobId]||[];
  if(!JOB_IDS.includes(u.jobId)||!['MP','Heat','Blood'].includes(u.entryResource)||u.entryResource==='Heat'&&u.jobId!=='ash'||u.entryResource==='Blood'&&u.jobId!=='grave'||!finite(u.entryMaxHP)||u.entryMaxHP<=0)f(q,'invalid_entry');
  const keys=keysOf(u.snapshot);
  if(!record(u.snapshot)||!sameArray(keys,manifest)||keys.length>5)f(q+'.snapshot','invalid_snapshot_order');
  for(const [g,r] of entriesOf(u.snapshot))if(!IS_GIFT(g)||!int(r,1,5)||profile?.awakened?.[g]!==r)f(q+'.snapshot','invalid_rank');
  if(!fields(u.state,keys.filter(STATEFUL),q+'.state',f))continue;
  for(const [g,d] of entriesOf(u.state)){
   const e=entryEffect(u,g);if(!e||!STATEFUL(g))continue;
   let spec;
   if(ONCE.has(g))spec={used:x=>typeof x==='boolean'};
   else if(STACKS.has(g))spec={stacks:x=>int(x,0,e.maxStacks),progress:x=>int(x,0,2)};
   else if(CLOCKS.has(g))spec={progress:x=>int(x,0,4)};
   else if(LAST.has(g))spec={lastRound:x=>x===null||int(x,1,round)};
   else if(g==='harmonic_casting')spec={remainder:x=>int(x,0,99)};
   else spec={charges:x=>int(x,0,5),lastChargeRound:x=>x===null||int(x,1,round)};
   if(!fields(d,Object.keys(spec),q+'.state.'+g,f))continue;for(const [k,fn] of Object.entries(spec))if(!fn(d[k]))f(q+'.state.'+g+'.'+k,'out_of_bounds');
   if(g==='crystal_convergence'&&d.charges>0&&d.lastChargeRound===null)f(q+'.state.'+g,'missing_charge_origin');
   if(['renewing_dawn','arcane_conduit'].includes(g)&&d.used!==false)f(q+'.state.'+g,'victory_only');
  }
  if(u.barrier!==null&&fields(u.barrier,['source','ownerId','amount','capacity','basisMaxHP','grantedRound','expiresRound'],q+'.barrier',f)){
   const b=u.barrier,e=entryEffect(u,b.source),opening=b.source==='crystal_ward',intervention=b.source==='divine_intervention';
   if(!e||!(opening||intervention)||b.ownerId!==id||!finite(b.basisMaxHP)||b.basisMaxHP<=0||!finite(b.amount)||b.amount<=0||!finite(b.capacity)||b.amount>b.capacity||b.capacity!==barrierAmount(b.basisMaxHP,e?.barrierMaxHpPct)||!int(b.grantedRound,0,round)||
     opening&&(b.grantedRound!==0||b.expiresRound!==null||b.basisMaxHP!==u.entryMaxHP)||
     intervention&&(u.state.divine_intervention?.used!==true||b.grantedRound<1||!int(b.expiresRound,round,round+1)||b.expiresRound!==b.grantedRound+e.barrierRounds-1))f(q+'.barrier','invalid_barrier_provenance');
  }
  if(u.delayedRecovery!==null&&fields(u.delayedRecovery,['startRound','remainingRounds','remainingHp','basisMaxHP'],q+'.delayedRecovery',f)){
   const d=u.delayedRecovery,e=entryEffect(u,'undying_light');
   const steps=round-d.startRound;
   let remaining=hpAmount(d.basisMaxHP,e?.delayedMaxHpPct||0);
   if(int(steps,0,4))for(let i=0;i<steps;i++)remaining-=Math.ceil(remaining/(5-i));
   if(u.snapshot.undying_light!==5||u.state.undying_light?.used!==true||!int(d.startRound,1,round)||!int(steps,0,4)||d.remainingRounds!==5-steps||!finite(d.basisMaxHP)||d.basisMaxHP<=0||d.remainingHp!==remaining)f(q+'.delayedRecovery','invalid_recovery_provenance');
  }
 }
 return v.finish('encounter');
}
// No event is inferred from a presentation string. The engine explicitly opens
// one original basic/art context; all subsequent qualifying target packets
// use the same before-action view, then commit use/counters once.
function hasEffects(s){const e=s.ascension?.encounter;return converted(s)&&e?.mode==='live'&&Object.values(e.heroes).some(u=>Object.keys(u.snapshot).length)}
function beginRound(s){
 const enc=s.ascension?.encounter;if(!converted(s)||!enc)return;
 enc.round=s.round;
 if(enc.mode!=='live')return;
 for(const u of Object.values(enc.heroes))if(u.barrier?.expiresRound!==null&&u.barrier?.expiresRound<s.round)u.barrier=null;
}
function beginAction(s,h,origin,artId=null,paidMP=0){
 if(!hasEffects(s)||!conscious(s,h))return null;
 const u=heroState(s,h);
 // A caster with no Gifts can still receive an allied target's Heart bonus.
 if(origin==='basic'&&!Object.keys(u.snapshot).length)return null;
 const dawn=effect(s,h,'dawnstrike'),cc=effect(s,h,'crystal_convergence');
 const armed=origin==='art'&&cc&&u.state.crystal_convergence.charges===5;
 const targets=new Map(s.combat.enemies.map(e=>[e.id,{hp:e.hp,maxHP:e.maxHP,afflicted:STATUS_KEYS.some(k=>e[k]>0)}]));
 return {ownerId:h.id,id:s.round+':'+h.id+':'+(artId||'basic'),origin,artId,targets,paidMP,damaging:false,damage:0,productive:false,empowered:!!armed,dawn:!!(dawn&&!u.state.dawnstrike.used),convergencePct:armed?cc.directPayloadPct:0};
}
function directDamage(s,h,e,ctx,baseCrit,baseCritPower,basePierce,markedCap,options={}){
 const neutral={crit:baseCrit,critPower:baseCritPower,pierce:basePierce,damagePct:0,gifts:[]};
 if(!ctx||ctx.ownerId!==h.id||options.reaction)return neutral;
 const u=heroState(s,h),view=ctx.targets.get(e.id),gifts=[];
 const guidance=effect(s,h,'crystals_guidance'),shatter=effect(s,h,'shattering_light');
 let crit=baseCrit,critPower=baseCritPower,pierce=basePierce,damagePct=0;
 if(guidance&&!options.noCrit){crit=Math.min(markedCap,baseCrit+guidance.critChancePp);critPower=Math.min(PROVISIONAL.critPowerCapPct,baseCritPower+guidance.critPowerPp);gifts.push('crystals_guidance')}
 if(shatter){pierce=Math.min(PROVISIONAL.penetrationCapPct,basePierce+shatter.penetrationPp);gifts.push('shattering_light')}
 const add=(g,n)=>{if(n>0){damagePct+=n;gifts.push(g)}};
 if(ctx.dawn)add('dawnstrike',effect(s,h,'dawnstrike')?.damagePct||0);
 if(view?.hp>0&&view.afflicted)add('revealing_light',effect(s,h,'revealing_light')?.damagePct||0);
 const radiance=effect(s,h,'unrelenting_radiance');if(radiance)add('unrelenting_radiance',radiance.damagePctPerStack*u.state.unrelenting_radiance.stacks);
 const final=effect(s,h,'final_judgment');if(final&&view?.hp>0&&view.hp/view.maxHP<final.belowHpPct/100)add('final_judgment',final.damagePct);
 if(ctx.empowered)add('crystal_convergence',ctx.convergencePct);
 return {crit,critPower,pierce,damagePct:Math.min(PROVISIONAL.directDamageCapPct,damagePct),gifts};
}
function noteDamage(ctx,dealt){if(ctx){ctx.damaging=true;ctx.damage+=dealt;if(dealt>0)ctx.productive=true}}
function directHealing(s,h,target,ctx){
 if(!ctx||ctx.ownerId!==h.id||ctx.origin!=='art')return {pct:0,gifts:[]};
 let n=0,gifts=[];
 const add=(g,e)=>{if(e>0){n+=e;gifts.push(g)}};
 if(h!==target){add('heart_of_crystal',entryEffect(heroState(s,target),'heart_of_crystal')?.incomingHealingPct||0);add('everlasting_bloom',effect(s,h,'everlasting_bloom')?.outgoingHealingPct||0)}
 if(ctx.empowered)add('crystal_convergence',ctx.convergencePct);
 return {pct:Math.min(PROVISIONAL.directHealingCapPct,n),gifts};
}
function noteProductive(ctx,amount){if(ctx&&amount>0)ctx.productive=true}
function convergenceBarrier(s,h,base,cap){
 const u=heroState(s,h),e=effect(s,h,'crystal_convergence');return e&&u.state.crystal_convergence.charges===5?Math.min(cap,Math.floor(base*(1+e.directPayloadPct/100))):base;
}
function provenance(event,ctx,gifts){
 if(event&&ctx&&gifts?.length)event.ascension={actionId:ctx.id,origin:ctx.origin,ownerId:ctx.ownerId,gifts:[...new Set(gifts)]};
}
function giftEvent(events,h,g,type,n){if(n>0&&events)events.push({type,from:h.id,to:h.id,amount:n,skill:GIFTS[g].name,ascension:{origin:'gift',ownerId:h.id,gifts:[g]}})}
function grantHP(s,h,g,amount,events){
 if(!conscious(s,h))return 0;
 const n=Math.min(Math.max(0,E.stats(s,h).maxHP-h.hp),amount);if(n>0){h.hp+=n;if(s.combat?.metrics)s.combat.metrics.healed+=n;giftEvent(events,h,g,'heal',n)}return n;
}
function grantMP(s,h,g,amount,events){
 if(!conscious(s,h)||E.resourceName(h)!=='MP')return 0;
 const n=Math.min(Math.max(0,E.maxMP(h)-h.mp),amount);if(n>0){h.mp+=n;giftEvent(events,h,g,'buff',n)}return n;
}
// Same pure ordinary MP quote used by readiness, AI reserve and commit.
// Preserve fractional percentage carry; do not bank whole unusable discounts.
function costQuote(s,h,base,priorOverride=null){
 const e=effect(s,h,'harmonic_casting');
 if(!e||!Number.isSafeInteger(base)||base<=0)return {cost:base,remainder:null};
 const prior=priorOverride??heroState(s,h).state.harmonic_casting.remainder,weighted=base*e.costReductionPct+prior;
 return {cost:Math.max(e.minPositiveCost,base-Math.floor(weighted/100)),remainder:weighted%100};
}
function paid(s,h,quote,actualMP,events){
 const u=heroState(s,h);if(!u||E.resourceName(h)!=='MP'||actualMP<=0)return;
 if(quote.remainder!==null)u.state.harmonic_casting.remainder=quote.remainder;
 const e=effect(s,h,'wellspring');
 if(e&&!u.state.wellspring.used&&h.mp<E.maxMP(h)*e.belowMpPct/100){u.state.wellspring.used=true;grantMP(s,h,'wellspring',pct(E.maxMP(h),e.maxMpPct),events)}
}
function incrementStack(d,e,key){if(d.stacks>=e.maxStacks){d.progress=0;return}if(++d.progress>=e[key]){d.progress=0;d.stacks++}}
function finishAction(s,h,ctx,events){
 if(!ctx||ctx.ownerId!==h.id)return;
 const u=heroState(s,h);
 const dawn=effect(s,h,'dawnstrike');
 if(dawn&&ctx.dawn&&ctx.damaging&&(ctx.damage>0||!dawn.retainOnZeroHpDamage))u.state.dawnstrike.used=true;
 const rad=effect(s,h,'unrelenting_radiance');if(rad&&ctx.damage>0)incrementStack(u.state.unrelenting_radiance,rad,'actionsPerStack');
 const resonant=effect(s,h,'resonant_strikes');
 if(resonant&&ctx.origin==='basic'&&ctx.damage>0&&u.state.resonant_strikes.lastRound!==s.round){u.state.resonant_strikes.lastRound=s.round;grantMP(s,h,'resonant_strikes',pct(E.maxMP(h),resonant.maxMpPct),events)}
 const cc=effect(s,h,'crystal_convergence');
 if(cc&&ctx.origin==='art'&&ctx.productive){
  const d=u.state.crystal_convergence;
  if(ctx.empowered){d.charges=0;d.lastChargeRound=s.round;if(cc.mpRefundPct&&ctx.paidMP>0)grantMP(s,h,'crystal_convergence',pct(ctx.paidMP,cc.mpRefundPct),events)}
  else if(d.lastChargeRound!==s.round){d.lastChargeRound=s.round;d.charges=Math.min(cc.qualifyingArts,d.charges+1)}
 }
}
function mitigation(s,h,nativeDamage,kind){
 const u=heroState(s,h),gifts=[];let reduction=0,grace=false;
 if(!u||!conscious(s,h))return {amount:nativeDamage,grace,gifts};
 const add=(g,n)=>{if(n>0){reduction+=n;gifts.push(g)}};
 const p=effect(s,h,'purifying_radiance');if(p&&kind.roleRider)add('purifying_radiance',p.mitigationPct);
 const b=effect(s,h,'bastion_of_light');if(b&&kind.multiTarget)add('bastion_of_light',b.mitigationPct);
 const r=effect(s,h,'unyielding_resolve');if(r)add('unyielding_resolve',r.mitigationPctPerStack*u.state.unyielding_resolve.stacks);
 const e=effect(s,h,'guardians_grace'),last=u.state.guardians_grace?.lastRound;
 if(e&&nativeDamage>=pct(E.stats(s,h).maxHP,e.minHitMaxHpPct)&&(last===null||s.round-last>=e.cooldownRounds)){grace=true;add('guardians_grace',e.mitigationPct)}
 return {amount:reduction?Math.max(1,Math.round(nativeDamage*(1-Math.min(PROVISIONAL.mitigationCapPct,reduction)/100))):nativeDamage,grace,gifts};
}
function activeBarrier(s,h){const b=heroState(s,h)?.barrier;return b&&(b.expiresRound===null||b.expiresRound>=s.round)?b:null}
function wouldIntervene(s,h,damage){const u=heroState(s,h);return damage>=h.hp&&h.hp>0&&!!effect(s,h,'divine_intervention')&&!u.state.divine_intervention.used}
function projectHurt(s,h,nativeDamage,kind,nativeBarrier){
 const m=mitigation(s,h,nativeDamage,kind),nativeAbsorb=Math.min(m.amount,nativeBarrier?.until>=s.round?nativeBarrier.capacity:0),crystal=activeBarrier(s,h),crystalAbsorb=Math.min(m.amount-nativeAbsorb,crystal?.amount||0),after=m.amount-nativeAbsorb-crystalAbsorb;
 const intervention=wouldIntervene(s,h,after);
 const lethalBeforeIntervention=after>=h.hp;return {...m,nativeAbsorb,crystalAbsorb,after,intervention,lethalBeforeIntervention,lethal:lethalBeforeIntervention&&!intervention};
}
function commitMitigation(s,h,m){if(m.grace)heroState(s,h).state.guardians_grace.lastRound=s.round}
function absorbCrystal(s,h,amount,events){
 const b=activeBarrier(s,h);if(!b)return amount;
 const n=Math.min(amount,b.amount);if(n>0){b.amount-=n;giftEvent(events,h,b.source,'buff',n);if(b.amount<=0)heroState(s,h).barrier=null}return amount-n;
}
function intervene(s,h,damage,events){
 if(!wouldIntervene(s,h,damage))return damage;
 const u=heroState(s,h),e=effect(s,h,'divine_intervention');u.state.divine_intervention.used=true;
 const b=crystalBarrier(s,h,'divine_intervention',e,s.round),old=activeBarrier(s,h);
 if(b&&(!old||b.amount>old.amount)){u.barrier=b;giftEvent(events,h,'divine_intervention','buff',b.amount)}
 return Math.max(0,h.hp-e.surviveHp);
}
function afterEnemyLoss(s,h,dealt,events){
 const e=effect(s,h,'undying_light'),u=heroState(s,h);
 if(!e||u.state.undying_light.used||dealt<=0||h.hp<=0||h.hp/E.stats(s,h).maxHP>=e.belowHpPct/100)return;
 const basis=E.stats(s,h).maxHP;u.state.undying_light.used=true;
 grantHP(s,h,'undying_light',hpAmount(basis,e.maxHpPct),events);
 if(e.delayRounds)u.delayedRecovery={startRound:s.round,remainingRounds:e.delayRounds,remainingHp:hpAmount(basis,e.delayedMaxHpPct),basisMaxHP:basis};
}
function recoveryPct(s,h){
 const u=heroState(s,h),e=entryEffect(u,'immutable_will');
 if(!e||unit(s,h)?.stun!==0||u.state.immutable_will.used)return .20;
 u.state.immutable_will.used=true;return e.recoveryMaxHpPct/100;
}
function completedRound(s,events){
 if(!hasEffects(s))return;
 for(const h of s.heroes){
  const u=heroState(s,h),live=conscious(s,h);
  const l=effect(s,h,'living_light');if(l&&++u.state.living_light.progress===l.completedConsciousRounds){u.state.living_light.progress=0;grantHP(s,h,'living_light',hpAmount(E.stats(s,h).maxHP,l.maxHpPct),events)}
  const a=effect(s,h,'aetherflow');if(a&&++u.state.aetherflow.progress===a.completedConsciousRounds){u.state.aetherflow.progress=0;grantMP(s,h,'aetherflow',pct(E.maxMP(h),a.maxMpPct),events)}
  const r=effect(s,h,'unyielding_resolve');if(r)incrementStack(u.state.unyielding_resolve,r,'completedConsciousRounds');
  const d=u.delayedRecovery;if(d&&s.round>d.startRound){const n=Math.ceil(d.remainingHp/d.remainingRounds);if(live)grantHP(s,h,'undying_light',n,events);d.remainingHp-=n;if(--d.remainingRounds===0)u.delayedRecovery=null}
 }
}
function victoryEligible(s){return hasEffects(s)?s.heroes.filter(h=>conscious(s,h)).map(h=>h.id):[]}
function victoryRecovery(s,ids,events){
 // Native victory can heal stunned heroes. Only the captured conscious owners
 // receive additional restoration, and only before the snapshot is discarded.
 for(const h of s.heroes)if(ids.includes(h.id)){
  const u=heroState(s,h);if(!u)continue;
  const life=effect(s,h,'renewing_dawn');if(life&&!u.state.renewing_dawn.used){u.state.renewing_dawn.used=true;grantHP(s,h,'renewing_dawn',hpAmount(E.stats(s,h).maxHP,life.maxHpPct),events)}
  const mp=effect(s,h,'arcane_conduit');if(mp&&!u.state.arcane_conduit.used){u.state.arcane_conduit.used=true;grantMP(s,h,'arcane_conduit',pct(E.maxMP(h),mp.maxMpPct),events)}
 }
}
function runtimeReady(s){
 if(!converted(s))return false;
 const e=s.ascension.encounter;
 if(s.phase!=='fight')return e===null;
 return !!(e&&e.version===ENCOUNTER_VERSION&&e.round===s.round&&['live','deferred'].includes(e.mode)&&Object.entries(roomIdentity(s)).every(([k,x])=>e.room?.[k]===x)&&(e.mode==='deferred'?e.heroes===null:record(e.heroes)));
}
function endEncounter(s){if(converted(s))s.ascension.encounter=null}
const COMBAT=freeze({startEncounter,runtimeReady,hasEffects,beginRound,beginAction,directDamage,noteDamage,directHealing,noteProductive,convergenceBarrier,provenance,costQuote,paid,finishAction,mitigation,projectHurt,commitMitigation,absorbCrystal,intervene,afterEnemyLoss,recoveryPct,completedRound,victoryEligible,victoryRecovery,endEncounter});

const api=freeze({VERSION,SAVE_VERSION,ENCOUNTER_VERSION,PRICE_VERSION,COMBAT_VERSION,COMBAT,upgradeBSave,validateLiveEncounter,ASPECTS,TIERS,PROVISIONAL,CATALOG,GIFTS,HERO_IDS,JOB_IDS,deriveDeeds,deriveHero,giftEligibility,resourceCompatibility,manifestationView,mastery,emptyCompany,validateEncounter,validateSave,validIdentity,referenceCredit,legacyCastleStage,exactCredit,validateRawLegacy,stageLegacy,convertBoundary,token,sameToken,quote,planCommand});
if(typeof module!=='undefined')module.exports=api;else root.CrystalAscension=api;
})(typeof globalThis!=='undefined'?globalThis:this);
