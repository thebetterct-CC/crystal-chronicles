'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),cp=require('node:child_process'),crypto=require('node:crypto'),os=require('node:os'),path=require('node:path');
const E=require('./dist/engine'),S=require('./dist/saves'),A=require('./dist/ascension');
const base='74949bea9fb92800c12740b66b4eabfaa5b5cede';
const groups=[];
const test=(name,fn)=>{fn();groups.push(name);console.log('PASS '+name)};
const clone=s=>structuredClone(s);
const valid=s=>assert.deepEqual(A.validateSave(s),{ok:true,kind:'candidate',errors:[]});
const bad=(s,reason)=>{const r=A.validateSave(s);assert.equal(r.ok,false,JSON.stringify(s.ascension));if(reason)assert(r.errors.some(e=>e.reason===reason),JSON.stringify(r));};
const fresh=()=>E.initial();
function candidate(){
 const s=fresh();s.version=A.SAVE_VERSION;
 s.ascension={version:1,status:'converted',...A.emptyCompany(),archive:{ranks:{might:0,life:0,wealth:0,wisdom:0},referenceCredit:0,castleStage:0},conversionMarker:1,encounter:null};return s;
}
function completeBiome(s,b){for(const z of E.biomeZones(b,0))s.clears[z]=1;s.liberated[b]=true}
function completeWorld(s,w){for(let z=w*E.WORLD_SIZE;z<(w+1)*E.WORLD_SIZE;z++)s.clears[z]=1;s.restoredWorlds[w]=true}
function maxCandidate(){const s=candidate();for(let b=0;b<E.BIOMES.length;b++)completeBiome(s,b);for(let w=0;w<3;w++)completeWorld(s,w);for(const h of s.heroes)h.trainingRanks={power:30,vitality:30,guard:30,focus:20};s.ascension.knownPatterns=A.CATALOG.map(g=>g.id);for(const p of Object.values(s.ascension.heroes))for(const g of A.CATALOG)p.awakened[g.id]=5;return s}
const edit=(s,f,reason)=>{const c=clone(s);f(c);bad(c,reason)};
test('catalog: 24 canonical Gifts, 120 rank values and all approved curves',()=>{
 const expected=[
 [2,3,4,5,6],[3,5,7,9,12],[10,15,20,25,30],[3,5,7,9,12],[1,1.5,2,2.5,3],[8,12,16,20,25],
 [4,6,8,10,15],[.5,.75,1,1.25,1.5],[2,3,4,5,7],[5,8,12,16,20],[3,5,7,9,12],[5,7,9,12,15],
 [3,5,7,9,12],[5,8,12,16,20],[4,6,9,12,15],[22,24,26,28,30],[1,1.5,2,2.5,3],[0,3,5,8,12],
 [1,1.5,2,2.5,3],[3,5,7,9,12],[.5,.75,1,1.25,1.5],[2,3,4,5,7],[8,12,16,20,25],[8,12,16,20,25]
 ];
 assert.equal(A.CATALOG.length,24);assert.equal(new Set(A.CATALOG.map(g=>g.id)).size,24);
 for(const [i,g] of A.CATALOG.entries()){
  assert.deepEqual(g.ranks.map(r=>Object.values(r)[0]),expected[i]);
  assert.equal(g.tierIndex,i%6);assert.equal(g.aspect,A.ASPECTS[Math.floor(i/6)].id);assert.equal(g.provisional,true);
  assert.equal(g.attunement,A.ASPECTS[Math.floor(i/6)].thresholds[i%6]);assert.equal(A.GIFTS[g.id],g);
 }
 assert.deepEqual(A.GIFTS.crystals_guidance.ranks.map(r=>r.critPowerPp),[0,0,0,0,5]);
 assert.deepEqual(A.GIFTS.dawnstrike.ranks.map(r=>r.retainOnZeroHpDamage),[false,false,false,false,true]);
 assert.deepEqual(A.GIFTS.final_judgment.ranks.map(r=>r.belowHpPct),[20,20,20,20,25]);
 assert.deepEqual(A.GIFTS.unrelenting_radiance.ranks.map(r=>r.maxStacks),[3,3,3,3,4]);
 assert.deepEqual(A.GIFTS.unyielding_resolve.ranks.map(r=>r.maxStacks),[3,3,3,3,4]);
 assert.deepEqual(A.GIFTS.undying_light.ranks.map(r=>r.delayRounds),[0,0,0,0,5]);
 assert.equal(A.GIFTS.immutable_will.ranks[4].stunRounds,4);
 assert.equal(A.GIFTS.crystal_convergence.ranks[4].mpRefundPct,20);
});
test('provisional price metadata, distinct crystal/gold totals and recursive immutability',()=>{
 assert.equal(A.CATALOG.reduce((n,g)=>n+g.patternCrystals,0),7220);
 assert.equal(A.CATALOG.reduce((n,g)=>n+g.goldRankPrices.reduce((a,b)=>a+b,0),0)*4,32240000);
 assert.deepEqual(A.GIFTS.crystals_guidance.goldRankPrices,[3000,6000,12000,24000,48000]);
 assert.equal(A.PROVISIONAL.directDamageCapPct,35);assert.equal(A.PROVISIONAL.directHealingCapPct,35);assert.equal(A.PROVISIONAL.mitigationCapPct,35);
 assert.throws(()=>A.CATALOG[0].ranks[0].critChancePp=99,TypeError);assert.throws(()=>A.ASPECTS[0].thresholds.push(40),TypeError);
});
test('fresh v1 saves, old blessing investments, and v2 downgrade isolation',()=>{
 for(const rank of [0,10,40]){
  const s=fresh();for(const k of Object.keys(s.bless))s.bless[k]=rank;const bytes=JSON.stringify(s);
  assert.deepEqual(A.validateSave(s),{ok:true,kind:'legacy',errors:[]});assert.equal(JSON.stringify(s),bytes);assert(E.valid(s));
 }
 const s=candidate();valid(s);assert.equal(E.valid(s),false);assert.equal(E.valid({...s,version:1}),true);
 edit(s,x=>x.version=1,'unsupported_or_mixed_save_version');edit(s,x=>x.version=3,'unsupported_or_mixed_save_version');
 const empty=A.emptyCompany();empty.knownPatterns.push('crystals_guidance');assert.equal(A.emptyCompany().knownPatterns.length,0);
});
test('canonical Touched: ignores totals, unlock, practice lookalikes and malformed clears',()=>{
 const s=fresh();s.totalClears=100000;s.unlocked=231;s.clears={'-1':1,'01':1,'1e2':1,'Infinity':1,'2':0,'3':-1,'4':'1','5':.5,'9007199254740991':1};assert.equal(A.deriveDeeds(s).firstConquest,false);
 s.clears[0]=1;assert.equal(A.deriveDeeds(s).firstConquest,true);delete s.clears[0];s.clears[46]=1;assert.equal(A.deriveDeeds(s).firstConquest,true);
});
test('World 1 liberation gates require distinct true flags and all canonical clears',()=>{
 const s=fresh();s.liberated={0:true,1:false,2:'true',13:true,'01':true};assert.equal(A.deriveDeeds(s).world1Liberations.length,0);
 for(const z of E.biomeZones(0,0))s.clears[z]=10;assert.deepEqual(A.deriveDeeds(s).world1Liberations,[0]);
 for(let b=1;b<7;b++){completeBiome(s,b);const n=b+1;assert.equal(A.deriveDeeds(s).achieved[2],n>=3);assert.equal(A.deriveDeeds(s).achieved[3],n>=7);}
 assert.equal(A.deriveDeeds(s).world1Liberations.length,7);
});
test('restoration thresholds corroborate full distinct worlds without world-generation side effects',()=>{
 const s=fresh();s.restoredWorlds={0:true,1:true,2:false,'01':true,'9007199254740991':true};assert.equal(A.deriveDeeds(s).restoredWorlds.length,0);
 completeWorld(s,0);assert.deepEqual(A.deriveDeeds(s).restoredWorlds,[0]);assert.equal(A.deriveDeeds(s).achieved[4],true);
 completeWorld(s,1);completeWorld(s,3);assert.deepEqual(A.deriveDeeds(s).restoredWorlds,[0,1,3]);assert.equal(A.deriveDeeds(s).achieved[5],true);
 delete s.clears[3*E.WORLD_SIZE+10];assert.equal(A.deriveDeeds(s).achieved[5],false);
});
test('every Aspect threshold below/at/above, five slots max and all-four-Radiant requirement',()=>{
 const s=maxCandidate(),h=s.heroes[0];
 for(const a of A.ASPECTS)for(let i=0;i<6;i++)for(const d of [-1,0,1]){h.trainingRanks[a.training]=a.thresholds[i]+d;assert.equal(A.deriveHero(s,h).aspects[a.id].eligible[i],d>=0)}
 h.trainingRanks={power:0,vitality:0,guard:0,focus:0};assert.equal(A.deriveHero(s,h).slotCount,0);
 for(const [rank,slots] of [[1,1],[5,2],[10,3],[15,4],[20,4],[30,4]]){h.trainingRanks.power=rank;assert.equal(A.deriveHero(s,h).slotCount,slots)}
 h.trainingRanks={power:20,vitality:20,guard:20,focus:13};assert.equal(A.deriveHero(s,h).slotCount,4);h.trainingRanks.focus=14;assert.equal(A.deriveHero(s,h).slotCount,5);
 h.trainingRanks={power:30,vitality:30,guard:30,focus:20};assert.equal(A.deriveHero(s,h).slotCount,5);
 assert.equal(s.heroes.reduce((n,h)=>n+A.deriveHero(s,h).slotCount,0),20);
});
test('shared deed and personal rank and owned pattern gates are independent',()=>{
 const s=candidate(),h=s.heroes[0],id='crystals_guidance';
 assert.equal(A.giftEligibility(s,h.id,id).reason,'deed_required');s.clears[0]=1;
 assert.equal(A.giftEligibility(s,h.id,id).reason,'attunement_required');h.trainingRanks={power:1};
 assert.equal(A.giftEligibility(s,h.id,id).reason,'pattern_required');s.ascension.knownPatterns.push(id);
 assert.equal(A.giftEligibility(s,h.id,id).eligible,true);assert.equal(A.giftEligibility(s,s.heroes[1].id,id).reason,'attunement_required');
 assert.equal(A.giftEligibility(s,'other',id).eligible,false);
});
test('four hero profiles, seventeen stable job loadouts, no duplicated ranks or automatic manifestations',()=>{
 const s=maxCandidate();const p=s.ascension.heroes.sword,ids=A.CATALOG.slice(0,5).map(g=>g.id);
 for(const job of A.JOB_IDS)p.manifests[job]=ids.slice();valid(s);assert.equal(A.JOB_IDS.length,17);assert.equal(Object.keys(p.awakened).length,24);
 assert.deepEqual(s.ascension.heroes.mage.manifests,{});assert.notEqual(p.manifests.sword,p.manifests.mage);
 edit(s,x=>x.ascension.heroes.sword.manifests.sword.push(ids[0]),'invalid_or_excess_slots');
 edit(s,x=>x.ascension.heroes.sword.manifests.sword=[ids[0],ids[0]],'duplicate_manifest');
 edit(s,x=>delete x.ascension.heroes.sword.awakened[ids[0]],'unawakened_or_unknown_gift');
 edit(s,x=>x.ascension.heroes.sword.manifests.fake=ids,'unknown_job');
 edit(s,x=>x.heroes[0].trainingRanks.power=0,'unowned_or_ineligible');
});
test('ordinary MP eligibility including every v0.50 specialization, Phoenix Heat and Bloodreaver Blood',()=>{
 const branches={sword:E.VANGUARD,mage:E.ARCANIST,ranger:E.WAYFARER,healer:E.LUMINARY,grove:E.GROVEKEEPER,moon:E.MOONSTALKER,grave:E.GRAVE_KNIGHT,ash:E.PYROMANCER};
 for(const [job,bs] of Object.entries(branches))for(const branch of Object.keys(bs)){
  const s=fresh(),h=s.heroes[0];s.jobCrystals[job]=1;if(E.jobOf(h).id!==job)assert(E.changeJob(s,h.id,job));h.jobWins=E.rankCost(99);h.level=30;h.points=100;for(const a of E.activeAbilities(h))h.abilityRanks[a.id]=2;
  assert(E.investSpecialization(s,h.id,branch,0),job+' '+branch);const ordinary=branch!=='phoenix'&&branch!=='bloodreaver';
  assert.equal(E.resourceName(h),ordinary?'MP':branch==='phoenix'?'Heat':'Blood');const bytes=JSON.stringify(s);
  for(const g of A.CATALOG.filter(g=>g.resource==='mp_only'))assert.equal(A.resourceCompatibility(h,g.id).compatible,ordinary,job+' '+branch+' '+g.id);
  assert.deepEqual(A.resourceCompatibility(h,'crystal_convergence'),{compatible:true,reason:null,mpRefundEligible:ordinary});assert.equal(JSON.stringify(s),bytes);
 }
});
test('current-job inspection never activates a Gift, auto-equips or deletes other loadouts',()=>{
 const s=maxCandidate(),p=s.ascension.heroes.sword;p.manifests.sword=['crystals_guidance'];p.manifests.ash=['aetherflow'];
 const a=A.manifestationView(s,'sword');assert.equal(a.jobId,'sword');assert.deepEqual(a.stored.map(g=>g.id),['crystals_guidance']);assert.equal(a.combatEffectsEnabled,false);
 s.jobCrystals.ash=1;assert(E.changeJob(s,'sword','ash'));const h=s.heroes[0];h.jobWins=E.rankCost(99);h.level=30;h.points=100;for(const art of E.activeAbilities(h))h.abilityRanks[art.id]=2;
 assert(E.investSpecialization(s,'sword','phoenix',0));
 const b=A.manifestationView(s,'sword');assert.equal(b.jobId,'ash');assert.equal(b.stored[0].compatible,false);assert.equal(b.stored[0].rank,5);assert.equal(b.combatEffectsEnabled,false);
 assert.deepEqual(p.manifests.sword,['crystals_guidance']);assert.deepEqual(p.manifests.ash,['aetherflow']);assert.equal(A.manifestationView(s,'mage').stored.length,0);
});
test('mastery requires six rank-V Gifts plus Ascendant per Aspect; no cosmetic writes',()=>{
 const s=maxCandidate(),h=s.heroes[0];assert.equal(A.mastery(s,h.id).crystalIncarnate,true);const before=JSON.stringify(s);
 A.mastery(s,h.id);assert.equal(JSON.stringify(s),before);s.ascension.heroes.sword.awakened.final_judgment=4;
 assert.deepEqual(A.mastery(s,h.id).aspects,{might:false,life:true,aegis:true,aether:true});assert.equal(A.mastery(s,h.id).crystalIncarnate,false);
});
test('candidate validators reject unknown versions, malformed IDs/ranks and owned-pattern violations',()=>{
 const s=maxCandidate();valid(s);
 edit(s,x=>x.ascension.version=9,'unsupported_version');edit(s,x=>x.ascension.extra=true,'unknown_field');
 edit(s,x=>x.ascension.knownPatterns=['fake'],'unknown_or_duplicate_pattern');edit(s,x=>x.ascension.knownPatterns=['crystals_guidance','crystals_guidance'],'unknown_or_duplicate_pattern');
 edit(s,x=>x.ascension.knownPatterns=[], 'unowned_or_ineligible');edit(s,x=>x.ascension.heroes.sword.awakened.crystals_guidance=6,'invalid_gift_or_rank');
 edit(s,x=>x.ascension.heroes.sword.awakened.crystals_guidance='1','invalid_gift_or_rank');
 edit(s,x=>x.ascension.heroes.sword.awakened.crystals_guidance=0,'invalid_gift_or_rank');
 edit(s,x=>x.ascension.heroes.other={awakened:{},manifests:{}},'unknown_field');
 edit(s,x=>delete x.ascension.heroes.healer,'missing_field');
 edit(s,x=>x.ascension.heroes.sword.awakened=JSON.parse('{"__proto__":5}'),'invalid_gift_or_rank');
 edit(s,x=>x.ascension.knownPatterns='crystals_guidance','invalid_pattern_set');
 const t=candidate();t.ascension.knownPatterns=['final_judgment'];bad(t,'deed_required');
});
test('pending/converted contract, strict archive and safe money without active conversion',()=>{
 const s=candidate();s.ascension.status='pending';s.ascension.archive=null;s.ascension.conversionMarker=0;s.phase='fight';for(const k of Object.keys(s.bless))s.bless[k]=10;valid(s);
 assert.equal(A.mastery(s,'sword').crystalIncarnate,false);
 edit(s,x=>x.phase='travel','invalid_pending_state');edit(s,x=>x.ascension.conversionMarker=1,'invalid_pending_state');
 edit(s,x=>x.ascension.knownPatterns.push('crystals_guidance'),'invalid_pending_state');
 edit(s,x=>x.bless.might=41,'invalid_legacy_rank');edit(s,x=>x.bless.life='10','invalid_legacy_rank');
 const t=candidate();edit(t,x=>x.bless.might=1,'invalid_converted_marker_or_runtime_bless');
 edit(t,x=>x.ascension.archive.ranks.life=-1,'invalid_legacy_rank');edit(t,x=>x.ascension.archive.referenceCredit=17513,'invalid_credit_or_stage');edit(t,x=>x.ascension.archive.castleStage=6,'invalid_credit_or_stage');
 for(const n of [-1,NaN,Infinity,0.5,Number.MAX_SAFE_INTEGER+1])edit(t,x=>x.gold=n,'unsafe_currency');
 edit(t,x=>x.crystals='100','unsafe_currency');t.gold=Number.MAX_SAFE_INTEGER;valid(t);
});
test('encounter snapshot, bound counters, barrier ownership, round and delayed recovery validation',()=>{
 const s=maxCandidate();s.phase='fight';
 const ids=['unrelenting_radiance','divine_intervention','undying_light','harmonic_casting','crystal_convergence'];
 s.ascension.heroes.sword.manifests.sword=ids;
 s.ascension.encounter={version:1,round:8,heroes:Object.fromEntries(s.heroes.map(h=>[h.id,{jobId:h.id,snapshot:{},state:{},barrier:null,delayedRecovery:null}]))};
 const u=s.ascension.encounter.heroes.sword;
 u.snapshot=Object.fromEntries(ids.map(id=>[id,5]));u.state={unrelenting_radiance:{stacks:4,progress:2},divine_intervention:{used:true},undying_light:{used:true},harmonic_casting:{remainder:99},crystal_convergence:{charges:5,lastChargeRound:8}};
 u.barrier={source:'divine_intervention',ownerId:'sword',amount:8,capacity:12,expiresRound:10};u.delayedRecovery={remainingRounds:3,remainingHp:10};valid(s);
 const at=x=>x.ascension.encounter.heroes.sword;
 edit(s,x=>at(x).snapshot.harmonic_casting=4,'invalid_snapshot_rank');edit(s,x=>at(x).state.unrelenting_radiance.stacks=5,'out_of_bounds');
 edit(s,x=>at(x).state.harmonic_casting.remainder=100,'out_of_bounds');edit(s,x=>at(x).state.crystal_convergence.charges=6,'out_of_bounds');
 edit(s,x=>at(x).state.crystal_convergence.lastChargeRound=9,'out_of_bounds');edit(s,x=>at(x).barrier.ownerId='mage','invalid_barrier');
 edit(s,x=>at(x).barrier.amount=13,'invalid_barrier');edit(s,x=>at(x).barrier.expiresRound=11,'invalid_barrier');
 edit(s,x=>at(x).delayedRecovery.remainingRounds=6,'invalid_delayed_recovery');edit(s,x=>at(x).state.undying_light.used=false,'invalid_delayed_recovery');
 edit(s,x=>x.ascension.encounter.version=2,'unsupported_version');edit(s,x=>x.phase='travel','encounter_requires_converted_fight');
 // A native switch can leave old snapshot job ID intact; only C applies it.
 s.heroes[0].jobId='mage';valid(s);
});
test('pure read-only fixture calls and malformed JSON fail closed',()=>{
 const s=maxCandidate(),before=JSON.stringify(s);A.deriveDeeds(s);A.deriveHero(s,s.heroes[0]);A.giftEligibility(s,'sword','final_judgment');A.mastery(s,'sword');valid(s);assert.equal(JSON.stringify(s),before);
 for(const x of [null,[],{},1,'save',{version:2},{version:1,heroes:null},{version:2,ascension:{heroes:null}},{version:2,ascension:null}])assert.equal(A.validateSave(x).ok,false);
});
test('browser UMD registration is inert and the module is loaded exactly once after the engine',()=>{
 const html=fs.readFileSync('./dist/index.html','utf8');assert.equal((html.match(/src="ascension.js"/g)||[]).length,1);assert(html.indexOf('src="engine.js"')<html.indexOf('src="ascension.js"'));assert(html.indexOf('src="ascension.js"')<html.indexOf('src="saves.js"'));
 const context=vm.createContext({EmberEngine:E});vm.runInContext(fs.readFileSync('./dist/ascension.js','utf8'),context);assert.equal(context.CrystalAscension.CATALOG.length,24);
 assert.equal(context.CrystalAscension.VERSION,1);
});
// Native baseline byte identity for every existing dist file except the script-tag addition,
// plus an independent baseline requiring isolated native modules and saves.
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'trn013a-'));
try{
 const tracked=cp.execFileSync('git',['ls-tree','-r','--name-only',base,'dist'],{encoding:'utf8'}).trim().split('\n');
 test('every preexisting dist asset is byte-identical except one inert HTML script tag',()=>{
  for(const file of tracked){
   const expected=cp.execFileSync('git',['show',base+':'+file],{maxBuffer:64*1024*1024}),actual=fs.readFileSync(file);
   if(file==='dist/index.html')assert.equal(actual.toString(),expected.toString().replace('<script src="engine.js"></script>','<script src="engine.js"></script><script src="ascension.js"></script>'));
   else assert(expected.equals(actual),file);
   if(file.endsWith('.js')){const dest=path.join(tmp,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,expected);}
  }
 });
 const B=require(path.join(tmp,'dist/engine.js')),BS=require(path.join(tmp,'dist/saves.js'));
 function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
 function seedInitial(seed){const r=Math.random;Math.random=rng(seed);try{return E.initial()}finally{Math.random=r}}
 function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
 test('native matched 8h simulations at legacy ranks 0/10/40, including Rest and 3-slot persistence',()=>{
  for(const [i,rank] of [0,10,40].entries()){
   const start=seedInitial(i+17);for(const k of Object.keys(start.bless))start.bless[k]=rank;
   if(i===1){start.gold=100000;start.heroes[0].trainingRanks={power:5,vitality:5,guard:5,focus:4};}
   const control=clone(start),current=clone(start);const r1=rng(i+10),r2=rng(i+10);
   B.simulate(control,28800,r1);E.simulate(current,28800,r2);assert.deepEqual(current,control);assert.equal(A.validateSave(current).ok,true);assert(!Object.hasOwn(current,'ascension'));
   const a=storage(),b=storage();assert.equal(S.write(a,i+1,current,2000000),true);assert.equal(BS.write(b,i+1,control,2000000),true);
   assert.deepEqual(S.read(a,i+1),BS.read(b,i+1));for(const j of [1,2,3].filter(x=>x!==i+1))assert.equal(S.inspect(a,j).status,'empty');
   const cs=clone(control),ds=clone(current);B.setExpeditionRest(cs,true);E.setExpeditionRest(ds,true);B.simulate(cs,17,rng(99));E.simulate(ds,17,rng(99));assert.deepEqual(ds,cs);
  }
 });
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
console.log('TRN-013A targeted groups passed: '+groups.length);
if(process.env.TRN_QA_JSON)fs.writeFileSync(process.env.TRN_QA_JSON,JSON.stringify({baseline:base,groups,passed:groups.length,failed:0,activation:false,conversion:false},null,2)+'\n');
