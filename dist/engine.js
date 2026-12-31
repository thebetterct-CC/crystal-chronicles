(function(root){
'use strict';
const ascension=()=>typeof module!=='undefined'?require('./ascension.js'):root.CrystalAscension;
const Smith=typeof module!=='undefined'?require('./smith.js'):root.RoyalSmith;
const Paths=typeof module!=='undefined'?require('./paths.js'):root.JobPaths;
const TradeSim=typeof module!=='undefined'?require('./trades.js'):root.Trades;
const DominionSim=typeof module!=='undefined'?require('./dominion.js'):root.Dominion;
const Atlas=typeof module!=='undefined'?require('./atlas.js'):root.CrystalAtlas;
const JobKits=typeof module!=='undefined'?require('./jobs.js'):root.CrystalJobs;
const HEROES=[
 {id:'sword',name:'Kael',job:'Vanguard',hp:110,atk:15,def:7,color:'#d9a366',ability:'Guard Break',skills:[['Might','+3 attack per rank','atk',3],['Iron Resolve','+12 maximum HP','hp',12],['Bulwark','+2 defense','def',2]]},
 {id:'mage',name:'Lyra',job:'Arcanist',hp:70,atk:22,def:2,color:'#b99cea',ability:'Starfire',skills:[['Astral Force','+4 attack per rank','atk',4],['Ward','+10 maximum HP','hp',10],['Arcane Aegis','+2 defense','def',2]]},
 {id:'ranger',name:'Finn',job:'Wayfarer',hp:86,atk:19,def:3,color:'#86c9a5',ability:'Twin Shot',skills:[['Precision','+3 attack per rank','atk',3],['Survival','+10 maximum HP','hp',10],['Leather Guard','+2 defense','def',2]]},
 {id:'healer',name:'Mira',job:'Luminary',hp:80,atk:9,def:4,color:'#f1dc9e',ability:'Dawnlight',skills:[['Radiance','+3 attack & healing power','atk',3],['Vitality','+12 maximum HP','hp',12],['Sanctuary','+2 defense','def',2]]}
];
// The order within a class is its automatic-cast priority. One action per round.
const ABILITIES={
 sword:[
  {id:'iron_aegis',name:'Iron Aegis',icon:'⛨',type:'Protection',cooldown:6,description:'Guard yourself (35% less damage) for 4 rounds and ward nearby living allies (30% less damage) for 3 rounds.',trigger:'When your guard is nearly expired, a foe is nearby, and you are below 45% HP or two nearby allies are below 65% HP.'},
  {id:'guard_break',name:'Guard Break',icon:'⚔',type:'Tank / damage',cooldown:3,description:'Deal 160% attack damage, taunt nearby foes and guard yourself (35% less damage) for 3 rounds.',trigger:'When a foe is in melee range.'},
  {id:'crescent_slash',name:'Crescent Slash',icon:'☾',type:'Area damage',cooldown:4,description:'Strike every foe within 20 units for 115% attack damage.',trigger:'When at least two enemies are within 20 units.'}
 ],
 mage:[
  {id:'starfire',name:'Starfire',icon:'✶',type:'Area damage',cooldown:3,description:'Deal 155% attack damage to a target and 70% to enemies clustered within 28 units of it.',trigger:'When an enemy is within casting range; prefers clustered targets.'},
  {id:'frostbind',name:'Frostbind',icon:'❄',type:'Debuff',cooldown:5,description:'Deal 95% attack damage and chill the foe for 3 rounds: 25% less attack power and 40% slower movement.',trigger:'When a boss, elite, or durable foe is in range and not already chilled.'},
  {id:'rift_bolt',name:'Rift Bolt',icon:'✦',type:'Single-target damage',cooldown:4,description:'Focus arcane power into a bolt dealing 180% attack damage.',trigger:'When a foe is in casting range.'}
 ],
 ranger:[
  {id:'twin_shot',name:'Twin Shot',icon:'➶',type:'Single-target damage',cooldown:3,description:'Fire two shots for 98% and 85% attack damage; the second can switch to another foe if the first falls.',trigger:'When an enemy is in bow range; prioritizes the weakest foe.'},
  {id:'hunters_mark',name:"Hunter’s Mark",icon:'◎',type:'Debuff',cooldown:5,description:'Deal 110% attack damage, then mark the target for 4 rounds. Marked enemies take 20% more damage from the entire party.',trigger:'When a boss, elite, or durable foe is in range and not already marked.'},
  {id:'volley',name:'Volley',icon:'⋇',type:'Area damage',cooldown:4,description:'Hit all enemies within bow range for 85% attack damage each.',trigger:'When at least two foes are within bow range.'}
 ],
 healer:[
  {id:'sanctuary',name:'Sanctuary',icon:'✚',type:'Group healing',cooldown:5,description:'Heal nearby living allies for 105% attack power + 6 HP each.',trigger:'When at least two living allies within healing range are below 80% HP.'},
  {id:'dawnlight',name:'Dawnlight',icon:'✦',type:'Single-target healing',cooldown:2,description:'Heal the most injured living ally for 180% attack power + 10 HP.',trigger:'When an ally is below 76% HP. Move into healing range if necessary.'},
  {id:'radiant_ward',name:'Radiant Ward',icon:'◇',type:'Protection',cooldown:4,description:'Ward a wounded living ally for 3 rounds, reducing damage taken by 30%.',trigger:'When a living ally below 90% HP has no active ward. Move into range if necessary.'}
 ]
};
const MANA={sword:36,mage:60,ranger:44,healer:68};
const MP_COST={iron_aegis:14,guard_break:10,crescent_slash:14,starfire:18,frostbind:13,rift_bolt:16,twin_shot:11,hunters_mark:10,volley:15,sanctuary:22,dawnlight:15,radiant_ward:12};
for(const a of Object.values(ABILITIES).flat())a.mp=MP_COST[a.id];
function maxMP(h){return MANA[h.classId||h.id]+Math.min(20,Math.floor((h.level-1)/2))+gearBonus(h,'mp')+trainingRank(h,'focus')*trainingValue(h,'focus')}
function restoreOrdinaryMP(h,amount){if(!usesMana(h))return;h.mp=Math.min(maxMP(h),Math.max(0,(Number.isFinite(h.mp)?h.mp:maxMP(h))+amount))}
function restoreMP(h,amount){restoreOrdinaryMP(h,amount)}
const SIGNATURE={sword:'guard_break',mage:'starfire',ranger:'twin_shot',healer:'dawnlight'};
function activeAbilities(h){return JOB_ABILITIES[h.jobId||h.classId||h.id]||ABILITIES[h.classId||h.id]||[]}
function abilityUnlocked(h,id){return activeAbilities(h).some(a=>a.id===id)&&!!h.abilityRanks?.[id]}
function abilityEnabled(h,id){return abilityUnlocked(h,id)&&h.abilityAuto?.[id]!==false}
function abilityMap(h,defaultValue){return Object.fromEntries(activeAbilities(h).map(a=>[a.id,defaultValue]))}
function abilityRoundCooldown(h,id){const a=activeAbilities(h).find(a=>a.id===id);return a?Math.max(1,a.cooldown-(h.abilityRanks?.[id]>=2?1:0)+(pyrBranch(h)==='phoenix'&&id!=='phoenix_lance'?PYR_RULES.generatorCooldownExtra:0)):0}
function setAbilityAuto(s,heroId,id,enabled){const h=s.heroes.find(h=>h.id===heroId);if(!h||typeof enabled!=='boolean'||!abilityUnlocked(h,id))return false;if(!h.abilityAuto)h.abilityAuto=abilityMap(h,true);h.abilityAuto[id]=enabled;if(!enabled&&arcBranch(h)==='chronomancer'&&id==='frostbind'){const v=s.combat?.party?.find(a=>a.id===h.id)?.arcanist;if(v){v.discount=0;v.discountUntil=-1}}if(!enabled&&arcBranch(h)==='spellweaver'){const v=s.combat?.party?.find(a=>a.id===h.id)?.arcanist;if(v){delete v.threads[id];if(v.lastArt===id){v.lastArt=null;v.lastRound=-99}v.wait=0}}return true}
const TREE_BRANCHES={sword:[1,2,0],mage:[0,2,1],ranger:[0,2,1],healer:[1,0,2]};
function skillBranches(h){return activeAbilities(h).map((ability,i)=>({ability,passive:TREE_BRANCHES[h.classId||h.id][i]}))}
const JOB_FIELDS=['points','skills','abilityRanks','abilityAuto','abilityUses','jobWins','jobHalf'];
// Rank thresholds remain in legacy credit units. Rank <32 earns half a credit per victory; advanced ranks earn route-weighted boss credits.
const PROGRESSION_RULES=Object.freeze({earlyBattleHalf:1,creditHalves:2,frontierBoss:3,harvestBoss:2,recoveryBoss:1,firstClearGoldBase:30,firstClearGoldPerLevel:12});
// Keep the v0.28 completion marker for save compatibility.
const MAX_JOB_RANK=99;
function rankCost(rank){
 const n=rank-32;
 return n<=0?(rank-1)*6:186+2*n+Math.round(538*(n/67)**2)
}
const READY=rankCost(99),MAX_JOB_WINS=READY+1;
function jobRank(h){
 const value=h.jobWins||0;
 if(value>=MAX_JOB_WINS)return 99;
 if(value<186)return 1+Math.floor(value/6);
 let lo=32,hi=99;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(rankCost(mid)<=value)lo=mid;else hi=mid}
 return lo
}
function jobProgress(h){
 const r=jobRank(h),start=rankCost(r),goal=r===99?1:rankCost(r+1)-start;
 return {done:(h.jobWins||0)-start+(r<32?(h.jobHalf||0)/2:0),goal,unit:r<32?'battle credit':'mastery credit'}
}
function migrateRank(record){
 const old=Math.min(588,record.jobWins||0),rank=1+Math.floor(old/6);
 if(rank===99)record.jobWins=MAX_JOB_WINS;
 else if(rank>=32)record.jobWins=rankCost(rank)+Math.floor(old%6*(rankCost(rank+1)-rankCost(rank))/6)
}
function knightUnlocked(h){return mastered(h).length===JOBS.length}
const legacies={
 sword:'def',mage:'atk',ranger:'atk',healer:'hp',grove:'hp',moon:'atk',grave:'def',
 ash:'atk',star:'hp',shade:'atk',marsh:'hp',sand:'def',ice:'def',tide:'hp',
 spore:'hp',prism:'def',void:'atk'
};
function reward(j){
 const stat=legacies[j.id],pct=stat==='def'?6:4;
 return {stat,pct,label:'+'+pct+'% '+stat.toUpperCase()}
}
function mastered(h){
 const active=jobOf(h);
 return JOBS.filter(j=>(j===active?h.jobWins:h.jobBook?.[j.id]?.jobWins)>=MAX_JOB_WINS)
}
function masteryBonus(h){
 const total={hp:0,atk:0,def:0};
 if(!h.jobBook&&!(h.jobWins>=MAX_JOB_WINS))return total;
 for(const j of mastered(h)){const {stat,pct}=reward(j);total[stat]+=pct}
 return total
}
function knownArts(h){return activeAbilities(h).filter(a=>h.abilityRanks[a.id]).length}
function requiredRank(h,id){return abilityUnlocked(h,id)?4:[1,12,32][knownArts(h)]}
function abilityCost(h,id){return !abilityUnlocked(h,id)?[1,3,5][knownArts(h)]:h.abilityRanks[id]===1?2:0}
function canBuyAbility(h,id){const cost=abilityCost(h,id);return !h.vanguardReset&&!h.arcanistReset&&!h.wayfarerReset&&!h.healerReset&&!h.moonReset&&!h.graveReset&&!h.groveReset&&!h.pyromancerReset&&activeAbilities(h).some(a=>a.id===id)&&cost>0&&h.points>=cost&&jobRank(h)>=requiredRank(h,id)}
const VANGUARD={
 bastion:{name:'Bastion',art:'iron_aegis',nodes:[
 ["Guardian's Oath","Intercept an ally within 26 units while guarding, above 20% self HP (18 Resolve). Prioritize Iron Aegis (9 MP) and Guard Break (6 MP); Aegis wards allies 2 extra rounds."],
 ["Castle Rations","Iron Aegis restores 2% maximum HP per rank."],
 ["Oathkeeper","Ward an ally after interception for 1 round per rank."],
 ["Fortified Formation","Reduce intercepted damage by 5% per rank while guarding. Nearby allies take 4% less damage per rank, or 10% less when warded; add 2 percentage points per rank below 35% HP (strongest Bastion only)."],
 ["Unbroken Vigil","Increase the 65% interception threshold by 5 percentage points per rank."],
 ["Last Rampart","Free otherwise lethal interception above 30% HP; cooldown 24/20/16 rounds."],
 ["The Unbreakable Wall","Aegis: 45 Resolve required, spend 30; for 4 rounds intercept for 10 Resolve and reduce intercepted damage by 20%."]]},
 commander:{name:'Commander',art:'guard_break',nodes:[
 ["Commanding Presence","Guard Break costs 7 MP. Spend 15 Resolve to grant the two highest-ATK allies 12% direct damage for 5 rounds."],
 ["Crushing Rim","Expose the primary target for 2/3/4 rounds."],
 ["Battle Cry","Battle Rally gains 4 percentage points per rank (combined with Inspire capped at 30%)."],
 ["Tactical Supremacy","Own taunted foes deal 4% less damage per rank to other heroes."],
 ["Kingslayer","Battle Rally adds 2 percentage points per rank against Exposed foes."],
 ["Unyielding Leadership","Restore 1/1/2 MP per rally recipient, with a shared 4-round cooldown."],
 ["Supreme Commander","Grand Order: spend 40 Resolve; rally all other allies for 6 rounds, +4 percentage points, Expose nearby foes for 3 rounds. 30% combined damage cap."]]},
 retaliator:{name:'Retaliator',art:'crescent_slash',nodes:[
 ["Vengeful Spirit","Crescent costs 11 MP and grants Guard; base damage 115% ATK against one foe, 41% against each of multiple foes. Surviving guarded primary hits counter for 15 Resolve (13% ATK + 6% capped DEF)."],
 ["Steel Tide","Crescent adds 5% capped DEF per rank."],
 ["Ring of Iron","Crescent grants Guard for 2/3/4 rounds."],
 ["Reprisal","Counter adds 1.5% ATK and 2% capped DEF per rank."],
 ["Sweeping Standard","Crescent taunts for 1 round per rank; +3% damage per rank against own previously taunted foes."],
 ["Relentless Assault","Single-target Crescent gains 22% ATK per rank."],
 ["Eye of the Storm","Crescent: 45 Resolve required, spend 30; for 4 rounds counter twice per round for 10 Resolve, splash 20% to two nearby foes."]]}
};
const VG_RULES=Object.freeze({resolveMax:100,gainCap:20,hitGain:5,guardedGain:8,interceptGain:12,tauntGain:4,tauntLock:6,capstoneCooldown:12,capstoneDuration:4,wallStormThreshold:45,wallStormCost:30,grandOrderCost:40,ordinaryInterceptCost:18,wallInterceptCost:10,ordinaryRallyCost:15,counterCost:15,stormCounterCost:10,interceptRadius:26,rallyInspireCap:.30});
const VG_GATES=[2,8,14,22,42,60,75],VG_MAX=[1,3,3,3,3,3,1],VG_COST=[1,1,1,1,2,2,5];
const vgSelection=h=>h.specializations?.sword;
const vgBranch=h=>jobOf(h).id==='sword'?vgSelection(h)?.branch:null;
const vgRanks=h=>vgSelection(h)?.ranks||[0,0,0,0,0,0,0];
const vgCost=r=>r.reduce((n,x,i)=>n+x*VG_COST[i],0);
const ARCANIST={
 astralist:{name:'Astralist',art:'starfire',nodes:[
 ['Astral Attunement','Clustered Starfire: 40 Resonance required, spend 30; +10 percentage points to up to four splash targets; second and third splash hits deal 55% of modified damage, fourth and later 30%.'],
 ['Stellar Convergence','Starfire splash radius +2/4/6.'],
 ['Astral Echo','Empowered kills echo once to up to two survivors within 10 units for 20/35/50% ATK.'],
 ['Cosmic Cascade','Empowered splash +2/4/6 percentage points before falloff.'],
 ['Orbital Convergence','Frostbind or Rift Bolt hitting a cluster grants +3/6/9 Resonance.'],
 ['Celestial Ruin','Empowered Starfire restores 1/2/3 MP once.'],
 ['Supernova','60 Resonance required, spend 45; +25 splash and +20 primary percentage points; cooldown 12.']]},
 chronomancer:{name:'Chronomancer',art:'frostbind',nodes:[
 ['Temporal Attunement','Frostbind: 35 Resonance required, spend 25 to delay the next normal attack one round; target resistance 8/12 rounds.'],
 ['Time Dilation','Next two normal attacks within six rounds deal 5/10/15% less HP damage after a delay.'],
 ['Fractured Moment','The next allied paid art hit within three rounds deals 6/12/18% more damage.'],
 ['Temporal Distortion','Hit your recently delayed enemy with Starfire or Rift Bolt: next Frostbind costs 1/2/3 less MP.'],
 ['Borrowed Time','Reduce an ally’s longest enabled art cooldown by one; recipient lock 12/10/8 rounds.'],
 ['Accelerated Thought','Actual primary delay restores 1/2/3 MP.'],
 ['Time Collapse','60 Resonance required, spend 45; delay up to two nearby nonboss foes, primary first attack mitigation +10pp and cooldown aid to up to three allies; cooldown 12.']]},
 spellweaver:{name:'Spellweaver',art:'rift_bolt',nodes:[
 ['Arcane Attunement','Rift Bolt: 35 Resonance required, spend 25; +45 percentage points. Starfire and Frostbind create distinct threads.'],
 ['Spell Cycling','Alternate successful arts within 12 rounds for +2/4/6 Resonance.'],
 ['Ley Channeling','Starfire/Frostbind creating a missing thread costs 2/4/6 less MP.'],
 ['Arcane Sequence','Consume threads: +40/80/120pp each, plus +10/25/40pp for both.'],
 ['Runic Precision','Empowered Rift Bolt pierces +5/10/15 percentage points of DEF and gains +42/84/126 percentage points of ATK.'],
 ['Arcane Overflow','Next basic within six rounds restores 1/2/3 MP per consumed thread.'],
 ['Perfect Weave','60 Resonance required, spend 50 with at least one thread; +110pp instead of +45pp; cooldown 12.']]}
};
const ARC_RULES=Object.freeze({resonanceStart:20,resonanceMax:100,gainCap:30,artGain:16,splashGain:4,splashGainCap:8,capCooldown:12,capThreshold:60,astralThreshold:40,astralCost:30,temporalThreshold:35,temporalCost:25,weaveThreshold:35,weaveCost:25,astralCapCost:45,temporalCapCost:45,weaveCapCost:50,starfireGearMPMax:6,threadDuration:12,delayDuration:4,normalResistance:8,bossResistance:12,astralEmpoweredSplashPP:10,astralCascadePPPerRank:2,astralCapSplashPP:25,astralSplashFalloff:0.55,astralFarSplashFalloff:0.30,astralMidSplashTargets:3,astralFullSplashTargets:1,weaveEmpoweredPP:45,weaveCapPP:110,weaveThreadPPPerRank:40,weavePrecisionPPPerRank:42});
const arcSelection=h=>h.specializations?.mage;
const arcBranch=h=>jobOf(h).id==='mage'?arcSelection(h)?.branch:null;
const arcRanks=h=>arcSelection(h)?.ranks||[0,0,0,0,0,0,0];
function arcState(a){return a.arcanist??={resonance:20,gainRound:-1,gained:0,capReady:0,threads:{},lastArt:null,lastRound:-99,discount:0,discountUntil:-1,overflow:0,overflowUntil:-1,wait:0,priorThreads:[]}}
function arcThreads(a,t){return ['starfire','frostbind'].filter(id=>a?.arcanist?.threads?.[id]>=t)}
function arcMPCost(h,id,a,t){const base=MP_COST[id]??0,r=arcRanks(h),b=arcBranch(h),v=a?.arcanist;
 if(b==='spellweaver'&&['starfire','frostbind'].includes(id)&&!arcThreads(a,t).includes(id))return base-2*r[2];
 if(b==='chronomancer'&&id==='frostbind'&&v?.discountUntil>=t)return base-v.discount;
 return base;
}
function migrateArcanist(s){
 if(s.arcanistVersion!==1){for(const h of s.heroes){
  const keys=ABILITIES.mage.map(a=>a.id).filter(id=>Object.hasOwn(h.artPaths||{},id));
  if(!keys.length)continue;
  const record=jobOf(h).id==='mage'?h:h.jobBook?.mage;
  const good=record&&Number.isSafeInteger(record.points)&&record.points>=0&&keys.every(id=>{const p=h.artPaths[id];return Array.isArray(p)&&p.length===3&&p.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=[3,3,1][i]&&(!n||jobRank(record)>=[2,14,42][i]&&(!i||p[i-1]>=2)))&&record.abilityRanks?.[id]>0});
  const refund=good?keys.reduce((sum,id)=>sum+h.artPaths[id].reduce((n,r,i)=>n+r*[1,2,4][i],0),0):0;
  if(!good||!Number.isSafeInteger(record.points+refund)){h.arcanistMigrationWarning=true;log(s,def(h).name+': Arcanist legacy investment preserved; review job record.','bad');continue}
  record.points+=refund;for(const id of keys)delete h.artPaths[id];if(refund)log(s,def(h).name+': '+refund+' Arcanist legacy SP refunded. Choose a specialization when ready.','rare');
 }s.arcanistVersion=1}
 if(s.phase!=='fight')for(const h of s.heroes)if(h.arcanistReset&&jobOf(h).id==='mage'){const x=h.arcanistReset.exchange;delete h.arcanistReset;if(!applySpecializationReset(s,h,x))log(s,'Queued Arcanist reset could not be completed.','bad')}
}
function validArcanist(h){
 const q=arcSelection(h);if(h.arcanistReset!==undefined&&(!q||!h.arcanistReset||typeof h.arcanistReset!=='object'||(h.arcanistReset.exchange!==null&&!validExchange(h,h.arcanistReset.exchange))))return false;
 if(q===undefined)return true;
 const rec=jobOf(h).id==='mage'?h:h.jobBook?.mage;
 return !!(q&&Object.hasOwn(ARCANIST,q.branch)&&rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&rec.abilityRanks?.[ARCANIST[q.branch].art]>0&&Array.isArray(q.ranks)&&q.ranks.length===7&&q.ranks[0]===1&&q.ranks.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=VG_MAX[i]&&(!n||jobRank(rec)>=VG_GATES[i]&&(!i||q.ranks[i-1]>0))));
}

const WAYFARER={
 deadeye:{name:'Deadeye',art:'twin_shot',nodes:[
 ['Precision','45 Focus required, spend 40; same-target second Twin Shot arrow gains 100pp ATK.'],
 ['Steady Aim','Successful basic on previous primary grants +1/2/3 Focus.'],
 ['Measured Draw','Empowered same-target second hit refunds 1/2/3 MP.'],
 ['True Draw','Empowered second arrow gains another 20/40/60pp ATK.'],
 ["Hunter’s Rhythm",'Mark or Volley hitting previous primary grants 3/6/9 Focus.'],
 ['Armor Reader','Empowered second arrow pierces another 10/20/30pp DEF, total cap 75%.'],
 ['Perfect Shot','Empowered second arrow adds 65pp ATK; 12-round cooldown.']]},
 pathfinder:{name:'Pathfinder',art:'hunters_mark',nodes:[
 ['Surveyor','45 Focus required, spend 40; Empowered Mark gains 95pp ATK; Scout for three rounds: allied original hits gain +8pp Mark vulnerability. Shared four-round target lock.'],
 ['Coordinated Fire','First allied hit on own Scout each round grants 1/2/3 Focus.'],
 ['Field Rations','First allied hit on a new Scout refunds 1/2/3 MP.'],
 ['Expose Weakness','Scout adds 2/4/6 more percentage points; empowered Mark +15/30/45pp ATK. Not Expose.'],
 ['Pinning Volley','At 65 Focus spend 20 to root one surviving nonboss for 1/2/3 rounds.'],
 ['Exploit Orders','At 55 Focus spend 10 once/round on a qualifying ally paid hit for +2/4/6pp.'],
 ['Perfect Survey','Scout +6pp; mark up to two other reachable nearby foes for three rounds; cooldown 12.']]},
 windrunner:{name:'Windrunner',art:'volley',nodes:[
 ['Gale Shot','45 Focus required, spend 40; up to three original Volley hits gain 25pp ATK. Volley falloff: first two full, third/fourth 50%, fifth onward 25%.'],
 ['Crosswind','Twin Shot or Volley hitting two distinct foes grants 2/4/6 Focus.'],
 ["Wind’s Grace",'Empowered Volley hitting two foes refunds 1/2/3 MP.'],
 ['Sharpened Flight','Empowered hits gain another 10/20/30pp ATK.'],
 ['Tailwind','An empowered kill with a survivor spends 25/20/15 surplus Focus to reduce Volley cooldown by one (minimum two).'],
 ['Gale Relay','An empowered kill strikes one surviving original target for 20/40/60% ATK; no further triggers.'],
 ['Arrow Tempest','First three empowered hits +20pp; fourth/fifth +30pp; cooldown 12.']]}
};
const WF_RULES=Object.freeze({focusStart:25,focusMax:100,gainCap:25,basicGain:8,markGain:3,threshold:45,cost:40,capCooldown:12,scoutDuration:3,scoutLock:4,volleyGearMPMax:6,deadeyeEmpoweredPP:100,deadeyeTrueDrawPPPerRank:20,pathfinderEmpoweredPP:95,pathfinderMarkPPPerRank:15,windrunnerMidFalloff:.50,windrunnerFarFalloff:.25});
const wfSelection=h=>h.specializations?.ranger;
const wfBranch=h=>jobOf(h).id==='ranger'?wfSelection(h)?.branch:null;
const wfRanks=h=>wfSelection(h)?.ranks||[0,0,0,0,0,0,0];
function wfState(a){return a.wayfarer??={focus:25,gainRound:-1,gained:0,capReady:0,previous:null,coordinatedRound:-1,exploitRound:-1}}
function migrateWayfarer(s){
 if(s.wayfarerVersion!==1){for(const h of s.heroes){
  const keys=ABILITIES.ranger.map(a=>a.id).filter(id=>Object.hasOwn(h.artPaths||{},id));if(!keys.length)continue;
  const rec=jobOf(h).id==='ranger'?h:h.jobBook?.ranger;
  const good=rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&keys.every(id=>{const p=h.artPaths[id];return Array.isArray(p)&&p.length===3&&p.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=[3,3,1][i]&&(!n||jobRank(rec)>=[2,14,42][i]&&(!i||p[i-1]>=2)))&&rec.abilityRanks?.[id]>0});
  const refund=good?keys.reduce((sum,id)=>sum+h.artPaths[id].reduce((n,x,i)=>n+x*[1,2,4][i],0),0):0;
  if(!good||!Number.isSafeInteger(rec.points+refund)){h.wayfarerMigrationWarning=true;log(s,def(h).name+': Wayfarer legacy SP preserved; review job record.','bad');continue}
  rec.points+=refund;for(const id of keys)delete h.artPaths[id];if(refund)log(s,def(h).name+': '+refund+' Wayfarer legacy SP refunded.','rare');
 }s.wayfarerVersion=1}
 if(s.phase!=='fight')for(const h of s.heroes)if(h.wayfarerReset&&jobOf(h).id==='ranger'){const x=h.wayfarerReset.exchange;delete h.wayfarerReset;if(!applySpecializationReset(s,h,x))log(s,'Queued Wayfarer reset could not be completed.','bad')}
}
function validWayfarer(h){const q=wfSelection(h);if(h.wayfarerReset!==undefined&&(!q||!h.wayfarerReset||typeof h.wayfarerReset!=='object'||(h.wayfarerReset.exchange!==null&&!validExchange(h,h.wayfarerReset.exchange))))return false;
 if(q===undefined)return true;const rec=jobOf(h).id==='ranger'?h:h.jobBook?.ranger;
 return !!(q&&Object.hasOwn(WAYFARER,q.branch)&&rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&rec.abilityRanks?.[WAYFARER[q.branch].art]>0&&Array.isArray(q.ranks)&&q.ranks.length===7&&q.ranks[0]===1&&q.ranks.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=VG_MAX[i]&&(!n||jobRank(rec)>=VG_GATES[i]&&(!i||q.ranks[i-1]>0))))}

const LUMINARY={
 seraph:{name:'Seraph',art:'dawnlight',nodes:[
 ['Divine Miracle','Spend 35 Radiance; heal a living ally at or below 35% HP for 20% max HP, capped at 2 ATK + 10. No MP, 6-round cooldown.'],
 ['Merciful Light','Dawnlight heals 8% more per rank below 50% HP.'],
 ['Grace','Dawnlight costs 1 less MP per rank.'],
 ['Saving Grace','Miracle gains 3 percentage points of max HP healing per rank.'],
 ['Communion','Sanctuary heals 6% more per rank.'],
 ['Devotion','Ordinary Miracle costs 2 less Radiance per rank.'],
 ['Ascension','Greater Miracle costs 45 Radiance; primary 40%, other nearby allies 10% max HP, resets Dawnlight. 12-round capstone lock.']]},
 aegis:{name:'Aegis',art:'radiant_ward',nodes:[
 ['Sacred Bulwark','Useful Ward spends 30 Radiance to grant a 12% max HP barrier for 3 rounds.'],
 ['Hallowed Armor','Primary barrier gains 2 percentage points per rank.'],
 ['Consecration','Ward costs 1 less MP per rank.'],
 ['Sheltering Light','Secondary nearby ally receives a 2% max HP barrier per rank.'],
 ['Divine Vigil','Ordinary barrier costs 2 less Radiance per rank.'],
 ['Unbroken Faith','Enemy depletion heals surviving recipient for 2% max HP per rank.'],
 ['Citadel of Light','Spend 60 Radiance; 25% primary, 12% other nearby allies, 4 rounds, 12-round lock.']]},
 inquisitor:{name:'Inquisitor',art:'sanctuary',nodes:[
 ['Sacred Judgment','When all living allies have at least 85% HP, spend 24 Radiance to convert Sanctuary: 100% ATK primary and 45% to up to two other enemies. Direct heals 10% weaker.'],
 ['Zeal','Healthy-party basics grant +2 Radiance per rank.'],
 ['Tempered Flame','Converted Sanctuary costs 2 less MP per rank.'],
 ['Purifying Light','Judgment gains +10pp primary and +5pp secondary damage per rank.'],
 ['Solemn Verdict','Healthy-party basic attacks gain 5% damage per rank.'],
 ['Unwavering Conviction','Judgment costs 2 less Radiance per rank.'],
 ['Day of Reckoning','At 40 Radiance, spend ordinary cost for +50pp primary and +25pp secondary, 12-round capstone lock.']]}
};
const LU_RULES=Object.freeze({radianceStart:25,radianceMax:100,gainCap:25,basicGain:5,dawnlightGain:15,sanctuaryGain:8,wardGain:10,healQualification:.05,miracleCost:35,miracleCooldown:6,greaterCost:45,barrierCost:30,citadelCost:60,judgmentCost:24,reckoningThreshold:40,capCooldown:12,healthyThreshold:.85,primaryAtkCap:2,capstoneAtkCap:3,secondaryAtkCap:1.5});
const luSelection=h=>h.specializations?.healer;
const luBranch=h=>jobOf(h).id==='healer'?luSelection(h)?.branch:null;
const luRanks=h=>luSelection(h)?.ranks||[0,0,0,0,0,0,0];
function luState(a){return a.luminary??={radiance:25,gainRound:-1,gained:0,capReady:0,miracleReady:0}}
function migrateLuminary(s){
 if(s.healerVersion!==1){for(const h of s.heroes){
  const keys=ABILITIES.healer.map(a=>a.id).filter(id=>Object.hasOwn(h.artPaths||{},id));if(!keys.length)continue;
  const rec=jobOf(h).id==='healer'?h:h.jobBook?.healer;
  const good=rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&keys.every(id=>{const p=h.artPaths[id];return Array.isArray(p)&&p.length===3&&p.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=[3,3,1][i]&&(!n||jobRank(rec)>=[2,14,42][i]&&(!i||p[i-1]>=2)))&&rec.abilityRanks?.[id]>0});
  const refund=good?keys.reduce((sum,id)=>sum+h.artPaths[id].reduce((n,x,i)=>n+x*[1,2,4][i],0),0):0;
  if(!good||!Number.isSafeInteger(rec.points+refund)){h.healerMigrationWarning=true;log(s,def(h).name+': Luminary legacy SP preserved; review job record.','bad');continue}
  rec.points+=refund;for(const id of keys)delete h.artPaths[id];if(refund)log(s,def(h).name+': '+refund+' Luminary legacy SP refunded.','rare');
 }s.healerVersion=1}
 if(s.phase!=='fight')for(const h of s.heroes)if(h.healerReset&&jobOf(h).id==='healer'){const x=h.healerReset.exchange;delete h.healerReset;if(!applySpecializationReset(s,h,x))log(s,'Queued Luminary reset could not be completed.','bad')}
}
function validLuminary(h){const q=luSelection(h);if(h.healerReset!==undefined&&(!q||!h.healerReset||typeof h.healerReset!=='object'||(h.healerReset.exchange!==null&&!validExchange(h,h.healerReset.exchange))))return false;
 if(q===undefined)return true;const rec=jobOf(h).id==='healer'?h:h.jobBook?.healer;
 return !!(q&&Object.hasOwn(LUMINARY,q.branch)&&rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&rec.abilityRanks?.[LUMINARY[q.branch].art]>0&&Array.isArray(q.ranks)&&q.ranks.length===7&&q.ranks[0]===1&&q.ranks.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=VG_MAX[i]&&(!n||jobRank(rec)>=VG_GATES[i]&&(!i||q.ranks[i-1]>0))))}

const GROVEKEEPER={
 wildbloom:{name:'Wildbloom',art:'verdant_circle',nodes:[
 ['Seed Bank','Own Regrowth lasts 1 extra round and heals 5% more per rank.'],
 ['Canopy','Own Regrowth heals 5% more per rank while at least two living allies have it. Verdant Circle costs 1 less MP per rank.'],
 ['Ancient Forest','Spend 6 Flourish on Verdant Circle with two nearby allies below 85% HP. Own active Regrowth gains 30% healing and at least five subsequent ticks. 10-round lock.']]},
 lifebinder:{name:'Lifebinder',art:'lifebloom',nodes:[
 ['Orchid Sap','Lifebloom heals 5% more per rank and costs 1 less MP per rank on own Regrowth. Bond one other ally; Lifebloom on the bond grants Regrowth.'],
 ['Fresh Shoots','Lifebloom and Regrowth heal the bonded ally 8% more per rank.'],
 ['Springtide','Lifebloom on the bond below 65% HP spends 6 Flourish: 3% max HP for four subsequent rounds, refund 3 MP. 10-round lock.']]},
 thornwarden:{name:'Thornwarden',art:'briar_covenant',nodes:[
 ['Briar Thorn','Briar Covenant grants 2 rounds of Regrowth and 3 rounds of Living Thorns: retaliate for 20/30/40% ATK against nearby melee attacks.'],
 ['Hedge Wall','Briar Covenant reduces direct damage by 3/6/9% for 4/5/6 rounds.'],
 ['Wild Reprisal','Spend 6 Flourish on Briar Covenant for an ally threatened by melee: double Living Thorns for 4 rounds, root the first eligible attacker each round. 10-round lock.']]}
};
const GR_GATES=[2,14,42],GR_MAX=[3,3,1],GR_COST=[1,2,4];
const GR_RULES=Object.freeze({flourishStart:0,flourishMax:10,flourishPerRound:1,capCost:6,capCooldown:10,regrowthPct:2,masteryPP:.1,regrowthDuration:3,normalRootLock:2,bossRootLock:5,bossRootDuration:1,rootMaxDuration:5,ancientTicks:5,ancientMultiplier:1.3,springTicks:4,springPct:3,springRefund:3,thornCap:3,bondSwitchRounds:6});
const grSelection=h=>h.specializations?.grove;
const grBranch=h=>jobOf(h).id==='grove'?grSelection(h)?.branch:null;
const grRanks=h=>grSelection(h)?.ranks||[0,0,0];
const grCost=r=>r.reduce((n,x,i)=>n+x*GR_COST[i],0);
const grState=a=>a.grovekeeper??={flourish:0,gainRound:-1,capReady:0,bond:null,focus:null,focusRounds:0,thornRound:-1,thornHits:[],rootRound:-1,forestUntil:0};
function grClear(s,h){for(const u of s.combat?.party||[]){if(u.id===h.id)delete u.grovekeeper;if(u.regenBy===h.id){u.regenRounds=0;delete u.regenBy;delete u.regenPct}for(const k of ['livingThorns','hedgeWall','springtide'])if(u[k]?.source===h.id)delete u[k]}}
function migrateGrovekeeper(s){
 if(s.groveVersion!==1){for(const h of s.heroes){
 const keys=JOB_ABILITIES.grove.map(a=>a.id).filter(id=>Object.hasOwn(h.artPaths||{},id));if(!keys.length)continue;
 const rec=jobOf(h).id==='grove'?h:h.jobBook?.grove;
 const good=rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&keys.every(id=>{const p=h.artPaths[id];return Array.isArray(p)&&p.length===3&&p.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=GR_MAX[i]&&(!n||jobRank(rec)>=GR_GATES[i]&&(!i||p[i-1]>=2)))&&rec.abilityRanks?.[id]>0});
 const refund=good?keys.reduce((sum,id)=>sum+grCost(h.artPaths[id]),0):0;
 if(!good||!Number.isSafeInteger(rec.points+refund)){h.groveMigrationWarning=true;log(s,def(h).name+': Grovekeeper legacy SP preserved; review job record.','bad');continue}
 rec.points+=refund;for(const id of keys)delete h.artPaths[id];if(refund)log(s,def(h).name+': '+refund+' Grovekeeper legacy SP refunded.','rare');
 }s.groveVersion=1}
 if(s.phase!=='fight')for(const h of s.heroes)if(h.groveReset&&jobOf(h).id==='grove'){const x=h.groveReset.exchange;delete h.groveReset;if(!applySpecializationReset(s,h,x))log(s,'Queued Grovekeeper reset could not be completed.','bad')}
}
function validGrovekeeper(h){const q=grSelection(h);if(h.groveReset!==undefined&&(!q||!h.groveReset||typeof h.groveReset!=='object'||(h.groveReset.exchange!==null&&!validExchange(h,h.groveReset.exchange))))return false;
 if(q===undefined)return true;const rec=jobOf(h).id==='grove'?h:h.jobBook?.grove;
 return !!(q&&Object.hasOwn(GROVEKEEPER,q.branch)&&rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&rec.abilityRanks?.[GROVEKEEPER[q.branch].art]>0&&Array.isArray(q.ranks)&&q.ranks.length===3&&q.ranks[0]>0&&q.ranks.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=GR_MAX[i]&&(!n||jobRank(rec)>=GR_GATES[i]&&(!i||q.ranks[i-1]>=2))))}
// MON-001: compact, mutually exclusive specialization; MP remains unchanged.
const MOONSTALKER={
 moonfang:{name:'Moonfang',art:'moonpiercer',nodes:[
 ['Relentless Hunt','Direct hits deal 4/8/12% more damage to marked foes. Successful Moonpiercer against a pre-marked foe generates 10 Focus instead of 5.'],
 ['Lunar Precision','Direct hits against marked foes gain 5/10/15 percentage points of critical chance (55% total cap).'],
 ['Apex Predator','Spend 50 Lunar Focus on Moonpiercer against a durable marked foe for 50% more damage. 10-round lock.']]},
 eclipse:{name:'Eclipse',art:'lunar_brand',nodes:[
 ['Deepening Night','Lunar Brand applies Blind for 1/2/3 additional rounds. Midnight Pact is unchanged.'],
 ['Shadowed Quarry','Direct hits deal 6/12/18% more damage to already blinded foes.'],
 ['Total Eclipse','Spend 50 Lunar Focus on Lunar Brand to blind up to two additional reachable living foes for 3 rounds. Requires a useful additional target. 10-round lock.']]},
 silverwarden:{name:'Silverwarden',art:'lunar_brand',nodes:[
 ['Quarry’s Oath','Lunar Brand marks for 1/2/3 additional rounds and designates a single quarry.'],
 ['Coordinated Hunt','Other heroes deal 2/4/6 additional percentage points of marked-hit damage against your marked quarry. Strongest eligible bonus only.'],
 ['Convergence','Spend 50 Lunar Focus on Lunar Brand to grant Shared Hunt: +12 percentage points to other heroes against your marked quarry for four rounds, replacing your regular bonus. 10-round lock.']]}
};
const MO_GATES=[2,14,42],MO_MAX=[3,3,1],MO_COST=[1,2,4];
const MO_RULES=Object.freeze({focusStart:0,focusMax:100,basicGain:10,markedGain:5,moonpiercerMarkedBonus:5,capCost:50,capCooldown:10,critCap:55,moonfangDamagePerRank:.04,moonfangCritPerRank:5,apexMultiplier:1.5,eclipseBlindPerRank:1,eclipseDamagePerRank:.06,totalEclipseTargets:2,totalEclipseBlind:3,silverMarkPerRank:1,silverAllyBonusPerRank:.02,convergenceBonus:.12,convergenceRounds:4});
const moSelection=h=>h.specializations?.moon;
const moBranch=h=>jobOf(h).id==='moon'?moSelection(h)?.branch:null;
const moRanks=h=>moSelection(h)?.ranks||[0,0,0];
const moCost=r=>r.reduce((n,x,i)=>n+x*MO_COST[i],0);
const moState=a=>a.moonstalker??={focus:0,capReady:0,quarry:null,sharedUntil:0};
function moClear(s,h){const u=s.combat?.party?.find(a=>a.id===h.id);if(u)delete u.moonstalker}
function migrateMoonstalker(s){
 if(s.moonVersion!==1){for(const h of s.heroes){
 const keys=JOB_ABILITIES.moon.map(a=>a.id).filter(id=>Object.hasOwn(h.artPaths||{},id));if(!keys.length)continue;
 const rec=jobOf(h).id==='moon'?h:h.jobBook?.moon;
 const good=rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&!moSelection(h)&&keys.every(id=>{const p=h.artPaths[id];return Array.isArray(p)&&p.length===3&&p.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=MO_MAX[i]&&(!n||jobRank(rec)>=MO_GATES[i]&&(!i||p[i-1]>=2)))&&Number.isInteger(rec.abilityRanks?.[id])&&rec.abilityRanks[id]>=1&&rec.abilityRanks[id]<=2});
 const refund=good?keys.reduce((sum,id)=>sum+moCost(h.artPaths[id]),0):0;
 if(!good||!Number.isSafeInteger(rec.points+refund)){h.moonMigrationWarning=true;log(s,def(h).name+': Moonstalker legacy SP preserved; review job record.','bad');continue}
 rec.points+=refund;for(const id of keys)delete h.artPaths[id];if(refund)log(s,def(h).name+': '+refund+' Moonstalker legacy SP refunded.','rare');
 }s.moonVersion=1}
 if(s.phase!=='fight')for(const h of s.heroes){moClear(s,h);if(h.moonReset&&jobOf(h).id==='moon'){const x=h.moonReset.exchange;delete h.moonReset;if(!applySpecializationReset(s,h,x))log(s,'Queued Moonstalker reset could not be completed.','bad')}}
}
function validMoonstalker(h){
 const q=moSelection(h);if(h.moonReset!==undefined&&(!q||jobOf(h).id!=='moon'||!h.moonReset||typeof h.moonReset!=='object'||(h.moonReset.exchange!==null&&!validExchange(h,h.moonReset.exchange))))return false;
 if(q===undefined)return true;const rec=jobOf(h).id==='moon'?h:h.jobBook?.moon;
 return !!(q&&!h.moonMigrationWarning&&Object.hasOwn(MOONSTALKER,q.branch)&&rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&rec.abilityRanks?.[MOONSTALKER[q.branch].art]>0&&Array.isArray(q.ranks)&&q.ranks.length===3&&q.ranks[0]>0&&q.ranks.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=MO_MAX[i]&&(!n||jobRank(rec)>=MO_GATES[i]&&(!i||q.ranks[i-1]>=2))));
}

const GRAVE_KNIGHT={
 bloodreaver:{name:'Bloodreaver',art:'soul_reaver',nodes:[['Sanguine Heart','Replace MP with Blood. Soul Reaver gains 5 percentage points of extra life steal per rank.'],['Crimson Endurance','Reduce direct incoming damage by 4% per rank while below half HP.'],['Crimson Rebirth','Below 35% HP, Grave Oath may spend 50 Blood and heal 12% max HP. 12-round lock.']]},
 dreadwarden:{name:'Dreadwarden',art:'sepulchral_sweep',nodes:[['Dread Aura','Sweep inflicts Dread for 4 rounds: 8% + 2 percentage points per rank less direct damage to allies other than the caster. Half effect on bosses.'],['Ossuary Bulwark','Grave Oath grants the weakest living other ally a barrier of 3% caster max HP per rank, capped at 15% recipient max HP, for 4 rounds.'],['Eternal Vigil','If another living ally is below 55% HP and threatened, Grave Oath instead grants all living other allies a 10% caster max HP barrier (same cap). 12-round lock.']]},
 soulreaper:{name:'Soulreaper',art:'sepulchral_sweep',nodes:[['Soul Harvester','Start with 2 Souls, gain 1 on a damaging basic or Soul Reaver and 2 per party kill (max 3 per round). Soul Reaver gains 10 percentage points ATK per rank. Receive 10% more direct enemy damage.'],['Soulstorm','Sweep spends 5 Souls for +40% ATK plus 10 percentage points per rank to the first two foes; half bonus to others.'],['Final Harvest','At 8 or more Souls, Sweep spends 8 instead of 5: add 60 percentage points ATK to primary and 30 to second, heal 8% max HP. 12-round lock.']]}
};
const GK_GATES=[2,14,42],GK_MAX=[3,3,1],GK_COST=[1,2,4];
const GK_RULES=Object.freeze({bloodStart:30,bloodMax:100,bloodBasic:10,bloodHit:8,bloodLowHit:4,bloodGainCap:22,bonusMPPerBlood:10,bonusBloodMax:4,bloodOath:30,bloodReaver:20,bloodSweep:30,rebirthCost:50,rebirthHeal:.12,rebirthThreshold:.35,enduranceThreshold:.5,reserve:30,dreadBase:8,dreadPerRank:2,dreadDuration:4,barrierPerRank:.03,barrierCap:.15,vigilBarrier:.10,vigilThreshold:.55,soulsStart:2,soulsMax:10,soulBasic:1,soulKill:2,soulGainCap:3,soulSweep:5,soulSweepBonus:.4,soulstormPerRank:.1,harvesterPerRank:.1,harvestCost:8,harvestPrimary:.6,harvestSecond:.3,harvestHeal:.08,harvestVulnerability:.10,capstoneCooldown:12});
const gkSelection=h=>h.specializations?.grave;
const gkBranch=h=>jobOf(h).id==='grave'?gkSelection(h)?.branch:null;
const gkRanks=h=>gkSelection(h)?.ranks||[0,0,0];
const gkCost=r=>r.reduce((n,x,i)=>n+x*GK_COST[i],0);
const usesMana=h=>gkBranch(h)!=='bloodreaver';
const resourceName=h=>pyrBranch(h)==='phoenix'?'Heat':usesMana(h)?'MP':'Blood';
const resourceMax=h=>pyrBranch(h)==='phoenix'?100:usesMana(h)?maxMP(h):GK_RULES.bloodMax;
const resourceValue=(s,h)=>pyrBranch(h)==='phoenix'?heatValue(s,h):usesMana(h)?h.mp:s.phase==='fight'?s.combat.party.find(a=>a.id===h.id)?.grave?.blood??GK_RULES.bloodStart:GK_RULES.bloodStart;
const bloodBonus=h=>Math.min(GK_RULES.bonusBloodMax,Math.floor((gearBonus(h,'mp')+trainingRank(h,'focus')*trainingValue(h,'focus'))/GK_RULES.bonusMPPerBlood));
const resourceCost=(h,id,a,t)=>usesMana(h)?mpCost(h,id,a,t):({grave_oath:GK_RULES.bloodOath,soul_reaver:GK_RULES.bloodReaver,sepulchral_sweep:GK_RULES.bloodSweep})[id]??0;
function gkState(a){return a.grave??={blood:GK_RULES.bloodStart,souls:GK_RULES.soulsStart,gainRound:-1,gained:0,hitRound:-1,capReady:0}}
function gkGain(s,a,h,n){const b=gkBranch(h);if(!a||a.stun||h.hp<=0||!['bloodreaver','soulreaper'].includes(b))return 0;const v=gkState(a),blood=b==='bloodreaver',key=blood?'blood':'souls',cap=blood?GK_RULES.bloodGainCap:GK_RULES.soulGainCap,max=blood?GK_RULES.bloodMax:GK_RULES.soulsMax;if(v.gainRound!==s.round){v.gainRound=s.round;v.gained=0}const actual=Math.max(0,Math.min(n,cap-v.gained,max-v[key]));v[key]+=actual;v.gained+=actual;return actual}
function migrateGrave(s){
 if(s.graveVersion!==1){for(const h of s.heroes){
  const keys=activeGraveArts().filter(id=>Object.hasOwn(h.artPaths||{},id));if(!keys.length)continue;
  const rec=jobOf(h).id==='grave'?h:h.jobBook?.grave;
  const good=rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&keys.every(id=>{const p=h.artPaths[id];return Array.isArray(p)&&p.length===3&&p.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=GK_MAX[i]&&(!n||jobRank(rec)>=GK_GATES[i]&&(!i||p[i-1]>=2)))&&rec.abilityRanks?.[id]>0});
  const refund=good?keys.reduce((sum,id)=>sum+gkCost(h.artPaths[id]),0):0;
  if(!good||!Number.isSafeInteger(rec.points+refund)){h.graveMigrationWarning=true;log(s,def(h).name+': Grave Knight legacy SP preserved; review job record.','bad');continue}
  rec.points+=refund;for(const id of keys)delete h.artPaths[id];if(refund)log(s,def(h).name+': '+refund+' Grave Knight legacy SP refunded.','rare');
 }s.graveVersion=1}
 if(s.phase!=='fight')for(const h of s.heroes)if(h.graveReset&&jobOf(h).id==='grave'){const x=h.graveReset.exchange;delete h.graveReset;if(!applySpecializationReset(s,h,x))log(s,'Queued Grave Knight reset could not be completed.','bad')}
}
function activeGraveArts(){return JobKits.JOB_KITS.grave.map(a=>a.id)}
function validGrave(h){const q=gkSelection(h);if(h.graveMigrationWarning!==undefined&&typeof h.graveMigrationWarning!=='boolean')return false;if(h.graveReset!==undefined&&(!q||jobOf(h).id!=='grave'||!h.graveReset||typeof h.graveReset!=='object'||(h.graveReset.exchange!==null&&!validExchange(h,h.graveReset.exchange))))return false;
 if(q===undefined)return true;const rec=jobOf(h).id==='grave'?h:h.jobBook?.grave;
 return !!(q&&Object.hasOwn(GRAVE_KNIGHT,q.branch)&&rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&rec.abilityRanks?.[GRAVE_KNIGHT[q.branch].art]>0&&Array.isArray(q.ranks)&&q.ranks.length===3&&q.ranks[0]>0&&q.ranks.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=GK_MAX[i]&&(!n||jobRank(rec)>=GK_GATES[i]&&(!i||q.ranks[i-1]>=2))))}
function validGraveCombat(s){const int=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi,stamp=n=>int(n,-1,Number.MAX_SAFE_INTEGER),ids=new Set(HEROES.map(h=>h.id));return (s.graveVersion===undefined||s.graveVersion===1)&&(!s.combat||Array.isArray(s.combat.party)&&Array.isArray(s.combat.enemies)&&s.combat.party.every(a=>{const v=a?.grave;return !!a&&(!v||int(v.blood,0,100)&&int(v.souls,0,10)&&int(v.gained,0,22)&&[v.gainRound,v.hitRound,v.capReady].every(stamp))&&(!a.divineBarrier?.kind||a.divineBarrier.kind==='grave'&&a.divineBarrier.healing===0)})&&s.combat.enemies.every(e=>{const q=e?.dread;return !!e&&(!q||ids.has(q.source)&&stamp(q.until)&&[10,12,14].includes(q.pct))}));}

const PYROMANCER={
 wildfire:{name:'Wildfire',art:'inferno',nodes:[['Kindling','Personal Burn starts at intensity 2/3/4, grows every two ticks (max 5, +15% periodic damage per extra intensity). Duration +1/2/3 and Inferno direct damage +8/16/24%.'],['Contagious Flame','A burning death spreads up to 1/2/3 intensity to one foe within 27 units.'],['Conflagration','A maximum-intensity death explodes for 100% ATK against up to three nearby foes; 6-round lock.']]},
 hellforger:{name:'Hellforger',art:'cinder_seal',nodes:[['Tempered Ruin','Primary seal lasts +1/2/3 rounds; Cinder Seal Exposure lasts +1 round. One Molten Armor stack plus one per two personal Burn ticks (max 5), +2pp while exposed; extra armor-melt damage capped at 9% above ordinary raw damage per hit.'],['Molten Fracture','Deal 3/6/9% more damage to your sealed target.'],['Furnace Heart','Seal at five stacks grants up to 35pp Exposure for four rounds; 12-round lock.']]},
 phoenix:{name:'Phoenix',art:'phoenix_lance',nodes:[['Inner Flame','Replace MP with Heat (0–100); basic +4, Inferno +10, Seal +7, plus 1/2/3 per generating action. Inferno and Seal have +3 rounds cooldown and 20% less direct damage. Inferno secondary hits and Burns have 30% strength. Lance costs 60.'],['Blazing Soul','At 40+ pre-action Heat, fire arts deal 2/4/6% more direct damage.'],['Phoenix Ascension','At 80 Heat, Lance against a durable burning foe (or in a critical HP emergency) deals 300% ATK and heals 12% max HP; 16-round lock.']]}
};
const PYR_GATES=[2,14,42],PYR_MAX=[3,3,1],PYR_COST=[1,2,4];
const PYR_RULES=Object.freeze({intensityMax:5,ticksPerStack:2,burnBonus:.15,initialIntensityPerRank:1,infernoDamagePerRank:.08,spreadRadius:27,explosionTargets:3,explosionCooldown:6,moltenMax:5,exposurePerStack:.02,furnaceExposure:.35,sealExposureExtraRounds:1,moltenDamageCap:.09,moltenFracturePerRank:.03,furnaceDuration:4,furnaceCooldown:12,heatMax:100,basicHeat:4,infernoHeat:10,sealHeat:7,lanceCost:60,generatorCooldownExtra:3,generatorDirectMultiplier:.8,phoenixSplashMultiplier:.3,blazingSoulPerRank:.02,ascensionCost:80,ascensionMultiplier:3.0,ascensionHeal:.12,ascensionCooldown:16,firebirdRefundCap:10,mpEfficiencyCap:.2,regenCap:3,supportCap:10,supportRatio:.5,drainCap:10});
const pyrSelection=h=>h.specializations?.ash;
const pyrBranch=h=>jobOf(h).id==='ash'?pyrSelection(h)?.branch:null;
const pyrRanks=h=>pyrSelection(h)?.ranks||[0,0,0];
const pyrCost=r=>r.reduce((n,x,i)=>n+x*PYR_COST[i],0);
function pyrState(a){return a.pyromancer??={heat:0,capReady:0,seal:null,supportWindow:-1,supportUsed:0}}
function heatValue(s,h){return s.phase==='fight'?s.combat.party.find(a=>a.id===h.id)?.pyromancer?.heat||0:0}
function pyrNodes(h,branch){
 const b=PYROMANCER[branch];if(!b)return [];
 const q=pyrSelection(h),r=q?.branch===branch?q.ranks:[0,0,0];
 return b.nodes.map(([name,desc],i)=>{const rank=r[i],cost=PYR_COST[i],gate=PYR_GATES[i],max=PYR_MAX[i],lock=q&&q.branch!==branch?'Another branch selected':h.pyromancerMigrationWarning?'Legacy SP review required':rank===max?'Mastered':!abilityUnlocked(h,b.art)?'Learn signature art first':jobRank(h)<gate?'Job rank '+gate:i&&r[i-1]<2?'Previous node rank 2':'';return {name,desc,rank,cost,gate,max,lock,available:!lock&&h.points>=cost}});
}
function migratePyromancer(s){
 if(s.pyromancerVersion!==1){for(const h of s.heroes){
  const keys=JOB_ABILITIES.ash.map(a=>a.id).filter(id=>Object.hasOwn(h.artPaths||{},id));if(!keys.length)continue;
  const rec=jobOf(h).id==='ash'?h:h.jobBook?.ash;
  const good=rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&keys.every(id=>{const r=h.artPaths[id];return Array.isArray(r)&&r.length===3&&r.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=PYR_MAX[i]&&(!n||jobRank(rec)>=PYR_GATES[i]&&(!i||r[i-1]>=2)))&&[1,2].includes(rec.abilityRanks?.[id])});
  const refund=good?keys.reduce((n,id)=>n+pyrCost(h.artPaths[id]),0):0;
  if(!good||!Number.isSafeInteger(rec.points+refund)){h.pyromancerMigrationWarning=true;log(s,'Pyromancer legacy investment preserved; review job record.','bad');continue}
  rec.points+=refund;for(const id of keys)delete h.artPaths[id];if(refund)log(s,'Pyromancer legacy SP refunded: '+refund,'rare');
 }s.pyromancerVersion=1}
 if(s.phase!=='fight')for(const h of s.heroes)if(h.pyromancerReset&&jobOf(h).id==='ash'){const x=h.pyromancerReset.exchange;delete h.pyromancerReset;if(!applySpecializationReset(s,h,x))log(s,'Queued Pyromancer reset could not be completed.','bad')}
}
function validPyromancer(h){
 const q=pyrSelection(h);if(h.pyromancerReset!==undefined&&(!q||!h.pyromancerReset||typeof h.pyromancerReset!=='object'||(h.pyromancerReset.exchange!==null&&!validExchange(h,h.pyromancerReset.exchange))))return false;
 if(q===undefined)return true;const rec=jobOf(h).id==='ash'?h:h.jobBook?.ash;
 return !!(q&&Object.hasOwn(PYROMANCER,q.branch)&&rec&&Number.isSafeInteger(rec.points)&&rec.points>=0&&rec.abilityRanks?.[PYROMANCER[q.branch].art]>0&&Array.isArray(q.ranks)&&q.ranks.length===3&&q.ranks[0]>0&&q.ranks.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=PYR_MAX[i]&&(!n||jobRank(rec)>=PYR_GATES[i]&&(!i||q.ranks[i-1]>=2))));
}
function specializationNodes(h,branch){
 if(jobOf(h).id==='ash')return pyrNodes(h,branch);
 if(jobOf(h).id==='grave'){const b=GRAVE_KNIGHT[branch];if(!b)return [];const selected=gkSelection(h),r=selected?.branch===branch?selected.ranks:[0,0,0];return b.nodes.map(([name,desc],i)=>{const rank=r[i],cost=GK_COST[i],gate=GK_GATES[i],max=GK_MAX[i],lock=selected&&selected.branch!==branch?'Another branch selected':h.graveMigrationWarning?'Legacy SP review required':rank===max?'Mastered':!abilityUnlocked(h,b.art)?'Learn signature art first':jobRank(h)<gate?'Job rank '+gate:i&&r[i-1]<2?'Previous node rank 2 required':'';return {name,desc,rank,cost,gate,max,lock,available:!lock&&h.points>=cost}})}
 const moon=jobOf(h).id==='moon',grove=jobOf(h).id==='grove',healer=jobOf(h).id==='healer',mage=jobOf(h).id==='mage',ranger=jobOf(h).id==='ranger',tree=moon?MOONSTALKER:grove?GROVEKEEPER:healer?LUMINARY:ranger?WAYFARER:mage?ARCANIST:VANGUARD;if(!['sword','mage','ranger','healer','grove','moon'].includes(jobOf(h).id)||!Object.hasOwn(tree,branch))return [];
 const selected=moon?moSelection(h):grove?grSelection(h):healer?luSelection(h):ranger?wfSelection(h):mage?arcSelection(h):vgSelection(h),r=selected?.branch===branch?selected.ranks:[0,0,0,0,0,0,0];
 return tree[branch].nodes.map(([name,desc],i)=>{
 const rank=r[i],cost=(moon?MO_COST:grove?GR_COST:VG_COST)[i],gate=(moon?MO_GATES:grove?GR_GATES:VG_GATES)[i],max=(moon?MO_MAX:grove?GR_MAX:VG_MAX)[i];
 const lock=selected&&selected.branch!==branch?'Another branch selected':(moon?h.moonMigrationWarning:grove?h.groveMigrationWarning:healer?h.healerMigrationWarning:ranger?h.wayfarerMigrationWarning:mage?h.arcanistMigrationWarning:h.vanguardMigrationWarning)?'Legacy SP review required':rank===max?'Mastered':!abilityUnlocked(h,tree[branch].art)?'Learn signature art first':jobRank(h)<gate?'Job rank '+gate:i&&r[i-1]<(grove||moon?2:1)?'Previous node required':'';
 return {name,desc,rank,cost,gate,max,lock,available:!lock&&h.points>=cost};
 });
}
function investSpecialization(s,id,branch,i){
 const h=s.heroes.find(x=>x.id===id),node=h&&specializationNodes(h,branch)[i];
 if(!h)return false;const key=jobOf(h).id,selected=h.specializations?.[key];
 if(!Number.isInteger(i)||!node?.available||(['grove','moon','grave'].includes(key)&&s.phase==='fight')||(!selected&&(i!==0||s.phase==='fight'))||h.vanguardReset||h.arcanistReset||h.wayfarerReset||h.healerReset||h.groveReset||h.moonReset||h.graveReset||h.pyromancerReset)return false;
 h.specializations??={};h.specializations[key]??={branch,ranks:['grove','moon','grave','ash'].includes(key)?[0,0,0]:[0,0,0,0,0,0,0]};
 h.points-=node.cost;h.specializations[key].ranks[i]++;return true;
}
function resetSpecialization(s,id,exchange=null){
 const h=s.heroes.find(x=>x.id===id);
 if(!h||!['sword','mage','ranger','healer','grove','moon','grave','ash'].includes(jobOf(h).id)||!h.specializations?.[jobOf(h).id]||h.vanguardReset||h.arcanistReset||h.wayfarerReset||h.healerReset||h.groveReset||h.moonReset||h.graveReset||h.pyromancerReset)return false;
 if(exchange&&!validExchange(h,exchange))return false;
 if(s.phase==='fight'){h[jobOf(h).id==='ash'?'pyromancerReset':jobOf(h).id==='grave'?'graveReset':jobOf(h).id==='moon'?'moonReset':jobOf(h).id==='grove'?'groveReset':jobOf(h).id==='healer'?'healerReset':jobOf(h).id==='ranger'?'wayfarerReset':jobOf(h).id==='mage'?'arcanistReset':'vanguardReset']={exchange};return true}
 return applySpecializationReset(s,h,exchange);
}
function validExchange(h,x){return x&&knownArts(h)<3&&activeAbilities(h).some(a=>a.id===x.from)&&activeAbilities(h).some(a=>a.id===x.to)&&abilityUnlocked(h,x.from)&&!abilityUnlocked(h,x.to)}
function applySpecializationReset(s,h,exchange){
 const key=jobOf(h).id,q=h.specializations?.[key];if(!q)return false;
 if(exchange&&!validExchange(h,exchange))return false;
 if(['mage','ranger','healer','grove','moon','grave','ash'].includes(key)&&exchange){const k=skillBranches(h).find(b=>b.ability.id===exchange.from).passive;if(!Number.isSafeInteger(h.skills[k])||h.skills[k]<0||!Number.isSafeInteger(h.points+(key==='ash'?pyrCost(q.ranks):key==='grave'?gkCost(q.ranks):key==='moon'?moCost(q.ranks):key==='grove'?grCost(q.ranks):vgCost(q.ranks))+h.skills[k]))return false}
 const refund=key==='ash'?pyrCost(q.ranks):key==='grave'?gkCost(q.ranks):key==='moon'?moCost(q.ranks):key==='grove'?grCost(q.ranks):vgCost(q.ranks);if(!Number.isSafeInteger(h.points+refund)||(key==='moon'&&!validMoonstalker(h)))return false;h.points+=refund;delete h.specializations[key];
 if(exchange){const {from,to}=exchange,k=skillBranches(h).find(b=>b.ability.id===from).passive;
 h.points+=Math.max(0,h.skills[k]||0);h.skills[k]=0;h.abilityRanks[to]=h.abilityRanks[from];h.abilityRanks[from]=0;
 h.hp=Math.min(h.hp,stats(s,h).maxHP);h.mp=Math.min(h.mp,maxMP(h));}
 const u=s.combat.party.find(a=>a.id===h.id);if(key==='ash'){delete u.pyromancer;for(const e of s.combat.enemies){if(e.pyrBurn?.source===h.id)delete e.pyrBurn;if(e.molten)delete e.molten[h.id]}}else if(key==='grave'){if(u)delete u.grave;}else if(key==='moon')moClear(s,h);else if(key==='grove')grClear(s,h);else if(key==='healer')delete u.luminary;else if(key==='ranger')delete u.wayfarer;else if(key==='mage')delete u.arcanist;else delete u.vanguard;
 return true;
}
function migrateVanguard(s){
 if(s.vanguardVersion!==1){
 for(const h of s.heroes){
 const keys=ABILITIES.sword.map(a=>a.id).filter(id=>h.artPaths?.[id]);
 const refund=keys.reduce((n,id)=>n+h.artPaths[id].reduce((sum,r,i)=>sum+r*[1,2,4][i],0),0);
 const record=jobOf(h).id==='sword'?h:h.jobBook?.sword;
 if(refund&&(!record||!Number.isSafeInteger(record.points)||record.points<0||!Number.isSafeInteger(record.points+refund))){
 h.vanguardMigrationWarning=true;log(s,def(h).name+': Vanguard legacy SP preserved; review missing or invalid job record.','bad');continue}
 if(refund)record.points+=refund;for(const id of keys)delete h.artPaths[id];
 }
 s.vanguardVersion=1;
 }
 if(s.phase!=='fight')for(const h of s.heroes)if(h.vanguardReset&&jobOf(h).id==='sword'){
 const x=h.vanguardReset.exchange;delete h.vanguardReset;
 if(!applySpecializationReset(s,h,x))log(s,def(h).name+': queued Vanguard reset could not be completed.','bad');
 }
}
function validVanguard(h){
 if(h.vanguardReset!==undefined&&(!vgSelection(h)||!h.vanguardReset||typeof h.vanguardReset!=='object'||(h.vanguardReset.exchange!==null&&!validExchange(h,h.vanguardReset.exchange))))return false;
 if(h.specializations===undefined)return true;
 if(!h.specializations||typeof h.specializations!=='object'||Array.isArray(h.specializations)||Object.keys(h.specializations).some(k=>!['sword','mage','ranger','healer','grove','moon','grave','ash'].includes(k)))return false;
 const q=vgSelection(h);if(q===undefined)return true;
 const record=jobOf(h).id==='sword'?h:h.jobBook?.sword;
 return !!(q&&Object.hasOwn(VANGUARD,q.branch)&&record&&Number.isSafeInteger(record.points)&&record.points>=0&&record.abilityRanks?.[VANGUARD[q.branch].art]>0&&Array.isArray(q.ranks)&&q.ranks.length===7&&q.ranks[0]===1&&q.ranks.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=VG_MAX[i]&&(!n||jobRank(record)>=VG_GATES[i]&&(!i||q.ranks[i-1]>0))));
}
function vanguardState(a){return a.vanguard??={resolve:0,gainRound:-1,gained:0,taunts:{},capReady:0,empoweredUntil:0,lastRampartReady:0,interceptedRound:-1,counterRound:-1,counterCount:0,opened:false}}
function instinct(h){
 const id=jobOf(h).id,[name,baseDesc]=Paths.instincts[id],rank=h.instincts?.[id]||0,gate=[8,22,52,75][rank],cost=rank+2,desc=({bastion:'While guarding, gain 5 Resolve per rank.',commander:'While guarding with own taunt, gain 3 Resolve per rank and strike healthiest own taunted foe for 20% ATK per rank.',retaliator:'While guarding, strike the nearest own taunted foe for 14% ATK + 2.5% capped DEF per rank.'})[vgBranch(h)]||({astralist:'Strike a reachable cluster for 30% ATK/rank plus two 20% splashes; gain 2 Resonance/rank on at least two hits.',chronomancer:'Strike a reachable dangerous foe for 30% ATK/rank and gain 2 Resonance/rank.',spellweaver:'Strike a reachable foe for 45% ATK/rank (+25pp if a thread is held); gain 2 Resonance/rank.'})[arcBranch(h)]||({deadeye:'Every fifth round strike a reachable prey for 35% ATK/rank; gain 2 Focus/rank.',pathfinder:'Field Recon: every fifth round a reachable marked foe grants 3 Focus/rank.',windrunner:'Gale Pulse: every fifth round strike two reachable foes for 20% ATK/rank each; gain 2 Focus/rank if both hit.'})[wfBranch(h)]||({aegis:'Guardian Bell: grant a 2% max HP barrier per rank for 2 rounds, capped at ATK + 5; no depletion healing.',inquisitor:'Judgment Bell: while healthy, strike a reachable foe for 20% ATK per rank instead of Life Bell.'})[luBranch(h)]||baseDesc
 return {id,name:({aegis:'Guardian Bell',inquisitor:'Judgment Bell'})[luBranch(h)]||({pathfinder:'Field Recon',windrunner:'Gale Pulse'})[wfBranch(h)]||name,desc,rank,gate,cost,available:rank<4&&jobRank(h)>=gate&&h.points>=cost}
}
function raiseInstinct(s,id){
 const h=s.heroes.find(x=>x.id===id)
 if(!h)return false
 const n=instinct(h);if(!n.available)return false
 h.points-=n.cost;h.instincts??={};h.instincts[n.id]=n.rank+1;return true
}
function pathNodes(h,id){
 const i=activeAbilities(h).findIndex(a=>a.id===id)
 if(i<0||['sword','mage','ranger','healer','grove','moon','grave','ash'].includes(jobOf(h).id))return []
 const ranks=h.artPaths?.[id]||[0,0,0]
 return Paths.paths[jobOf(h).id][i].map((node,k)=>{
  const rank=ranks[k]
  const lock=rank===node.max?'Mastered':!abilityUnlocked(h,id)?'Learn art first':jobRank(h)<node.gate?'Job rank '+node.gate:k&&ranks[k-1]<2?'Previous node rank 2':''
  return {...node,rank,lock,available:!lock&&h.points>=node.cost}
 })
}
function investPath(s,hero,id,k){
 const h=s.heroes.find(x=>x.id===hero),node=h&&pathNodes(h,id)[k]
 if(!Number.isInteger(k)||!node?.available)return false
 h.points-=node.cost;h.artPaths??={};h.artPaths[id]??=[0,0,0];h.artPaths[id][k]++
 return true
}
function validPaths(h){
 if(!validGrave(h)||!validVanguard(h)||!validArcanist(h)||!validWayfarer(h)||!validLuminary(h)||!validGrovekeeper(h)||!validMoonstalker(h)||!validPyromancer(h))return false;
 if(h.instincts!==undefined&&(!h.instincts||!Object.values(h.instincts).every(n=>Number.isInteger(n)&&n>=0&&n<=4)))return false
 return h.artPaths===undefined||!!h.artPaths&&typeof h.artPaths==='object'&&Object.values(h.artPaths).every(r=>Array.isArray(r)&&r.length===3&&r.every((n,k)=>Number.isInteger(n)&&n>=0&&n<=[3,3,1][k]))
}
function completeMastery(s,h,j,record){
 if(record?.jobWins!==READY)return;
 record.jobWins=MAX_JOB_WINS;
 chronicleRecognize(s,['masteries','maxHeroMasteries']);
 log(s,'✦ '+def(h).name+' mastered '+j.name+'! '+reward(j).label+' on all jobs. Companion crystal unlocked.','rare');
 if(knightUnlocked(h))log(s,'✦ '+def(h).name+' mastered every job! Rainbow Crystal Knight unlocked in Customize.','rare')
}
function jobVictory(s,h){
 if(h.jobWins>=READY)return;
 const rules=PROGRESSION_RULES;
 let credits=0;
 if((h.jobWins||0)<186){
  const halves=(h.jobHalf||0)+rules.earlyBattleHalf;
  credits=Math.floor(halves/rules.creditHalves);h.jobHalf=halves%rules.creditHalves;
 }else{
  if(!s.enemy.boss||(s.expeditionMode==='recovery'&&!s.clears[s.zone]))return;
  credits=s.expeditionMode==='progression'&&!s.clears[s.zone]?rules.frontierBoss:s.expeditionMode==='farm'?rules.harvestBoss:rules.recoveryBoss;
 }
 for(let i=0;i<credits&&(h.jobWins||0)<READY;i++){
  const old=jobRank(h);
  h.jobWins=(h.jobWins||0)+1;
  if(h.jobWins===READY)completeMastery(s,h,jobOf(h),h);
  const rank=jobRank(h);
  if(old===rank)continue;
  const gain=rank===12?3:rank===32?5:rank<=60||rank%4===0?1:0;
  h.points+=gain;
  if(rank===12||rank===32)log(s,def(h).name+' · '+jobOf(h).name+' rank '+rank+' · +'+gain+' SP. A new art is available.','rare')
 }
}
function firstClearDevelopmentGold(level){return Math.round((PROGRESSION_RULES.firstClearGoldBase+PROGRESSION_RULES.firstClearGoldPerLevel*level)*economyGrowth(level))}
// Removed talent grid: refund each retired rank at its actual former SP cost.
const RETIRED_TALENT_LIMITS={force:10,reserve:10,precision:10,ward:10,flow:4,pierce:10,ruin:10,rhythm:2,signature:3,heritage:3};
function talentRefund(record){
 let refund=0;for(const [key,max] of Object.entries(RETIRED_TALENT_LIMITS)){
  const count=Math.min(max,Math.max(0,Math.floor(Number(record.talents?.[key])||0)));
  for(let n=0;n<count;n++)refund+=key==='signature'||key==='heritage'?2+Math.floor(n/2):1+Math.floor(n/4)
 }
 return refund
}
function mpCost(h,id,a,t=0){if(pyrBranch(h)==='phoenix')return id==='phoenix_lance'?PYR_RULES.lanceCost:0;if(grBranch(h)==='wildbloom'&&id==='verdant_circle')return 22-grRanks(h)[1];const l=luBranch(h);if(l==='seraph'&&id==='dawnlight')return 15-luRanks(h)[2];if(l==='aegis'&&id==='radiant_ward')return 12-luRanks(h)[2];if(arcBranch(h))return arcMPCost(h,id,a,t);const b=vgBranch(h);return b==='bastion'&&id==='iron_aegis'?9:b==='bastion'&&id==='guard_break'?6:b==='commander'&&id==='guard_break'?7:b==='retaliator'&&id==='crescent_slash'?11:MP_COST[id]??0}
function buyAbility(s,heroId,id){const h=s.heroes.find(h=>h.id===heroId);if(!h||!canBuyAbility(h,id))return false;const cost=abilityCost(h,id);h.points-=cost;h.abilityRanks[id]=(h.abilityRanks[id]||0)+1;if(h.abilityRanks[id]===1)h.abilityAuto[id]=true;log(s,def(h).name+(h.abilityRanks[id]===1?' learned ':' mastered ')+activeAbilities(h).find(a=>a.id===id).name+'.','good');return true}
function canBuyPassive(h,k){return Number.isInteger(k)&&k>=0&&k<3&&h.points>=1&&skillBranches(h).some(b=>b.passive===k&&abilityUnlocked(h,b.ability.id))}
const DUNGEONS=[
 {name:'Mosslight Hollow',land:'The Mosswood',region:'CHAPTER I · THE EDGE OF DAWN',lvl:1,terrain:0,desc:'A forest shrine overgrown by living thorns.',story:'A light beneath the roots',text:'The Crystal is all of material reality. Its worlds are shards, corrupted and fading. Four strangers begin the long restoration in the Mosswood.',enemies:['Brambleling','Moss Sprite','Thornback'],boss:'Rootwarden'},
 {name:'Moonwell Ruins',land:'The Mosswood',region:'CHAPTER I · THE EDGE OF DAWN',lvl:4,terrain:1,desc:'Moonlit stone halls hide a forgotten guardian.',story:'The buried covenant',text:'Ancient writing in the Moonwell reveals that the Crystal was corrupted from within. The altar holds a trace of the world’s original light.',enemies:['Moon Wisp','Rune Sentinel','Hollow Knight'],boss:'Silver Eidolon'},
 {name:'Twilight Catacombs',land:'The Ashen March',region:'CHAPTER II · ASHES OF MEMORY',lvl:7,terrain:2,desc:'The departed rise as the last lamps dim.',story:'The names of the lost',text:'The party descends into silent tombs, where the dead whisper fragments of a forgotten promise.',enemies:['Grave Moth','Bone Pilgrim','Ash Revenant'],boss:'Mournshade'},
 {name:'Cinderpeak Pass',land:'The Ashen March',region:'CHAPTER II · ASHES OF MEMORY',lvl:10,terrain:3,desc:'Molten valleys and fierce mountain spirits.',story:'A spark in the storm',text:'The road climbs through burning stone. Kael recognizes a crest carved into the ancient gate.',enemies:['Cinder Imp','Ember Drake','Basalt Golem'],boss:'Furnace Tyrant'},
 {name:'Astral Observatory',land:'The Veil Beyond',region:'CHAPTER III · THE VEIL BEYOND',lvl:14,terrain:4,desc:'An abandoned observatory adrift between worlds.',story:'The stars remember',text:'Lyra sees impossible constellations reflecting in shattered lenses. The answers lie beyond the last veil.',enemies:['Star Mote','Astral Sentry','Void Manta'],boss:'The Glass Oracle'},
 {name:'The Sunless Throne',land:'The Veil Beyond',region:'CHAPTER III · THE VEIL BEYOND',lvl:18,terrain:5,desc:'Face the darkness at the heart of the fracture.',story:'A dawn worth saving',text:'Beyond the throne waits the shadow of a broken promise. Liberate this land and return its light.',enemies:['Veil Stalker','Dusk Herald','Crown Phantom'],boss:'The Hollow Sovereign'}
];
// The first six IDs are stable so older saves keep their unlocked locations.
const extraDungeons=[
 ['Whisperfen Warrens','Whisperfen','The Reed Sea',21,6,'A drowned network of reed-choked tunnels.','Bog Lantern','Fen Stalker','Mire Serpent','The Reed Mother'],
 ['Siltglass Temple','Whisperfen','The Reed Sea',24,6,'A sunken temple with shifting channels and buried treasure.','Silt Mote','Drowned Sentinel','Mud Colossus','The Siltglass Idol'],
 ['Saffron Dunes','Sunscar Desert','The Reed Sea',28,7,'Sand-carved halls hidden beneath a sea of gold.','Sand Skitter','Sirocco Spirit','Dune Stalker','The Saffron Wyrm'],
 ['Mirage Citadel','Sunscar Desert','The Reed Sea',32,7,'A lost palace whose doors lead into deceptive chambers.','Mirage Knight','Glass Scarab','Oasis Phantom','The Mirage King'],
 ['Frostbloom Grotto','Silverfrost Range','The Reed Sea',36,8,'Glacial chambers lit by ancient blue flowers.','Frost Wisp','Rime Wolf','Icebound Golem','The Frostbloom Stag'],
 ['Glacial Sepulcher','Silverfrost Range','The Reed Sea',40,8,'A frozen tomb buried far below the mountain.','Snow Revenant','Crystal Hound','Glacial Watcher','The Winter Regent'],
 ['Pearlreef Sanctum','Azure Coast','The Far Reaches',44,9,'A tidal shrine glittering with coral and pearls.','Coral Sprite','Tide Lurker','Reef Guardian','The Pearl Leviathan'],
 ['Stormtide Bastion','Azure Coast','The Far Reaches',48,9,'Sea storms batter the lower chambers of a cliffside keep.','Gale Wisp','Salt Knight','Storm Eel','The Tempest Admiral'],
 ['Sporeheart Caverns','Mycelial Deep','The Far Reaches',52,10,'A vast fungal forest beneath the surface.','Glowcap','Spore Moth','Mycelial Sentinel','The Sporeheart'],
 ['Luminous Nexus','Mycelial Deep','The Far Reaches',56,10,'Intersecting tunnels pulse with a strange living light.','Lumen Crawler','Phosphor Wisp','Sporebound Knight','The Luminous Host'],
 ['Prismfall Labyrinth','Prismwild','The Far Reaches',60,11,'A crystal maze refracting every spark of the world.','Prism Sprite','Shard Warden','Facet Drake','The Prismatic Chimera'],
 ['Evershade Archive','Prismwild','The Far Reaches',66,12,'A forgotten archive at the edge of the world, where shadow and starlight meet.','Ink Phantom','Archive Sentry','Void Reader','The Eternal Curator']
];
for(const [name,land,territory,lvl,terrain,desc,...foes] of extraDungeons){DUNGEONS.push({name,land,region:territory==='The Reed Sea'?'CHAPTER IV · THE LOST HORIZON':'CHAPTER V · BEYOND THE VEIL',lvl,terrain,desc,story:name,text:desc+' Restore the land and discover what lies beyond this world.',enemies:foes.slice(0,3),boss:foes[3]})}
const BIOMES=['Enchanted woodland','Moonlit ruins','Underground catacombs','Volcanic highlands','Astral expanse','Shadow citadel','Flooded wetlands','Sunscar dunes','Glacial depths','Coral coast','Fungal caverns','Crystal labyrinth','Void archive'];
const SIZE_PROFILES=[
 [1,1,5,5],[1,1,5,6],[1,2,5,6],[1,2,5,7],[2,2,5,7],[2,3,6,8],
 [1,2,5,7],[2,2,5,8],[1,2,6,7],[2,3,6,8],[1,2,5,8],[2,3,6,8],
 [1,2,5,7],[2,3,6,8],[2,2,6,8],[2,3,6,8],[2,3,6,8],[3,3,7,8]
];
// v0.10 expansion: every biome has exactly three times its earlier locations.
// Legacy IDs are mapped once, preserving old saves, journal and unlocks.
const V09_DUNGEONS=DUNGEONS.map((d,i)=>({...d,legacyId:i,profile:SIZE_PROFILES[i]}));
const NEW_LOCATIONS=[
 [
 ['Fernwhisper Grove','A secluded grove filled with enchanted foliage.','Leaf Stalker','Petal Wisp','Bark Strider','The Verdant Sentinel'],
 ['Briarheart Keep','A crumbling woodland fortress overgrown by thorns.','Briar Hound','Sap Lantern','Thicket Knight','The Briar King']
 ],[
 ['Silverleaf Cloister','Moonlight illuminates a cloister of forgotten vows.','Silver Specter','Lunar Moth','Cloister Guard','The Moonlit Abbot'],
 ['Nightglass Hall','Mirrored corridors ripple with pale magic.','Mirror Wisp','Nightglass Acolyte','Glassbound Knight','The Mirror Seer']
 ],[
 ['Ashbone Vault','Sealed tombs hold remnants of an ancient legion.','Bone Crawler','Ash Lantern','Sepulcher Guard','The Ossuary Lord'],
 ['Hushgrave Depths','An underground necropolis echoes with whispers.','Grave Skulk','Hush Wraith','Marrow Guardian','The Grave Cantor']
 ],[
 ['Emberfall Mine','A ruined mine snakes through smoldering rock.','Coal Scuttler','Flame Mote','Ironclad Ember','The Smelter King'],
 ['Obsidian Forge','Molten rivers flow beneath an abandoned forge.','Slag Hound','Forge Spirit','Obsidian Guard','The Anvil Wyrm']
 ],[
 ['Starlace Causeway','Floating ruins trace an impossible constellation.','Comet Sprite','Nebula Stalker','Astral Watcher','The Star Shepherd'],
 ['Celestial Spire','A tower of impossible stone pierces the heavens.','Ether Mote','Skybound Sentry','Cosmic Herald','The Celestial Architect']
 ],[
 ['Duskveil Gate','An ancient gate stands open beneath perpetual twilight.','Dusk Skitter','Veil Wisp','Gate Warden','The Dusk Marshal'],
 ['Black Lantern Keep','A fortress whose corrupted lanterns cast no light.','Lantern Shade','Midnight Knight','Veil Hound','The Lantern Regent']
 ],[
 ['Reedglass Marsh','A misty wetland hides broken walkways.','Reed Skitter','Mist Lantern','Marsh Warden','The Reed Colossus'],
 ['Mirewater Hollow','Flooded tunnels pulse with green phosphor.','Mire Eel','Bog Mote','Drowned Husk','The Mire Hydra'],
 ['Willowfen Shrine','Roots coil around the drowned altar.','Willow Stalker','Fen Spirit','Root Guard','The Willow Oracle'],
 ['Sablewater Citadel','A submerged stronghold guards a forgotten river.','Sable Eel','Deepwater Wisp','Flood Knight','The Sable Queen']
 ],[
 ['Ochre Burrows','Scarabs burrow beneath amber sandstone.','Ochre Scarab','Dust Mote','Sand Jackal','The Buried Titan'],
 ['Suncleft Canyon','Ancient carvings line a sun-split ravine.','Canyon Stalker','Heat Wisp','Sun Guard','The Canyon Wyrm'],
 ['The Gilded Necropolis','Golden sarcophagi have begun to stir.','Gilded Husk','Tomb Wisp','Anointed Sentinel','The Golden Mourner'],
 ['Sunscar Palace','A ruined palace rises from a shifting dune sea.','Dune Hound','Solar Phantom','Palace Warden','The Sunscar Empress']
 ],[
 ['Rimefang Tunnels','A crystal-blue crevasse hides icebound beasts.','Rimefang Cub','Ice Mote','Rime Sentinel','The Rimefang Alpha'],
 ['Snowveil Abbey','Frozen bells ring beneath an abandoned abbey.','Snow Wisp','Frost Acolyte','Abbey Guardian','The Bell of Winter'],
 ['Aurora Cavern','Aurora light shimmers across subterranean ice.','Aurora Sprig','Glacier Sprite','Frost Knight','The Aurora Serpent'],
 ['Ivory Crown Keep','A fortress stands against the perpetual blizzard.','Ivory Hound','Blizzard Spirit','Ivory Sentinel','The Snowbound Monarch']
 ],[
 ['Tidelantern Caves','A coastal cavern glows with bioluminescent tides.','Tide Crab','Lantern Jelly','Sea Guardian','The Tidelantern Matron'],
 ['Brineglass Reef','A vast undersea reef shelters broken statues.','Brine Skitter','Reef Wisp','Shellback','The Brineglass Colossus'],
 ['Gullwind Tower','Sea wind howls through a stranded lighthouse.','Gale Skulk','Salt Mote','Gullwind Knight','The Storm Keeper'],
 ['The Drowned Galleon','A ship of ancient magic rests under the waves.','Drowned Sailor','Ghost Lantern','Barnacle Guard','The Corsair Wraith']
 ],[
 ['Bluemoss Den','Bioluminescent moss crowds a forest of fungi.','Moss Crawler','Bluecap Wisp','Fungal Hound','The Bluecap Giant'],
 ['Pollenveil Grotto','Golden spores drift through luminous chambers.','Pollen Moth','Spore Lantern','Pollen Stalker','The Pollen Queen'],
 ['Violetroot Maze','Violet roots wind through an underground labyrinth.','Root Crawler','Violet Wisp','Mycelial Guard','The Rootbound Oracle'],
 ['Mycelium Throne','A living fungal network crowns a colossal chamber.','Throne Skulk','Spore Shade','Mycelium Knight','The Hollow Bloom']
 ],[
 ['Facetlight Mine','Jewel-bright tunnels split light into a thousand colors.','Facetling','Gem Wisp','Shardback','The Facetlight Behemoth'],
 ['Rainbow Reliquary','An ancient reliquary bends every beam of light.','Prism Mote','Color Wraith','Gemstone Guard','The Radiant Artificer']
 ],[
 ['Inkveil Scriptorium','An endless library holds scrolls that rewrite themselves.','Ink Moth','Script Wisp','Quill Sentinel','The Inkweaver'],
 ['The Unwritten Vault','A black archive holds the fragments of lost worlds.','Void Crawler','Silent Mote','Unwritten Guard','The Nameless Author']
 ]
];
function xpNeedAt(level){const early=Math.min(5,Math.max(0,level-1)),late=Math.max(0,level-6);return Math.round(1000+30*early+140*late+5.5*late*late)}
function legacyExpeditionBudget(zone){return Math.round(1000+Math.min(zone,5)*30+Math.max(0,zone-5)*6)}
function expeditionBudget(zone){return dungeonAt(zone)?.xpBudget??legacyExpeditionBudget(zone)}
const LEGACY_ZONE_MAP={};
let expectedLevel=1,expectedRemainder=0;
DUNGEONS.length=0;
for(let terrain=0;terrain<BIOMES.length;terrain++){
 const old=V09_DUNGEONS.filter(d=>d.terrain===terrain),newOnes=NEW_LOCATIONS[terrain].map(([name,desc,a,b,c,boss],i)=>{
  const base=old[Math.min(i,old.length-1)];
  return {name,land:base.land,region:base.region,terrain,desc,story:name,text:desc+' Seek the next fragment of the world.',enemies:[a,b,c],boss,legacyId:null,profile:base.profile}
 });
 const locations=terrain===12?[...newOnes,...old]:old.length===1?[old[0],...newOnes]:[old[0],newOnes[0],newOnes[1],old[1],newOnes[2],newOnes[3]];
 locations.forEach((d,localIndex)=>{
  const id=DUNGEONS.length;const [minFloors,maxFloors,minRooms,maxRooms]=d.profile;
  // Size grows with biome depth, while individual layouts remain randomized.
  const maxF=terrain===0?1:terrain<3?Math.min(2,maxFloors):maxFloors;
  const minF=terrain===0?1:Math.min(minFloors,maxF);
  const maxR=terrain===0?(localIndex===0?5:6):maxRooms;
  const minR=terrain===0?5:Math.min(minRooms,maxR);
  Object.assign(d,{id,lvl:expectedLevel,biome:BIOMES[terrain],mapRegion:terrain,localIndex,minFloors:minF,maxFloors:maxF,minRooms:minR,maxRooms:maxR});
  if(d.legacyId!==null)LEGACY_ZONE_MAP[d.legacyId]=id;
  DUNGEONS.push(d);
  expectedRemainder+=legacyExpeditionBudget(id);
  while(expectedRemainder>=xpNeedAt(expectedLevel)){expectedRemainder-=xpNeedAt(expectedLevel);expectedLevel++}
 });
}
const V11_DUNGEONS=DUNGEONS.map(d=>({...d}));
const V11_ZONE_MAP={};
const OLD_09_MAP={...LEGACY_ZONE_MAP};
// Each region is broken into navigable sectors, not a crowded atlas of hundreds of pins.
// Count and size are calibrated by simulated real-time expedition playtests.
const BIOME_COUNTS=[14,15,16,17,18,18,18,18,19,19,20,20,20];
const SECTOR_NAMES=[
 ['Mosswood','Briarwood','Greenveil','Oakheart','Feywild','Rootglade','Fernreach','Wildbloom'],
 ['Moonveil','Silverbough','Lunarfall','Duskmere','Paleglass','Nightbloom','Nocturne','Starwell'],
 ['Ashbone','Gravehush','Ossuary','Marrowdeep','Ghostlight','Hollowcrypt','Barrowveil','Dreadmourn'],
 ['Cinderfall','Embercrest','Basaltreach','Obsidian','Ashpeak','Lavaborn','Ironflame','Scorchveil'],
 ['Starlace','Etherward','Cometfall','Nebulaveil','Celestia','Astralbloom','Skyglass','Cosmicreach'],
 ['Duskveil','Shadowmere','Lanternfall','Midnight','Umbravale','Blackspire','Veilward','Ebonwatch'],
 ['Reedglass','Mistfen','Mirewood','Siltwater','Willowmere','Bogveil','Marshlight','Fenreach'],
 ['Ochregold','Saffronveil','Suncleft','Duneshade','Miragefall','Sandglass','Solaris','Amberwind'],
 ['Rimefang','Snowveil','Frostbloom','Aurorafall','Ivorycrown','Iceglass','Wintermere','Glacierwind'],
 ['Tidelantern','Brineglass','Pearlmist','Gullwind','Stormtide','Coralreach','Reeflight','Saltveil'],
 ['Bluecap','Pollenveil','Violetroot','Sporelight','Glowmoss','Mycelium','Lumenwood','Silkspore'],
 ['Facetlight','Prismfall','Rainbow','Gemveil','Crystalwake','Shardspire','Glassbloom','Auricvein'],
 ['Inkveil','Unwritten','Evershade','Quillbound','Silence','Pagefall','Nullstar','Voidlight']
];
const SITE_TYPES=[
 ['Grove','Hollow','Watchtower','Shrine','Burrows','Keep'],
 ['Cloister','Hall','Sanctum','Spire','Vault','Abbey'],
 ['Catacomb','Crypt','Ossuary','Reliquary','Tomb','Chapel'],
 ['Mine','Forge','Caldera','Bastion','Crater','Pass'],
 ['Observatory','Causeway','Spire','Conservatory','Nexus','Sanctum'],
 ['Gate','Citadel','Keep','Chasm','Tower','Sanctum'],
 ['Warrens','Marsh','Temple','Hollow','Shrine','Citadel'],
 ['Burrows','Canyon','Necropolis','Palace','Oasis','Vault'],
 ['Grotto','Cavern','Abbey','Sepulcher','Tunnels','Keep'],
 ['Caves','Reef','Lighthouse','Sanctum','Galleon','Bastion'],
 ['Den','Grotto','Maze','Caverns','Throne','Nexus'],
 ['Mine','Labyrinth','Reliquary','Vault','Spire','Cavern'],
 ['Scriptorium','Vault','Archive','Library','Sanctum','Observatory']
];
const SITE_BOSSES=['Guardian','Ancient','Warden','Sovereign','Sentinel','Keeper'];
const SITE_DESC=['A winding threshold hides sentries and lost relics.','A hidden sanctuary is contested by a powerful guardian.','Twisting passages conceal a fortified warband.','A ruined stronghold stands at the edge of the realm.','An ancient chamber protects fragments of lost magic.','An imposing citadel shelters an elite defender.'];
// Local names tell the story of a land. Biome names remain stable categories for mechanics.
const LAND_NAMES=['The Mosswood','The Silverfall March','The Silent Necropolis','The Cinder Crown','The Starlace Expanse','The Kingdom of Dusk','The Reed Sea','The Saffron Wastes','The Pale North','The Pearlward Coast','The Verdigris Deep','The Glasswilds','The Last Archive'];
const LAND_WORDS=[
 ['Alder','Hawthorn','Lark','Elder','Foxglove','Ivy','Yew','Sableoak','Rowan','Willow','Hazel','Thorn','Wren','Fern','Ashleaf','Wildrose'],
 ['Lune','Ivory','Selen','Pearl','Silver','Vesper','Evenstar','Opal','Veiled','Pale','Dove','Indigo','Tallow','Lacquer','Dusksong','Hallow'],
 ['Marrow','Sorrow','Mourn','Hush','Yewbone','Lich','Epitaph','Obole','Wraith','Dole','Sable','Dirge','Raven','Pall','Ashbone','Mort'],
 ['Cinder','Scoria','Flint','Brass','Sulfur','Coal','Magna','Obsidian','Pyre','Ember','Char','Iron','Lava','Redstone','Soot','Furnace'],
 ['Astra','Comet','Orison','Vega','Ether','Nova','Quasar','Lucent','Solstice','Zenith','Meteor','Lacuna','Aster','Auric','Satellite','Sidereal'],
 ['Gloam','Umbra','Dreary','Onyx','Ebon','Sable','Veil','Noct','Blackthorn','Night','Dread','Raven','Tenebris','Gallows','Wick','Dim'],
 ['Reed','Silt','Heron','Mire','Lotus','Moss','Frog','Cattail','Bracken','Fen','Rush','Peat','Willow','Mist','Mallow','Cypress'],
 ['Saffron','Ochre','Copper','Sirocco','Dune','Amber','Sundial','Oasis','Gilded','Sablegrain','Mica','Jasper','Sandal','Alabaster','Fennec','Caravan'],
 ['Rime','Frost','Snow','Glacier','Tundra','Ivory','Hail','Quartz','Aurora','Blueice','Polar','Winter','Silver','Seal','White','Crystalline'],
 ['Pearl','Brine','Tide','Gull','Coral','Kelp','Mariner','Salt','Azure','Foam','Nacre','Shell','Dolphin','Wave','Reef','Albatross'],
 ['Spore','Morel','Chanterelle','Lichen','Moss','Glowcap','Mycel','Truffle','Pollen','Silk','Amanita','Lumen','Puffball','Violet','Stipe','Milkwort'],
 ['Facet','Jewel','Beryl','Prism','Tourmaline','Opal','Crystal','Topaz','Citrine','Amethyst','Diamond','Chalcedony','Jade','Sapphire','Garnet','Fluorite'],
 ['Inkwell','Quill','Vellum','Palimpsest','Codex','Silence','Null','Oblivion','Erasure','Script','Lastlight','Sundown','Margin','Rune','Eclipse','Unwritten']
];
const LAND_FORMS=[
 ['Weald','Boughs','Holt','Wilds','Glades','Forest'],['March','Terraces','Cloisters','Pale Hills','Vales','Ruins'],
 ['Burial Fields','Barrows','Cryptlands','Grave March','Depths','Necropolis'],['Crown','Caldera','Fells','Crags','March','Ridge'],
 ['Expanse','Reach','Sea','Firmament','Drift','Horizon'],['Dominion','Citadel','Veil','Borderlands','Throne','March'],
 ['Fenlands','Marsh','Delta','Floodplain','Wetlands','Mere'],['Wastes','Dunes','Basin','Sands','Erg','Badlands'],
 ['Range','Icefields','Shelf','Tundra','Fells','Reach'],['Coast','Archipelago','Shoals','Reaches','Bight','Strait'],
 ['Deep','Hollows','Undergrowth','Galleries','Basin','Caverns'],['Wilds','Vaultlands','Labyrinth','Geodes','Ridge','Chasms'],
 ['Archive','Stacks','Margins','Annex','Repository','Index']
];
const SITE_TITLES=[
 ['Shrine of the Sleeping Hart','Hollow of the Wren','The Thornbound Gate','Old Alder Mill','Foxglove Burrow','Wellspring of the Elders','The Lanternwood','The Widow’s Oak','Yewroot Chapel','Pilgrim’s Thicket','Hearth of the Green Mother','The Broken Huntsman’s Lodge','Wildrose Watch','The Woven Canopy','The Stag’s Dream','Wrenfall Glade','The Last Seed','Coppice of Bells','The Rootbound Court','The Amber Acorn'],
 ['The Cracked Moon Dial','Doveglass Sanctuary','House of the Pale Choir','Stairway of Tides','The Empty Reliquary','Hall of Veiled Faces','Mirror of the Second Moon','The Silver Pilgrim’s Rest','Abbey of the Candleless','The Drowned Bell','Observatory of the Waning Crescent','Cloister of Still Waters','Courtyard of the Blind Seer','The Moonstone Steps','The Forsaken Oratory','The Twilight Basilica','Vault of the Lost Calendar','The Last Lunar Gate','The Selenite Court','The Ivory Eclipse'],
 ['Vault of the Unmourned','The Bone Chimes','Silent Processional','Ossuary of the Forgotten Crown','Burrow of the Pallbearer','Mausoleum of Nine Bells','The Sunken Sarcophagus','Crypt of Broken Oaths','The Nameless Grave','The March of Empty Armor','Chapel of the Last Rites','The Hollow Censer','Reliquary of Dust','The Raven’s Wake','Catacomb of the Two Kings','The Gravekeeper’s Lantern','The Mourners’ Well','Tomb of the Ashen Legion','The Black Obol','The Unmarked Throne'],
 ['Cradle of the Furnace','Scoria Steps','The Charred Barracks','Basalt Crucible','The Iron Pilgrim','The Molten Anvil','Flintlock Quarry','Cave of the Red Breath','The Sulfur Crown','Tower of Smoke','The Broken Bellows','Gate of the Ember Host','The Burning Foundry','Sootveil Kiln','The Lava Basilica','Forge of the First Flame','The Pyre’s Teeth','The Furnace Road','The Brass Throne','Caldera of the Iron King'],
 ['The Falling Orrery','Garden of Comets','Stair of Seven Suns','The Weightless Chapel','Hall of the Wandering Moon','The Ninth Meridian','The Broken Zenith','The Silent Constellation','The Comet’s Eye','The Celestial Clock','Bridge of Pale Stars','The Astral Loom','The Starless Beacon','Vault of the Second Sky','The Moonward Lens','The Observatory of Distant Suns','The Spiral of Light','The Last Meridian','The Astral Court','The Dying Star'],
 ['The Lanternless Road','Citadel of Empty Banners','The Blackened Belfry','Keep of the Fallen Standard','The Widow’s Stair','Gate of No Return','The Court of Masks','The Raven’s Mirror','The Hollow Watch','Chapel of Unlit Candles','The Ebon Gauntlet','Hall of Abandoned Crowns','The Long Night’s Edge','The Dim Cathedral','The Last Torch','The Gloaming Bridge','The Night Market','The Palace of Veils','The Umbral Crown','The Throne of No King'],
 ['The Heron’s Landing','Wetstone Causeway','The Drowned Orchard','Temple of the Crooked Reed','The Siltbound Ferry','The Lotus Gate','The Cypress Maze','The Peat Crown','The Lost Levee','Shrine of Standing Water','Warrens of the Lantern Eel','The Broken Sluice','The Mistbound Jetty','The Mire’s Eye','The Sunken Caravan','The River’s Teeth','The Blackwater Court','The Waterlogged Belfry','The Weeping Willow','The Flooded Crown'],
 ['Wells of the Vanished Caravan','The Brass Sundial','The Copper Oasis','Amber Tombs','The Seven Dune Gates','The Fennec’s Burrow','The Windcarved Steps','The Scorpion’s Shrine','Hall of Sand Kings','The Shattered Obelisk','Vault of the Sun Dial','The Sandblind Fortress','The Saffron Caravanserai','The Glass Mirage','The Singing Dune','Pillars of the High Sun','The Sunken Ziggurat','The Golden Procession','The Sun’s Funeral','The Court of Burning Sands'],
 ['The Frozen Causeway','Steps of the White Ram','The Frostbound Hearth','The Broken Sledge','The Ivory Gallery','The Glacier’s Throat','The Blue Bell Tower','Icebound Reliquary','The Silent Avalanche','The Snow Hare’s Den','The Lost Winter Road','The Pale Observatory','The Breathless Shrine','The Hailstone Gate','The Snowblind Chapel','The Northern Lights','The Rimebound Forge','The Frozen Choir','The Court Beneath Ice','The Winter Crown'],
 ['The Sunken Dock','The Mariner’s Rest','The Salt Chapel','The Broken Lighthouse','The Pearl Diver’s Garden','The Kelp Cathedral','The Galleon’s Wake','The Coral Steps','The Foamcliff Keep','The Ninth Tide','The Tidepool Labyrinth','The Clam’s Vault','Saltwind Observatory','The Lantern of the Deep','The Seafarer’s Tomb','The Lost Anchorage','The Storm Gate','The Nacre Court','The Drowned Harbor','The Leviathan’s Cradle'],
 ['The Silkcap Steps','The Morel Garden','The Velvet Hollows','The Golden Spore','The Lichen Library','The Lanterncap Court','The Milkwort Maze','The Smoldering Truffle','The Underspire','The Rooted Bridge','The Bioluminescent Well','The Gilded Gill','The Hollow Mycelium','The Pollen Cathedral','The Whispering Fungi','The Violet Grotto','The Toadstool Throne','The Last Bloom','The Sporebound Gate','The Living Crown'],
 ['The Fractured Lens','Chamber of the First Facet','The Beryl Steps','The Singing Geode','The Diamond Maze','The Saffron Crystal','The Prismatic Bridge','The Mirror Quarry','The Topaz Gate','The Opal Labyrinth','The Jade Observatory','The Amethyst Well','The Pillar of Refractions','The Moonstone Vault','The Garnet Crucible','The Chandelier Hall','The Crystal Choir','The Kaleidoscope Court','The Last Prism','The Crown of Seven Colors'],
 ['The Broken Index','The Vellum Gate','The Missing Folio','The Unread Testament','The Scribe’s Descent','The Inkless Fountain','The Folded Corridor','The Tenth Shelf','The Unfinished Atlas','The Erased Chamber','The Binding Room','The Stacks of Fallen Worlds','The Null Stair','The Silent Glossary','The Lost Footnote','The Library of Empty Stars','The Final Appendix','The Page Beyond Night','The Forbidden Manuscript','The Last Word']
];
DUNGEONS.length=0;expectedLevel=1;expectedRemainder=0;
for(let terrain=0;terrain<BIOMES.length;terrain++){
 const old=V11_DUNGEONS.filter(d=>d.terrain===terrain),count=BIOME_COUNTS[terrain],slots=new Map(old.map((d,i)=>[Math.round(i*(count-1)/(old.length-1)),d])),names=new Set(old.map(d=>d.name));let serial=0;
 for(let localIndex=0;localIndex<count;localIndex++){
  const previous=slots.get(localIndex);let d;
  if(previous)d={...previous};
  else{
   let name,stem,type,typeIndex;do{stem=SECTOR_NAMES[terrain][Math.floor(serial/6)%8];typeIndex=serial%6;type=SITE_TYPES[terrain][typeIndex];name=stem+' '+type;serial++}while(names.has(name));names.add(name);
   const base=old[Math.floor(localIndex*old.length/count)],boss='The '+stem+' '+type+' '+SITE_BOSSES[typeIndex];name=SITE_TITLES[terrain][localIndex];d={...base,name,story:name,desc:base.desc,text:base.desc+' The company seeks the light that will restore this world-shard.',enemies:[...base.enemies],boss,legacyId:null};
  }
  const id=DUNGEONS.length,early=terrain===0,progress=localIndex/count;
  const minFloors=early?(localIndex<4?1:progress<.55?1:2):terrain<4?(progress<.5?1:2):terrain<8?2:3;
  const maxFloors=early?(localIndex<4?1:2):terrain<4?2:3;
  const minRooms=early?(localIndex<2?5:6):terrain<4?6:7,maxRooms=early?(localIndex===0?5:8):8;
  const xpBudget=Math.round(xpNeedAt(expectedLevel)/Math.min(4,1+Math.max(0,expectedLevel-6)/6));
  Object.assign(d,{id,lvl:expectedLevel,xpBudget,terrain,land:LAND_NAMES[terrain],biome:BIOMES[terrain],mapRegion:terrain,localIndex,sector:Math.floor(localIndex/(old.length===3?3:6)),sectorIndex:localIndex%(old.length===3?3:6),minFloors,maxFloors,minRooms,maxRooms});
  if(previous)V11_ZONE_MAP[previous.id]=id;
  DUNGEONS.push(d);expectedRemainder+=xpBudget;
  while(expectedRemainder>=xpNeedAt(expectedLevel)){expectedRemainder-=xpNeedAt(expectedLevel);expectedLevel++}
 }
}
for(const [k,v] of Object.entries(OLD_09_MAP))LEGACY_ZONE_MAP[k]=V11_ZONE_MAP[v];
const BIOME_ZONES=BIOMES.map((_,i)=>DUNGEONS.filter(d=>d.terrain===i).map(d=>d.id));
// The same species follows its biome into every world. Keep the old labels
// only for importing pre-v0.33 kill records and encounters in progress.
const bossNames=[
 ['Old Knuckle','Eilwen of the Glade','Bristlemaw','Orchid Reaper'],
 ['Vesper','The Thirteenth Bell','Sister Argent','Moth of the Eclipse'],
 ['Charon','Rattlechain','The Ossuary Gate','Bride of Ash'],
 ['Kilnhorn','Firebird Ivara','Coalroll','Dolgrin the Smith'],
 ['The Sky Below','Orrery Nine','Leonid','Drifting Lyra'],
 ['The Vacant King','Crowfather','Saint of Spires','Masque Noir'],
 ['Auntie Sedge','Gulper','Rotjaw','The Long Fisher'],
 ['Dune Eater','Nefra','Scarab of Noon','The Sirocco'],
 ['Tusk of Winter','Queen Isolde','Snowblind','Lance of the Deep'],
 ['Admiral Clack','The Seventh Wave','Captain Manyhands','Nerissa'],
 ['His Morel Majesty','Glowtrail','Honeyrot','The Sleepless Choir'],
 ['Shardmaw','Bastion','Iridescence','The Ruby Ronin'],
 ['Inkwell','The Hungry Index','Eye of Providence','The Last Librarian']
]
const legacyNames=DUNGEONS.map(d=>({boss:d.boss,enemies:d.enemies}))
const fieldGuide=BIOME_ZONES.map((zones,b)=>{
 const names=legacyNames[zones[0]].enemies.slice()
 for(const z of zones){
  const d=DUNGEONS[z]
  d.enemies=names
  d.bossKind=d.localIndex%4
  d.boss=bossNames[b][d.bossKind]
 }
 return [...bossNames[b].map((name,kind)=>({name,kind,boss:true,biome:b})),...names.map((name,kind)=>({name,kind,boss:false,biome:b}))]
})
const species=new Map(fieldGuide.flat().map(x=>[x.name,x]))
// Sweep, pulse, pounce and cleave rotate by creature, independent of shard level.
const bossPatterns=[
 {name:'Sweep',hint:'Sweeps nearby heroes every second strike.'},
 {name:'Pulse',hint:'Every second hit sends a light pulse across the party.'},
 {name:'Pounce',hint:'Every second strike also hits the farthest ally.'},
 {name:'Cleave',hint:'Every second strike cleaves allies near the target.'}
]
const pattern=x=>Number(['0123','2130','0231','0132','0213','3201','1302','0321','0123','0321','1032','3012','0312'][x.biome][x.kind])
const huntSteps=[[10,1],[50,3],[250,6],[1000,12],[5000,25],[25000,50]]
const bossSteps=[[3,2],[10,4],[25,8],[50,15],[100,30],[500,75]]
const discoverySteps=[[7,5],[14,10],[28,20],[49,35],[70,50],[91,100]]
const huntTrack=x=>x.boss?bossSteps:huntSteps
const discoveryValue=x=>x.boss?3:1
function creditGuide(s,x,quiet=false){
 const n=s.kills[x.name],key='seen:'+x.name
 let reward=0
 if(!s.claimed[key]){
  s.claimed[key]=true;reward+=discoveryValue(x)
  const count=fieldGuide.flat().filter(v=>s.kills[v.name]>0).length
  for(const [mark,value] of discoverySteps)if(count>=mark&&!s.claimed['pages:'+mark]){
   s.claimed['pages:'+mark]=true;reward+=value
  }
  if(fieldGuide[x.biome].every(v=>s.kills[v.name]>0)&&!s.claimed['guide:'+x.biome]){
   s.claimed['guide:'+x.biome]=true;s.guideGold++;reward+=10
   if(!quiet)log(s,BIOMES[x.biome]+' catalogued · permanent +1% gold.','rare')
  }
 }
 for(const [mark,value] of huntTrack(x)){
  const id='hunt:'+x.name+':'+mark
  if(n>=mark&&!s.claimed[id]){
   s.claimed[id]=true
   reward+=Math.max(0,value-(s.claimed[x.name+mark]?(mark===10?1:mark===50?3:0):0))
  }
 }
 s.crystals+=reward
 if(reward&&!quiet)log(s,(n===1?'Discovered ':'Hunt · ')+x.name+' · +'+reward+' crystals','rare')
}
function migrateGuide(s){
 if(s.guideVersion===1)return
 s.guideVersion=1;s.guideGold=0;s.claimed??={}
 const old=s.kills||{},aliases=new Map()
 const worlds=new Set([0,worldIndex(s.zone)])
 for(const name of Object.keys(old)){
  const suffix=name.match(/ · W(\d+)$/)
  if(suffix&&Number.isSafeInteger(+suffix[1])&&+suffix[1]>1)worlds.add(+suffix[1]-1)
 }
 for(const w of worlds)for(const d of worldDungeons(w)){
  const legacy=w?d.legacy:legacyNames[d.id]
  aliases.set(legacy.boss,d.boss)
  legacy.enemies.forEach((n,k)=>aliases.set(n,d.enemies[k]))
 }
 const totals=new Map()
 for(const [oldName,n] of Object.entries(old)){
  const name=aliases.get(oldName)||oldName
  totals.set(name,(totals.get(name)||0)+n)
  for(const m of [10,50])if(s.claimed[oldName+m])s.claimed[name+m]=true
 }
 s.kills=Object.fromEntries(totals)
 const before=s.crystals
 for(const x of species.values())if(s.kills[x.name]>0)creditGuide(s,x,true)
 for(const e of [s.enemy,...(s.combat?.enemies||[])])if(e&&aliases.has(e.name))e.name=aliases.get(e.name)
 if(s.crystals>before)log(s,'Codex restored · +'+(s.crystals-before)+' crystals for previous hunts.','rare')
}


// A world is one shard of the Crystal (material reality), not a biome.
// The original world is unchanged. New world definitions are reproducibly generated on demand.
const WORLD_SIZE=DUNGEONS.length, WORLD_LEVELS=DUNGEONS.at(-1).lvl;
const worldIndex=z=>Math.floor(z/WORLD_SIZE), worldFirst=w=>w*WORLD_SIZE;
const worldSeed=w=>Math.imul(w>>>0,2654435761)>>>0;
const WORLD_NAMES=['Aether','Eld','Vesper','Cael','Nacre','Myrr','Sol','Thal','Astra','Nym','Iri','Zeph','Orin','Luma','Vyr','Eir'];
const WORLD_END=['wyn','ora','aris','eth','mere','ion','veil','ara','dell','oria','reach','heim','ryn'];
function legacyWorldName(w){if(w===0)return 'Elyndra';const r=seeded(worldSeed(w)+913);return WORLD_NAMES[Math.floor(r()*WORLD_NAMES.length)]+WORLD_END[Math.floor(r()*WORLD_END.length)]+' · '+(w+1)}
const WORLD_ROOTS=['Ael','Ari','Anu','Auro','Bel','Bre','Cael','Cal','Cyra','Dae','Del','Eil','Elu','Eme','Era','Ethere','Fael','Fara','Gala','Ild','Iria','Isel','Ith','Jora','Kael','Kyr','Lae','Lior','Luma','Mael','Mira','Mora','Myra','Nael','Nara','Nym','Orel','Ori','Phae','Quael','Rhea','Rho','Sael','Sera','Sile','Sol','Syl','Tala','Thal','Ther','Ula','Vael','Vera','Ves','Vira','Vyr','Wyn','Xara','Yl','Yora','Zael','Zel','Zeph','Zora'];
const WORLD_SYLLABLES=['a','adr','ae','al','an','ar','ath','av','e','el','en','er','eth','ia','iel','in','ir','is','iv','oa','ol','on','or','os','oth','ou','ra','rin','th','u','ul','ur'];
const WORLD_TAILS=['dryn','vara','lune','mere','wyn','oria','heim','thys','vane','dell','rion','sara','thea','neth','vyr','dris','nara','lor','thia','mora','phir','syl','lith','dora','rys','var','ciel','lora','veth','vona','dral','ria'];
function worldName(w){
 if(w===0)return 'Elyndra';
 // Each of the first 65,536 worlds uses a distinct ordered triple, then the index still disambiguates.
 const mix=(Math.imul(w-1,40503)+17219)>>>0,k=mix&65535;
 const join=(a,b)=>/[aeiou]$/i.test(a)&&/^[aeiou]/i.test(b)?a.replace(/[aeiou]+$/i,'')+b:a+b;
 return join(join(WORLD_ROOTS[k&63],WORLD_SYLLABLES[(k>>>6)&31]),WORLD_TAILS[(k>>>11)&31])+' · '+(w+1)
}
function biomeName(terrain,w=0){
 if(w===0)return LAND_NAMES[terrain];
 const roll=seeded(worldSeed(w)+733+Math.imul(terrain+1,3571)),pick=a=>a[Math.floor(roll()*a.length)];
 return pick(LAND_WORDS[terrain])+' '+pick(LAND_FORMS[terrain])
}
function generatedSite(w,terrain,index,used){
 const roll=seeded(worldSeed(w)+Math.imul(terrain+1,8909)+Math.imul(index+1,65521)),pick=a=>a[Math.floor(roll()*a.length)];
 const words=LAND_WORDS[terrain],types=SITE_TYPES[terrain],land=biomeName(terrain,w);
 const epithets=['Lost','Hidden','Forsaken','Old','Broken','Silent','Ancient','Wandering','Hallowed','Fallen','Sealed','Forgotten','Twisted','Gleaming','Sunken','Lonely'];
 let name;
 do{
  const a=pick(words),b=pick(words),type=pick(types),style=Math.floor(roll()*5);
  name=style===0?a+' '+type:style===1?'The '+pick(epithets)+' '+a+' '+type:style===2?type+' of '+a:style===3?a+' '+type+' of '+b:pick(SITE_TITLES[terrain])+' of '+land.split(' ')[0];
 }while(used.has(name));
 return name
}
const worldCache=new Map();
function worldDungeons(w=0){
 if(w===0)return DUNGEONS;if(!Number.isSafeInteger(w)||w<0)return [];
 if(worldCache.has(w))return worldCache.get(w);
 const rand=seeded(worldSeed(w)+181),order=BIOMES.map((_,i)=>i);
 for(let i=order.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 const out=[],used=new Set(),oldNames=new Set(),epithet=legacyWorldName(w).split(' · ')[0],displayWorld=worldName(w).split(' · ')[0];
 for(const terrain of order){
  const base=BIOME_ZONES[terrain].map(z=>DUNGEONS[z]),rank=order.indexOf(terrain);
  for(let i=0;i<base.length;i++){
   const b=base[i],within=out.length,reference=DUNGEONS[within],stem=SECTOR_NAMES[terrain][Math.floor(rand()*SECTOR_NAMES[terrain].length)],type=SITE_TYPES[terrain][Math.floor(rand()*SITE_TYPES[terrain].length)];
   let oldName=epithet+' '+stem+' '+type;if(oldNames.has(oldName))oldName+=' '+(i+1);oldNames.add(oldName);const name=generatedSite(w,terrain,i,used);used.add(name);
   const lvl=reference.lvl+w*WORLD_LEVELS,variation=Math.floor(rand()*SITE_DESC.length);
   out.push({...b,id:worldFirst(w)+within,world:w,worldOrder:rank,lvl,xpBudget:farmBudget(lvl),name,land:biomeName(terrain,w),region:displayWorld,story:name,desc:b.desc,text:'The corruption of '+displayWorld+' threatens '+biomeName(terrain,w)+'. Liberate its lands and restore its place in the Crystal.',legacy:{enemies:legacyNames[b.id].enemies.map(n=>epithet+' '+n+' · W'+(w+1)),boss:oldName+' '+SITE_BOSSES[variation]+' · W'+(w+1)},minFloors:Math.max(1,Math.min(3,reference.minFloors)),maxFloors:reference.maxFloors,minRooms:reference.minRooms,maxRooms:reference.maxRooms});
  }
 }
 worldCache.set(w,out);if(worldCache.size>12)worldCache.delete(worldCache.keys().next().value);return out;
}
function dungeonAt(z){if(!Number.isSafeInteger(z)||z<0)return undefined;return worldDungeons(worldIndex(z))[z%WORLD_SIZE]}
function worldClearCount(s,w){return worldDungeons(w).reduce((n,d)=>n+(s.clears[d.id]>0?1:0),0)}
function worldCompleted(s,w){return worldClearCount(s,w)===WORLD_SIZE}
function worldsRestored(s){return Object.keys(s.restoredWorlds||{}).length}
function frontierWorld(s){return worldIndex(s.unlocked)}
function firstUncleared(s){for(let z=worldFirst(Math.min(worldsRestored(s),frontierWorld(s)));z<=s.unlocked;z++)if(!s.clears[z])return z;for(let z=0;z<worldFirst(Math.min(worldsRestored(s),frontierWorld(s)));z++)if(!s.clears[z])return z;return -1}
function magnitude(level){return Math.exp(Math.min(460,Math.max(0,level-85)*Math.log(1.12)/20))}
function statGrowth(level){return Math.max(1,level/85)*magnitude(level)}
function economyGrowth(level){return magnitude(level)*Math.pow(Math.max(1,level/85),.55)}
const WORLD_REGIONS=BIOMES;
const BLESSINGS=[
 {id:'might',name:'Forge of Dawn',desc:'+5% party attack per rank',icon:'⚔',cost:3,max:40},
 {id:'life',name:'Lantern of Life',desc:'+8% maximum party HP per rank',icon:'✚',cost:3,max:40},
 {id:'wealth',name:'Gilded Oath',desc:'+12% gold gained per rank',icon:'◈',cost:2,max:40},
 {id:'wisdom',name:'Echoes of Valor',desc:'+10% experience per rank',icon:'✧',cost:4,max:40}
];
const GEAR_NAMES={sword:['Ironbrand','Dawnsteel Sword','Sunshard Edge'],mage:['Wispwood Staff','Astral Rod','Starwoven Scepter'],ranger:['Ashwood Bow','Moonleaf Bow','Skyglass Longbow'],healer:['Pilgrim Wand','Lantern Scepter','Aurora Staff']};
const ARMOR=['Traveler Mantle','Runed Vestment','Emberguard Mail'];
const SAVE_KEY='emberveil.save.v1';
const BAG_CAPACITY=700;
const EQUIPMENT_SLOTS=[
 {id:'weapon',name:'Weapon',icon:'⚔',weight:33},{id:'armor',name:'Armor',icon:'♜',weight:25},
 {id:'head',name:'Helmet',icon:'♛',weight:9},{id:'hands',name:'Gloves',icon:'✋',weight:9},
 {id:'feet',name:'Boots',icon:'▰',weight:8},{id:'accessory',name:'Accessory',icon:'◇',weight:8},
 {id:'offhand',name:'Off-hand',icon:'⛨',weight:8}
];
const EXTRA_GEAR={
 head:['Wanderer Cap','Runebound Helm','Crown of Dawn'],
 hands:['Trail Gloves','Silkbound Gauntlets','Starforge Grips'],
 feet:['Pathfinder Boots','Moonstride Boots','Veilwalker Greaves'],
 accessory:['Copper Talisman','Moonstone Pendant','Sunheart Relic'],
 offhand:{sword:['Oak Buckler','Runic Shield','Dawnward Aegis'],mage:['Novice Tome','Astral Grimoire','Starwoven Codex'],ranger:['Leather Quiver','Windleaf Quiver','Skyglass Quiver'],healer:['Pilgrim Charm','Lantern Icon','Aurora Relic']}
};
function emptyGear(){return Object.fromEntries(EQUIPMENT_SLOTS.map(slot=>[slot.id,null]))}

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function validRoster(roster){return Array.isArray(roster)&&roster.length===4&&roster.every(r=>r&&typeof r.name==='string'&&r.name.trim().length>=1&&r.name.trim().length<=24&&!/[<>&\x00-\x1f]/.test(r.name)&&HEROES.some(c=>c.id===r.classId)&&(r.abilityId===undefined||r.abilityId===''||ABILITIES[r.classId].some(a=>a.id===r.abilityId)))}
function makeHeroes(roster){const chosen=roster===undefined?HEROES.map(c=>({name:c.name,classId:c.id})):roster;if(!validRoster(chosen))throw new Error('Invalid party');return chosen.map((r,i)=>{const c=HEROES.find(d=>d.id===r.classId);return {id:HEROES[i].id,classId:c.id,name:r.name.trim(),level:1,xp:0,points:r.abilityId?0:1,skills:[0,0,0],abilityRanks:Object.fromEntries(ABILITIES[c.id].map(a=>[a.id,a.id===r.abilityId?1:0])),hp:c.hp,mp:MANA[c.id],gear:emptyGear(),abilityAuto:abilityMap({classId:c.id},true),abilityUses:abilityMap({classId:c.id},0)}})}
const COMBAT_ROUND_SECONDS=4;
function initial(roster){let s={version:1,combatClockVersion:1,combatElapsed:0,vanguardVersion:1,arcanistVersion:1,wayfarerVersion:1,healerVersion:1,groveVersion:1,moonVersion:1,graveVersion:1,pyromancerVersion:1,guideVersion:1,guideGold:0,armoryVersion:1,rankCurve:2,jobKitVersion:1,formation:"Balanced",jobCrystals:{},timeVersion:1,roamVersion:1,worldVersion:3,cosmosVersion:1,restoredWorlds:{},farmWorld:0,progressionVersion:2,economyVersion:1,liberated:{},autoSellRarities:[...AUTO_SELL_DEFAULT],trainingGold:0,storageMissed:0,stall:null,expeditionBaseXP:0,gold:0,crystals:0,routeVersion:1,farmBiome:null,expeditionMode:"progression",expeditionLevel:1,zone:0,unlocked:0,round:0,stage:0,clears:{},kills:{},claimed:{},heroes:makeHeroes(roster),bless:{might:0,life:0,wealth:0,wisdom:0},bag:[],running:true,speed:1,autoEquip:true,autoSell:true,autoSellCount:0,autoSellGold:0,totalKills:0,totalGold:0,totalXP:0,totalClears:0,lootCount:0,seconds:0,nextId:1,recovery:0,enemy:null,savedAt:Date.now(),log:[{text:'Your adventure begins in Mosslight Hollow.',type:'good'}]}; newExpedition(s);spawn(s);startTravel(s,null);s.autoRoute=true;s.trips=0;s.retreats=0;s.failed=false;DominionSim.init(s);initChronicle(s,true);return s}
function def(h){const d=HEROES.find(x=>x.id===(h.classId||h.id)),j=jobOf(h);return {...d,name:h.name||d.name,job:j.name,color:j.color,skills:JOB_PASSIVES[j.id]}}
const RARITIES=[
 {id:'common',name:'Common',min:0,max:0},{id:'uncommon',name:'Uncommon',min:1,max:2},{id:'rare',name:'Rare',min:3,max:4},{id:'epic',name:'Epic',min:5,max:5},{id:'legendary',name:'Legendary',min:6,max:6}
];
const AUTO_SELL_DEFAULT=['common','uncommon'];
const AFFIXES=[
 {id:'atk',name:'Force',label:'ATK',base:4,scale:.18},{id:'def',name:'Aegis',label:'DEF',base:3,scale:.12},{id:'hp',name:'Heart',label:'HP',base:12,scale:.65},
 {id:'mp',name:'Font',label:'MP',base:5,scale:.09},{id:'crit',name:'Precision',label:'Crit chance',base:2,scale:.03,percent:true},{id:'critPower',name:'Ruin',label:'Crit damage',base:6,scale:.08,percent:true},
 {id:'heal',name:'Grace',label:'Healing power',base:4,scale:.08,percent:true},{id:'pierce',name:'Sunder',label:'Armor penetration',base:4,scale:.05,percent:true},{id:'resist',name:'Ward',label:'Damage reduction',base:2,scale:.025,percent:true},{id:'regen',name:'Flow',label:'MP / basic attack',base:1,scale:0}
];
const TRAININGS=[
 {id:'power',name:'Martial instruction',label:'ATK',description:'Increase weapon damage and healing power.',max:30},{id:'vitality',name:'Endurance drills',label:'HP',description:'Increase maximum HP.',max:30},{id:'guard',name:'Defense mastery',label:'DEF',description:'Reduce incoming damage.',max:30},
 {id:'focus',name:'Aether meditation',label:'MP',description:'Increase maximum MP and sustain abilities.',max:20}
];
const gearTotalsCache=new WeakMap();
// The set index is the terrain, independent of the world's generated names.
const SETS=[
 ['Dewfall','Direct heals restore 20% more HP','Regrowth lasts 2 extra rounds'],
 ['Silver Quiver','+15% hit damage against marked foes','Hits on marked foes restore 2 MP'],
 ['Barrow Oath','Drain 5% of hit damage as HP','Drain another 10% below half HP'],
 ['Pyreheart','Burn deals 30% more damage','Burn lasts 2 extra rounds'],
 ['Astral Choir','+15% hit damage while inspired','Inspired hits restore 2 MP'],
 ['Dusk Masque','+20% hit damage against blinded foes','Blind lasts 2 extra rounds'],
 ['Fenwinder','+18% hit damage against rooted foes','Root lasts 2 extra rounds'],
 ['Sunscour','+15% hit damage against exposed foes','Ignore another 35% of exposed foes’ DEF'],
 ['Winterglass','+15% hit damage against chilled foes','+25% more skill damage against chilled foes'],
 ['Pearl Covenant','Take 15% less damage while warded','Your ward spells last 2 extra rounds'],
 ['Rotbloom','Poison deals 35% more damage','Poison also inflicts Mark for 3 rounds'],
 ['Mirror Bastion','Take 20% less damage while guarding','+35% hit damage while guarding'],
 ['Unwritten','+20% hit damage against silenced foes','Decay also inflicts Silence for 3 rounds']
].map(([name,two,four],id)=>({name,two,four,id}));
function setCount(h,id){return gearTotals(h)['set'+id]||0}
function setHit(h,a,e,skill){
 const n=i=>setCount(h,i);
 return (e.mark&&n(1)>=2?1.15:1)*(a.inspired&&n(4)>=2?1.15:1)*
 (e.blind&&n(5)>=2?1.2:1)*(e.root&&n(6)>=2?1.18:1)*(e.expose&&n(7)>=2?1.15:1)*
 (e.chill&&n(8)>=2?1.15:1)*(e.chill&&skill&&n(8)>=4?1.25:1)*
 (a.guard&&n(11)>=4?1.35:1)*(e.silence&&n(12)>=2?1.2:1)
}
// One shared armory. Exploration relics have reserved storage independent of its limit.
function inventory(s){return s.bag.concat(s.vault||[])}
function t0Count(g){return g?.affixes?.filter(a=>a.tier===0).length||0}
function storage(s,g){return t0Count(g)?(s.vault??=[]):s.bag}
function full(s,g){return !t0Count(g)&&s.bag.length>=BAG_CAPACITY}
function assignSet(g,id){
 g.setId=id
 g.name=SETS[id].name+' '+EQUIPMENT_SLOTS.find(x=>x.id===g.slot).name
 return g
}
function awardSet(s,level){
 const id=dungeonAt(s.zone).terrain,record=(s.setDrops??={}),index=record[id]||0;
 const h=s.heroes.find(x=>x.id===s.setHunter)||s.heroes[index%4];
 const rand=seeded(s.nextId*197+s.zone*457+index),slots=EQUIPMENT_SLOTS.map(x=>x.id);
 const owned=slot=>[h.gear[slot],...inventory(s)].some(g=>g?.slot===slot&&g.setId===id);
 const missing=slots.filter(slot=>!owned(slot)),pool=missing.length?missing:slots;
 const slot=pool[Math.floor(rand()*pool.length)],rarity=lootRarity(rand,true,level);
 const g=fieldGear(s,h,slot,level,rarity==='common'?'uncommon':rarity,rand);
 record[id]=index+1;
 receiveGear(s,g);
 return g
}
function gearTotals(h){
 const items=EQUIPMENT_SLOTS.map(slot=>h.gear?.[slot.id]||null),cached=gearTotalsCache.get(h);
 if(cached&&items.every((g,i)=>g===cached.items[i]&&g?.affixes===cached.affixes[i]))return cached.totals;
 const totals=Object.fromEntries(AFFIXES.map(a=>[a.id,0]));for(const g of items)if(g)for(const a of AFFIXES)totals[a.id]+=g[a.id]||0;
 for(const g of items)if(SETS[g?.setId]){const k="set"+g.setId;totals[k]=(totals[k]||0)+1;totals.hasSet=true}
 gearTotalsCache.set(h,{items,affixes:items.map(g=>g?.affixes),totals});return totals;
}
function gearBonus(h,key){return gearTotals(h)[key]||0}
function trainingRank(h,id){return Math.max(0,h.trainingRanks?.[id]||0)}
function trainingValue(h,id){return id==='power'?5+Math.floor(h.level*.32):id==='guard'?3+Math.floor(h.level*.21):id==='vitality'?20+Math.floor(h.level*1.15):3}
function trainingCap(h,id){const t=TRAININGS.find(x=>x.id===id);return t?t.max+4*Math.floor(Math.max(0,h.level-1)/WORLD_LEVELS):0}
function trainCost(h,id='power'){if(trainingRank(h,id)>=trainingCap(h,id))return Infinity;return Math.round((80*Math.pow(trainingRank(h,id)+1,1.82)+18*h.level)*economyGrowth(h.level))}
function train(s,heroId,id='power'){const h=s.heroes.find(x=>x.id===heroId),t=TRAININGS.find(x=>x.id===id);if(!h||!t)return false;const cost=trainCost(h,id);if(!Number.isFinite(cost)||s.gold<cost)return false;const hp=stats(s,h).maxHP,mp=maxMP(h);h.trainingRanks||={};h.trainingRanks[id]=trainingRank(h,id)+1;s.gold-=cost;s.trainingGold=(s.trainingGold||0)+cost;chronicleRecognize(s,['trainingGold']);h.hp=Math.min(stats(s,h).maxHP,h.hp+Math.max(0,stats(s,h).maxHP-hp));h.mp=Math.min(maxMP(h),h.mp+Math.max(0,maxMP(h)-mp));log(s,def(h).name+' trained '+t.name+' · −'+cost+' gold.','good');return true}
const legacyBless=(s,id)=>s.ascension?.status==='converted'?0:s.bless[id];
function stats(s,h){const d=def(h),bonus=gearTotals(h),growth=statGrowth(h.level),carry=masteryBonus(h);
 const arc=s.dominion?.arcana,rune=arc?.runes[s.heroes.indexOf(h)],study=arc?.studies||[0,0,0];
 return {maxHP:Math.round((d.hp+(h.level-1)*12+h.skills[1]*d.skills[1][3]+bonus.hp+trainingRank(h,'vitality')*trainingValue(h,'vitality'))*(1+legacyBless(s,"life")*.08)*(1+.03*TradeSim.rank(s,3))*growth*(1+carry.hp/100)),atk:Math.round((d.atk+(h.level-1)*3+h.skills[0]*d.skills[0][3]+bonus.atk+trainingRank(h,'power')*trainingValue(h,'power'))*(1+legacyBless(s,"might")*.05)*(1+.02*TradeSim.rank(s,2))*(s.phase==="fight"&&s.combat?.rallied?1.6:1)*growth*(1+carry.atk/100)),def:Math.round((d.def+Math.floor((h.level-1)*1.2)+h.skills[2]*d.skills[2][3]+bonus.def+trainingRank(h,'guard')*trainingValue(h,'guard'))*(1+.03*TradeSim.rank(s,1))*(s.phase==="fight"&&s.combat?.rallied?1.35:1)*growth*(1+carry.def/100)),
 crit:Math.min(55,8+2*TradeSim.rank(s,4)+bonus.crit),critPower:Math.min(150,50+bonus.critPower+study[0]*2+(rune===1?DominionSim.runeValue(arc,0):0)),heal:Math.min(100,bonus.heal+study[2]*2+(rune===3?DominionSim.runeValue(arc,2):0)),pierce:Math.min(75,bonus.pierce),resist:Math.min(45,bonus.resist+study[1]+(rune===2?DominionSim.runeValue(arc,1):0)),regen:Math.min(4,bonus.regen)}
}
const xpNeed=h=>xpNeedAt(h.level);
const partyLevel=s=>Math.min(...s.heroes.map(h=>h.level));
const biomeZones=(biome,w=0)=>w===0?(BIOME_ZONES[biome]||[]):worldDungeons(w).filter(d=>d.terrain===biome).map(d=>d.id);
function biomeCompleted(s,biome,w=0){const zs=biomeZones(biome,w);return zs.length>0&&zs.every(z=>s.clears[z]>0)}
// Regional crystal art palettes, not individual world-shards.
const SHARDS=[
 {name:'Verdant Shard',color:'#62d78c',light:'#c9ffac',deep:'#1c7550',tip:'#efffba',glow:'#72f1a1',width:.27,tilt:1},
 {name:'Moonveil Shard',color:'#ada8ee',light:'#e0e5ff',deep:'#61529e',tip:'#fff8fc',glow:'#bdc0ff',width:.18,tilt:0},
 {name:'Gravebloom Shard',color:'#b26de8',light:'#dea7ff',deep:'#4e2a80',tip:'#c3ffe7',glow:'#c77bf3',width:.32,tilt:-2},
 {name:'Emberheart Shard',color:'#f89645',light:'#ffdeb0',deep:'#b0362f',tip:'#fff4aa',glow:'#ff9b46',width:.27,tilt:3},
 {name:'Starwoven Shard',color:'#8aa5fc',light:'#d3e4ff',deep:'#4253b8',tip:'#fff2bf',glow:'#88aaff',width:.20,tilt:-1},
 {name:'Duskwatch Shard',color:'#c768ae',light:'#f7b5d7',deep:'#66284f',tip:'#f6d4fa',glow:'#ef75c1',width:.22,tilt:3},
 {name:'Reedlight Shard',color:'#3fc8aa',light:'#b4ffe0',deep:'#227c78',tip:'#e6ffb2',glow:'#45edbd',width:.34,tilt:-2},
 {name:'Sunscar Shard',color:'#e9b94f',light:'#fff0a4',deep:'#aa6535',tip:'#fffbe2',glow:'#ffce60',width:.26,tilt:2},
 {name:'Frostheart Shard',color:'#72cdef',light:'#d2f8ff',deep:'#386cbe',tip:'#ffffff',glow:'#97eaff',width:.17,tilt:0},
 {name:'Pearlreef Shard',color:'#f399be',light:'#ffe0ed',deep:'#3a94ad',tip:'#f8fff3',glow:'#72e5d7',width:.31,tilt:2},
 {name:'Sporelight Shard',color:'#d98af0',light:'#f6cdfa',deep:'#7052bc',tip:'#e1ffa8',glow:'#de95ff',width:.37,tilt:-3},
 {name:'Prismfall Shard',color:'#78dcf5',light:'#b5fff1',deep:'#ac73d8',tip:'#fff4c4',glow:'#a0defb',width:.21,tilt:2},
 {name:'Evershade Shard',color:'#9676de',light:'#d2b8ff',deep:'#3b367f',tip:'#ffe6aa',glow:'#b087f6',width:.24,tilt:-2}
];
function liberationReward(biome,w=0){return {gold:Math.round((500+biome*650+w*3000)*economyGrowth(w*WORLD_LEVELS+1)),crystals:8+biome*2+w*4}}
const JOBS=[
 ...HEROES.map(h=>({id:h.id,name:h.job,base:h.id,color:h.color,biome:-1,trait:AIText(h.id)})),
 ...[
 ['grove','Grovekeeper','healer','Every 6 rounds, restore 5% HP to the most wounded ally.'],
 ['moon','Moonstalker','ranger','Attacks deal 30% more damage to marked enemies.'],
 ['grave','Grave Knight','sword','Recover 8% of damage dealt as HP.'],
 ['ash','Pyromancer','mage','Spells deal 16% more damage.'],
 ['star','Starseer','healer','Every 5 rounds, restore 3 MP to the party.'],
 ['shade','Nightblade','ranger','Deal 35% more damage to enemies below half health.'],
 ['marsh','Mire Witch','mage','Basic attacks chill the target for 3 rounds.'],
 ['sand','Dune Sentinel','sword','Take 25% less damage while guarding.'],
 ['ice','Frostweaver','mage','Deal 32% more damage to chilled enemies.'],
 ['tide','Tidecaller','healer','Healing spells also ward their targets for 2 rounds.'],
 ['spore','Spore Archer','ranger','Basic attacks mark their targets for 3 rounds.'],
 ['prism','Prism Knight','sword','Every 6 rounds, ward the party for 2 rounds.'],
 ['void','Void Scholar','mage','Recover 3 extra MP per basic attack.']
 ].map(([id,name,base,trait],biome)=>({id,name,base,trait,biome,color:SHARDS[biome].color}))
];
function AIText(id){return {sword:'Guard allies and draw enemies into melee.',mage:'Chill dangerous foes and blast clusters.',ranger:'Hunt weakened targets with ranged attacks.',healer:'Heal wounds and protect allies with wards.'}[id]}
const JOB_INDEX=Object.fromEntries(JOBS.map(j=>[j.id,j]));
// The founding arts are already unique. Give each its own mastery effect;
// crystal jobs use their fully independent kits in jobs.js.
const FOUNDING_BRANCHES={
 sword:[['Shield Formation','+1 ally ward round per 3 ranks'],['Ironclad Edge','+2 percentage points of armor penetration per rank'],['Crescent Technique','+3% attack power to Crescent Slash per rank']],
 mage:[['Falling Stars','+3% attack power to Starfire splash per rank'],['Winter Rune','+1 chill round per 3 ranks'],['Rift Weaving','+3% attack power to Rift Bolt per rank']],
 ranger:[['Split Arrow','+3% attack power to the second shot per rank'],['Tracker’s Eye','+1 mark round per 3 ranks'],['Rain of Arrows','+3% attack power to Volley per rank']],
 healer:[['Hallowed Ground','+3% attack power to Sanctuary healing per rank'],['Beacon of Mercy','+3% attack power to Dawnlight healing per rank'],['Luminous Aegis','+1 ward round per 3 ranks']]
};
const JOB_ABILITIES={},JOB_PASSIVES={};
for(const j of JOBS){
 const base=HEROES.find(h=>h.id===j.base),advanced=JobKits.JOB_KITS[j.id];
 JOB_ABILITIES[j.id]=advanced||ABILITIES[j.base].map((a,i)=>({...a,passive:FOUNDING_BRANCHES[j.id][i][0],effect:FOUNDING_BRANCHES[j.id][i][1]}));
 JOB_PASSIVES[j.id]=base.skills.map(x=>[...x]);
 JOB_ABILITIES[j.id].forEach((a,i)=>{
  MP_COST[a.id]=a.mp;
  const k=TREE_BRANCHES[j.base][i],old=base.skills[k],unit=k===0?'attack and healing power':k===1?'maximum HP':'defense';
  JOB_PASSIVES[j.id][k]=[a.passive,'+'+old[3]+' '+unit+' per rank. '+a.effect+' (first 10 ranks).',old[2],old[3]];
 })
}
function branchRank(h,id){
 const a=activeAbilities(h),i=a.findIndex(x=>x.id===id);
 return i<0?0:Math.min(10,Math.max(0,h.skills?.[TREE_BRANCHES[h.classId||h.id][i]]||0))
}
// Preserve learned slots, cooldowns and auto-use preferences when upgrading an
// old save, including inactive jobs. Old talent SP is returned to that job.
function migrateJobKits(s){
 if(s.jobKitVersion===1)return;
 function convert(record,j,active){
  if(!record||!j)return 0;
  const old=ABILITIES[j.base],next=JOB_ABILITIES[j.id],advanced=j.biome>=0;
  const remap=(map,fallback)=>Object.fromEntries(next.map((a,i)=>[a.id,map?.[a.id]??map?.[old[i].id]??fallback]));
  if(record.abilityRanks)record.abilityRanks=remap(record.abilityRanks,0);
  if(record.abilityAuto)record.abilityAuto=remap(record.abilityAuto,true);
  if(record.abilityUses)record.abilityUses=advanced?Object.fromEntries(next.map(a=>[a.id,record.abilityUses[a.id]??0])):remap(record.abilityUses,0);
  if(active?.cooldowns)active.cooldowns=remap(active.cooldowns,0);
  const refund=talentRefund(record);
  if(refund)record.points=(record.points||0)+refund;
  delete record.talents;
  return refund
 }
 let refund=0;
 for(const h of s.heroes){
  refund+=convert(h,jobOf(h),s.combat?.party?.find(x=>x.id===h.id));
  for(const [key,record] of Object.entries(h.jobBook||{}))refund+=convert(record,JOB_INDEX[key]);
  h.mp=clamp(h.mp,0,maxMP(h))
 }
 s.jobKitVersion=1;
 if(refund)log(s,'The company’s skill trees have changed. '+refund+' SP returned to the corresponding jobs.','rare');
}

const TARGETS=['Instinct','Nearest','Weakest','Support','Boss','Retinue'],FORMATIONS=['Balanced','Phalanx','Spread'];
function jobOf(h){return JOB_INDEX[h.jobId]||JOB_INDEX[h.classId||h.id]}
function jobOpen(s,j){return j.biome<0||!!s.jobCrystals?.[j.id]}
function grantJob(s,b,silent=false){
 const j=JOBS[b+4];if(!j)return;
 s.jobCrystals??={};s.jobCrystals[j.id]=(s.jobCrystals[j.id]||0)+1;
 if(!silent){s.lastCrystal=j.id;log(s,'◆ '+j.name+' job crystal · '+BIOMES[b],'rare')}
}
function changeJob(s,id,key){
 migrateJobKits(s);
 const h=s.heroes.find(x=>x.id===id),j=JOBS.find(x=>x.id===key);
 if(!h||!j||!jobOpen(s,j)||jobOf(h)===j)return false;
 if(s.phase==='fight'&&gkSelection(h)&&(jobOf(h).id==='grave'||j.id==='grave'))return false;
 if(s.phase==='fight'&&vgSelection(h)&&(jobOf(h).id==='sword'||j.id==='sword'))return false;
 if(s.phase==='fight'&&arcSelection(h)&&(jobOf(h).id==='mage'||j.id==='mage'))return false;
 if(s.phase==='fight'&&luSelection(h)&&(jobOf(h).id==='healer'||j.id==='healer'))return false;
 if(s.phase==='fight'&&moSelection(h)&&(jobOf(h).id==='moon'||j.id==='moon'))return false;
 if(s.phase==='fight'&&pyrSelection(h)&&(jobOf(h).id==='ash'||j.id==='ash'))return false;
 if(s.phase==='fight'&&wfSelection(h)&&(jobOf(h).id==='ranger'||j.id==='ranger'))return false;
 if(s.phase==='fight'&&grSelection(h)&&(jobOf(h).id==='grove'||j.id==='grove'))return false;
 if(h.vanguardReset||h.arcanistReset||h.wayfarerReset||h.healerReset||h.groveReset||h.moonReset||h.graveReset||h.pyromancerReset)return false;
 if(jobOf(h).id==='moon')moClear(s,h);
 const unit=s.combat.party.find(u=>u.id===id),old=activeAbilities(h),hp=h.hp/stats(s,h).maxHP,mp=h.mp/maxMP(h);
 if(jobOf(h).id==='grove')grClear(s,h);
 const transfer=map=>Object.fromEntries(JOB_ABILITIES[j.id].map((a,i)=>[a.id,map[old[i].id]||0]));
 h.jobBook??={};
 h.jobBook[jobOf(h).id]=Object.fromEntries(JOB_FIELDS.filter(k=>k!=='jobHalf'||h[k]!==undefined).map(k=>[k,h[k]]));
 unit.cooldowns=transfer(unit.cooldowns);delete unit.grave;
 h.classId=j.base;h.jobId=j.id;
 const record=h.jobBook[j.id]||{points:1,skills:[0,0,0],abilityRanks:abilityMap(h,0),abilityAuto:abilityMap(h,true),abilityUses:abilityMap(h,0),jobWins:0};
 for(const key of JOB_FIELDS){if(key==='jobHalf'&&record[key]===undefined)delete h[key];else h[key]=record[key]}
 delete h.jobBook[j.id];
 h.hp=hp>0?Math.max(1,Math.floor(hp*stats(s,h).maxHP)):0;h.mp=Math.floor(mp*maxMP(h));
 log(s,def(h).name+' took up the '+j.name+' crystal.','good');return true
}
const ROLES=['Guardian','Shaman','Assassin','Hexer','Artillery','Devourer','Nullifier','Berserker'];
const ROLE_INFO=['Shields nearby allies','Mends wounded allies','Hunts the back line','Drains mana','Fires long-range volleys','Grows stronger as allies fall','Strips wards and guard','Enrages below half HP'];
function arrange(s){
 for(const [i,u] of s.combat.party.entries()){
 const front=def(s.heroes[i]).id==='sword';
 if(s.formation==='Phalanx'){u.x=front?32:17;u.y=22+i*8}
 if(s.formation==='Spread'){u.x=front?29:9;u.y=[5,65,23,47][i]}
 u.px=u.x;u.py=u.y
 }
}
function prepareBattle(s){
 const c=s.combat,d=dungeonAt(s.zone),b=d.terrain,guardian=s.enemy.boss&&biomeZones(b,worldIndex(s.zone)).at(-1)===s.zone;
 c.guardian=guardian?b:-1;c.metrics={taken:0,healed:0,stuns:0,drained:0,mended:0,blocked:0};
 arrange(s);
 if(s.zone<4||s.expeditionMode==='recovery')return;
 for(const [i,e] of c.enemies.entries()){
 if(e.boss)continue;
 const structured=s.expeditionMode==='progression'&&dungeonClass(s.zone)==='Liberation'&&['Boss','Elite'].includes(c.encounterTier);
  const pair=(s.zone+s.stage+s.floor)%4,combos=[['Guardian','Artillery'],['Shaman','Berserker'],['Assassin','Hexer'],['Nullifier','Devourer']];
  const ordinal=i-(s.enemy.boss?1:0);
  e.role=structured&&ordinal<2?combos[pair][ordinal]:ROLES[(s.zone+s.stage+i+s.floor*3)%8];
 if(e.role==='Artillery')e.range=52;
 }
}
function priority(a,h,alive){
 let pool=alive;
 if(h.target==='Support')pool=alive.filter(e=>['Shaman','Guardian','Hexer'].includes(e.role));
 else if(h.target==='Boss')pool=alive.filter(e=>e.boss);
 else if(h.target==='Retinue')pool=alive.filter(e=>!e.boss);
 else if(h.target==='Weakest')return alive.slice().sort((x,y)=>x.hp-y.hp)[0];
 else if(h.target!=='Nearest')return null;
 return pool.slice().sort((x,y)=>dist(a,x)-dist(a,y))[0]
}
function recordFight(s,lost){
 const c=s.combat,m=c.metrics,foes=c.enemies.filter(e=>e.hp>0);
 const hint=m.mended>s.enemy.maxHP*.08?'Focus support enemies to stop healing.':m.blocked>s.enemy.maxHP*.08?'Target support or the retinue to break protection.':m.stuns>=4?'Frequent stuns cut your attack time. Train guard and vitality or bring a healer.':m.drained>20?'Hexers drained your mana. Focus support or train focus.':lost?'The party ran out of time. Improve weapons and power or focus weakened targets.':'The company held the field.';
 const report={zone:s.zone,round:s.round,lost,hint,foes:foes.length,left:clamp(Math.ceil(100*s.enemy.hp/s.enemy.maxHP),0,100),...m,guardian:c.guardian,...(c.arcanistMetrics?{arcanistMetrics:c.arcanistMetrics}:{}),...(c.wayfarerMetrics?{wayfarerMetrics:c.wayfarerMetrics}:{}),...(c.moonstalkerMetrics?{moonstalkerMetrics:c.moonstalkerMetrics}:{}),...(c.grovekeeperMetrics?{grovekeeperMetrics:c.grovekeeperMetrics}:{})};
 s.lastBattle=report;if(lost)s.lastDefeat=report;for(const h of s.heroes)moClear(s,h);
}

function liberatedCount(s,w=0){return BIOMES.filter((_,i)=>biomeCompleted(s,i,w)).length}
function worldShardReward(w){return {gold:Math.round(25000*(w+1)*economyGrowth((w+1)*WORLD_LEVELS)),crystals:100+40*w}}
function restoreWorld(s,w){if(!worldCompleted(s,w)||s.restoredWorlds?.[w])return false;s.restoredWorlds||={};s.restoredWorlds[w]=true;chronicleRecognize(s,['worlds']);
 const r=worldShardReward(w);s.gold+=r.gold;s.totalGold+=r.gold;s.crystals+=r.crystals;log(s,'✦ WORLD RESTORED! '+worldName(w)+' rejoins the Crystal. +'+r.gold+' gold · +'+r.crystals+' crystals · +10% permanent battle gold.','rare');return true}
function liberate(s,biome,w=0){const key=w*BIOMES.length+biome;if(!biomeCompleted(s,biome,w)||s.liberated?.[key])return false;s.liberated||={};s.liberated[key]=true;chronicleRecognize(s,['biomes']);grantJob(s,biome);const r=liberationReward(biome,w);s.gold+=r.gold;s.totalGold+=r.gold;s.crystals+=r.crystals;log(s,'✦ '+biomeName(biome,w)+' LIBERATED in '+worldName(w)+' · +'+r.gold+' gold · +'+r.crystals+' crystals.','rare');restoreWorld(s,w);return true}
const goldBoost=s=>1+(s.guideGold||0)*.01+.04*TradeSim.rank(s,0)+legacyBless(s,"wealth")*.12+Object.keys(s.liberated||{}).length*.03+worldsRestored(s)*.10;
const RETREAT_ROUNDS=130,RALLY_EXTENSION=40;
function retreatLimit(s){return RETREAT_ROUNDS+(s.combat.rallied?RALLY_EXTENSION:0)}
const EXPEDITION_RULES=Object.freeze({retryClears:3,retryImprovement:1.15,maxAutoRetries:2,nearMissClears:2,nearMissHP:25,nearMissImprovement:1.08,severeMissHP:50,severeMissClears:4,severeMissImprovement:1.25,eliteHP:1.03,bossHP:1.04,bossPhaseHP:.50,bossPhaseSpecial:1.10});
const EXPEDITION_ORDERS=['Advance','Consolidate','Harvest'];
function bossIntent(e){if(!e?.boss||e.hp<=0)return '';const x=species.get(e.name),name=bossPatterns[x?.boss?pattern(x):0].name;return e.cd===1?(e.attackCount%2===1?'Preparing '+name:'Preparing strike'):''}
function dungeonClass(z){const d=dungeonAt(z);return !d?'Unknown':z<3?'Introduction':biomeZones(d.terrain,worldIndex(z)).at(-1)===z?'Liberation':d.localIndex===0?'Foothold':d.localIndex%4===3?'Stronghold':'Frontier'}
function encounterTier(s){const r=currentRoom(s);return s.expeditionMode==='recovery'||s.zone<4?'Basic':r.kind==='boss'?'Boss':r.kind==='elite'||r.kind==='stairs'?'Elite':'Standard'}
function expeditionOrder(s){return s.autoRoute===false?'Harvest':s.expeditionOrder==='Consolidate'?'Consolidate':'Advance'}
function readiness(s){return s.heroes.reduce((n,h)=>{const v=stats(s,h);return n+(Math.log(Math.max(1,v.atk))+Math.log(Math.max(1,v.def))+Math.log(Math.max(1,v.maxHP)))/12},0)}
function retryReady(s){const q=s.stall;if(!q||expeditionOrder(s)==='Consolidate'||q.retrying||(q.autoRetries||0)>=EXPEDITION_RULES.maxAutoRetries)return false;const n=q.recoveryClears||0,base=q.readiness;if(!Number.isFinite(base))return false;const improvement=readiness(s)-base;const r=EXPEDITION_RULES;return q.left>r.severeMissHP?n>=r.severeMissClears&&improvement>=Math.log(r.severeMissImprovement):q.left<=r.nearMissHP?n>=r.nearMissClears&&improvement>=Math.log(r.nearMissImprovement):n>=r.retryClears&&improvement>=Math.log(r.retryImprovement)}
function setExpeditionOrder(s,order){migrate(s);if(!EXPEDITION_ORDERS.includes(order))return false;if(order==='Harvest'){if(!biomeCompleted(s,s.farmBiome,s.farmWorld??0))return false;s.autoRoute=false}else{s.autoRoute=true;s.farmBiome=null}s.expeditionOrder=order;s.stall=null;log(s,order+' order selected for the next expedition.','good');return true}
function retreatNative(s){if(s.phase!=='fight')return false;const order=expeditionOrder(s),wasRecovery=s.expeditionMode==='recovery',candidate=firstUncleared(s),prior=s.stall;
 const target=prior?.zone??(order==='Harvest'||s.expeditionMode==='progression'||candidate<0?s.zone:candidate),failedLevel=s.expeditionLevel;
 s.stall={zone:target,attempts:Math.min(Number.MAX_SAFE_INTEGER,(prior?.attempts||0)+1),recoveryLevel:Math.max(1,wasRecovery?failedLevel-3:Math.min(partyLevel(s),dungeonAt(s.zone).lvl)-2),recoveryClears:0,autoRetries:prior?.autoRetries||0,readiness:wasRecovery&&prior?prior.readiness??readiness(s):readiness(s),left:wasRecovery&&prior?prior.left??100:clamp(Math.ceil(100*s.enemy.hp/s.enemy.maxHP),0,100),retrying:false};
 s.failed=true;s.retreats++;s.expeditionOrder=order;
 log(s,'Expedition stalled. Returning safely to recovery farming. '+(order!=='Consolidate'?'Bounded retries require recovery clears and improved readiness.':'Your chosen expedition order is retained.'),'bad');phase(s,'exit',exitTime(s));return true}
function resumeProgression(s){if(!s.stall)return false;return setExpeditionOrder(s,'Advance')}

function farmBudget(level){return Math.round(xpNeedAt(level)/Math.min(4,1+Math.max(0,level-6)/6))}
function currentBudget(s){return s.expeditionBudgetOverride??(s.expeditionMode==='recovery'?Math.round(farmBudget(s.expeditionLevel)*.75):s.expeditionMode==='farm'?farmBudget(s.expeditionLevel):expeditionBudget(s.zone))}
const CASTLE_TIERS=[{name:'Weathered Keep',min:0},{name:'Restored Keep',min:1},{name:'Fortified Hold',min:6},{name:'Royal Bastion',min:16},{name:'Crystal Palace',min:31},{name:'Sunheart Citadel',min:51}];
function revelationCount(s){return s.ascension?.status==='converted'&&s.ascension.conversionMarker===1?s.ascension.knownPatterns.length:0}
function castleStage(s){
 const converted=s.ascension?.status==='converted'&&s.ascension.conversionMarker===1;
 const ranks=Object.values(converted?s.ascension.archive.ranks:s.bless).reduce((a,b)=>a+b,0);
 let index=0;for(let i=1;i<CASTLE_TIERS.length;i++)if(ranks>=CASTLE_TIERS[i].min)index=i;
 if(!converted)return {...CASTLE_TIERS[index],index,ranks,next:CASTLE_TIERS[index+1]||null};
 const count=revelationCount(s),thresholds=ascension().PROVISIONAL.visualDiscoveryStages,discoveryStage=thresholds.filter(n=>count>=n).length;
 index=Math.max(s.ascension.archive.castleStage,discoveryStage);
 return {...CASTLE_TIERS[index],index,ranks,next:CASTLE_TIERS[index+1]||null,revelationCount:count,nextDiscovery:thresholds[index]??null,legacyFloor:s.ascension.archive.castleStage};
}

function log(s,text,type=''){s.log.unshift({text,type});if(s.log.length>24)s.log.length=24}
const WORLD_POINTS=[[53,53],[104,42],[157,55],[201,40],[192,110],[113,121]];
const TOWN=[39,116];
const PHASES=['travel','explore','fight','loot','descend','exit','return','rest'];
// Shared with the renderer: direct straight-line movement in each freely traversable
// regional map, with edge crossings when the destination belongs to another map.
const pointCache=new Map();
function regionPoints(w,r){const key=w+':'+r;if(!pointCache.has(key)){pointCache.set(key,Atlas.biomePoints(r,BIOME_COUNTS[r],w));if(pointCache.size>130)pointCache.delete(pointCache.keys().next().value)}return pointCache.get(key)}
function mapLocation(z){const d=dungeonAt(z),world=worldIndex(z);return {world,region:d.terrain,point:regionPoints(world,d.terrain)[d.localIndex+1]}}
function planJourney(from,to){
 const end=mapLocation(to),start=from===null?{...end,point:regionPoints(end.world,end.region)[0]}:mapLocation(from),legs=[];
 const add=(loc,a,b)=>legs.push({world:loc.world,region:loc.region,from:[...a],to:[...b],duration:Math.max(3,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/20))});
 if(start.world===end.world&&start.region===end.region)add(end,start.point,end.point);
 else {const forward=to>from,right=forward?375:9,left=forward?9:375;add(start,start.point,[right,start.point[1]]);add(end,[left,end.point[1]],end.point)}
 return {from,to,legs,total:legs.reduce((n,l)=>n+l.duration,0)}
}
function startTravel(s,from){s.journey=planJourney(from,s.zone);phase(s,'travel',s.journey.total)}
function travelPosition(s,sub=0){
 const location=mapLocation(s.zone);
 if(s.phase!=='travel'||!s.journey||s.journey.to!==s.zone)return {...location,leg:null};
 const legs=s.journey.legs;let elapsed=clamp(s.phaseTotal-s.phaseLeft+sub,0,s.journey.total);
 for(let i=0;i<legs.length;i++){const l=legs[i];if(elapsed<l.duration||i===legs.length-1){const t=clamp(elapsed/l.duration,0,1);return {world:l.world,region:l.region,point:[l.from[0]+(l.to[0]-l.from[0])*t,l.from[1]+(l.to[1]-l.from[1])*t],leg:l}}elapsed-=l.duration}
 return {...location,leg:null};
}
function phase(s,name,duration){s.combatElapsed=0;s.phase=name;s.phaseLeft=duration;s.phaseTotal=duration}
function seeded(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}}
function randomInt(rand,a,b){return a+Math.floor(rand()*(b-a+1))}
const neighborDirs=[[1,0],[-1,0],[0,1],[0,-1]];
function generateFloor(rand,count,finalFloor){
 const root={id:0,x:0,y:randomInt(rand,0,2),parent:-1,kind:'encounter',enemy:randomInt(rand,0,2),shape:randomInt(rand,0,2)};
 const cells=[root],used=new Set([root.x+','+root.y]);
 while(cells.length<count){const options=[];for(const cell of cells)for(const [dx,dy] of neighborDirs){const x=cell.x+dx,y=cell.y+dy;if(x>=0&&x<4&&y>=0&&y<3&&!used.has(x+','+y))options.push({x,y,parent:cell.id})}
 const choice=options[randomInt(rand,0,options.length-1)],r={...choice,id:cells.length,kind:'encounter',enemy:randomInt(rand,0,2),shape:randomInt(rand,0,2)};cells.push(r);used.add(r.x+','+r.y)}
 const order=[];function visit(id){order.push(id);const children=cells.filter(r=>r.parent===id).sort((a,b)=>a.id-b.id);for(let i=children.length-1;i>0;i--){const j=randomInt(rand,0,i);[children[i],children[j]]=[children[j],children[i]]}children.forEach(r=>visit(r.id))}visit(0);
 for(let i=1;i<order.length-1;i++){const r=cells[order[i]],q=rand();r.kind=q<.10?'cache':q<.17?'shrine':q<.26?'elite':'encounter'}
 cells[order.at(-1)].kind=finalFloor?'boss':'stairs';return {cells,order};
}
function generateLayout(z,seed){const d=dungeonAt(z),rand=seeded(seed),n=randomInt(rand,d.minFloors,d.maxFloors),floors=[];for(let i=0;i<n;i++)floors.push(generateFloor(rand,randomInt(rand,d.minRooms,d.maxRooms),i===n-1));return {seed:seed>>>0,floors}}
function newExpedition(s,rand=Math.random){s.layout=generateLayout(s.zone,(rand()*4294967296)>>>0);s.floor=0;s.stage=0;s.roomsDone=0;s.floorsDone=0;s.layoutVersion=1;s.expeditionBaseXP=0;}
function floorPlan(s){return s.layout.floors[s.floor]}
function currentRoom(s){const f=floorPlan(s);return f.cells[f.order[s.stage]]}
function revealedRoomIds(s){const f=floorPlan(s);return f.order.slice(0,s.stage+1)}
function totalRooms(s){return s.layout.floors.reduce((n,f)=>n+f.cells.length,0)}
// Orthogonal connected tree: route through actual corridors, including backtracking.
function roomPath(f,from,to){if(from===to)return [from];const queue=[[from]],seen=new Set([from]);while(queue.length){const p=queue.shift(),id=p.at(-1);const adjacent=f.cells.filter(r=>r.parent===id||f.cells[id].parent===r.id);for(const r of adjacent){if(seen.has(r.id))continue;const next=[...p,r.id];if(r.id===to)return next;seen.add(r.id);queue.push(next)}}return [from]}
function moveTime(s){const f=floorPlan(s);return s.stage===0?3:Math.max(2,2*roomPath(f,f.order[s.stage-1],f.order[s.stage]).length-2)}
function exitTime(s){const f=floorPlan(s);return Math.max(3,2*roomPath(f,f.order[s.stage],0).length)}
function layoutValid(l){return l&&Number.isInteger(l.seed)&&Array.isArray(l.floors)&&l.floors.length>=1&&l.floors.length<=3&&l.floors.every((f,i)=>Array.isArray(f.cells)&&f.cells.length>=5&&f.cells.length<=8&&Array.isArray(f.order)&&f.order.length===f.cells.length&&new Set(f.order).size===f.cells.length&&f.order[0]===0&&new Set(f.cells.map(r=>r.x+','+r.y)).size===f.cells.length&&f.cells.every((r,j)=>r.id===j&&Number.isInteger(r.x)&&Number.isInteger(r.y)&&r.x>=0&&r.x<4&&r.y>=0&&r.y<3&&(j===0?r.parent===-1:Number.isInteger(r.parent)&&r.parent>=0&&r.parent<j&&Math.abs(f.cells[r.parent].x-r.x)+Math.abs(f.cells[r.parent].y-r.y)===1)&&['encounter','elite','cache','shrine','stairs','boss'].includes(r.kind))&&f.order.every(id=>Number.isInteger(id)&&id>=0&&id<f.cells.length)&&f.cells[f.order.at(-1)].kind===(i===l.floors.length-1?'boss':'stairs'))}
// CBT-003F: existing monotonic save ledgers remain authoritative; new counters
// are explicitly bounded to the period in which they were actually observed.
const CHRONICLE_VERSION=1;
const CHRONICLE_DEEDS=Object.freeze([
 ['first_enemy','First Light','Deed','kills',1,'emblem','First Light seal'],
 ['first_conquest','The First Road','Deed','conquests',1,'archive','Expedition archive','expedition_archive'],
 ['ten_conquests','Roadmaker','Milestone','conquests',10,'title','Roadmaker'],
 ['hundred_conquests','Crystal Vanguard','Legacy','conquests',100,'title','Crystal Vanguard'],
 ['first_biome','Land Reclaimed','Milestone','biomes',1,'emblem','Restoration seal'],
 ['thirteen_biomes','Keeper of Lands','Legacy','biomes',13,'title','Keeper of Lands'],
 ['first_world','World Restored','Legacy','worlds',1,'archive','World archive','world_archive'],
 ['three_worlds','Shardwalker','Legacy','worlds',3,'title','Shardwalker'],
 ['ten_worlds','Beyond the Horizon','Eternal','worlds',10,'emblem','Horizon seal'],
 ['seven_species','Field Scholar','Deed','species',7,'emblem','Scholar seal'],
 ['all_species','Living Encyclopedia','Legacy','species',91,'title','Living Encyclopedia'],
 ['first_mastery','True Mastery','Milestone','masteries',1,'archive','Mastery hall','mastery_hall'],
 ['four_masteries','Fourfold Mastery','Legacy','masteries',4,'emblem','Fourfold seal'],
 ['all_jobs_one','Universal Champion','Eternal','maxHeroMasteries',17,'title','Universal Champion'],
 ['all_jobs_party','Crystal Pantheon','Eternal','masteries',68,'emblem','Pantheon seal'],
 ['first_relic','Unblemished','Milestone','relics',1,'archive','Relic archive','relic_archive'],
 ['ten_relics','Relic Keeper','Legacy','relics',10,'title','Relic Keeper'],
 ['thousand_kills','Unbroken Company','Milestone','kills',1000,'title','Unbroken Company'],
 ['ten_thousand_kills','Ever Vigilant','Legacy','kills',10000,'emblem','Vigilant seal'],
 ['first_training','Invested in Tomorrow','Deed','trainingGold',1,'emblem','Training seal'],
 ['fortified_keep','Fortified Dominion','Milestone','castleRanks',6,'title','Keepwarden'],
 ['guild_expert','Guild Artisan','Milestone','maxGuildRank',35,'title','Guild Artisan'],
 ['perfect_temper','Perfect Temper','Milestone','perfectBatches',1,'emblem','Forge seal']
].map(([id,name,tier,metric,need,rewardType,reward,feature])=>Object.freeze({id,name,tier,metric,need,rewardType,reward,...(feature?{feature}:{})})));
const CHRONICLE_INDEX=new Map(CHRONICLE_DEEDS.map(d=>[d.id,d]));
const CHRONICLE_COUNTERS=['combatSeconds','victories','frontier','repeat','harvest','recovery','practice'];
const countSafe=n=>Number.isSafeInteger(n)&&n>=0;
const observed=n=>countSafe(n)?n:0;
const lifetimeAmount=n=>Number.isFinite(n)&&n>=0?n:0;
const bumpChronicle=(s,key)=>{if(s.chronicle)s.chronicle[key]=Math.min(Number.MAX_SAFE_INTEGER,s.chronicle[key]+1)};
function chronicleMetric(s,metric){
 switch(metric){
  case 'kills':return observed(s.totalKills);
  case 'conquests':return Object.values(s.clears||{}).filter(n=>n>0).length;
  case 'biomes':return Object.values(s.liberated||{}).filter(Boolean).length;
  case 'worlds':return Object.values(s.restoredWorlds||{}).filter(Boolean).length;
  case 'species':return fieldGuide.flat().filter(x=>s.kills?.[x.name]>0).length;
  case 'masteries':return s.heroes.reduce((n,h)=>n+mastered(h).length,0);
  case 'maxHeroMasteries':return Math.max(0,...s.heroes.map(h=>mastered(h).length));
  case 'trainingGold':return lifetimeAmount(s.trainingGold);
  case 'castleRanks':return Object.values(s.ascension?.status==='converted'?s.ascension.archive.ranks:s.bless||{}).reduce((n,x)=>n+observed(x),0);
  case 'maxGuildRank':return Math.max(0,...(s.dominion?.trades||[]).map(TradeSim.level));
  case 'perfectBatches':return observed(s.forge?.perfect);
  case 'relics':return Math.min(Number.MAX_SAFE_INTEGER,observed(s.t0Found)+observed(s.chronicle?.relicExtra));
  default:return 0;
 }
}
function chronicleRecognize(s,metrics=null,retro=false){
 const c=s.chronicle;if(!c)return;
 const cache={};
 for(const d of CHRONICLE_DEEDS){
  if(Object.hasOwn(c.earned,d.id)||metrics&&!metrics.includes(d.metric))continue;
  const n=cache[d.metric]??(cache[d.metric]=chronicleMetric(s,d.metric));
  if(n>=d.need)c.earned[d.id]=retro?null:observed(s.seconds);
 }
}
function initChronicle(s,fresh=false){
 if(s.chronicle!==undefined)return;
 const carried=new Set([...inventory(s),...s.heroes.flatMap(h=>Object.values(h.gear||{}))].filter(g=>g&&t0Count(g)>0).map(g=>g.id));
 s.chronicle={version:CHRONICLE_VERSION,since:observed(s.seconds),legacy:!fresh,relicExtra:Math.max(0,carried.size-observed(s.t0Found)),earned:{},title:null,...Object.fromEntries(CHRONICLE_COUNTERS.map(k=>[k,0]))};
 chronicleRecognize(s,null,!fresh);
}
const CHRONICLE_FIELDS=new Set(['version','since','legacy','relicExtra','earned','title',...CHRONICLE_COUNTERS]);
function validChronicle(s){
 const c=s.chronicle;if(c===undefined)return true;
 if(!c||Object.keys(c).some(k=>!CHRONICLE_FIELDS.has(k))||c.version!==CHRONICLE_VERSION||!countSafe(c.since)||c.since>observed(s.seconds)||typeof c.legacy!=='boolean'||!c.legacy&&c.since!==0||!countSafe(c.relicExtra)||!CHRONICLE_COUNTERS.every(k=>countSafe(c[k]))||!c.earned||typeof c.earned!=='object'||Array.isArray(c.earned))return false;
 if(c.combatSeconds>observed(s.seconds)-c.since||Math.min(Number.MAX_SAFE_INTEGER,c.frontier+c.repeat+c.harvest+c.recovery+c.practice)>c.victories)return false;
 if(!Object.entries(c.earned).every(([id,at])=>CHRONICLE_INDEX.has(id)&&(at===null?c.legacy:countSafe(at)&&at>=c.since&&at<=observed(s.seconds))))return false;
 return c.title===null||CHRONICLE_INDEX.get(c.title)?.rewardType==='title'&&Object.hasOwn(c.earned,c.title);
}
function chronicleUnlocked(s,id){
 const d=CHRONICLE_DEEDS.find(d=>d.feature===id);
 return !!(d&&Object.hasOwn(s.chronicle?.earned||{},d.id));
}
function selectChronicleTitle(s,id){
 if(!s.chronicle||id!==null&&(!Object.hasOwn(s.chronicle.earned,id)||CHRONICLE_INDEX.get(id)?.rewardType!=='title'))return false;
 s.chronicle.title=id;return true;
}
function chronicleSummary(s){
 const c=s.chronicle,keys=[...new Set(CHRONICLE_DEEDS.map(d=>d.metric))],metrics=Object.fromEntries(keys.map(k=>[k,chronicleMetric(s,k)]));
 return {metrics,seconds:observed(s.seconds),gold:lifetimeAmount(s.totalGold),xp:lifetimeAmount(s.totalXP),loot:observed(s.lootCount),clears:observed(s.totalClears),retreats:observed(s.retreats),trainingGold:lifetimeAmount(s.trainingGold),records:c?Object.fromEntries(CHRONICLE_COUNTERS.map(k=>[k,c[k]])):null,trackedSince:c?.since??null,legacy:c?.legacy??true,title:CHRONICLE_INDEX.get(c?.title)?.reward??null,deeds:CHRONICLE_DEEDS.map(d=>({...d,progress:Math.min(metrics[d.metric],d.need),earned:Object.hasOwn(c?.earned||{},d.id),at:c?.earned[d.id]??null})),features:CHRONICLE_DEEDS.filter(d=>d.feature).map(d=>({id:d.feature,name:d.reward,unlocked:chronicleUnlocked(s,d.feature)})),heroes:s.heroes.map(h=>({id:h.id,name:h.name,level:h.level,masteries:mastered(h).map(j=>j.name)}))};
}
function migrate(s){
 if(s.combatClockVersion===undefined){s.combatClockVersion=1;s.combatElapsed=0;}
 if(!validCombatClock(s))throw new Error("Invalid combat clock");
 if(!validChronicle(s))throw new Error('Invalid Chronicle records');
 DominionSim.init(s);
 // Older paused saves resume on opening, without retroactive rewards for paused time.
 if(s.timeVersion!==1){if(s.running===false)s.skipLegacyOffline=true;s.timeVersion=1}
 s.running=true;s.speed=1;
 if(s.worldVersion!==3){
  // Preserve the exact previous trip, XP budget, clears and frontier.
  const isV11=s.worldVersion===2,oldZone=isV11?s.zone:OLD_09_MAP[s.zone]??0,remap=z=>isV11?V11_ZONE_MAP[z]??0:LEGACY_ZONE_MAP[z]??0;
  if(s.expeditionMode!=='farm')s.expeditionBudgetOverride=legacyExpeditionBudget(oldZone);
  if(!Number.isFinite(s.expeditionLevel))s.expeditionLevel=V11_DUNGEONS[oldZone].lvl;
  s.zone=remap(s.zone);s.unlocked=Math.max(s.zone,remap(s.unlocked));
  if(Number.isInteger(s.pinnedZone))s.pinnedZone=remap(s.pinnedZone);
  if(Number.isInteger(s.queuedZone))s.queuedZone=remap(s.queuedZone);
  s.clears=Object.fromEntries(Object.entries(s.clears||{}).filter(([z])=>Object.hasOwn(isV11?V11_ZONE_MAP:LEGACY_ZONE_MAP,z)).map(([z,n])=>[remap(z),n]));
  s.worldVersion=3;
 }
 if(s.progressionVersion!==2){
  for(const h of s.heroes){const oldNeed=Math.floor(36*Math.pow(h.level,1.34));h.xp=Math.floor(clamp((h.xp||0)/Math.max(1,oldNeed),0,.999)*xpNeed(h));h.abilityRanks=abilityMap(h,1);}
  s.expeditionBaseXP=0;s.progressionVersion=2;
 }
 if(!Number.isFinite(s.expeditionBaseXP)||s.expeditionBaseXP<0)s.expeditionBaseXP=0;
 if(!PHASES.includes(s.phase)){s.phase=s.recovery>0?'exit':'fight';s.phaseLeft=s.recovery>0?5:0;s.phaseTotal=s.phaseLeft;s.failed=s.recovery>0;s.recovery=0;}if(typeof s.autoRoute!=='boolean')s.autoRoute=true;
 if(!Number.isFinite(s.crystals))s.crystals=Number.isFinite(s.ember)?s.ember:0;
 if(Object.hasOwn(s,'ember'))delete s.ember;
 if(s.routeVersion!==1){
  const oldZone=Number.isInteger(s.queuedZone)?s.queuedZone:s.pinnedZone,biome=dungeonAt(oldZone)?.terrain;
  s.farmBiome=!s.autoRoute&&biomeCompleted(s,biome)?biome:null;
  s.autoRoute=s.farmBiome===null;s.expeditionMode='progression';s.expeditionLevel=dungeonAt(s.zone).lvl;
  s.routeVersion=1;delete s.pinnedZone;delete s.queuedZone;
 }
 if(!['progression','farm','recovery'].includes(s.expeditionMode))s.expeditionMode='progression';
 if(!Number.isFinite(s.expeditionLevel)||s.expeditionLevel<1)s.expeditionLevel=dungeonAt(s.zone).lvl;
 if(!s.autoRoute&&!biomeCompleted(s,s.farmBiome,s.farmWorld??0)){s.autoRoute=true;s.farmBiome=null;}
 if(s.expeditionOrder!==undefined&&!EXPEDITION_ORDERS.includes(s.expeditionOrder))delete s.expeditionOrder;
 if(!Number.isFinite(s.trips))s.trips=0;if(!Number.isFinite(s.retreats))s.retreats=0;if(!Number.isFinite(s.phaseLeft)||!Number.isFinite(s.phaseTotal)){s.phase='fight';s.phaseLeft=0;s.phaseTotal=0}
 // Preserve the current five-room expedition from v0.1/v0.2; next departure generates a new dungeon.
 if(s.layoutVersion!==1||!s.layout){const cells=[[0,0],[1,0],[2,0],[2,1],[1,1]].map(([x,y],i)=>({id:i,x,y,parent:i-1,kind:i===4?'boss':'encounter',enemy:i%3,shape:0}));s.layout={seed:0,floors:[{cells,order:[0,1,2,3,4]}]};s.floor=0;s.stage=clamp(s.stage||0,0,4);s.roomsDone=s.stage+(['loot','exit','return','rest'].includes(s.phase)&&!s.failed?1:0);s.floorsDone=s.roomsDone===5?1:0;s.layoutVersion=1;delete s.combat}
 for(const h of s.heroes){if(!h.classId)h.classId=h.id;if(!h.name)h.name=def(h).name;if(!Number.isFinite(h.mp))h.mp=maxMP(h);else h.mp=clamp(h.mp,0,maxMP(h));for(const slot of EQUIPMENT_SLOTS)if(!Object.hasOwn(h.gear,slot.id))h.gear[slot.id]=null;}
 if(s.economyVersion!==1){
  s.autoSellRarities=Array.isArray(s.autoSellRarities)?s.autoSellRarities:[...AUTO_SELL_DEFAULT];s.trainingGold=0;s.storageMissed=0;s.stall=null;s.liberated={};
  for(const h of s.heroes){for(const g of Object.values(h.gear))if(g)legacyAffixes(g);h.trainingRanks||={}}
  for(const g of s.bag)legacyAffixes(g);
  for(let b=0;b<BIOMES.length;b++)if(biomeCompleted(s,b))s.liberated[b]=true;
  s.economyVersion=1;
 }
 if(!Array.isArray(s.autoSellRarities))s.autoSellRarities=[...AUTO_SELL_DEFAULT];
 if(!s.liberated)s.liberated={};
 if(s.cosmosVersion!==1){s.cosmosVersion=1;s.farmWorld=0;s.restoredWorlds={};if(worldCompleted(s,0)){s.restoredWorlds[0]=true;s.unlocked=Math.max(s.unlocked,WORLD_SIZE)}}
 if(!s.restoredWorlds)s.restoredWorlds={};if(!Number.isSafeInteger(s.farmWorld)||s.farmWorld<0)s.farmWorld=0;if(!Number.isFinite(s.trainingGold))s.trainingGold=0;if(!Number.isFinite(s.storageMissed))s.storageMissed=0;
 if(s.roamVersion!==1){
  s.roamVersion=1;
  if(s.phase==='travel'){const fraction=s.phaseTotal?clamp(1-s.phaseLeft/s.phaseTotal,0,1):0;startTravel(s,null);s.phaseLeft=Math.max(1,Math.ceil(s.phaseTotal*(1-fraction)))}
  if(s.phase==='return'){phase(s,'rest',4)}
  for(const entry of s.log||[]){entry.text=entry.text.replace(/ · \d+ floor\(s\), \d+ rooms\.?/g,'').replace(/(Floor \d+|floor \d+) of \d+/g,'$1').replace(/Company leaves Sunheart Castle for/g,'Company sets out for').replace(/Returning to Sunheart Castle\./g,'Making camp outside the dungeon.').replace(/Arrived at Sunheart Castle\. Resting and resupplying\./g,'Resting and resupplying at camp.')}
 }
 if(s.phase==='travel'&&(!s.journey||s.journey.to!==s.zone||!Array.isArray(s.journey.legs)||!s.journey.legs.length))startTravel(s,null);
 if(!combatValid(s.combat))makeCombat(s,true);
 if(!s.jobCrystals){s.jobCrystals={};for(const [key,v] of Object.entries(s.liberated||{}))if(v)grantJob(s,Number(key)%BIOMES.length,true)}
 if(!FORMATIONS.includes(s.formation))s.formation='Balanced';
 if(!s.combat.metrics)prepareBattle(s);
 migrateGuide(s);
 migrateJobKits(s);
 for(const h of s.heroes){
  for(const record of [h,...Object.values(h.jobBook||{})]){
   if(record&&s.rankCurve!==2)migrateRank(record);
   if(record?.jobWins>MAX_JOB_WINS)record.jobWins=MAX_JOB_WINS
  }
 }
 if(s.armoryVersion!==1){
  // Unblock both current and archived jobs banked under the previous rule.
  for(const h of s.heroes){
   completeMastery(s,h,jobOf(h),h)
   for(const [key,record] of Object.entries(h.jobBook||{}))if(JOB_INDEX[key])completeMastery(s,h,JOB_INDEX[key],record)
  }
  s.bag=inventory(s);s.vault=[]
  for(const g of [...s.bag,...s.heroes.flatMap(h=>Object.values(h.gear))]){
   if(!g||!EQUIPMENT_SLOTS.some(x=>x.id===g.slot))continue
   if(!SETS[g.setId]){assignSet(g,0);g.inherited=true}
  }
  s.armoryVersion=1
 }
 s.rankCurve=2;
 migrateAbilities(s);
 migrateVanguard(s);migrateArcanist(s);migrateWayfarer(s);migrateLuminary(s);migrateGrovekeeper(s);migrateMoonstalker(s);migrateGrave(s);migratePyromancer(s);
 if(!Number.isFinite(s.autoSellCount))s.autoSellCount=0;
 if(!Number.isFinite(s.autoSellGold))s.autoSellGold=0;
 // Only once for pre-0.7 saves. Equipped gear remains unless replaced by a stronger item.
 if(typeof s.autoSell!=='boolean'){s.autoSell=true;pruneAllGear(s);for(const h of s.heroes)if(autoEquipEnabled(s,h))applyStoredUpgrades(s,h);}
 if(s.stall&&s.stall.readiness===undefined){s.stall.readiness=readiness(s);s.stall.recoveryClears=0;s.stall.autoRetries=0;s.stall.left=s.lastDefeat?.left??100;s.stall.retrying=false}
 initChronicle(s);
 return s}
function depart(s,rand=Math.random){
 const lv=partyLevel(s),fw=s.farmWorld??0,origin=s.zone,order=expeditionOrder(s);let chosen,mode='progression';
 if(s.stall&&retryReady(s)){
  s.stall.retrying=true;s.stall.autoRetries=(s.stall.autoRetries||0)+1;
  if(order==='Harvest'&&biomeCompleted(s,s.farmBiome,fw)){const pool=biomeZones(s.farmBiome,fw);chosen=pool[Math.min(pool.length-1,Math.floor(rand()*pool.length))];mode='farm'}
  else{chosen=s.stall.zone;mode='progression'}
  log(s,'Readiness improved; retrying '+order.toLowerCase()+' ('+s.stall.autoRetries+'/'+EXPEDITION_RULES.maxAutoRetries+').','good')
 }
 else if(s.stall||order==='Consolidate'){
  const sw=worldIndex(s.stall?.zone??(firstUncleared(s)>=0?firstUncleared(s):s.unlocked)),limit=s.stall?.recoveryLevel??lv;
  const safe=[...worldDungeons(Math.max(0,sw-1)),...(sw?worldDungeons(sw):[])].filter(d=>s.clears[d.id]&&d.lvl<=limit+2&&(order!=='Advance'||!s.stall||d.id<s.stall.zone));
  const candidates=safe.slice(-6),pool=candidates.filter(d=>d.id!==s.zone),choices=pool.length?pool:candidates;
  chosen=choices[Math.min(choices.length-1,Math.floor(rand()*Math.max(1,choices.length)))]?.id??0;mode='recovery';
 }else if(order==='Harvest'&&biomeCompleted(s,s.farmBiome,fw)){
  const list=biomeZones(s.farmBiome,fw),other=list.filter(z=>z!==s.zone),pool=other.length?other:list;chosen=pool[Math.min(pool.length-1,Math.floor(rand()*pool.length))];mode='farm';
 }else{chosen=firstUncleared(s);if(chosen<0){chosen=s.unlocked+1;s.unlocked=chosen;}}
 if(chosen===undefined||chosen<0)chosen=s.unlocked;
 delete s.expeditionBudgetOverride;s.zone=chosen;s.expeditionMode=mode;s.expeditionLevel=mode==='progression'?dungeonAt(chosen).lvl:mode==='farm'?Math.max(lv,dungeonAt(chosen).lvl):Math.max(1,Math.min(lv,s.stall?.recoveryLevel??lv,dungeonAt(chosen).lvl));
 s.failed=false;s.recovery=0;s.trips++;newExpedition(s,rand);spawn(s);startTravel(s,origin);
 log(s,(worldIndex(origin)!==worldIndex(chosen)?'The party crosses into '+worldName(worldIndex(chosen))+'. ':'')+'The company sets out for '+dungeonAt(s.zone).name+'.','good')
}
function clearRoom(s,rand){const r=currentRoom(s);if(r.kind==='cache'){const coins=Math.round((12+ELevel(s)*7)*goldBoost(s)*economyGrowth(ELevel(s)));s.gold+=coins;s.totalGold+=coins;giveLoot(s,rand,false);log(s,'Treasure cache! +'+coins+' gold and an item.','rare')}else{for(const h of s.heroes){const m=stats(s,h).maxHP;h.hp=clamp(h.hp+Math.ceil(m*.6),0,m);restoreOrdinaryMP(h,Math.ceil(maxMP(h)*.35))}log(s,'Restored HP and MP at a sanctuary.','good')}s.roomsDone++;phase(s,'loot',2)}
function ELevel(s){return (s.expeditionLevel||dungeonAt(s.zone).lvl)+Math.min(3,s.floor+Math.floor(s.stage/3))}
function advancePhase(s,rand){switch(s.phase){
case 'travel':phase(s,'explore',moveTime(s));log(s,'The party enters '+dungeonAt(s.zone).name+'.','good');break;
case 'explore':{const r=currentRoom(s);if(r.kind==='cache'||r.kind==='shrine'){clearRoom(s,rand);break}phase(s,'fight',0);if(s.version===2&&s.ascension?.status==='converted')ascension().COMBAT.startEncounter(s);log(s,'Floor '+(s.floor+1)+' · Room '+(s.stage+1)+': '+(s.enemy.elite?'Elite ':'')+s.enemy.name+'.');break;}
case 'loot': if(s.stage===floorPlan(s).order.length-1){if(s.floor===s.layout.floors.length-1){phase(s,'exit',exitTime(s));log(s,'Dungeon cleared. Retracing the route to the entrance.','good')}else{phase(s,'descend',3);log(s,'Floor cleared. Taking the stairs down.','good')}}else{s.stage++;spawn(s);phase(s,'explore',moveTime(s));}break;
case 'descend':s.floor++;s.stage=0;spawn(s);phase(s,'explore',moveTime(s));log(s,'Discovered a deeper level. Floor '+(s.floor+1)+'.','good');break;
case 'exit':if(s.floor>0){s.floor--;s.stage=floorPlan(s).order.length-1;phase(s,'exit',exitTime(s));log(s,'Ascending to floor '+(s.floor+1)+'.')}else{phase(s,'rest',4);log(s,'The party makes camp outside '+dungeonAt(s.zone).name+'.','good')}break;
case 'return':phase(s,'rest',4);log(s,'The party makes camp.','good');break;
case 'rest':for(const h of s.heroes){h.hp=stats(s,h).maxHP;if(usesMana(h))h.mp=maxMP(h)}depart(s,rand);break;
}}
function setAutoRoute(s,enabled){return enabled?setExpeditionOrder(s,'Advance'):false}
function selectBiome(s,biome,w=0){migrate(s);if(!Number.isInteger(biome)||!Number.isSafeInteger(w)||w<0||w>frontierWorld(s)||!biomeCompleted(s,biome,w))return false;s.stall=null;s.autoRoute=false;s.expeditionOrder='Harvest';s.farmBiome=biome;s.farmWorld=w;log(s,'Next expedition: level-scaled farming in '+worldName(w)+' · '+BIOMES[biome]+'.','good');return true}
const AI={
 sword:{range:10,move:15,description:'Engages nearby foes, draws attacks and protects wounded allies.'},
 mage:{range:32,move:11,description:'Seeks clustered enemies, chills dangerous foes and deals arcane damage.'},
 ranger:{range:38,move:13,description:'Prioritizes weakened foes, marks durable targets and attacks groups.'},
 healer:{range:28,move:12,description:'Prioritizes group healing, injured allies and protective wards. Attacks when no support is needed.'}
};
function makeCombat(s,legacy=false){
 const e=s.enemy,d=dungeonAt(s.zone),r=currentRoom(s),rand=seeded(s.layout.seed+Math.imul(s.floor+1,177)+Math.imul(r.id+1,517));
 const count=legacy?1:e.boss?randomInt(rand,4,s.zone<3?5:6):e.elite?randomInt(rand,6,8):randomInt(rand,4,6);
 const packHP=legacy?1:e.boss?1+.08*(count-1):1+.18*(count-2);
 const party=s.heroes.map((h,i)=>{const classId=def(h).id,x=classId==='sword'?27:classId==='healer'?8:15,y=[34,8,60,44][i];return {id:h.id,x,y,px:x,py:y,cd:0,cooldowns:abilityMap(h,0),guard:0,ward:0,stun:0,action:'Preparing'}});
 const enemies=Array.from({length:count},(_,i)=>{
  const boss=e.boss&&i===0,weight=count===1?1:e.boss?(i===0?.72:.28/(count-1)):1/count,kind=i===0?r.enemy:(r.enemy+i)%3;
  const maxHP=Math.max(1,Math.round(e.maxHP*packHP*weight));
  const rows=[10,26,42,58,17,49,34,65],x=count===1?81:boss?84:79+(i%2)*12,y=count===1||boss?34:rows[e.boss?i-1:i];
  return {id:'e'+i,name:i===0?e.name:d.enemies[kind],level:e.level,boss,elite:e.elite&&i===0,maxHP,hp:legacy?Math.max(0,e.hp):maxHP,atk:Math.max(2,Math.round(e.atk*(count===1?1:e.boss?(i===0?.96:.25+.35/(count-1)):.80/count+.32))),def:e.def,kind,x,y,px:x,py:y,range:kind===1&&!boss?30:9,cd:i===0?0:1+i%2,attackCount:0,taunt:0,chill:0,mark:0,weight,action:'Waiting',rewarded:false};
 });
 s.combat={party,enemies,events:[],rallied:false,...(!legacy?{encounterTier:encounterTier(s)}:{})};for(const h of s.heroes)if(gkBranch(h))gkState(party.find(a=>a.id===h.id));prepareBattle(s);syncEnemy(s);
}
function migrateAbilities(s){
 for(let i=0;i<s.heroes.length;i++){
  const h=s.heroes[i],unit=s.combat.party[i],classId=def(h).id;
  if(!h.abilityRanks||typeof h.abilityRanks!=='object'||Array.isArray(h.abilityRanks))h.abilityRanks=abilityMap(h,1);
  if(!h.abilityAuto||typeof h.abilityAuto!=='object'||Array.isArray(h.abilityAuto))h.abilityAuto=abilityMap(h,true);
  if(!h.abilityUses||typeof h.abilityUses!=='object'||Array.isArray(h.abilityUses))h.abilityUses=abilityMap(h,0);
  if(!unit.cooldowns||typeof unit.cooldowns!=='object'||Array.isArray(unit.cooldowns)){
   unit.cooldowns=abilityMap(h,0);const slot=ABILITIES[classId].findIndex(a=>a.id===SIGNATURE[classId]),art=activeAbilities(h)[slot];unit.cooldowns[art.id]=clamp(unit.cd||0,0,art.cooldown);
  }
  for(const a of activeAbilities(h)){
   if(!Number.isInteger(h.abilityRanks[a.id])||h.abilityRanks[a.id]<0||h.abilityRanks[a.id]>2)h.abilityRanks[a.id]=0;
   if(typeof h.abilityAuto[a.id]!=='boolean')h.abilityAuto[a.id]=true;
   if(!Number.isSafeInteger(h.abilityUses[a.id])||h.abilityUses[a.id]<0)h.abilityUses[a.id]=0;
   if(!Number.isFinite(unit.cooldowns[a.id])||unit.cooldowns[a.id]<0)unit.cooldowns[a.id]=0;
  }
  if(!Number.isFinite(unit.ward)||unit.ward<0)unit.ward=0;
  if(!Number.isInteger(unit.stun)||unit.stun<0)unit.stun=s.phase==='fight'&&h.hp<=0?4:0;
  if(s.phase==='fight'&&h.hp<=0&&unit.stun===0)unit.stun=4;

 }
 if(typeof s.combat.rallied!=='boolean')s.combat.rallied=false;
 for(const e of s.combat.enemies){if(!Number.isFinite(e.chill)||e.chill<0)e.chill=0;if(!Number.isFinite(e.mark)||e.mark<0)e.mark=0;if(!Number.isSafeInteger(e.attackCount)||e.attackCount<0)e.attackCount=0}
}
function abilityCooldown(s,h,id){return s.phase==='fight'?(s.combat.party.find(a=>a.id===h.id)?.cooldowns?.[id]||0):0}
function syncEnemy(s){const es=s.combat.enemies;s.enemy.hp=es.reduce((n,e)=>n+Math.max(0,e.hp),0);s.enemy.maxHP=es.reduce((n,e)=>n+e.maxHP,0)}
function combatValid(c){return !!(c&&Array.isArray(c.party)&&c.party.length===4&&c.party.every((a,i)=>a.id===HEROES[i].id&&[a.x,a.y,a.px,a.py,a.cd,a.guard].every(Number.isFinite))&&Array.isArray(c.enemies)&&c.enemies.length>=1&&c.enemies.length<=8&&c.enemies.every(e=>[e.x,e.y,e.px,e.py,e.hp,e.maxHP,e.atk,e.def,e.cd,e.taunt,e.weight].every(Number.isFinite)&&e.maxHP>0&&typeof e.rewarded==='boolean')&&Array.isArray(c.events))}
// Longer real battles, not a fixed wait timer. Early encounters get a much
// larger health pool; the multiplier tapers against higher-level enemies.
function healthPacing(level){return 1.2+4.8*Math.exp(-(level-1)/16)}
function rewardPacing(level){return 1+.35*Math.exp(-(level-1)/20)}
function danger(s){
 const d=dungeonAt(s.zone),progress=d.localIndex/Math.max(1,biomeZones(d.terrain,worldIndex(s.zone)).length-1),boss=currentRoom(s).kind==='boss';
 if(s.expeditionMode==='recovery')return {hp:.75,atk:.72,def:.65};
 const t=(worldIndex(s.zone)>0?9+(d.worldOrder||0)*.43:d.terrain+Math.min(3,d.terrain*1.5))+(progress*.8),farm=s.expeditionMode==='farm',factor=farm?.4:1;
 // The fourth dungeon's guardian is the first deliberate equipment/training check.
 // The frontier pressure persists after this threshold; earlier encounters teach the systems.
 const gate=worldIndex(s.zone)===0&&!farm&&(d.terrain>0||d.localIndex>=3)?Math.max(0,1-d.terrain/3):0;
 const bossPressure=boss?2.35:.55,attackPressure=boss?1.1:.33,defensePressure=boss?.65:.25;
 const trial=boss&&!farm&&s.zone>=4&&biomeZones(d.terrain,worldIndex(s.zone)).at(-1)===s.zone;
 return {hp:(1+factor*t*.32+gate*bossPressure)*(trial?1.48:1),atk:(1+factor*t*.37+gate*attackPressure)*(trial?1.27:1),def:1+factor*t*.25+gate*defensePressure}
}
function spawn(s){const d=dungeonAt(s.zone),r=currentRoom(s),boss=r.kind==='boss',elite=r.kind==='elite'||r.kind==='stairs',level=ELevel(s),name=boss?d.boss:d.enemies[r.enemy%3],threat=danger(s);const maxHP=Math.round((85+level*36+level*level*3)*healthPacing(level)*(boss?2.6+.7*(1-Math.exp(-(level-1)/10)):elite?1.55:1)*threat.hp*(s.expeditionMode==='progression'&&dungeonClass(s.zone)==='Liberation'?(boss?EXPEDITION_RULES.bossHP:elite?EXPEDITION_RULES.eliteHP:1):1)*magnitude(level));s.enemy={name,level,boss,elite,maxHP,hp:maxHP,atk:Math.max(2,Math.round((7+level*4.2)*(boss?1.48:elite?1.20:1.10)*(.58+.42*(1-Math.exp(-(level-1)/12)))*threat.atk*statGrowth(level))),def:Math.round((1+level*1.4)*threat.def*statGrowth(level))};s.round=0;s.combatElapsed=0;makeCombat(s);}
function autoEquipEnabled(s,h){return typeof h.autoEquip==='boolean'?h.autoEquip:!!s.autoEquip}
function setHeroAutoEquip(s,id,mode){const h=s.heroes.find(x=>x.id===id);if(!h||!(mode===null||typeof mode==='boolean'))return false;const was=autoEquipEnabled(s,h);if(mode===null)delete h.autoEquip;else h.autoEquip=mode;if(!was&&autoEquipEnabled(s,h))applyStoredUpgrades(s,h);return true}
function gearScore(g,h){if(!g)return 0;const blood=h&&!usesMana(h),mp=blood?(Math.min(4,Math.floor((gearBonus(h,'mp')-(h.gear[g.slot]?.mp||0)+(g.mp||0)+trainingRank(h,'focus')*trainingValue(h,'focus'))/10))-Math.min(4,Math.floor((gearBonus(h,'mp')-(h.gear[g.slot]?.mp||0)+trainingRank(h,'focus')*trainingValue(h,'focus'))/10)))*8:(g.mp||0)*1.8;const flat=(g.atk||0)*4+(g.def||0)*3+(g.hp||0),extra=mp+(g.crit||0)*3+(g.critPower||0)*.8+(g.heal||0)*.7+(g.pierce||0)*2+(g.resist||0)*4+(blood?0:(g.regen||0)*8);return g.slot==='weapon'?(g.atk||0)+((g.def||0)*3+(g.hp||0)+extra)/4:flat+extra}
function chooseGearSlot(rand){let roll=rand()*100;for(const slot of EQUIPMENT_SLOTS){roll-=slot.weight;if(roll<0)return slot.id}return 'offhand'}
function baseGear(id,hero,slot,level,rarity,classId){
 const tier=Math.max(0,RARITIES.findIndex(r=>r.id===rarity)),nameTier=Math.min(2,tier),l=level,scale=1+tier*.28;
 let atk=0,def=0,hp=0,name;
 if(slot==='weapon'){name=GEAR_NAMES[classId][nameTier];atk=Math.round((3+l*1.8)*(1+tier*.42))}
 else if(slot==='armor'){name=ARMOR[nameTier];def=Math.round((2+l*.75)*scale);hp=Math.round((8+l*3)*(1+tier*.4))}
 else if(slot==='head'){name=EXTRA_GEAR.head[nameTier];def=Math.round((1+l*.22)*scale);hp=Math.round((3+l*.65)*scale)}
 else if(slot==='hands'){name=EXTRA_GEAR.hands[nameTier];atk=Math.round((1+l*.27)*scale);def=Math.round((.5+l*.10)*scale)}
 else if(slot==='feet'){name=EXTRA_GEAR.feet[nameTier];def=Math.round((1+l*.17)*scale);hp=Math.round((3+l*.55)*scale)}
 else if(slot==='accessory'){name=EXTRA_GEAR.accessory[nameTier];atk=Math.round((1+l*.22)*scale);hp=Math.round((4+l*.65)*scale)}
 else if(slot==='offhand'){name=EXTRA_GEAR.offhand[classId][nameTier];if(classId==='sword'){def=Math.round((1+l*.28)*scale);hp=Math.round((4+l*.6)*scale)}else{atk=Math.round((1+l*.33)*scale);hp=Math.round((2+l*.35)*scale)}}
 else throw new Error('Unknown gear slot');
 return {id,hero,slot,name,rarity:RARITIES[tier].id,level:l,atk,def,hp}
}
function affixValue(a,level,tier){
 if(a.id==='regen')return tier===0?2:1
 return Math.max(1,Math.round((a.base+level*a.scale)*(tier===0?2.4:.65+tier*.23)))
}
function generateGear(id,hero,slot,level,rarity,classId=hero,rand=Math.random,setId=0){
 return assignSet(rollAffixes(baseGear(id,hero,slot,level,rarity,classId),rand),setId)
}
function rollAffixes(g,rand){
 const rarity=RARITIES.find(r=>r.id===g.rarity)||RARITIES[0]
 g.base={atk:g.atk||0,def:g.def||0,hp:g.hp||0};g.affixes=[]
 const pool=[...AFFIXES],count=randomInt(rand,rarity.min,rarity.max)
 for(let i=0;i<count;i++){
  const a=pool.splice(Math.min(pool.length-1,Math.floor(rand()*pool.length)),1)[0]
  const tier=randomInt(rand,1,3),value=affixValue(a,g.level,tier)
  g.affixes.push({id:a.id,tier,value});g[a.id]=(g[a.id]||0)+value
 }
 return g
}
function fieldGear(s,h,slot,level,rarity,rand){
 const g=generateGear(s.nextId++,h.id,slot,level,rarity,def(h).id,rand,dungeonAt(s.zone).terrain)
 g.origin=s.zone
 // A rare first roll starts a streak. Affix order is already uniformly shuffled.
 for(let i=0;i<g.affixes.length&&rand()<(i ? .5 : .02);i++){
  const mod=g.affixes[i],a=AFFIXES.find(a=>a.id===mod.id)
  const value=affixValue(a,g.level,0)
  g[a.id]+=value-mod.value;mod.tier=0;mod.value=value
 }
 if(t0Count(g)){g.kept=true}
 return g
}
function legacyAffixes(g){if(!Array.isArray(g.affixes))rollAffixes(g,seeded(Math.imul(g.id||1,1789)+(g.level||1)*37));return g}
function lootRarity(rand,boss,level){const r=rand(),legend=level>=14?(boss?.025:.006):0,epic=level>=6?(boss?.11:.035):0,rare=boss?.34:.13,uncommon=boss?.34:.35;return r<legend?'legendary':r<legend+epic?'epic':r<legend+epic+rare?'rare':r<legend+epic+rare+uncommon?'uncommon':'common'}
function giveLoot(s,rand,boss,level=s.enemy.level){const rarity=lootRarity(rand,boss,level),h=s.heroes[Math.floor(rand()*s.heroes.length)],slot=chooseGearSlot(rand),g=fieldGear(s,h,slot,level,rarity,rand);receiveGear(s,g);}
function value(g){return Math.round((8+g.level*4+({common:0,uncommon:12,rare:30,epic:68,legendary:150}[g.rarity]||0))*economyGrowth(g.level))}
function autoSellEnabled(s){return s.autoSell!==false}
function autoSellRarity(s,rarity){return (s.autoSellRarities||AUTO_SELL_DEFAULT).includes(rarity)}
function setAutoSellRarity(s,rarity,enabled){if(!RARITIES.some(r=>r.id===rarity))return false;const selected=new Set(s.autoSellRarities||AUTO_SELL_DEFAULT);if(enabled)selected.add(rarity);else selected.delete(rarity);s.autoSellRarities=RARITIES.map(r=>r.id).filter(id=>selected.has(id));if(enabled&&autoSellEnabled(s))pruneAllGear(s);return true}
function setGearKept(s,id,kept){const g=inventory(s).find(g=>g.id===id);if(!g||t0Count(g))return false;g.kept=!!kept;if(!g.kept){delete g.kept;const h=s.heroes.find(h=>h.id===g.hero);if(h)pruneSlot(s,h,g.slot)}return true}
function liquidate(s,items,reason='Auto-sold'){
 if(!items.length)return;
 const gold=items.reduce((sum,g)=>sum+value(g),0);s.gold+=gold;s.totalGold+=gold;s.autoSellCount=(s.autoSellCount||0)+items.length;s.autoSellGold=(s.autoSellGold||0)+gold;
 log(s,reason+' '+(items.length===1?items[0].name:items.length+' items')+' · +'+gold+' gold.','good');
}
// Retain a best copy for each party position, set and slot. The recipient
// is only an automation preference. A manual equip always takes priority.
function pruneSlot(s,h,slot){
 if(!autoSellEnabled(s))return
 const top=new Map(),sold=[]
 const worn=h.gear[slot]
 if(worn)top.set(worn.setId,worn)
 for(const g of s.bag){
  if(g.hero!==h.id||g.slot!==slot||g.kept||t0Count(g))continue
  const prev=top.get(g.setId)
  if(!prev||gearScore(g)>gearScore(prev)){
   if(prev&&prev!==worn&&autoSellRarity(s,prev.rarity))sold.push(prev)
   top.set(g.setId,g)
  }else if(autoSellRarity(s,g.rarity))sold.push(g)
 }
 if(!usesMana(h)&&sold.length){const best=new Map();for(const g of [worn,...s.bag].filter(g=>g&&g.hero===h.id&&g.slot===slot&&!g.kept&&!t0Count(g))){const old=best.get(g.setId);if(!old||gearScore(g,h)>gearScore(old,h))best.set(g.setId,g)}for(const g of best.values()){const i=sold.indexOf(g);if(i>=0)sold.splice(i,1)}}
 if(sold.length){const removed=new Set(sold);s.bag=s.bag.filter(g=>!removed.has(g));liquidate(s,sold)}
}
function pruneAllGear(s){for(const h of s.heroes)for(const slot of EQUIPMENT_SLOTS)pruneSlot(s,h,slot.id)}
function addBag(s,g){
 const bag=storage(s,g),cap=t0Count(g)?Infinity:BAG_CAPACITY;bag.push(g);const h=s.heroes.find(x=>x.id===g.hero);if(h)pruneSlot(s,h,g.slot);
 // Prune before applying the capacity limit so a real upgrade replaces junk.
 if(storage(s,g).length>cap){pruneAllGear(s);const dest=storage(s,g),i=dest.indexOf(g);if(dest.length>cap&&i>=0){dest.splice(i,1);s.storageMissed=(s.storageMissed||0)+1;log(s,'Storage full · '+g.name+' could not be stored. Review loot filters.','bad')}}
 return storage(s,g).includes(g);
}
function swapGear(s,h,g){const old=h.gear[g.slot];if(!t0Count(g))delete g.kept;g.hero=h.id;h.gear[g.slot]=g;if(old)addBag(s,old);pruneSlot(s,h,g.slot);h.hp=Math.min(h.hp,stats(s,h).maxHP);h.mp=Math.min(h.mp,maxMP(h))}
function mayReplace(h,g){
 const old=h.gear[g.slot]
 if(!old)return true
 if(t0Count(old))return false
 return old.setId===g.setId||![2,4].includes(setCount(h,old.setId))
}
function applyStoredUpgrades(s,h){
 for(const slot of EQUIPMENT_SLOTS){let best=null,score=gearScore(h.gear[slot.id],h);for(const g of s.bag){if(g.hero!==h.id||g.slot!==slot.id||g.kept||!mayReplace(h,g))continue;const n=gearScore(g,h);if(n>score){best=g;score=n}}
  if(best){s.bag.splice(s.bag.indexOf(best),1);swapGear(s,h,best);log(s,def(h).name+' equipped '+best.name+'!',best.rarity==='rare'?'rare':'good')}
 }
}
function setPartyAutoEquip(s,enabled){const before=s.autoEquip;s.autoEquip=!!enabled;if(!before&&s.autoEquip)for(const h of s.heroes)if(typeof h.autoEquip!=='boolean')applyStoredUpgrades(s,h)}
function setAutoSell(s,enabled){s.autoSell=!!enabled;if(s.autoSell)pruneAllGear(s)}
function receiveGear(s,g){
 const h=s.heroes.find(x=>x.id===g.hero);if(!h||!EQUIPMENT_SLOTS.some(slot=>slot.id===g.slot))return false;
 s.lootCount++;
 if(t0Count(g)){
  s.t0Found=(s.t0Found||0)+1;chronicleRecognize(s,['relics'])
  s.lastT0={id:g.id,name:g.name,count:t0Count(g)}
  log(s,'✦ '+g.name+' · '+t0Count(g)+' T0 · Safeguarded','rare')
  return addBag(s,g)
 }
 if(mayReplace(h,g)&&autoEquipEnabled(s,h)&&gearScore(g,h)>gearScore(h.gear[g.slot],h)&&(!h.gear[g.slot]||s.bag.length<BAG_CAPACITY||h.gear[g.slot].setId===g.setId&&autoSellEnabled(s)&&autoSellRarity(s,h.gear[g.slot].rarity))){swapGear(s,h,g);log(s,def(h).name+' equipped '+g.name+'!',g.rarity==='rare'?'rare':'good')}
 else if(addBag(s,g))log(s,'Found '+g.name+'.',g.rarity==='legendary'?'rare':'');
 return true;
}
function gainXP(s,amt){for(const h of s.heroes){h.xp+=amt;while(h.xp>=xpNeed(h)){h.xp-=xpNeed(h);h.level++;h.points++;h.hp=stats(s,h).maxHP;log(s,def(h).name+' reached level '+h.level+'!','good')}}

}
// Normalize XP by expedition, not room count or pack size. Kills provide
// roughly 60%, and the final boss awards the remainder exactly once.
function grantExpeditionXP(s,base){const remaining=Math.max(0,currentBudget(s)-s.expeditionBaseXP);base=Math.max(0,Math.min(remaining,Math.round(base)));s.expeditionBaseXP+=base;const xp=Math.round(base*(1+legacyBless(s,"wisdom")*.10));s.totalXP+=xp;gainXP(s,xp);return xp}
function killXP(s,e){const rooms=s.layout.floors.flatMap(f=>f.cells).filter(r=>r.kind!=='cache'&&r.kind!=='shrine');const weights=rooms.reduce((n,r)=>n+(r.kind==='boss'?2:r.kind==='elite'||r.kind==='stairs'?1.5:1),0);const w=s.enemy.boss?2:s.enemy.elite?1.5:1;return grantExpeditionXP(s,Math.floor(currentBudget(s)*.6*w*e.weight/Math.max(1,weights)))}
function rewardEnemy(s,e,rand){
 if(e.rewarded)return;e.rewarded=true;
 for(const h of s.heroes)if(gkBranch(h)==='soulreaper')gkGain(s,s.combat.party.find(a=>a.id===h.id),h,GK_RULES.soulKill);
 const gold=Math.max(1,Math.round((e.level*5+8)*(s.enemy.boss?3:s.enemy.elite?1.6:1)*e.weight*rewardPacing(e.level)*goldBoost(s)*economyGrowth(e.level))),xp=killXP(s,e);
 s.gold+=gold;s.totalGold+=gold;s.totalKills++;s.kills[e.name]=(s.kills[e.name]||0)+1;log(s,'Defeated '+e.name+' · +'+gold+' gold, +'+xp+' XP',e.boss?'rare':'good');
 const entry=species.get(e.name);if(entry)creditGuide(s,entry);chronicleRecognize(s,s.kills[e.name]===1?['kills','species']:['kills']);
 if(e.boss||rand()<(s.enemy.elite?.82:.45)*e.weight)giveLoot(s,rand,e.boss,e.level);
}
function victory(s,rand){let e=s.enemy;
 bumpChronicle(s,'victories');if(e.boss)bumpChronicle(s,s.expeditionMode==='farm'?'harvest':s.expeditionMode==='recovery'?(s.clears[s.zone]?'recovery':'practice'):(s.clears[s.zone]?'repeat':'frontier'));for(const h of s.heroes)jobVictory(s,h);
 for(const h of s.heroes){const max=stats(s,h).maxHP;h.hp=clamp(h.hp+Math.ceil(max*(e.boss?.5:.30)),0,max)}
 s.roomsDone++;if(s.stage===floorPlan(s).order.length-1)s.floorsDone=Math.max(s.floorsDone,s.floor+1);
 if(e.boss){awardSet(s,e.level);const xp=grantExpeditionXP(s,currentBudget(s)-s.expeditionBaseXP);log(s,'Expedition complete · +'+xp+' clear XP','good');s.totalClears++;if(s.stall){if(s.expeditionMode==='recovery')s.stall.recoveryClears=Math.min(1000000,(s.stall.recoveryClears||0)+1);else if(s.stall.retrying&&(s.expeditionMode==='farm'||s.expeditionMode==='progression'&&s.zone===s.stall.zone))s.stall=null}if(s.expeditionMode==='recovery'&&!s.clears[s.zone]){phase(s,'loot',3);return}s.clears[s.zone]=(s.clears[s.zone]||0)+1;if(s.clears[s.zone]===1){chronicleRecognize(s,['conquests']);const reward=5+Math.floor(dungeonAt(s.zone).terrain/2),development=firstClearDevelopmentGold(dungeonAt(s.zone).lvl);s.crystals+=reward;s.gold+=development;s.totalGold+=development;log(s,'First clear! +'+reward+' crystals · +'+development+' gold.','rare');const w=worldIndex(s.zone);liberate(s,dungeonAt(s.zone).terrain,w);if(s.zone===s.unlocked&&(s.zone%WORLD_SIZE!==WORLD_SIZE-1||worldCompleted(s,w))){s.unlocked++;log(s,worldIndex(s.unlocked)>w?'A passage opens to '+worldName(w+1)+' · World '+(w+2)+'!':'Unlocked '+dungeonAt(s.unlocked).name+'!','rare')}if(worldCompleted(s,w)&&s.unlocked<worldFirst(w+1)){s.unlocked=worldFirst(w+1);log(s,'A passage opens to '+worldName(w+1)+'!','rare')}}}
 phase(s,'loot',3);
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function approach(a,b,range,move){const d=dist(a,b);if(d<=range)return true;const n=Math.min(move,d-range+0.1);a.x=clamp(a.x+(b.x-a.x)/d*n,4,96);a.y=clamp(a.y+(b.y-a.y)/d*n,5,65);return dist(a,b)<=range+.2}
// Soft separation prevents larger enemy packs from collapsing into one sprite.
function spreadUnits(units,minDistance){
 for(let pass=0;pass<3;pass++)for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++){
  const a=units[i],b=units[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=minDistance)continue;
  if(d<.01){dx=0;dy=(i+j)%2?1:-1;d=1}
  const push=(minDistance-d)*.5;
  a.x=clamp(a.x-dx/d*push,4,96);a.y=clamp(a.y-dy/d*push,5,65);
  b.x=clamp(b.x+dx/d*push,4,96);b.y=clamp(b.y+dy/d*push,5,65);
 }
}
// A requested rest is an expedition hold, not a combat pause or a new phase.
// Keep the original phase, timer, encounter, route and rewards intact.
function expeditionResting(s){return s.restRequested===true&&s.phase!=='fight'}
function setExpeditionRest(s,requested){
 if(typeof requested!=='boolean')return false;
 if(requested)s.restRequested=true;else delete s.restRequested;
 return true;
}
function tickNative(s,rand=Math.random){migrate(s);
 function restoreMP(h,n){if(!usesMana(h))return;if(s.phase!=='fight'||pyrBranch(h)!=='phoenix'){restoreOrdinaryMP(h,n);return}const a=s.combat.party.find(x=>x.id===h.id);if(!a||h.hp<=0||a.stun)return;const v=pyrState(a),window=Math.floor((s.round-1)/5);if(v.supportWindow!==window){v.supportWindow=window;v.supportUsed=0}const amount=Math.max(0,Math.min(n*.5,10-v.supportUsed,100-v.heat));v.supportUsed+=amount;v.heat+=amount;const m=(s.combat.pyromancerMetrics??={})[h.id]??={};m.supportHeat=(m.supportHeat||0)+amount}
s.seconds++;if(s.phase==='fight')bumpChronicle(s,'combatSeconds');DominionSim.tick(s);if(s.seconds%60===0)chronicleRecognize(s,['maxGuildRank','perfectBatches']);if(expeditionResting(s))return {damage:0,resting:true};if(s.phase!=='fight'){if(s.seconds%3===0)for(const h of s.heroes)restoreMP(h,1);s.phaseLeft--;if(s.phaseLeft<=0)advancePhase(s,rand);return {damage:0}}
 if(++s.combatElapsed<COMBAT_ROUND_SECONDS){s.combat.events=[];s.combat.casts=[];return {damage:0,waiting:true}}
 s.combatElapsed=0;
 const Gift=s.version===2&&s.ascension?.status==='converted'?ascension().COMBAT:null;
 const c=s.combat,p=c.party,es=c.enemies,events=c.events=[];c.casts=[];s.round++;Gift?.beginRound(s);const G=Gift?.hasEffects(s)?Gift:null;if(s.round%3===0)for(const h of s.heroes)if(pyrBranch(h)!=='phoenix')restoreMP(h,1);let total=0,used=[];
 for(const a of [...p,...es]){a.px=a.x;a.py=a.y;a.cd=Math.max(0,a.cd-1);for(const status of ['guard','ward','taunt','chill','mark','root','blind','silence','expose','inspired'])if(a[status]>0)a[status]--;a.action='Waiting'}
 for(const a of p)if(a.divineBarrier&&a.divineBarrier.until<s.round){const owner=s.heroes.find(h=>h.id===a.divineBarrier.source);if(owner&&a.divineBarrier.kind!=='grave')luMetric(owner,'barrierWasted',a.divineBarrier.capacity);delete a.divineBarrier}
 for(const e of es)if(e.temporalPending&&e.temporalPending.until<s.round){const owner=s.heroes.find(h=>h.id===e.temporalPending.source);if(owner)arcMetric(owner,'delaysExpired');delete e.temporalPending}
 for(const e of es)if(e.dread&&e.dread.until<s.round)delete e.dread;
 for(const e of es)if(e.scout)wfScout(e);
 for(const a of p){for(const id of Object.keys(a.cooldowns))a.cooldowns[id]=Math.max(0,a.cooldowns[id]-1);
  if(a.stun>0){a.stun--;const h=s.heroes.find(h=>h.id===a.id);if(a.stun===0){const fraction=G?G.recoveryPct(s,h):.20,recovered=Math.min(stats(s,h).maxHP,Math.max(h.hp,Math.ceil(stats(s,h).maxHP*fraction))),amount=recovered-h.hp;h.hp=recovered;if(amount>0)events.push({type:'heal',from:a.id,to:a.id,amount,skill:'Recovery',...(fraction>.20?{ascension:{origin:'gift',ownerId:h.id,gifts:['immutable_will']}}:{})});log(s,def(h).name+' recovered from stun.','good')}}
 }
 const liveEnemies=()=>es.filter(e=>e.hp>0),liveHeroes=()=>s.heroes.filter(h=>h.hp>0&&!p.find(a=>a.id===h.id).stun);
 const unit=h=>p.find(a=>a.id===h.id),hpRatio=h=>h.hp/stats(s,h).maxHP;
 const act=(a,type,target,amount,skill,critical=false)=>{a.action=skill||({attack:'Attacking',hurt:'Attacking',heal:'Healing',buff:'Protecting'}[type]||type);events.push({type,from:a.id,to:target.id,amount,skill,...(critical?{critical:true}:{})})};
 const quoted=(h,base)=>G?G.costQuote(s,h,base).cost:base;
 const quotedAfter=(h,base,first)=>G?G.costQuote(s,h,base,G.costQuote(s,h,first).remainder).cost:base;
 const ready=(a,h,id)=>abilityEnabled(h,id)&&a.cooldowns[id]===0&&resourceValue(s,h)>=quoted(h,resourceCost(h,id,a,s.round));
 let paidOriginal=false,temporalAttack=null,wayfarerVolleyHits=0,original=null,enemyKind={roleRider:false,multiTarget:false};
 function cast(a,h,id,apply,cost=resourceCost(h,id,a,s.round)){const ability=activeAbilities(h).find(q=>q.id===id),q=G?G.costQuote(s,h,cost):{cost,remainder:null};
  const actualMP=resourceName(h)==='MP'?q.cost:0;
  // An original action snapshots once, before payment or any status/payload.
  original=G?.beginAction(s,h,'art',id,actualMP)||null;
  if(pyrBranch(h)==='phoenix')pyrState(a).heat-=q.cost;else if(usesMana(h))h.mp-=q.cost;else gkState(a).blood-=q.cost;
  if(G&&actualMP>0)G.paid(s,h,q,actualMP,events);a.cooldowns[id]=abilityRoundCooldown(h,id);if(id===SIGNATURE[def(h).id])a.cd=a.cooldowns[id];h.abilityUses[id]++;used.push(ability.name);log(s,def(h).name+' uses '+ability.name+'.','good');const start=events.length;wayfarerVolleyHits=0;paidOriginal=true;apply(ability.name);paidOriginal=false;G?.finishAction(s,h,original,events);original=null;
  if((!['sword','mage','ranger','healer','grave','grove','moon','ash'].includes(jobOf(h).id)||jobOf(h).id==='grave'&&h.graveMigrationWarning||jobOf(h).id==='mage'&&h.arcanistMigrationWarning||jobOf(h).id==='ash'&&h.pyromancerMigrationWarning)&&h.artPaths?.[id]){
   const index=activeAbilities(h).findIndex(b=>b.id===id);
   Paths.apply(Paths.paths[jobOf(h).id][index],h.artPaths[id],{a,h,unit,hit,heal,ward,status,dot,restoreMP,stats,s,liveEnemies,dist,id,setCount});
  }
  c.casts.push({id,from:a.id,start,end:events.length,targets:[...new Set(events.slice(start).map(ev=>ev.to))]});
  a.action=ability.name;}
 function basicHit(a,h,e,mult=1){
  original=G?.beginAction(s,h,'basic')||null;
  const n=hit(a,h,e,mult,'');
  G?.finishAction(s,h,original,events);original=null;return n;
 }
 function hit(a,h,e,mult,skill,options={}){
  if(e.hp<=0)return 0;
  const scout=wfScout(e),owner=scout&&s.heroes.find(x=>x.id===scout.source),scouted=!!(owner&&owner!==h&&!options.reaction&&(paidOriginal||!skill)),ownerUnit=scouted?unit(owner):null,exploit=!!(scouted&&paidOriginal&&!ownerUnit.stun&&abilityEnabled(owner,"hunters_mark")&&wfRanks(owner)[5]&&wfState(ownerUnit).focus>=55&&wfState(ownerUnit).exploitRound!==s.round);
  const direct=!options.reaction&&(paidOriginal||!skill),mb=direct?moBranch(h):null,mr=mb?moRanks(h):[0,0,0],quarryBonus=direct&&e.mark?moAllyBonus(h,e):0;
  const st=stats(s,h),j=jobOf(h).id,markedCap=mb==='moonfang'&&e.mark?MO_RULES.critCap:55,nativeCrit=mb==='moonfang'&&e.mark?Math.min(MO_RULES.critCap,st.crit+MO_RULES.moonfangCritPerRank*mr[1]):st.crit,
   gc=G&&original&&!options.reaction?G.directDamage(s,h,e,original,nativeCrit,st.critPower,st.pierce,markedCap,options):null,
   crit=gc?.crit??nativeCrit,critPower=gc?.critPower??st.critPower,pierce=gc?.pierce??st.pierce,baseExposure=e.expose?(setCount(h,7)>=4?.55:.20):0,molten=pyrExposure(e),normalPen=Math.min(options.pierceCap??1,pierce/100+baseExposure+(options.pierce||0)),penetration=Math.min(options.pierceCap??1,pierce/100+Math.max(baseExposure,molten)+(options.pierce||0)),roll=st.atk*(.85+rand()*.3),raw=roll-e.def*.55*(1-normalPen),rawWithMolten=roll-e.def*.55*(1-penetration),critical=!options.noCrit&&rand()<crit/100,damage=Math.max(1,Math.round((molten>baseExposure?Math.min(rawWithMolten,raw+PYR_RULES.moltenDamageCap*Math.max(1,raw)):rawWithMolten)*mult*(critical?1+critPower/100:1)*(e.mark>0?1.2+(scouted?scout.bonus:0)+(exploit?.02*wfRanks(owner)[5]:0)+quarryBonus:1)));
  const shield=liveEnemies().some(x=>x!==e&&x.role==='Guardian'&&!x.silence&&dist(x,e)<30),barrier=e.boss&&c.guardian===1&&liveEnemies().length>1;
  const boost=j==='moon'&&e.mark?1.30:j==='ash'&&skill?1.16:j==='shade'&&e.hp<e.maxHP*.5?1.35:j==='ice'&&e.chill?1.32:1;
  const rally=!options.noRally&&!options.reaction&&a.battleRally?.until>s.round?a.battleRally.base+(e.expose?a.battleRally.exposed:0):0;
  const moBonus=mb==='moonfang'&&e.mark?1+MO_RULES.moonfangDamagePerRank*mr[0]:mb==='eclipse'&&e.blind?1+MO_RULES.eclipseDamagePerRank*mr[1]:1;
  const base=Math.round(damage*boost*moBonus*(pyrBranch(h)==='hellforger'&&pyrSeal(a,e)?1+PYR_RULES.moltenFracturePerRank*pyrRanks(h)[1]:1)*(1+Math.min(VG_RULES.rallyInspireCap,(a.inspired&&!options.wfBonus?.2:0)+rally))*(gearTotals(h).hasSet&&!options.wfBonus?setHit(h,a,e,skill):1)*(1+(gc?.damagePct||0)/100)),opening=paidOriginal&&!options.reaction&&e.temporalOpening?.until>=s.round&&e.temporalOpening.source!==h.id?e.temporalOpening:null,dealt=Math.min(e.hp,Math.max(1,Math.round(Math.round(base*(barrier?.48:shield?.78:1))*(1+(opening?.bonus||0)))));
  if(opening){delete e.temporalOpening;const owner=s.heroes.find(x=>x.id===opening.source);if(owner)arcMetric(owner,'openingsConsumed')}
  if(barrier||shield)c.metrics.blocked+=Math.max(0,Math.min(e.hp,base)-dealt);
  const drain=setCount(h,2);
  const leech=(j==='grave'?.08+(options.leech||0):0)+(drain>=2?.05:0)+(drain>=4&&h.hp<st.maxHP/2?.10:0);
  if(leech&&!options.reaction&&!options.noLeech)h.hp=Math.min(st.maxHP,h.hp+Math.round(dealt*leech));
  if(pyrBranch(h)!=='phoenix'&&!options.reaction&&!options.noGearMP&&((e.mark&&setCount(h,1)>=4)||(a.inspired&&setCount(h,4)>=4))&&(!options.wfVolley||wayfarerVolleyHits<3)){const before=h.mp;restoreMP(h,2);if(options.wfVolley){wayfarerVolleyHits++;wfMetric(h,'volleyGearMP',h.mp-before)}}
  if(scouted&&dealt>0){wfMetric(owner,'scoutHits');if(exploit){const v=wfState(ownerUnit);v.focus-=10;v.exploitRound=s.round;wfMetric(owner,'focusSpent',10);wfMetric(owner,'exploitOrders')}if(!ownerUnit.stun&&owner.hp>0){const r=wfRanks(owner),v=wfState(ownerUnit);if(scout.refund){wfMana(owner,scout.refund,'fieldRationsMP');scout.refund=0}if(abilityEnabled(owner,'hunters_mark')&&v.coordinatedRound!==s.round&&r[1]){v.coordinatedRound=s.round;wfGain(ownerUnit,owner,r[1])}}}
  if(!skill&&j==='marsh')e.chill=Math.max(e.chill,3);
  if(!skill&&j==='spore')e.mark=Math.max(e.mark,3);
  e.hp-=dealt;total+=dealt;act(a,'attack',e,dealt,skill,critical);if(gc){G.noteDamage(original,dealt);G.provenance(events.at(-1),original,gc.gifts)}if(e.hp<=0){rewardEnemy(s,e,rand);if(!options.pyrExplosion)pyrDeath(e)}return dealt
 }
 function heal(a,h,target,mult,flat,skill,factor=1){
  const gc=G&&original?G.directHealing(s,h,target,original):null;
  const amount=Math.min(Math.max(0,stats(s,target).maxHP-target.hp),Math.round((stats(s,h).atk*mult+flat)*(1+stats(s,h).heal/100)*(setCount(h,0)>=2?1.2:1)*(a.inspired?1.2:1)*factor*(1+(gc?.pct||0)/100)));
  if(amount>0){target.hp+=amount;c.metrics.healed+=amount;if(h.jobId==='tide')unit(target).ward=Math.max(2,unit(target).ward);act(a,'heal',unit(target),amount,skill);if(gc){G.noteProductive(original,amount);G.provenance(events.at(-1),original,gc.gifts)}}return amount;
 }
 function hurtAmount(e,h,harm,extra=1){const a=unit(h),reduction=a.guard&&jobOf(h).id==='sand'?.25:0;
 const shelter=Math.max(0,...liveHeroes().filter(x=>x!==h&&vgBranch(x)==='bastion'&&unit(x).guard&&dist(unit(x),a)<=VG_RULES.interceptRadius).map(x=>vgRanks(x)[3]*((a.ward?.10:.04)+(hpRatio(h)<.35?.02:0))));
 const commander=e.taunt&&liveHeroes().find(x=>x.id===e.tauntedBy&&x!==h&&vgBranch(x)==='commander');
 const b=gkBranch(h),d=e.dread,dread=d?.until>=s.round&&d.source!==h.id?1-d.pct/100*(e.boss?.5:1):1,graveMitigation=b==='bloodreaver'&&hpRatio(h)<.5?1-.04*gkRanks(h)[1]:b==='soulreaper'?1+GK_RULES.harvestVulnerability:1;
 return Math.max(1,Math.round(harm*dread*graveMitigation*(1-reduction)*(a.guard&&setCount(h,11)>=2?.8:1)*(a.ward&&setCount(h,9)>=2?.85:1)*(commander?1-.04*vgRanks(commander)[3]:1)*(1-shelter)*(a.hedgeWall?.until>=s.round?1-.03*a.hedgeWall.rank:1)*extra*(temporalAttack?.enemy===e?temporalAttack.factor:1)))}
 function hurtHero(e,h,harm,skill,extra=1,kind=enemyKind){const a=unit(h);if(a.stun||h.hp<=0)return 0;
 const nativeDamage=hurtAmount(e,h,harm,extra),projection=G?G.projectHurt(s,h,nativeDamage,kind,a.divineBarrier):null;
 let actual=projection?.amount??nativeDamage,depletion=null;
 if(projection)G.commitMitigation(s,h,projection);const q=a.divineBarrier;if(q&&q.until>=s.round){const absorbed=Math.min(actual,q.capacity);actual-=absorbed;q.capacity-=absorbed;const owner=s.heroes.find(x=>x.id===q.source);if(owner&&q.kind!=='grave')luMetric(owner,'absorbed',absorbed);if(absorbed>0){a.luThreatRound=s.round;act(e,'hurt',a,0,'Barrier absorbs '+absorbed)}if(!q.capacity){depletion=q;delete a.divineBarrier}}if(G){actual=G.absorbCrystal(s,h,actual,events);actual=G.intervene(s,h,actual,events)}const dealt=Math.min(h.hp,actual);if(dealt&&s.heroes.some(x=>luBranch(x)==='aegis'))a.luThreatRound=s.round;c.metrics.taken+=dealt;h.hp-=dealt;if(dealt>0&&h.hp>0&&gkBranch(h)==='bloodreaver'){const v=gkState(a);if(v.hitRound!==s.round){v.hitRound=s.round;gkGain(s,a,h,GK_RULES.bloodHit+(hpRatio(h)<.4?GK_RULES.bloodLowHit:0))}}act(e,'hurt',a,dealt,skill);if(projection&&(projection.gifts.length||projection.intervention))events.at(-1).ascension={origin:'hostile',ownerId:h.id,gifts:[...projection.gifts,...(projection.intervention?['divine_intervention']:[])]};if(G)G.afterEnemyLoss(s,h,dealt,events);if(h.hp>0&&depletion?.healing>0){const owner=s.heroes.find(x=>x.id===depletion.source);if(owner){const ou=unit(owner),old=ou.action;luFixed(ou,owner,h,depletion.healing,'Unbroken Faith');ou.action=old}}if(h.hp===0){c.metrics.stuns++;a.stun=4;a.action='Stunned · 4r';log(s,def(h).name+' is stunned for 4 rounds.','bad')}return dealt}
 function ward(a,target,duration,skill){target.ward=Math.max(target.ward||0,duration+(setCount(s.heroes.find(x=>x.id===a.id),9)>=4?2:0));act(a,'buff',target,0,skill)}
 function status(e,key,duration){if(e.hp>0)e[key]=Math.max(e[key]||0,duration)}
 function dot(a,h,e,key,mult,duration,name){
  if(e.hp<=0)return;
  if(key==='burn'&&setCount(h,3)>=2){mult*=1.3;if(setCount(h,3)>=4)duration+=2}
  if(key==='poison'&&setCount(h,10)>=2){mult*=1.35;if(setCount(h,10)>=4)status(e,'mark',3)}
  if(key==='decay'&&setCount(h,12)>=4)status(e,'silence',3);
  const amount=Math.max(1,Math.round(stats(s,h).atk*mult*(a.inspired?1.2:1)*(h.jobId==='ash'&&key==='burn'?1.16:1)));
  if(key==='burn'&&(!e[key]||amount>=e[key+'Damage'])){if(pyrBranch(h)==='wildfire'&&paidOriginal){if(!e.burn||e.pyrBurn?.source!==h.id)e.pyrBurn={source:h.id,intensity:1+PYR_RULES.initialIntensityPerRank*pyrRanks(h)[0],ticks:0}}else if(e.pyrBurn?.source!==h.id||!e.burn)delete e.pyrBurn}
  if(!e[key]||amount>=e[key+'Damage']){e[key+'Damage']=amount;e[key+'By']=a.id;e[key+'Name']=name}
  e[key]=Math.max(e[key]||0,duration)
 }
 function gain(a,h,n){if(!vgBranch(h)||a.stun||h.hp<=0)return;const v=vanguardState(a);if(v.gainRound!==s.round){v.gainRound=s.round;v.gained=0}const actual=Math.min(n,VG_RULES.gainCap-v.gained,VG_RULES.resolveMax-v.resolve);v.resolve+=actual;v.gained+=actual}
 function ownTaunt(a,e){return e.taunt>0&&e.tauntedBy===a.id}
 function taunt(a,h,e,d){if(e.hp<=0)return;const v=vanguardState(a);if(!ownTaunt(a,e)&&(v.taunts[e.id]??-99)+VG_RULES.tauntLock<=s.round){v.taunts[e.id]=s.round;gain(a,h,VG_RULES.tauntGain)}e.taunt=ownTaunt(a,e)?Math.max(e.taunt,d):d;e.tauntedBy=a.id}
 function defMult(h,m,c){const st=stats(s,h);return m+c*Math.min(st.def,st.atk)/Math.max(1,st.atk)}
 function activePower(v){return v.empoweredUntil>s.round}
 function capContext(a,h,branch,casting=false){const v=vanguardState(a),r=vgRanks(h),id=VANGUARD[branch].art;if(!r[6]||v.capReady>s.round||activePower(v)||!abilityEnabled(h,id)||!casting&&h.mp+3*(2+stats(s,h).regen)+1<quoted(h,mpCost(h,id)))return false;
 const foes=liveEnemies(),allies=liveHeroes().filter(x=>x!==h);
 if(branch==='bastion')return foes.some(e=>dist(a,e)<=35)&&allies.some(x=>dist(a,unit(x))<=30&&(!unit(x).ward||hpRatio(x)<.65+.05*r[4]||hpRatio(h)<.45));
 if(branch==='commander')return foes.some(e=>dist(a,e)<=AI.sword.range)&&allies.length>0&&rallyUseful(a,h,true);
 return foes.some(e=>dist(a,e)<=20);
 }
 function reserve(a,h){const branch=vgBranch(h),v=vanguardState(a);return capContext(a,h,branch)&&(a.cooldowns[VANGUARD[branch].art]||0)<=2&&v.resolve>=(branch==='commander'?VG_RULES.grandOrderCost-12:branch==='retaliator'?20:VG_RULES.wallStormThreshold-12)}
 function activate(a,h,threshold,cost){const v=vanguardState(a);if(v.resolve<threshold||!capContext(a,h,vgBranch(h),true))return false;v.resolve-=cost;v.capReady=s.round+VG_RULES.capstoneCooldown;v.empoweredUntil=s.round+VG_RULES.capstoneDuration;act(a,'buff',a,0,VANGUARD[vgBranch(h)].nodes[6][0]);return true}
 function rallyRecipients(a,h,grand){const pool=liveHeroes().filter(x=>x!==h).sort((x,y)=>stats(s,y).atk-stats(s,x).atk);return grand?pool:pool.slice(0,2)}
 function rallyValue(h,grand){const r=vgRanks(h);return {base:.12+.04*r[2]+(grand?.04:0),exposed:.02*r[4],until:s.round+(grand?6:5)}}
 function improves(u,next){const old=u.battleRally;if(!old||old.until<=s.round)return true;const b=next.base-old.base,c=next.base+next.exposed-old.base-old.exposed;return b>=-1e-9&&c>=-1e-9&&(b>1e-9||c>1e-9||old.until<=s.round+1&&next.until>old.until)}
 function rallyUseful(a,h,grand){const next=rallyValue(h,grand);return rallyRecipients(a,h,grand).some(x=>improves(unit(x),next))}
 function rally(a,h,grand){const next=rallyValue(h,grand),r=vgRanks(h);for(const x of rallyRecipients(a,h,grand)){const u=unit(x);if(!improves(u,next))continue;u.battleRally={...next};act(a,'buff',u,0,grand?'Grand Order':'Battle Rally');if(r[5]&&(u.rallyManaReady||0)<=s.round){restoreMP(x,r[5]===3?2:1);u.rallyManaReady=s.round+4}}}
 function vanguardTurn(a,h,target,alive,living,ai){
 const branch=vgBranch(h),r=vgRanks(h),v=vanguardState(a),has=id=>ready(a,h,id),near=alive.filter(e=>dist(a,e)<=20),allies=living.filter(x=>x!==h&&dist(a,unit(x))<=30),threshold=.65+.05*r[4],foeNear=alive.some(e=>dist(a,e)<=35);
 const emergency=foeNear&&a.guard<=1&&(hpRatio(h)<.45||allies.filter(x=>hpRatio(x)<.65).length>=2);
 const threatened=branch==='bastion'&&foeNear&&allies.some(x=>unit(x).ward<=1&&hpRatio(x)<threshold);
 const usefulAegis=branch==='bastion'&&foeNear&&(threatened||(!v.opened&&allies.length)||v.resolve>=VG_RULES.wallStormThreshold&&capContext(a,h,branch));
 const aegis=()=>cast(a,h,'iron_aegis',name=>{if(branch==='bastion'){activate(a,h,VG_RULES.wallStormThreshold,VG_RULES.wallStormCost);v.opened=true;if(r[1]){const amount=Math.min(stats(s,h).maxHP-h.hp,Math.round(stats(s,h).maxHP*.02*r[1]));if(amount>0){h.hp+=amount;c.metrics.healed+=amount;act(a,'heal',a,amount,name)}}}a.guard=Math.max(a.guard,4);act(a,'buff',a,0,name);for(const x of allies)ward(a,unit(x),3+(branch==='bastion'?2:0)+Math.floor(branchRank(h,'iron_aegis')/3),name)});
 const inRange=dist(a,target)<=ai.range,missing=a.guard<=1||alive.some(e=>dist(a,e)<40&&!ownTaunt(a,e));
 const order=branch==='commander'&&((v.resolve>=VG_RULES.grandOrderCost&&rallyUseful(a,h,true)&&reserve(a,h))||(v.resolve>=VG_RULES.ordinaryRallyCost&&!reserve(a,h)&&rallyUseful(a,h,false)));
 const gb=()=>{const banking=reserve(a,h);cast(a,h,'guard_break',name=>{a.guard=Math.max(a.guard,3);for(const e of alive)if(dist(a,e)<40)taunt(a,h,e,3);hit(a,h,target,1.6,name,{pierce:.02*branchRank(h,'guard_break')});if(branch==='commander'){if(r[1])status(target,'expose',r[1]+1);if(rallyUseful(a,h,true)&&activate(a,h,VG_RULES.grandOrderCost,VG_RULES.grandOrderCost)){rally(a,h,true);for(const e of liveEnemies())if(dist(a,e)<=20)status(e,'expose',3)}else if(!banking&&v.resolve>=VG_RULES.ordinaryRallyCost&&rallyUseful(a,h,false)){v.resolve-=VG_RULES.ordinaryRallyCost;rally(a,h,false)}}})};
 const slash=()=>cast(a,h,'crescent_slash',name=>{if(branch==='retaliator'){activate(a,h,VG_RULES.wallStormThreshold,VG_RULES.wallStormCost);a.guard=Math.max(a.guard,1+r[2]);for(const e of near){const m=defMult(h,(near.length===1?1.15:.41)+.03*branchRank(h,'crescent_slash')+(near.length===1?.22*r[5]:0),.05*r[1])*(ownTaunt(a,e)?1+.03*r[4]:1);hit(a,h,e,m,name);if(r[4])taunt(a,h,e,r[4])}}else for(const e of near)hit(a,h,e,1.15+.03*branchRank(h,'crescent_slash'),name)});
 if(has('iron_aegis')&&(emergency||branch==='bastion'&&usefulAegis&&(!a.guard||allies.some(x=>hpRatio(x)<.45&&unit(x).ward<=1)))){aegis();return}
 if(branch==='retaliator'&&has('crescent_slash')&&near.length&&v.resolve>=VG_RULES.wallStormThreshold&&capContext(a,h,branch)){slash();return}
 if(has('guard_break')&&inRange&&(missing||order||branch==='commander'&&r[1]&&!target.expose)){gb();return}
 if(has('iron_aegis')&&usefulAegis){aegis();return}
 if(has('crescent_slash')&&near.length>=(branch==='retaliator'?1:2)){slash();return}
 if(!approach(a,target,ai.range,ai.move)){a.action='Advancing';return}
 if(has('guard_break')&&(missing||order||branch==='commander'&&r[1]&&!target.expose||a.guard<=1||target.taunt<=1)){gb();return}
 basicHit(a,h,target);restoreMP(h,2+stats(s,h).regen);
 }
 function intercept(e,target,original,against){
 const candidates=liveHeroes().filter(h=>h!==target&&vgBranch(h)==='bastion'&&dist(unit(h),unit(target))<=VG_RULES.interceptRadius).sort((x,y)=>hpRatio(y)-hpRatio(x));
 for(const h of candidates){const a=unit(h),v=vanguardState(a),r=vgRanks(h);if(v.interceptedRound===s.round)continue;
 const lethal=G?G.projectHurt(s,target,hurtAmount(e,target,original),enemyKind,unit(target).divineBarrier).lethalBeforeIntervention:hurtAmount(e,target,original)-(unit(target).divineBarrier?.capacity||0)>=target.hp,wall=activePower(v),cost=wall?VG_RULES.wallInterceptCost:VG_RULES.ordinaryInterceptCost;
 const ordinary=a.guard&&hpRatio(h)>.20&&(hpRatio(target)<.65+.05*r[4]||lethal)&&v.resolve>=cost;
 const rampart=!ordinary&&lethal&&r[5]&&hpRatio(h)>.30&&v.lastRampartReady<=s.round;
 if(!ordinary&&!rampart)continue;
 if(ordinary)v.resolve-=cost;else v.lastRampartReady=s.round+28-4*r[5];v.interceptedRound=s.round;
 const dealt=hurtHero(e,h,against(h),rampart?'Last Rampart':"Guardian's Oath",(a.guard?1-.05*r[3]:1)*(wall?.8:1));
 if(dealt&&h.hp>0)gain(a,h,VG_RULES.interceptGain);if(r[2]&&target.hp>0)ward(a,unit(target),r[2],'Oathkeeper');return h;
 }return null;
 }
 function counter(e,h){const a=unit(h);if(vgBranch(h)!=='retaliator'||a.stun||h.hp<=0||e.hp<=0||!a.guard||dist(a,e)>20)return;
 const v=vanguardState(a),r=vgRanks(h),emp=activePower(v),cost=emp?VG_RULES.stormCounterCost:VG_RULES.counterCost;if(v.counterRound!==s.round){v.counterRound=s.round;v.counterCount=0}if(v.counterCount>=(emp?2:1)||v.resolve<cost||reserve(a,h))return;
 v.resolve-=cost;v.counterCount++;const action=a.action;const m=defMult(h,.13+.015*r[3],.06+.02*r[3]);hit(a,h,e,m,'Vengeful Spirit',{reaction:true});
 if(emp)for(const x of liveEnemies().filter(x=>x!==e&&dist(a,x)<=20).sort((x,y)=>dist(a,x)-dist(a,y)||x.id.localeCompare(y.id)).slice(0,2))hit(a,h,x,.20*m,'Eye of the Storm',{reaction:true,noCrit:true});a.action=action;
 }
 function arcMetric(h,key,n=1){const m=(c.arcanistMetrics??={})[h.id]??={};m[key]=(m[key]||0)+n}
 function arcGain(a,h,n){if(!n||a.stun||h.hp<=0)return;const v=arcState(a);if(v.gainRound!==s.round){v.gainRound=s.round;v.gained=0}const actual=Math.max(0,Math.min(n,30-v.gained,100-v.resonance));v.resonance+=actual;v.gained+=actual;arcMetric(h,'resonanceRequested',n);arcMetric(h,'resonanceGained',actual);arcMetric(h,'resonanceClipped',n-actual)}
 function arcSpend(a,h,n,cap,name){const v=arcState(a);v.resonance-=n;arcMetric(h,'resonanceSpent',n);arcMetric(h,cap?'capstones':'empowered');if(cap)v.capReady=s.round+12;act(a,'buff',a,0,name)}
 function arcMana(h,n,key){const before=h.mp;restoreMP(h,n);arcMetric(h,key,h.mp-before);arcMetric(h,'manaWasted',n-(h.mp-before))}
 const byId=(x,y)=>x.id.localeCompare(y.id);
 const sortedNear=(pool,e)=>pool.slice().sort((x,y)=>dist(e,x)-dist(e,y)||byId(x,y));
 function arcCluster(e,pool,radius){return sortedNear(pool.filter(x=>x!==e&&x.hp>0&&dist(e,x)<radius),e)}
 function arcRadius(h){return 28+(arcBranch(h)==='astralist'?2*arcRanks(h)[1]:0)}
 function dangerous(h,e){return e.boss||e.elite||e.hp>=stats(s,h).atk*3||['Shaman','Guardian','Hexer','Nullifier','Assassin'].includes(e.role)}
 function arcTarget(a,h,pool,cluster=false){return priority(a,h,pool)||pool.slice().sort((x,y)=>cluster?arcCluster(y,liveEnemies(),arcRadius(h)).length-arcCluster(x,liveEnemies(),arcRadius(h)).length||dist(a,x)-dist(a,y)||byId(x,y):Number(!!y.boss)-Number(!!x.boss)||Number(!!y.elite)-Number(!!x.elite)||Number(dangerous(h,y))-Number(dangerous(h,x))||y.hp-x.hp||byId(x,y))[0]}
 function arcPulse(a,h,n){const pool=liveEnemies().filter(e=>dist(a,e)<=AI.mage.range),b=arcBranch(h);if(!pool.length)return;const opt={reaction:true,noRally:true};
 if(b==='astralist'){const candidates=pool.filter(e=>arcCluster(e,liveEnemies(),arcRadius(h)).length),target=(candidates.length?candidates:pool).slice().sort((x,y)=>y.hp-x.hp||byId(x,y))[0],other=arcCluster(target,liveEnemies(),arcRadius(h)).slice(0,2);let count=Number(hit(a,h,target,(other.length?.30:.45)*n,'Polar Star',opt)>0);for(const e of other)count+=Number(hit(a,h,e,.20*n,'Polar Star',opt)>0);if(count>=2)arcGain(a,h,2*n)}
 else{const e=arcTarget(a,h,pool),m=b==='chronomancer'?.30:.45+(arcThreads(a,s.round).length?.25:0);if(hit(a,h,e,m*n,'Polar Star',opt)>0)arcGain(a,h,2*n)}
 }
 function delayEligible(e){return e.hp>0&&(!e.temporalPending||e.temporalPending.until<s.round)&&(e.temporalResist||0)<=s.round&&e.cd<=2}
 function markDelay(a,h,e,cap,primary){if(!delayEligible(e))return false;const r=arcRanks(h);e.temporalPending={source:h.id,until:s.round+3,primary,cap:cap&&primary,dilation:r[1],opening:r[2],distortion:r[3],borrow:r[4],refund:r[5]};arcMetric(h,'delaysApplied');act(a,'buff',e,0,'Temporal Delay');return true}
 function triggerDelay(e){const m=e.temporalPending;if(!m)return false;delete e.temporalPending;if(m.until<s.round){const h=s.heroes.find(h=>h.id===m.source);if(h)arcMetric(h,'delaysExpired');return false}
 e.temporalResist=s.round+(e.boss?12:8);e.temporalOwner=m.source;e.temporalDiscountUsed=false;e.temporalDistortion=m.distortion;
 e.temporalMitigation={until:s.round+6,charges:2,base:.05*m.dilation,first:m.cap?.10:0};if(m.opening)e.temporalOpening={source:m.source,until:s.round+3,bonus:.06*m.opening};
 const h=s.heroes.find(h=>h.id===m.source),a=h&&unit(h);if(h){arcMetric(h,'delaysTriggered');if(m.primary&&a&&!a.stun&&h.hp>0){
  if(m.refund)arcMana(h,m.refund,'delayMP');
  if(m.borrow){const eligible=liveHeroes().filter(x=>x!==h&&(unit(x).arcBorrowReady||0)<=s.round).map(x=>({x,u:unit(x),art:activeAbilities(x).filter(q=>abilityEnabled(x,q.id)&&unit(x).cooldowns[q.id]>1).sort((q,w)=>unit(x).cooldowns[w.id]-unit(x).cooldowns[q.id])[0]})).filter(q=>q.art).sort((x,y)=>y.u.cooldowns[y.art.id]-x.u.cooldowns[x.art.id]);for(const q of eligible.slice(0,m.cap?3:1)){q.u.cooldowns[q.art.id]--;if(q.art.id===SIGNATURE[def(q.x).id])q.u.cd=q.u.cooldowns[q.art.id];q.u.arcBorrowReady=s.round+14-2*m.borrow;arcMetric(h,'cooldownAid');act(a,'buff',q.u,0,'Borrowed Time')}}
 }}
 e.action='Temporal Delay';events.push({type:'buff',from:m.source,to:e.id,amount:0,skill:'Delayed attack'});return true
 }
 function arcTurn(a,h,alive,ai){
 const b=arcBranch(h),r=arcRanks(h),v=arcState(a),t=s.round,pool=alive.filter(e=>dist(a,e)<=ai.range),preferred=priority(a,h,alive),target=preferred&&pool.includes(preferred)?preferred:arcTarget(a,h,pool,b==='astralist'),has=id=>ready(a,h,id),armed=r[6]&&v.capReady<=t,threads=()=>arcThreads(a,t),nativeCost=id=>mpCost(h,id,a,t),cost=id=>quoted(h,nativeCost(id));
 if(preferred&&!pool.includes(preferred)){approach(a,preferred,ai.range,ai.move);a.action='Advancing';return}
 if(!target){const far=arcTarget(a,h,alive,b==='astralist');if(far)approach(a,far,ai.range,ai.move);a.action='Advancing';return}
 const cluster=arcCluster(target,alive,arcRadius(h)),frost=arcTarget(a,h,pool.filter(e=>dangerous(h,e)&&!e.chill)),eligible=b==='chronomancer'&&v.resonance>=35?arcTarget(a,h,pool.filter(e=>delayEligible(e)&&dangerous(h,e))):null;
 const reserve=(id,sig)=>!abilityEnabled(h,sig)||h.mp-cost(id)+Math.floor((t+Math.max(1,a.cooldowns[sig]||0))/3)-Math.floor(t/3)>=quotedAfter(h,nativeCost(sig),nativeCost(id));
 const basic=()=>{const n=basicHit(a,h,target);restoreMP(h,2+stats(s,h).regen);if(n&&b==='spellweaver'&&v.overflowUntil>=t&&v.overflow){arcMana(h,v.overflow,'overflowMP');v.overflow=0;v.overflowUntil=-1}};
 const perform=(id,e)=>{
  const oldThreads=threads(),radius=arcRadius(h),splash=id==='starfire'?arcCluster(e,alive,radius):[],preR=v.resonance,preDiscount=nativeCost(id),clustered=arcCluster(e,alive,radius).length>0;
  let spent=0,cap=false;
  if(b==='astralist'&&id==='starfire'&&splash.length&&preR>=40){if(armed&&preR>=60){cap=true;spent=45}else if(!armed||!splash.some(x=>dangerous(h,x)))spent=30}
  if(b==='chronomancer'&&id==='frostbind'&&delayEligible(e)&&preR>=35){cap=!!armed&&preR>=60;spent=cap?45:25}
  if(b==='spellweaver'&&id==='rift_bolt'&&preR>=35){if(armed&&oldThreads.length&&preR>=60){cap=true;spent=50}else if(!armed||!oldThreads.length)spent=25}
  const direct=[],killed=[];let gearHits=0;
  cast(a,h,id,name=>{
   if(id==='frostbind'&&b==='chronomancer'&&v.discountUntil>=t){arcMetric(h,'discountMP',v.discount);v.discount=0;v.discountUntil=-1}
   if(preDiscount<(MP_COST[id]??0)&&b==='spellweaver')arcMetric(h,'discountMP',MP_COST[id]-preDiscount);
   const strike=(x,m,opts={})=>{const n=hit(a,h,x,m,name,opts);if(n){direct.push(x);if(x.hp<=0)killed.push(x)}return n};
   if(id==='starfire'){
    const fire=(x,m,baseRange)=>{const qualifies=baseRange&&((x.mark&&setCount(h,1)>=4)||(a.inspired&&setCount(h,4)>=4)),grant=qualifies&&gearHits<3;if(grant)gearHits++;const before=h.mp;strike(x,m,{noGearMP:!grant,noLeech:!baseRange});if(grant)arcMetric(h,'gearMP',h.mp-before)};
    fire(e,1.55+(cap?.20:0),true);splash.forEach((x,i)=>fire(x,(.70+.03*branchRank(h,id)+(spent&&i<4?(cap?ARC_RULES.astralCapSplashPP:ARC_RULES.astralEmpoweredSplashPP)/100+ARC_RULES.astralCascadePPPerRank*r[3]/100:0))*(b==='astralist'&&i>=ARC_RULES.astralFullSplashTargets?(i>=ARC_RULES.astralMidSplashTargets?ARC_RULES.astralFarSplashFalloff:ARC_RULES.astralSplashFalloff):1),dist(e,x)<28))
   }else if(id==='frostbind'){strike(e,.95);status(e,'chill',3+Math.floor(branchRank(h,id)/3))}
   else{const bonus=spent?(cap?ARC_RULES.weaveCapPP:ARC_RULES.weaveEmpoweredPP)/100+(ARC_RULES.weaveThreadPPPerRank*r[3]*oldThreads.length)/100+(oldThreads.length===2?[0,.10,.25,.40][r[3]]:0)+ARC_RULES.weavePrecisionPPPerRank*r[4]/100:0;strike(e,1.80+.03*branchRank(h,id)+bonus,{pierce:spent?.05*r[4]:0})}
   // Only the original paid hits contribute to Resonance or consume threads.
   if(!direct.length)return;
   if(spent&&b==='chronomancer'&&e.hp<=0)spent=0;
   if(spent){arcSpend(a,h,spent,cap,b==='astralist'?(cap?'Supernova':'Starfire Overload'):b==='chronomancer'?(cap?'Time Collapse':'Temporal Attunement'):(cap?'Perfect Weave':'Empowered Rift Bolt'));
    if(b==='astralist'){if(r[2]&&killed.length){const survivors=liveEnemies().filter(x=>killed.some(k=>dist(k,x)<10)).sort((x,y)=>Math.min(...killed.map(k=>dist(k,x)))-Math.min(...killed.map(k=>dist(k,y)))||byId(x,y)).slice(0,2);for(const x of survivors){if(hit(a,h,x,[0,.20,.35,.50][r[2]],'Astral Echo',{reaction:true,noCrit:true,noRally:true}))arcMetric(h,'echoHits')}}if(r[5])arcMana(h,r[5],'celestialMP')}
    if(b==='chronomancer'){markDelay(a,h,e,cap,true);if(cap)for(const x of sortedNear(liveEnemies().filter(x=>x!==e&&!x.boss&&dist(e,x)<=20&&delayEligible(x)),e).slice(0,2))markDelay(a,h,x,false,false)}
    if(b==='spellweaver'){v.priorThreads=oldThreads;for(const id of oldThreads)delete v.threads[id];arcMetric(h,'threadsConsumed',oldThreads.length);if(oldThreads.length===2)arcMetric(h,'dualWeaves');if(oldThreads.length&&r[5]){v.overflow=r[5]*oldThreads.length;v.overflowUntil=t+6}v.wait=0}
   }
   let bonus=id==='starfire'?Math.min(8,4*(direct.length-1)):0;
   if(b==='astralist'&&id!=='starfire'&&clustered)bonus+=3*r[4];
   if(b==='chronomancer'&&id!=='frostbind'&&abilityEnabled(h,'frostbind')&&v.discountUntil<t){const x=direct.find(x=>x.temporalOwner===h.id&&x.temporalResist>t&&!x.temporalDiscountUsed&&x.temporalDistortion);if(x){x.temporalDiscountUsed=true;v.discount=x.temporalDistortion;v.discountUntil=t+12}}
   if(b==='spellweaver'){if(v.lastArt&&v.lastArt!==id&&t-v.lastRound<=12)bonus+=2*r[1];v.lastArt=id;v.lastRound=t;if(id!=='rift_bolt'&&!oldThreads.includes(id)){v.threads[id]=t+12;arcMetric(h,'threadsCreated')}}
   arcGain(a,h,16+bonus);
  });
 };
 if(b==='astralist'){
  if(cluster.length&&has('starfire'))return perform('starfire',target);
  if(frost&&has('frostbind')&&(!cluster.length||frost.boss||frost.elite||reserve('frostbind','starfire')))return perform('frostbind',frost);
  if(has('rift_bolt')&&(!cluster.length||reserve('rift_bolt','starfire')))return perform('rift_bolt',target);
  if(has('starfire'))return perform('starfire',target);return basic();
 }
 if(b==='chronomancer'){
  if(has('frostbind')&&(eligible||frost||!abilityEnabled(h,'starfire')&&!abilityEnabled(h,'rift_bolt')&&!target.chill))return perform('frostbind',eligible||frost||target);
  const safe=id=>!pool.some(e=>dangerous(h,e))||reserve(id,'frostbind');
  if(cluster.length&&has('starfire')&&safe('starfire'))return perform('starfire',target);
  if(has('rift_bolt')&&safe('rift_bolt'))return perform('rift_bolt',target);
  if(has('starfire')&&safe('starfire'))return perform('starfire',target);return basic();
 }
 if(!abilityEnabled(h,'rift_bolt')){if(has('starfire'))return perform('starfire',target);if(frost&&has('frostbind'))return perform('frostbind',frost);return basic()}
 const held=threads(),useful=id=>abilityEnabled(h,id)&&(id==='starfire'||!!frost),dest=id=>id==='frostbind'?frost:target;
 const missing=['frostbind','starfire'].filter(id=>useful(id)&&!held.includes(id));
 if(v.priorThreads.length===1)missing.sort((x,y)=>Number(v.priorThreads.includes(x))-Number(v.priorThreads.includes(y)));
 const prep=missing.find(id=>has(id)&&reserve(id,'rift_bolt')),durable=dangerous(h,target),weave=r[3]>0&&durable;
 if(has('rift_bolt')){
  if(weave&&prep&&(!held.length||armed&&held.length<2))return perform(prep,dest(prep));
  if(weave&&armed&&held.length===1&&v.wait<2&&v.threads[held[0]]>=t+3&&missing.some(id=>a.cooldowns[id]<=2&&h.mp+2*(2+stats(s,h).regen)+1>=cost(id)+16)){v.wait++;return basic()}
  if(weave&&!held.length&&missing.length&&v.resonance>=35&&v.wait<2&&missing.some(id=>a.cooldowns[id]<=2&&h.mp+2*(2+stats(s,h).regen)+1>=cost(id)+16)){v.wait++;return basic()}
  v.wait=0;return perform('rift_bolt',target);
 }
 if(prep)return perform(prep,dest(prep));return basic();
 }

 function wfMetric(h,key,n=1){const m=(c.wayfarerMetrics??={})[h.id]??={};m[key]=(m[key]||0)+n}
 function wfGain(a,h,n){if(n<=0||a.stun||h.hp<=0)return;const v=wfState(a);if(v.gainRound!==s.round){v.gainRound=s.round;v.gained=0}const x=Math.min(n,WF_RULES.gainCap-v.gained,WF_RULES.focusMax-v.focus);v.focus+=x;v.gained+=x;wfMetric(h,'focusRequested',n);wfMetric(h,'focusGained',x);wfMetric(h,'focusClipped',n-x)}
 function wfMana(h,n,key){if(!n)return;const before=h.mp;restoreMP(h,n);wfMetric(h,key,h.mp-before);wfMetric(h,'manaWasted',n-h.mp+before)}
 function wfScout(e){const q=e.scout;if(!q)return null;const h=s.heroes.find(x=>x.id===q.source);if(e.hp<=0||!e.mark||q.until<s.round||!h||h.hp<=0||wfBranch(h)!=='pathfinder'){delete e.scout;return null}return q}
 function wfSort(a,h,pool,weak=false){const chosen=priority(a,h,pool),xs=pool.slice().sort((x,y)=>weak?x.hp-y.hp||dist(a,x)-dist(a,y)||byId(x,y):Number(!!y.boss)-Number(!!x.boss)||Number(!!y.elite)-Number(!!x.elite)||y.hp-x.hp||dist(a,x)-dist(a,y)||byId(x,y));return chosen?[chosen,...xs.filter(x=>x!==chosen)]:xs}
 function wfPulse(a,h,n){const b=wfBranch(h),pool=liveEnemies().filter(e=>dist(a,e)<=AI.ranger.range),v=wfState(a),opt={reaction:true,noRally:true,noCrit:true,wfBonus:true};
 if(b==='pathfinder'){if(pool.some(e=>e.mark))wfGain(a,h,3*n);return}
 const xs=wfSort(a,h,pool,b==='windrunner');if(b==='deadeye'){const e=priority(a,h,pool)||pool.find(x=>x.id===v.previous&&dangerous(h,x))||xs[0];if(e&&hit(a,h,e,.35*n,'Trailblazer',opt)>0)wfGain(a,h,2*n)}
 if(b==='windrunner'&&xs.length>=2){let hits=0;for(const e of xs.slice(0,2))if(hit(a,h,e,.20*n,'Gale Pulse',opt)>0)hits++;if(hits===2)wfGain(a,h,2*n)}
 }
 function wfTurn(a,h,alive,ai){
 const b=wfBranch(h),r=wfRanks(h),v=wfState(a),t=s.round,sig=WAYFARER[b].art,enabled=abilityEnabled(h,sig),has=id=>ready(a,h,id);
 const pool=alive.filter(e=>dist(a,e)<=ai.range),order=wfSort(a,h,pool,b==='windrunner'),external=priority(a,h,pool);
 const primary=external||(b==='deadeye'?pool.find(e=>e.id===v.previous&&dangerous(h,e)):null)||order[0];
 if(!primary){const dest=wfSort(a,h,alive,b==='windrunner')[0];if(dest)approach(a,dest,ai.range,ai.move);a.action='Advancing';return}
 const durable=wfSort(a,h,pool.filter(e=>dangerous(h,e)&&e.hp>stats(s,h).atk*2)),markTarget=durable.find(e=>!e.mark);
 const own=alive.some(e=>wfScout(e)?.source===h.id),follow=e=>liveHeroes().some(x=>x!==h&&dist(unit(x),e)<=(AI[def(x).id]?.range??20)),scoutTarget=!own?durable.find(e=>follow(e)&&!wfScout(e)&&(e.scoutReady??0)<=t):null;
 const focus=v.focus>=45,roleUseful=b==='deadeye'?!!primary:b==='pathfinder'?!!(scoutTarget||markTarget):pool.length>=2;
 const reserve=id=>id!==sig&&enabled&&roleUseful&&a.cooldowns[sig]<=2&&h.mp-quoted(h,mpCost(h,id,a,t))+Math.max(0,Math.floor((t+a.cooldowns[sig])/3)-Math.floor(t/3))<quotedAfter(h,MP_COST[sig],mpCost(h,id,a,t));
 const beforePrev=v.previous;
 function execute(id,target){
 const emp=enabled&&focus&&id===sig&&(b==='deadeye'&&target.hp>stats(s,h).atk*1.5||b==='pathfinder'&&target===scoutTarget||b==='windrunner'&&pool.length>=2),cap=emp&&r[6]&&v.capReady<=t;
 const previous=v.previous,markedHit={value:false},hitIds=new Set(),kills=[],hits=[];
 function strike(e,m,name,opt={}){if(!e||e.hp<=0)return 0;const was=!!e.mark,amount=hit(a,h,e,m,name,opt);if(amount>0){hitIds.add(e.id);hits.push(e);if(was)markedHit.value=true;if(e.hp<=0)kills.push(e)}return amount}
 cast(a,h,id,name=>{
 const spend=()=>{v.focus-=40;wfMetric(h,'focusSpent',40);wfMetric(h,'empowered');if(cap){v.capReady=t+12;wfMetric(h,'capstones');act(a,'buff',a,0,WAYFARER[b].nodes[6][0])}};
 if(emp&&b!=='deadeye')spend();
 const afterPay=v.focus;
 if(id==='twin_shot'){strike(target,.98,name);const second=target.hp>0?target:wfSort(a,h,liveEnemies().filter(e=>dist(a,e)<=ai.range),true)[0],enhanced=b==='deadeye'&&emp&&second===target;
 if(second){if(enhanced)spend();const amount=strike(second,.85+.03*branchRank(h,id)+(enhanced?1.00+.20*r[3]+(cap?.65:0):0),name,enhanced?{pierce:.1*r[5],pierceCap:.75}:{});if(enhanced&&amount>0)wfMana(h,r[2],'measuredDrawMP');if(emp&&!enhanced)wfMetric(h,'retargeted')}
 }else if(id==='hunters_mark'){
 strike(target,1.1+(b==='pathfinder'&&emp?.95+.15*r[3]:0),name);status(target,'mark',4+Math.floor(branchRank(h,id)/3));
 if(b==='pathfinder'&&emp){target.scoutReady=t+4;if(target.hp>0&&target.mark){target.scout={source:h.id,until:t+2,bonus:.08+.02*r[3]+(cap?.06:0),refund:r[2]};wfMetric(h,'scoutApplications');act(a,'buff',target,0,cap?'Perfect Survey':'Scout');
 if(cap)for(const e of wfSort(a,h,liveEnemies().filter(x=>x!==target&&dist(x,target)<=20&&dist(a,x)<=ai.range)).slice(0,2))status(e,'mark',3)}}
 }else if(id==='volley'){
 const targets=[target,...wfSort(a,h,pool.filter(e=>e!==target),b==='windrunner')];let pins=null;if(b==='pathfinder'&&enabled&&r[4]&&v.focus>=65){pins=targets.filter(e=>!e.boss&&!e.root).sort((x,y)=>dist(a,x)-dist(a,y)||byId(x,y))[0];if(pins){v.focus-=20;wfMetric(h,'focusSpent',20)}}
 for(const [i,e] of targets.entries()){const bonus=b==='windrunner'&&emp?(i<3?.25+.1*r[3]+(cap?.2:0):cap&&i<5?.3:0):0;strike(e,(.85+.03*branchRank(h,id)+bonus)*(b==='windrunner'?(i<2?1:i<4?.50:.25):1),name,{wfVolley:true})}
 if(pins&&pins.hp>0&&hitIds.has(pins.id)){status(pins,'root',r[4]);wfMetric(h,'pinned')}
 if(b==='windrunner'&&emp){if(hitIds.size>=2)wfMana(h,r[2],'windsGraceMP');const survivor=hits.filter(e=>e.hp>0&&dist(a,e)<=ai.range).sort((x,y)=>x.hp-y.hp||dist(a,x)-dist(a,y)||byId(x,y))[0];
 if(kills.length&&survivor){const cost=30-5*r[4];if(r[4]&&afterPay>=cost&&v.focus>=cost&&a.cooldowns[id]>2&&hits.filter(e=>e.hp>0&&dangerous(h,e)).length>=2){v.focus-=cost;a.cooldowns[id]--;wfMetric(h,'focusSpent',cost);wfMetric(h,'tailwind');if(id===SIGNATURE[def(h).id])a.cd=a.cooldowns[id]}
 if(r[5]){hit(a,h,survivor,.2*r[5],'Gale Relay',{reaction:true,noRally:true,noCrit:true,wfBonus:true});wfMetric(h,'relay')}}
 }}
 if(markedHit.value)wfGain(a,h,3);
 if(b==='deadeye'&&id!=='twin_shot'&&hitIds.has(previous))wfGain(a,h,3*r[4]);
 if(b==='windrunner'&&id!=='hunters_mark'&&hitIds.size>=2)wfGain(a,h,2*r[1]);
 v.previous=hitIds.has(target.id)&&target.hp>0?target.id:null;
 });
 }
 if(b==='deadeye'){
 if(has('twin_shot')&&focus)return execute('twin_shot',primary);
 if(has('hunters_mark')&&markTarget&&!reserve('hunters_mark'))return execute('hunters_mark',markTarget);
 if(has('twin_shot'))return execute('twin_shot',primary);
 if(has('volley')&&pool.length>=2&&!reserve('volley'))return execute('volley',primary);
 }else if(b==='pathfinder'){
 if(has('hunters_mark')&&focus&&scoutTarget)return execute('hunters_mark',scoutTarget);
 if(has('hunters_mark')&&markTarget)return execute('hunters_mark',markTarget);
 if(has('volley')&&pool.length>=2&&v.focus>=65&&r[4]&&pool.some(e=>!e.boss&&!e.root)&&!reserve('volley'))return execute('volley',primary);
 if(has('twin_shot')&&!reserve('twin_shot'))return execute('twin_shot',primary);
 if(has('volley')&&pool.length>=2&&!reserve('volley'))return execute('volley',primary);
 }else{
 if(has('volley')&&pool.length>=2&&(focus||pool.length>=3||pool.every(e=>dangerous(h,e))))return execute('volley',primary);
 if(has('twin_shot')&&!reserve('twin_shot'))return execute('twin_shot',primary);
 if(has('hunters_mark')&&markTarget&&!reserve('hunters_mark'))return execute('hunters_mark',markTarget);
 if(has('volley')&&pool.length>=2)return execute('volley',primary);
 }
 const marked=!!primary.mark;if(basicHit(a,h,primary)>0){wfGain(a,h,8+(marked?3:0)+(b==='deadeye'&&beforePrev===primary.id?r[1]:0));v.previous=primary.hp>0?primary.id:null}else v.previous=null;
 restoreMP(h,2+stats(s,h).regen);
 }

 function luMetric(h,key,n=1){const m=(c.luminaryMetrics??={})[h.id]??={};m[key]=(m[key]||0)+n}
 function luGain(a,h,n){const v=luState(a);if(!n||h.hp<=0||a.stun)return;if(v.gainRound!==s.round){v.gainRound=s.round;v.gained=0}const x=Math.max(0,Math.min(n,25-v.gained,100-v.radiance));v.radiance+=x;v.gained+=x;luMetric(h,'radianceRequested',n);luMetric(h,'radianceGained',x);luMetric(h,'radianceClipped',n-x)}
 function luSpend(a,h,n,cap){const v=luState(a);v.radiance-=n;luMetric(h,'radianceSpent',n);luMetric(h,cap?'capstones':'empowered');if(cap)v.capReady=s.round+12}
 function luSort(xs){return xs.slice().sort((x,y)=>hpRatio(x)-hpRatio(y)||p.indexOf(unit(x))-p.indexOf(unit(y)))}
 function luLiving(){return s.heroes.filter(x=>x.hp>0)}
 function luHealthy(){return luLiving().every(x=>hpRatio(x)>=.85)}
 function luAmount(h,x,pct,scale,flat){return Math.max(0,Math.floor(Math.min(stats(s,x).maxHP*pct,stats(s,h).atk*scale+flat)))}
 function luFixed(a,h,x,amount,name){if(x.hp<=0)return 0;const n=Math.min(amount,Math.max(0,stats(s,x).maxHP-x.hp));if(n>0){x.hp+=n;c.metrics.healed+=n;luMetric(h,'bonusHealing',n);act(a,'heal',unit(x),n,name)}return n}
 function luBarrierValue(h,x,p,scale,flat){const native=luAmount(h,x,p,scale,flat);return G?G.convergenceBarrier(s,h,native,Math.floor(stats(s,x).maxHP*p)):native}
 function luBarrier(a,h,x,n,d,healPct,name,primary=false){const u=unit(x);if(x.hp<=0||n<1||n<=(u.divineBarrier?.capacity||0))return false;if(u.divineBarrier){const owner=s.heroes.find(z=>z.id===u.divineBarrier.source);if(owner&&u.divineBarrier.kind!=='grave')luMetric(owner,'barrierWasted',u.divineBarrier.capacity)}u.divineBarrier={source:h.id,capacity:n,until:s.round+d-1,healing:luAmount(h,x,healPct,1,5)};luMetric(h,'barrierGranted',n);act(a,'buff',u,n,name);if(primary&&original){G.noteProductive(original,n);if(original.empowered)G.provenance(events.at(-1),original,['crystal_convergence'])}return true}
 function luThreat(x){const u=unit(x),live=liveHeroes();return (u.luThreatRound??-99)>=s.round-2||liveEnemies().some(e=>{const tank=live.find(z=>z.id===e.tauntedBy&&def(z).id==='sword')||live.find(z=>def(z).id==='sword'),target=e.taunt&&tank?tank:e.role==='Assassin'?live.slice().sort((z,w)=>unit(z).x-unit(w).x)[0]:live.slice().sort((z,w)=>dist(e,unit(z))-dist(e,unit(w)))[0];return target===x})}
 function luPulse(a,h,n){const b=luBranch(h);if(b==='aegis'){const x=luSort(luLiving().filter(x=>dist(a,unit(x))<=35))[0];if(x&&(hpRatio(x)<1||luThreat(x)))luBarrier(a,h,x,luAmount(h,x,.02*n,1,5),2,0,'Guardian Bell');return true}
 if(b==='inquisitor'&&luHealthy()){const pool=liveEnemies().filter(e=>dist(a,e)<=28),e=priority(a,h,pool)||pool.sort((x,y)=>dist(a,x)-dist(a,y)||x.id.localeCompare(y.id))[0];if(e){hit(a,h,e,.20*n,'Judgment Bell',{reaction:true,noCrit:true,noRally:true,wfBonus:true});return true}}return false}
 function luTurn(a,h,alive,ai){
 const b=luBranch(h),r=luRanks(h),v=luState(a),t=s.round,has=id=>ready(a,h,id),enabled=id=>abilityEnabled(h,id),near=luSort(luLiving().filter(x=>dist(a,unit(x))<=35)),all=luSort(s.heroes),wounded=all.find(x=>hpRatio(x)<.76),healingNear=all.filter(x=>dist(a,unit(x))<=35),injured=healingNear.filter(x=>hpRatio(x)<.8),healthy=luHealthy(),crit=near.find(x=>hpRatio(x)<=.35);
 const threat=near.filter(luThreat),wardTargets=luSort(luLiving().filter(x=>b==='aegis'?(luThreat(x)||hpRatio(x)<.9):hpRatio(x)<.9));
 const wardMP=quoted(h,mpCost(h,'radiant_ward')),dawnMP=quotedAfter(h,mpCost(h,'dawnlight'),mpCost(h,'radiant_ward')),reserveMP=enabled('dawnlight')&&!!wounded&&a.cooldowns.dawnlight<=2&&h.mp-wardMP<dawnMP;
 function applyHeal(x,m,f,name,factor){const n=heal(a,h,x,m,f,name,factor);luMetric(h,'directHealing',n);if(n>0&&(name==='Dawnlight'||n>=stats(s,x).maxHP*.05))luGain(a,h,name==='Dawnlight'?15:8)}
 function dawn(x){if(!x||!has('dawnlight'))return false;if(!approach(a,unit(x),35,ai.move)){a.action='Moving to heal';return true}cast(a,h,'dawnlight',name=>applyHeal(x,1.8+.03*branchRank(h,'dawnlight'),10,name,b==='seraph'&&hpRatio(x)<.5?1+.08*r[1]:b==='inquisitor'?.9:1));return true}
 function group(){if(injured.length<2||!has('sanctuary'))return false;cast(a,h,'sanctuary',name=>healingNear.forEach(x=>applyHeal(x,1.05+.03*branchRank(h,'sanctuary'),6,name,b==='seraph'?1+.06*r[4]:b==='inquisitor'?.9:1)));return true}
 if(b==='seraph'&&crit&&enabled('dawnlight')&&v.miracleReady<=t&&v.radiance>=35-2*r[5]){
  const cap=!!r[6]&&v.capReady<=t&&v.radiance>=45,name=cap?'Greater Miracle':'Divine Miracle';luSpend(a,h,cap?45:35-2*r[5],cap);v.miracleReady=t+6;luFixed(a,h,crit,luAmount(h,crit,cap?.4:.20+.03*r[3],cap?3:2,10),name);if(cap){for(const x of near)if(x!==crit)luFixed(a,h,x,luAmount(h,x,.10,1.5,6),name);a.cooldowns.dawnlight=0;a.cd=0}a.action=name;return;
 }
 if(wounded&&hpRatio(wounded)<=(b==='aegis'?.25:.4)&&dawn(wounded))return;
 function protect(empoweredOnly=false){
  if(!has('radiant_ward'))return false;
  const canCap=b==='aegis'&&r[6]&&v.capReady<=t&&threat.length>=2&&threat.some(x=>luBarrierValue(h,x,.25,3,10)>(unit(x).divineBarrier?.capacity||0))&&near.some(x=>luBarrierValue(h,x,.12,1.5,6)>(unit(x).divineBarrier?.capacity||0));
  const canEmp=b==='aegis'&&v.radiance>=30-2*r[4];
  const capTargets=near.filter(x=>luBarrierValue(h,x,.12,1.5,6)>(unit(x).divineBarrier?.capacity||0));
  const cap=canCap&&v.radiance>=60&&threat.some(x=>luBarrierValue(h,x,.25,3,10)>(unit(x).divineBarrier?.capacity||0)&&capTargets.some(y=>y!==x));
  const ordinary=x=>canEmp&&(!canCap||v.radiance<50||hpRatio(x)<=.35)&&luBarrierValue(h,x,.12+.02*r[1],2,10)>(unit(x).divineBarrier?.capacity||0);
  const target=cap?threat.find(x=>luBarrierValue(h,x,.25,3,10)>(unit(x).divineBarrier?.capacity||0))||null:wardTargets.find(x=>ordinary(x)||(!empoweredOnly&&!unit(x).ward));
  if(!target||reserveMP&&hpRatio(target)>.35&&!cap)return false;
  if(!approach(a,unit(target),35,ai.move)){a.action='Moving to protect';return true}
  cast(a,h,'radiant_ward',name=>{
   const before=unit(target).ward||0,d=3+Math.floor(branchRank(h,'radiant_ward')/3);ward(a,unit(target),d,name);
   if(cap){luSpend(a,h,60,true);for(const x of near)luBarrier(a,h,x,luBarrierValue(h,x,x===target?.25:.12,x===target?3:1.5,x===target?10:6),4,.02*r[5],'Citadel of Light',true)}
   else if(ordinary(target)){luSpend(a,h,30-2*r[4],false);luBarrier(a,h,target,luBarrierValue(h,target,.12+.02*r[1],2,10),3,.02*r[5],'Divine Barrier',true);const y=luSort(luLiving().filter(x=>x!==target&&dist(a,unit(x))<=35))[0];if(y&&r[3])luBarrier(a,h,y,luAmount(h,y,.02*r[3],1.5,6),3,.02*r[5],'Sheltering Light')}
   if(unit(target).ward>before&&(hpRatio(target)<.9||luThreat(target)))luGain(a,h,10);
  });return true;
 }
 if(b==='aegis'&&protect(true))return;
 if(group()||dawn(wounded))return;
 if(protect())return;
 const pool=alive.filter(e=>dist(a,e)<=ai.range),target=priority(a,h,pool)||pool.slice().sort((x,y)=>dist(a,x)-dist(a,y)||x.id.localeCompare(y.id))[0];
 if(b==='inquisitor'&&healthy&&target&&enabled('sanctuary')&&a.cooldowns.sanctuary===0&&h.mp>=quoted(h,22-2*r[2])&&v.radiance>=24-2*r[5]){
  const cap=!!r[6]&&v.capReady<=t&&v.radiance>=40,name=cap?'Day of Reckoning':'Sacred Judgment',xs=pool.filter(e=>e!==target&&dist(e,target)<=20).sort((x,y)=>dist(target,x)-dist(target,y)||x.id.localeCompare(y.id)).slice(0,2);
  cast(a,h,'sanctuary',()=>{luSpend(a,h,24-2*r[5],cap);hit(a,h,target,1+.1*r[3]+(cap?.5:0),name,{noGearMP:true,noLeech:true});for(const e of xs)hit(a,h,e,.45+.05*r[3]+(cap?.25:0),name,{noGearMP:true,noLeech:true})},22-2*r[2]);a.action=name;return;
 }
 if(!target){const e=priority(a,h,alive)||alive.slice().sort((x,y)=>dist(a,x)-dist(a,y)||x.id.localeCompare(y.id))[0];if(e)approach(a,e,ai.range,ai.move);a.action='Advancing';return}
 if(basicHit(a,h,target,b==='inquisitor'&&healthy?1+.05*r[4]:1)>0)luGain(a,h,5+(b==='inquisitor'&&healthy?2*r[1]:0));restoreMP(h,2+stats(s,h).regen)
 }

 // Grovekeeper: per-owner Flourish and non-stacking timed support.
 function grMetric(h,k,n=1){const m=(c.grovekeeperMetrics??={})[h.id]??={};m[k]=(m[k]||0)+n}
 function grGain(h){const v=grState(unit(h));if(v.gainRound===s.round)return;v.gainRound=s.round;const gain=Math.min(1,10-v.flourish);v.flourish+=gain;grMetric(h,'flourishGained',gain)}
 function grOwner(id){return s.heroes.find(h=>h.id===id&&jobOf(h).id==='grove')}
 function grOwn(h,x){const u=unit(x);return u.regenRounds>0&&u.regenBy===h.id}
 function grActive(h){return h&&h.hp>0&&!unit(h).stun}
 function grRate(h,x,pct,ownedCount){const b=grBranch(h),r=grRanks(h),v=unit(h).grovekeeper;let rate=pct;
 if(b==='wildbloom'){rate*=1+.05*r[0];if(ownedCount>=2)rate*=1+.05*r[1];if(v?.forestUntil>=s.round)rate*=1.3}
 if(b==='lifebinder'&&v?.bond===x.id)rate*=1+.08*r[1];return rate}
 function grRegrow(a,h,x,duration,name){const u=unit(x),r=grRanks(h),pct=2+.1*branchRank(h,'verdant_circle'),ticks=duration+(grBranch(h)==='wildbloom'&&r[0]?1:0)+(setCount(h,0)>=4?2:0);
 if(!grActive(x))return;
 const prior=grOwner(u.regenBy),ownCount=liveHeroes().filter(y=>grOwn(h,y)).length+(grOwn(h,x)?0:1),priorCount=prior?liveHeroes().filter(y=>grOwn(prior,y)).length:0;
 if(u.regenRounds>0&&u.regenBy!==h.id&&grRate(h,x,pct,ownCount)<=(prior?grRate(prior,x,u.regenPct,priorCount):u.regenPct||0))return;
 const same=u.regenBy===h.id&&u.regenRounds>0;u.regenRounds=Math.max(same?u.regenRounds:0,ticks);u.regenPct=pct;u.regenBy=h.id;act(a,'buff',u,0,name)
 }
 function grFixed(h,x,pct,name){if(!grActive(x))return 0;const n=Math.min(stats(s,x).maxHP-x.hp,Math.ceil(stats(s,x).maxHP*pct/100));if(n<=0)return 0;x.hp+=n;c.metrics.healed+=n;events.push({type:'heal',from:h.id,to:x.id,amount:n,skill:name});return n}
 function grPulse(a,h,n){for(const x of liveHeroes().filter(x=>grOwn(h,x))){grFixed(h,x,[2,3,4,5][n-1],'Living Roots');restoreMP(x,n===4?2:1)}}
 function grRoot(e,d){if(e.root>0||(e.groveRootReady||0)>s.round)return false;const duration=e.boss?1:Math.min(5,d);status(e,'root',duration);e.groveRootReady=s.round+duration+(e.boss?5:2);return true}
 function grCanCap(h){const v=grState(unit(h));return !!grRanks(h)[2]&&v.flourish>=6&&v.capReady<=s.round}
 function grCap(h,name){const v=grState(unit(h));v.flourish-=6;v.capReady=s.round+10;grMetric(h,'flourishSpent',6);grMetric(h,name)}
 function grMeleeTarget(x,alive){const live=liveHeroes();return alive.some(e=>{if(e.range>20||dist(e,unit(x))>20)return false;const tank=live.find(h=>h.id===e.tauntedBy&&def(h).id==='sword')||live.find(h=>def(h).id==='sword');const target=e.taunt&&tank?tank:e.role==='Assassin'?live.slice().sort((a,b)=>unit(a).x-unit(b).x)[0]:live.slice().sort((a,b)=>dist(e,unit(a))-dist(e,unit(b)))[0];return target===x})}
 function grThreat(x,alive,melee=false){return alive.some(e=>(!melee||e.range<=20)&&dist(e,unit(x))<=20)}
 function grUpdateBond(h){const v=grState(unit(h)),others=liveHeroes().filter(x=>x!==h&&!s.heroes.some(y=>y!==h&&grBranch(y)==='lifebinder'&&unit(y).grovekeeper?.bond===x.id));
 if(v.bond&&!others.some(x=>x.id===v.bond)){for(const u of p)if(u.springtide?.source===h.id)delete u.springtide;v.bond=null;v.focus=null;v.focusRounds=0}
 if(!v.bond)return others.find(x=>def(x).id==='sword')||others.sort((x,y)=>hpRatio(x)-hpRatio(y))[0];
 const bond=others.find(x=>x.id===v.bond),pressure=others.filter(x=>x!==bond&&grThreat(x,liveEnemies())&&hpRatio(x)<.85&&hpRatio(x)+.15<hpRatio(bond)).sort((x,y)=>hpRatio(x)-hpRatio(y))[0];
 if(!pressure){v.focus=null;v.focusRounds=0}else if(v.focus!==pressure.id){v.focus=pressure.id;v.focusRounds=1}else v.focusRounds=Math.min(6,v.focusRounds+1);
 return v.focusRounds>=6?pressure:bond
 }
 function grTurn(a,h,alive,ai,target){
 const b=grBranch(h),r=grRanks(h),v=b?grState(a):null,living=liveHeroes(),near=living.filter(x=>dist(a,unit(x))<=35);
 const weak=(xs)=>xs.slice().sort((x,y)=>hpRatio(x)-hpRatio(y)||x.id.localeCompare(y.id))[0],wounded=weak(living),bond=b==='lifebinder'?grUpdateBond(h):null;
 const nativeCost=(id,x)=>mpCost(h,id,a,s.round)-(b==='lifebinder'&&id==='lifebloom'&&x&&grOwn(h,x)?r[0]:0),cost=(id,x)=>quoted(h,nativeCost(id,x));
 const has=(id,x)=>abilityEnabled(h,id)&&a.cooldowns[id]===0&&h.mp>=cost(id,x);
 const aid=(id,x,fn)=>{if(!x||!has(id,x))return false;if(!approach(a,unit(x),35,ai.move)){a.action='Moving to aid';return true}cast(a,h,id,name=>fn(x,name),nativeCost(id,x));return true};
 const bloom=x=>aid('lifebloom',x,(x,name)=>{
  const before=hpRatio(x),already=unit(x).regenRounds>0;
  if(b==='lifebinder'&&x!==h&&v.bond!==x.id&&(bond===x||!v.bond&&!s.heroes.some(y=>y!==h&&grBranch(y)==='lifebinder'&&unit(y).grovekeeper?.bond===x.id))){for(const u of p)if(u.springtide?.source===h.id)delete u.springtide;v.bond=x.id;v.focus=null;v.focusRounds=0;grMetric(h,'bonds')}
  const bonded=b==='lifebinder'&&v.bond===x.id,cap=bonded&&before<.65&&grCanCap(h);
  const effective=heal(a,h,x,1.65+.04*branchRank(h,'lifebloom'),10+(already?stats(s,x).maxHP*.05:0),name,(b==='lifebinder'?1+.05*r[0]:1)*(bonded?1+.08*r[1]:1));
  if(bonded){if(effective>0)grGain(h);grRegrow(a,h,x,3,name);if(cap){grCap(h,'springtide');unit(x).springtide={source:h.id,until:s.round+4};restoreMP(h,3);act(a,'buff',unit(x),0,'Springtide')}}
 });
 const circle=()=>{if(!has('verdant_circle'))return false;const cap=b==='wildbloom'&&grCanCap(h)&&near.filter(x=>hpRatio(x)<.85).length>=2;
 cast(a,h,'verdant_circle',name=>{let effective=0,established=0;for(const x of near){const injured=hpRatio(x)<1,prior=grOwn(h,x);effective+=heal(a,h,x,1.05,6,name);grRegrow(a,h,x,3,name);if(injured&&!prior&&grOwn(h,x))established++}if(b==='wildbloom'&&(effective>0||established>=2))grGain(h);if(cap){grCap(h,'ancientForest');v.forestUntil=s.round+5;for(const x of living)if(grOwn(h,x)){unit(x).regenRounds=Math.max(unit(x).regenRounds,5);act(a,'buff',unit(x),0,'Ancient Forest')}}});return true};
 const protect=x=>aid('briar_covenant',x,(x,name)=>{const u=unit(x),cap=b==='thornwarden'&&grMeleeTarget(x,alive)&&grCanCap(h);
 ward(a,u,3,name);for(const e of alive.filter(e=>dist(e,u)<=20))if(grRoot(e,3+Math.min(2,Math.floor(branchRank(h,'briar_covenant')/3))+(setCount(h,6)>=4?2:0)))grMetric(h,'roots');
 if(b==='thornwarden'&&r[0]){grRegrow(a,h,x,2,name);const q=u.livingThorns;if(!q||q.until<s.round||q.source===h.id||q.rank<r[0]&&q.empoweredUntil<s.round){const empowered=cap?s.round+3:q?.source===h.id?q.empoweredUntil:0;u.livingThorns={source:h.id,rank:r[0],until:Math.max(s.round+2,empowered),empoweredUntil:empowered}}if(cap&&u.livingThorns?.source===h.id){grCap(h,'wildReprisal');act(a,'buff',u,0,'Wild Reprisal')}}
 if(b==='thornwarden'&&r[1]){const w=u.hedgeWall;if(!w||w.until<s.round||w.rank<=r[1])u.hedgeWall={source:h.id,rank:r[1],until:s.round+2+r[1]}}
 });
 const emergency=b==='thornwarden'?.30:.35;
 if(wounded&&hpRatio(wounded)<emergency&&bloom(wounded))return;
 const threatened=weak(living.filter(x=>(b==='thornwarden'||hpRatio(x)<.85)&&grThreat(x,alive,b==='thornwarden')&&(!unit(x).ward||b==='thornwarden'&&(!unit(x).livingThorns||unit(x).livingThorns.until<=s.round))));
 const capTarget=b==='thornwarden'&&grCanCap(h)?weak(living.filter(x=>grMeleeTarget(x,alive)&&(!unit(x).livingThorns||unit(x).livingThorns.until<s.round||unit(x).livingThorns.source===h.id||unit(x).livingThorns.rank<r[0]&&unit(x).livingThorns.empoweredUntil<s.round))):null;
 if(capTarget&&protect(capTarget))return;
 if(b==='lifebinder'&&bond&&(hpRatio(bond)<.76||v.bond!==bond.id&&grThreat(bond,alive))&&bloom(bond))return;
 if((near.filter(x=>hpRatio(x)<.8).length>=2||b==='wildbloom'&&grCanCap(h)&&near.filter(x=>hpRatio(x)<.85).length>=2||b==='wildbloom'&&near.filter(x=>hpRatio(x)<.90&&(!grOwn(h,x)||unit(x).regenRounds<=1)).length>=2)&&circle())return;
 if(b==='thornwarden'&&threatened&&protect(threatened))return;
 if(wounded&&hpRatio(wounded)<(b==='thornwarden'?.65:.76)&&bloom(wounded))return;
 if(threatened&&(!abilityEnabled(h,'lifebloom')||h.mp>=cost('briar_covenant')+quotedAfter(h,nativeCost('lifebloom',wounded),nativeCost('briar_covenant')))&&protect(threatened))return;
 if(target&&approach(a,target,ai.range,ai.move)){basicHit(a,h,target);restoreMP(h,2+stats(s,h).regen)}else a.action='Advancing'
 }
 function grRetaliate(e,recipient){const u=unit(recipient),q=u.livingThorns;if(!q||q.until<s.round||e.hp<=0||e.range>20||dist(e,u)>20||!grActive(recipient))return;
 const h=grOwner(q.source);if(!grActive(h)||grBranch(h)!=='thornwarden')return;const a=unit(h),v=grState(a);if(v.thornRound!==s.round){v.thornRound=s.round;v.thornHits=[]}if(v.thornHits.includes(e.id)||v.thornHits.length>=3)return;
 v.thornHits.push(e.id);const emp=q.empoweredUntil>=s.round,old=a.action;
 const damage=hit(a,h,e,(.1+.1*q.rank)*(emp?2:1),emp?'Wild Reprisal':'Living Thorns',{reaction:true,noCrit:true,noRally:true,wfBonus:true});grMetric(h,'thornDamage',damage);if(damage>0)grGain(h);a.action=old;
 if(emp&&e.hp>0&&v.rootRound!==s.round&&grRoot(e,1)){v.rootRound=s.round;grMetric(h,'reprisalRoots')}
 }
 // MON-001 encounter-local, bounded original-action resource and marked quarry.
 function moMetric(h,k,n=1){const m=(c.moonstalkerMetrics??={})[h.id]??={};m[k]=(m[k]||0)+n}
 function moAllyBonus(h,e){let best=0,owner=null;for(const x of s.heroes){if(x===h||x.hp<=0||moBranch(x)!=='silverwarden')continue;const v=unit(x).moonstalker;if(v?.quarry!==e.id)continue;const amount=v.sharedUntil>=s.round?MO_RULES.convergenceBonus:MO_RULES.silverAllyBonusPerRank*moRanks(x)[1];if(amount>best){best=amount;owner=x}}
  if(owner)moMetric(owner,'quarryAllyHits');return best}
 function moGain(a,h,n){if(!n||h.hp<=0||a.stun)return;const v=moState(a),actual=Math.min(n,MO_RULES.focusMax-v.focus);v.focus+=actual;moMetric(h,'focusRequested',n);moMetric(h,'focusGained',actual);moMetric(h,'focusClipped',n-actual)}
 function moSpend(a,h,name){const v=moState(a);v.focus-=MO_RULES.capCost;v.capReady=s.round+MO_RULES.capCooldown;moMetric(h,'focusSpent',MO_RULES.capCost);moMetric(h,'capstones');moMetric(h,name);act(a,'buff',a,0,MOONSTALKER[moBranch(h)].nodes[2][0])}
 function moTurn(a,h,alive,ai,choose){
  const b=moBranch(h),r=moRanks(h),v=moState(a),has=id=>ready(a,h,id);
  const cap=!!r[2]&&v.focus>=MO_RULES.capCost&&v.capReady<=s.round;
  const reachable=e=>dist(a,e)<=ai.range,preferred=pool=>choose(pool.filter(reachable))||choose(pool);
  const durable=e=>e.boss||e.elite||e.hp>=stats(s,h).atk*3||['Shaman','Guardian','Hexer','Nullifier'].includes(e.role);
  const markedPool=alive.filter(e=>e.mark>0),markedOrder=priority(a,h,markedPool.filter(reachable)),marked=(b==='moonfang'&&cap&&has('moonpiercer')?(markedOrder||preferred(markedPool.filter(e=>reachable(e)&&durable(e)&&e.hp>stats(s,h).atk*3))):null)||preferred(markedPool);
  let quarry=alive.find(e=>e.id===v.quarry&&e.mark>0);if(!quarry){v.quarry=null;v.sharedUntil=0}
  const extras=e=>alive.filter(x=>x!==e&&x.hp>0&&reachable(x)&&(x.blind||0)<MO_RULES.totalEclipseBlind).sort((x,y)=>Number(durable(y))-Number(durable(x))||dist(e,x)-dist(e,y)||x.id.localeCompare(y.id)).slice(0,MO_RULES.totalEclipseTargets);
  const pierceTarget=marked||preferred(alive),pack=preferred(alive.filter(e=>alive.filter(x=>dist(e,x)<=24).length>=2));
  const brandCandidates=alive.filter(e=>durable(e)&&(!e.mark||b==='eclipse'&&(e.blind||0)<=1));
  let brand=preferred(brandCandidates);
  if(b==='silverwarden')brand=quarry?(quarry.mark<=1||cap?quarry:null):preferred(alive.filter(e=>durable(e)||e.mark))||preferred(alive);
  if(b==='eclipse'&&cap){const spread=preferred(alive.filter(e=>reachable(e)&&extras(e).length));if(spread)brand=spread}
  const perform=(id,e)=>{if(!e||!has(id))return false;if(!approach(a,e,ai.range,ai.move)){a.action='Advancing';return true}
   let markedHit=false,any=false;
   const strike=(x,m,name)=>{if(!x||x.hp<=0)return 0;const was=x.mark>0,amount=hit(a,h,x,m,name);if(amount>0){any=true;if(was)markedHit=true}return amount};
   cast(a,h,id,name=>{
    if(id==='moonpiercer'){const emp=b==='moonfang'&&cap&&e.mark>0&&durable(e)&&e.hp>stats(s,h).atk*3,m=(e.mark?2:1.45)+.04*branchRank(h,id);if(strike(e,m*(emp?MO_RULES.apexMultiplier:1),name)>0&&emp)moSpend(a,h,'apexPredator')}
    else if(id==='eclipse_rain'){for(const x of alive.filter(x=>dist(e,x)<=24))strike(x,(x.mark?1.2:.8)+.04*branchRank(h,id),name)}
    else if(id==='lunar_brand'){
     const amount=strike(e,1.1,name);if(!amount)return;
     const mark=6+Math.floor(branchRank(h,id)/3)+(b==='silverwarden'?MO_RULES.silverMarkPerRank*r[0]:0),blind=2+(b==='eclipse'?MO_RULES.eclipseBlindPerRank*r[0]:0)+(setCount(h,5)>=4?2:0);
     status(e,'mark',mark);status(e,'blind',blind);
     if(b==='eclipse'&&cap){const candidates=extras(e);if(candidates.length){for(const x of candidates)status(x,'blind',MO_RULES.totalEclipseBlind);moMetric(h,'eclipseExtraTargets',candidates.length);moSpend(a,h,'totalEclipse')}}
     if(b==='silverwarden'&&e.hp>0&&e.mark){if(v.quarry!==e.id){v.quarry=e.id;v.sharedUntil=0;moMetric(h,'quarries')}if(cap&&durable(e)&&liveHeroes().some(x=>x!==h&&dist(unit(x),e)<=(AI[def(x).id]?.range??20))){v.sharedUntil=s.round+MO_RULES.convergenceRounds-1;moSpend(a,h,'convergence')}}
    }
   });
   if(any&&markedHit)moGain(a,h,MO_RULES.markedGain+(b==='moonfang'&&id==='moonpiercer'?MO_RULES.moonpiercerMarkedBonus:0));return true
  };
  // A ready capstone has first claim on its contextual signature; otherwise normal useful-cast priority.
  if(b==='moonfang'&&marked&&perform('moonpiercer',marked))return;
  if(brand&&perform('lunar_brand',brand))return;
  if(pack&&perform('eclipse_rain',pack))return;
  if(perform('moonpiercer',pierceTarget))return;
  const target=(b==='silverwarden'&&quarry)||marked||preferred(alive);
  if(target&&approach(a,target,ai.range,ai.move)){const was=target.mark>0;if(basicHit(a,h,target)>0)moGain(a,h,MO_RULES.basicGain+(was?MO_RULES.markedGain:0));restoreMP(h,2+stats(s,h).regen)}else a.action='Advancing';
 }

 function graveTurn(a,h,target,alive,living,ai){
  const b=gkBranch(h),r=gkRanks(h),v=gkState(a),t=s.round,ratio=hpRatio(h),near=n=>alive.filter(e=>e.hp>0&&dist(a,e)<=n),support=e=>['Guardian','Shaman','Hexer','Nullifier'].includes(e.role),oath='grave_oath',reaver='soul_reaver',sweep='sepulchral_sweep';
  const taunt=(pool,d)=>pool.forEach(e=>{if(e.hp>0){e.taunt=d;e.tauntedBy=a.id}}),guard=(d,name)=>{a.guard=Math.max(a.guard,d);act(a,'buff',a,0,name)},other=living.filter(x=>x!==h).sort((x,y)=>hpRatio(x)-hpRatio(y)||x.id.localeCompare(y.id));
  const barrierValue=(x,p)=>{const cap=Math.floor(stats(s,x).maxHP*GK_RULES.barrierCap),n=Math.min(Math.floor(stats(s,h).maxHP*p),cap);return G?G.convergenceBarrier(s,h,n,cap):n};
  const barrier=(x,p,name)=>{const u=unit(x),n=barrierValue(x,p);if(n<1||n<=(u.divineBarrier?.capacity||0))return;const old=u.divineBarrier;if(old&&old.kind!=='grave'){const owner=s.heroes.find(z=>z.id===old.source);if(owner)luMetric(owner,'barrierWasted',old.capacity)}u.divineBarrier={source:h.id,capacity:n,until:t+GK_RULES.dreadDuration-1,healing:0,kind:'grave'};act(a,'buff',u,n,name);if(original){G.noteProductive(original,n);if(original.empowered)G.provenance(events.at(-1),original,['crystal_convergence'])}};
  const fixedHeal=(pct,name)=>{const n=Math.min(stats(s,h).maxHP-h.hp,Math.round(stats(s,h).maxHP*pct));if(n>0){h.hp+=n;c.metrics.healed+=n;act(a,'heal',a,n,name)}};
  const rebirth=b==='bloodreaver'&&r[2]&&ratio<GK_RULES.rebirthThreshold&&v.capReady<=t&&v.blood>=GK_RULES.rebirthCost;
  const vigil=b==='dreadwarden'&&r[2]&&v.capReady<=t&&other.some(x=>hpRatio(x)<GK_RULES.vigilThreshold&&barrierValue(x,GK_RULES.vigilBarrier)>(unit(x).divineBarrier?.capacity||0)&&alive.some(e=>dist(e,unit(x))<=Math.max(20,e.range||0)));
  const bulwark=b==='dreadwarden'&&r[1]&&other[0]&&hpRatio(other[0])<.75&&barrierValue(other[0],GK_RULES.barrierPerRank*r[1])>(unit(other[0]).divineBarrier?.capacity||0);
  if(ready(a,h,oath)&&near(25).length&&((a.guard<=1&&(ratio<.55||near(25).length>=2))||(b==='bloodreaver'&&ratio<GK_RULES.rebirthThreshold)||vigil||bulwark)){
   cast(a,h,oath,name=>{guard(4+Math.floor(branchRank(h,oath)/3),name);const pool=near(25);taunt(pool,3);for(const e of pool)hit(a,h,e,.85,name,{leech:.10});if(rebirth){fixedHeal(GK_RULES.rebirthHeal,'Crimson Rebirth');v.capReady=t+GK_RULES.capstoneCooldown}if(vigil){for(const x of other)barrier(x,GK_RULES.vigilBarrier,'Eternal Vigil');v.capReady=t+GK_RULES.capstoneCooldown}else if(b==='dreadwarden'&&r[1]&&other[0])barrier(other[0],GK_RULES.barrierPerRank*r[1],'Ossuary Bulwark')},rebirth?GK_RULES.rebirthCost:resourceCost(h,oath,a,t));return;
  }
  const oathSoon=b==='bloodreaver'&&ratio<.5&&abilityEnabled(h,oath)&&a.cooldowns[oath]<=1;
  const reserve=oathSoon?(r[2]&&v.capReady<=t+2&&near(25).some(e=>dangerous(h,e))?GK_RULES.rebirthCost:GK_RULES.reserve):0;
  const canSpend=id=>ready(a,h,id)&&(b!=='bloodreaver'||v.blood-resourceCost(h,id,a,t)>=reserve);
  const pool=near(20),final=b==='soulreaper'&&r[2]&&v.souls>=GK_RULES.harvestCost&&v.capReady<=t,empowered=b==='soulreaper'&&v.souls>=GK_RULES.soulSweep&&(final||!r[2]||v.capReady>t+2||!pool.some(e=>dangerous(h,e))||v.souls<GK_RULES.harvestCost-3),dread=b==='dreadwarden'&&pool.some(e=>!e.dread||e.dread.until<t||e.dread.pct<GK_RULES.dreadBase+GK_RULES.dreadPerRank*r[0]);
  if(canSpend(sweep)&&pool.length&&(pool.length>=2||pool.some(support)||empowered&&pool.some(e=>e.boss)||final&&pool.some(e=>dangerous(h,e))||dread&&pool.some(e=>e.boss))){
   cast(a,h,sweep,name=>{const ordered=pool.slice().sort((x,y)=>(x===target?-1:y===target?1:dist(a,x)-dist(a,y)||x.id.localeCompare(y.id)));if(empowered)v.souls-=final?GK_RULES.harvestCost:GK_RULES.soulSweep;
    ordered.forEach((e,i)=>{const bonus=empowered?(GK_RULES.soulSweepBonus+GK_RULES.soulstormPerRank*r[1])*(i<2?1:.5)+(final?(i===0?GK_RULES.harvestPrimary:i===1?GK_RULES.harvestSecond:0):0):0;hit(a,h,e,1.05+bonus,name);status(e,'silence',3+Math.floor(branchRank(h,sweep)/3));if(e.hp>0&&b==='dreadwarden'){const pct=GK_RULES.dreadBase+GK_RULES.dreadPerRank*r[0];if(!e.dread||e.dread.until<t||pct>e.dread.pct||pct===e.dread.pct&&e.dread.source===h.id)e.dread={source:h.id,pct,until:t+GK_RULES.dreadDuration-1}}});
    if(final){fixedHeal(GK_RULES.harvestHeal,'Final Harvest');v.capReady=t+GK_RULES.capstoneCooldown}
   });return;
  }
  if(canSpend(reaver)){if(!approach(a,target,ai.range,ai.move)){a.action='Advancing';return}cast(a,h,reaver,name=>{taunt(near(30),3);guard(3,name);const n=hit(a,h,target,1.75+(b==='soulreaper'?GK_RULES.harvesterPerRank*r[0]:0),name,{leech:.15+.02*branchRank(h,reaver)+(b==='bloodreaver'?.05*r[0]:0)});if(n>0&&b==='soulreaper')gkGain(s,a,h,GK_RULES.soulBasic)});return}
  if(!approach(a,target,ai.range,ai.move)){a.action='Advancing';return}
  const n=basicHit(a,h,target);if(n>0){if(b==='bloodreaver')gkGain(s,a,h,GK_RULES.bloodBasic+bloodBonus(h));else if(b==='soulreaper')gkGain(s,a,h,GK_RULES.soulBasic)}restoreMP(h,2+stats(s,h).regen);
 }

 function pyrMetric(h,key,n=1){const m=(c.pyromancerMetrics??={})[h.id]??={};m[key]=(m[key]||0)+n}
 function pyrSeal(a,e){return a.pyromancer?.seal===e.id&&e.molten?.[a.id]?.until>=s.round?e.molten[a.id]:null}
 function pyrExposure(e){return Math.max(0,...Object.values(e.molten||{}).filter(q=>q.until>=s.round).map(q=>q.furnaceUntil>=s.round?PYR_RULES.furnaceExposure:e.expose?.20+PYR_RULES.exposurePerStack*q.stacks:0))}
 function pyrHeat(a,h,n){const v=pyrState(a),gain=Math.min(n,100-v.heat);v.heat+=gain;pyrMetric(h,'heatGained',gain);pyrMetric(h,'heatClipped',n-gain)}
 function pyrGenerate(a,h,n){const bonus=Math.min(.2,Math.max(0,(maxMP(h)-60-Math.min(20,Math.floor((h.level-1)/2)))/100));pyrHeat(a,h,Math.floor((n+pyrRanks(h)[0])*(1+bonus)))}
 function pyrDeath(e){
  const b=e.pyrBurn;if(!b||e.burnBy!==b.source)return;const h=s.heroes.find(x=>x.id===b.source),a=h&&unit(h);if(!h||pyrBranch(h)!=='wildfire'||h.hp<=0||a.stun)return;
  const r=pyrRanks(h),v=pyrState(a),pool=liveEnemies().filter(x=>dist(x,e)<=27).sort((x,y)=>dist(x,e)-dist(y,e)||x.id.localeCompare(y.id));
  if(r[1]&&pool.length){const x=pool.find(x=>!x.burn||x.burnBy===h.id)||pool[0],intensity=Math.min(r[1],b.intensity);
   // Never overwrite a stronger foreign Burn or attach intensity to it.
   if(!x.burn||x.burnBy===h.id||e.burnDamage>=x.burnDamage){if(x.burnBy!==h.id||!x.burn){x.burnDamage=e.burnDamage;x.burnBy=h.id;x.burnName='Contagious Flame';x.pyrBurn={source:h.id,intensity,ticks:0}}else{x.pyrBurn??={source:h.id,intensity:1,ticks:0};x.pyrBurn.intensity=Math.max(x.pyrBurn.intensity,intensity)}x.burn=Math.max(x.burn||0,3);pyrMetric(h,'spreads')}
  }
  if(r[2]&&b.intensity===5&&v.capReady<=s.round&&pool.length){v.capReady=s.round+6;pyrMetric(h,'capstones');for(const x of pool.slice(0,3))hit(a,h,x,1,'Conflagration',{reaction:true,noRally:true,noGearMP:true,noLeech:true,pyrExplosion:true})}
 }
 function pyrPulse(a,h,n){
  const b=pyrBranch(h);let kills=0;for(const e of liveEnemies().filter(e=>e.burn)){if(e.hp<=0)continue;hit(a,h,e,.3*n,'Firebird',{noRally:true,noGearMP:true});if(e.hp<=0)kills++}
  const refund=Math.min(10,5*kills);if(b==='phoenix')pyrHeat(a,h,refund);else restoreMP(h,refund);
  if(b==='hellforger'){const e=liveEnemies().find(x=>pyrSeal(a,x));if(e){const q=pyrSeal(a,e);q.stacks=Math.min(5,q.stacks+1)}}
 }
 function pyrTurn(a,h,alive,ai,choose){
  const b=pyrBranch(h),r=pyrRanks(h),v=pyrState(a),t=s.round,has=id=>ready(a,h,id),rank=id=>branchRank(h,id),burning=choose(alive.filter(e=>e.burn)),target=choose(alive),pack=choose(alive.filter(e=>alive.filter(x=>dist(x,e)<=27).length>=2));
  const sealed=alive.find(e=>pyrSeal(a,e)),durable=sealed||alive.filter(e=>e.boss||e.elite||e.hp>=stats(s,h).atk*3).sort((x,y)=>Number(y.boss)-Number(x.boss)||y.def-x.def||y.hp-x.hp||x.id.localeCompare(y.id))[0];
  const ascTargets=alive.filter(e=>e.burn&&dist(a,e)<=ai.range&&(e.hp>stats(s,h).atk*3||hpRatio(h)<.35)),orderedBurn=priority(a,h,alive.filter(e=>e.burn)),ascTarget=orderedBurn?ascTargets.includes(orderedBurn)?orderedBurn:null:choose(ascTargets),asc=b==='phoenix'&&r[2]&&v.heat>=80&&v.capReady<=t&&ascTarget&&has('phoenix_lance');
  function execute(id,e,emp=false){if(!e||!has(id))return false;if(!approach(a,e,ai.range,ai.move)){a.action='Advancing';return true}
   const pre=v.heat,bonus=b==='phoenix'?(id==='phoenix_lance'?1:PYR_RULES.generatorDirectMultiplier)*(pre>=40?1+PYR_RULES.blazingSoulPerRank*r[1]:1):1,cost=b==='phoenix'?(emp?80:id==='phoenix_lance'?PYR_RULES.lanceCost:0):mpCost(h,id,a,t);
   cast(a,h,id,name=>{
    let applied=0;
    if(id==='inferno'){for(const x of alive.filter(x=>dist(x,e)<=27)){const splash=b==='phoenix'&&x!==e?PYR_RULES.phoenixSplashMultiplier:1;applied+=hit(a,h,x,(x===e?1.45:.85)*bonus*splash*(b==='wildfire'?1+PYR_RULES.infernoDamagePerRank*r[0]:1),name);dot(a,h,x,'burn',(.18+.03*rank(id))*splash,3+(b==='wildfire'?r[0]:0),name)}}
    else if(id==='cinder_seal'){const old=pyrSeal(a,e),furnace=b==='hellforger'&&r[2]&&old?.stacks===5&&v.capReady<=t,duration=4+Math.floor(rank(id)/3)+(b==='hellforger'?r[0]:0);applied=hit(a,h,e,.8*bonus,name);status(e,'expose',4+Math.floor(rank(id)/3)+(b==='hellforger'?PYR_RULES.sealExposureExtraRounds:0));dot(a,h,e,'burn',.18,4+(b==='wildfire'?r[0]:0),name);
     if(b==='hellforger'&&e.hp>0){if(v.seal!==e.id){for(const x of es)if(x.molten)delete x.molten[h.id];v.seal=e.id}const q=(e.molten??={})[h.id]={stacks:Math.max(1,old?.stacks||0),ticks:old?.ticks||0,until:t+duration-1,furnaceUntil:Math.max(old?.furnaceUntil||0,furnace?t+3:0)};if(furnace){v.capReady=t+12;pyrMetric(h,'capstones');act(a,'buff',e,0,'Furnace Heart')}}
    }else{applied=hit(a,h,e,(emp?PYR_RULES.ascensionMultiplier:(e.burn?2.25:1.6)+.04*rank(id))*bonus,emp?'Phoenix Ascension':name);if(emp){v.capReady=t+PYR_RULES.ascensionCooldown;pyrMetric(h,'capstones');{const amount=Math.min(stats(s,h).maxHP-h.hp,Math.floor(stats(s,h).maxHP*.12));if(amount>0){h.hp+=amount;c.metrics.healed+=amount;pyrMetric(h,'ascensionHealing',amount);act(a,'heal',a,amount,'Phoenix Ascension')}}}}
    if(b==='phoenix'&&applied>0){if(id!=='phoenix_lance')pyrGenerate(a,h,id==='inferno'?PYR_RULES.infernoHeat:PYR_RULES.sealHeat);else pyrMetric(h,'heatSpent',cost)}
   },cost);return true
  }
  if(asc&&execute('phoenix_lance',ascTarget,true))return;
  if(b==='hellforger'&&durable&&(!sealed||pyrSeal(a,sealed).until<=t+1||r[2]&&pyrSeal(a,sealed).stacks===5&&v.capReady<=t)&&execute('cinder_seal',durable))return;
  if(b==='wildfire'&&pack&&execute('inferno',priority(a,h,alive)||choose(alive.filter(e=>dangerous(h,e)&&alive.filter(x=>dist(x,e)<=27).length>=2))||pack))return;
  if(b==='phoenix'){
   if(has('phoenix_lance')&&(!r[2]||v.capReady>t+2||(!dangerous(h,burning||target)||(burning||target).hp<=stats(s,h).atk*3)||!burning&&!abilityEnabled(h,'inferno')&&!abilityEnabled(h,'cinder_seal'))&&execute('phoenix_lance',burning||target))return;
   if(execute('inferno',pack||target))return;if(execute('cinder_seal',burning||durable||target))return;
  }else{
   if(b!=='hellforger'&&durable&&!durable.expose&&execute('cinder_seal',durable))return;
   if(execute('inferno',pack||target))return;if(execute('phoenix_lance',burning||target))return;
  }
  if(!approach(a,target,ai.range,ai.move)){a.action='Advancing';return}
  if(basicHit(a,h,target)>0){if(b==='phoenix')pyrGenerate(a,h,PYR_RULES.basicHeat);else restoreMP(h,2+stats(s,h).regen)}
 }
 // Non-stacking damage over time and healing over time are saved with units.
 // Apply them before actions; reward each enemy using the usual one-time path.
 for(const e of es)for(const key of ['burn','poison','decay'])if(e.hp>0&&e[key]>0){
  const b=key==='burn'&&e.pyrBurn?.source===e.burnBy?e.pyrBurn:null;const amount=Math.min(e.hp,Math.max(1,Math.round((e[key+'Damage']||1)*(b?1+.15*(b.intensity-1):1)*(key==='burn'&&e.molten?.[e.burnBy]?.until>=s.round?1+PYR_RULES.moltenFracturePerRank*pyrRanks(s.heroes.find(h=>h.id===e.burnBy)||{})[1]:1))));e[key]--;e.hp-=amount;total+=amount;
  events.push({type:'attack',from:e[key+'By'],to:e.id,amount,skill:key==='burn'?'Burning':key==='decay'?'Decay':'Poison'});
  if(key==='burn'){if(b&&++b.ticks%2===0)b.intensity=Math.min(5,b.intensity+1);
   const q=e.molten?.[e.burnBy];if(q?.until>=s.round&&++q.ticks%2===0)q.stacks=Math.min(5,q.stacks+1)}
  if(e.hp<=0){rewardEnemy(s,e,rand);pyrDeath(e)}
  if(key==='burn'&&!e.burn)delete e.pyrBurn;
 }
 const grCounts=Object.fromEntries(s.heroes.filter(h=>jobOf(h).id==='grove').map(h=>[h.id,liveHeroes().filter(x=>grOwn(h,x)).length]));
 for(const x of s.heroes){const u=unit(x);if(u.regenRounds>0){
  const owner=grOwner(u.regenBy),rate=owner?grRate(owner,x,u.regenPct||0,grCounts[owner.id]):u.regenPct||0;u.regenRounds--;
  const amount=grActive(x)?Math.min(Math.max(0,stats(s,x).maxHP-x.hp),Math.ceil(stats(s,x).maxHP*rate/100)):0;
  if(amount>0){x.hp+=amount;c.metrics.healed+=amount;events.push({type:'heal',from:u.regenBy||x.id,to:x.id,amount,skill:'Regrowth'});if(owner){grMetric(owner,'regrowthHealing',amount);if(grBranch(owner))grGain(owner)}}
 }
 const q=u.springtide;if(q){const owner=grOwner(q.source);if(q.until<s.round||!grActive(x)||!owner||unit(owner).grovekeeper?.bond!==x.id)delete u.springtide;else{const n=grFixed(owner,x,3,'Springtide');grMetric(owner,'springHealing',n)}}
 if(u.livingThorns?.until<s.round)delete u.livingThorns;if(u.hedgeWall?.until<s.round)delete u.hedgeWall
 }
 for(const a of p){
  const h=s.heroes.find(h=>h.id===a.id);if(a.stun>0||h.hp<=0){a.action='Stunned · '+a.stun+'s';continue}
  const classId=def(h).id,j=jobOf(h).id,ai=AI[classId];
  if(pyrBranch(h)==='phoenix'&&s.round%5===0)pyrHeat(a,h,Math.min(3,stats(s,h).regen));
  if(s.round%5===0&&h.instincts?.[j]){
   const n=h.instincts[j],branch=vgBranch(h),own=liveEnemies().filter(e=>e.taunt&&e.tauntedBy===a.id);
   if(branch){if(a.guard){if(branch==='bastion')gain(a,h,5*n);
   if(branch==='commander'&&own.length){gain(a,h,3*n);hit(a,h,own.sort((x,y)=>y.hp/y.maxHP-x.hp/x.maxHP)[0],.2*n,'Hold the Gate',{noRally:true})}
   if(branch==='retaliator')for(const e of own.sort((x,y)=>dist(a,x)-dist(a,y)||x.id.localeCompare(y.id)).slice(0,1))hit(a,h,e,defMult(h,.14*n,.025*n),'Hold the Gate',{noRally:true})}}
   else if(arcBranch(h))arcPulse(a,h,n);
   else if(wfBranch(h))wfPulse(a,h,n);
   else if(luBranch(h)&&luPulse(a,h,n)){}
   else if(j==='grove')grPulse(a,h,n);
   else if(pyrBranch(h))pyrPulse(a,h,n);
   else Paths.pulse(j,n,{a,h,s,unit,liveEnemies,hit:(a,h,e,m,name,o)=>hit(a,h,e,m,name,{...o,noRally:true}),ward,heal,stats,status,dot,restoreMP,maxMP,dist,setCount,usesMana,resourceRatio:x=>usesMana(x)?resourceValue(s,x)/resourceMax(x):1});
  }
  const alive=liveEnemies();if(!alive.length)break;
  const has=id=>ready(a,h,id),use=(id,f)=>cast(a,h,id,f),living=liveHeroes(),r=id=>branchRank(h,id),step=id=>Math.floor(r(id)/3);
  if(j==='star'&&s.round%5===0)s.heroes.forEach(x=>restoreMP(x,3));
  if(j==='prism'&&s.round%6===0)for(const x of living)ward(a,unit(x),2,'Prism');
  if(j==='grove'&&s.round%6===0){const x=s.heroes.slice().sort((u,v)=>hpRatio(u)-hpRatio(v))[0];heal(a,h,x,0,Math.ceil(stats(s,x).maxHP*.05),'Regrowth')}
  const choose=pool=>pool.length?(priority(a,h,pool)||pool.slice().sort((x,y)=>classId==='ranger'?x.hp/x.maxHP-y.hp/y.maxHP||dist(a,x)-dist(a,y):classId==='mage'?pool.filter(z=>dist(y,z)<28).length-pool.filter(z=>dist(x,z)<28).length||dist(a,x)-dist(a,y):dist(a,x)-dist(a,y))[0]):null;
  const target=choose(alive);
  if(vgBranch(h)){vanguardTurn(a,h,target,alive,living,ai);continue}
  if(arcBranch(h)){arcTurn(a,h,alive,ai);continue}
  if(wfBranch(h)){wfTurn(a,h,alive,ai);continue}
  if(luBranch(h)){luTurn(a,h,alive,ai);continue}
  if(j==='grove'){grTurn(a,h,alive,ai,target);continue}
  if(moBranch(h)){moTurn(a,h,alive,ai,choose);continue}
  if(gkBranch(h)){graveTurn(a,h,target,alive,living,ai);continue}
  if(pyrBranch(h)){pyrTurn(a,h,alive,ai,choose);continue}
  if(JobKits.JOB_KITS[j]){
   const attempt=(id,selected,range,fn,ally=false)=>{
    if(!has(id)||!selected)return false;
    if(!approach(a,ally?unit(selected):selected,range,ai.move)){a.action=ally?'Moving to aid':'Advancing';return true}
    use(id,name=>fn(selected,name));return true
   };
   const done=JobKits.perform(j,{
    a,h,alive,living,heroes:s.heroes,range:ai.range,dist,ratio:hpRatio,unit,rank:r,choose,mpRatio:x=>usesMana(x)?resourceValue(s,x)/resourceMax(x):1,maxHP:x=>stats(s,x).maxHP,
    weak:pool=>pool.slice().sort((x,y)=>hpRatio(x)-hpRatio(y))[0],
    durable:e=>e.boss||e.elite||e.hp>=stats(s,h).atk*3||['Shaman','Guardian','Hexer','Nullifier'].includes(e.role),
    cluster:(pool,radius,count)=>choose(pool.filter(e=>pool.filter(x=>dist(e,x)<=radius).length>=count)),
    near:radius=>alive.filter(e=>dist(a,e)<=radius),
    hit:(e,mult,name,opts)=>hit(a,h,e,mult,name,opts),heal:(x,mult,flat,name)=>heal(a,h,x,mult,flat,name),
    ward:(x,duration,name)=>ward(a,unit(x),duration,name),guard:(duration,name)=>{a.guard=Math.max(a.guard,duration);act(a,'buff',a,0,name)},
    status:(e,key,d)=>status(e,key,d+((key==='blind'&&setCount(h,5)>=4||key==='root'&&setCount(h,6)>=4)?2:0)),dot:(e,key,mult,duration,name)=>dot(a,h,e,key,mult,duration,name),
    regrow:(x,pct,duration,name)=>{const u=unit(x);if(!u.regenRounds||pct>=u.regenPct){u.regenPct=pct;u.regenBy=a.id}u.regenRounds=Math.max(u.regenRounds||0,duration+(setCount(h,0)>=4?2:0));act(a,'buff',u,0,name)},
    inspire:(x,duration,name)=>{const u=unit(x);u.inspired=Math.max(u.inspired||0,duration);act(a,'buff',u,0,name)},
    mana:(x,n,name)=>{const before=resourceValue(s,x);restoreMP(x,n);if(resourceValue(s,x)>before)act(a,'buff',unit(x),0,name)},
    taunt:(pool,duration)=>pool.forEach(e=>{if(e.hp>0){e.taunt=duration;e.tauntedBy=a.id}}),
    off:(id,t,range,fn)=>attempt(id,t,range,fn),aid:(id,t,range,fn)=>attempt(id,t,range,fn,true),self:(id,condition,fn)=>{if(!has(id)||!condition)return false;use(id,fn);return true}
   });
   if(done)continue;
  }else{
   // The four founding jobs keep their original, distinct first-world roles.
   if(classId==='healer'){
    const near=s.heroes.filter(x=>dist(a,unit(x))<=35),injured=near.filter(x=>hpRatio(x)<.8);
    if(has('sanctuary')&&injured.length>=2){use('sanctuary',name=>near.forEach(x=>heal(a,h,x,1.05+.03*r('sanctuary'),6,name)));continue}
    const wounded=s.heroes.filter(x=>hpRatio(x)<.76).sort((x,y)=>hpRatio(x)-hpRatio(y))[0];
    if(has('dawnlight')&&wounded){if(approach(a,unit(wounded),35,ai.move))use('dawnlight',name=>heal(a,h,wounded,1.8+.03*r('dawnlight'),10,name));else a.action='Moving to heal';continue}
    const wardTarget=living.filter(x=>hpRatio(x)<.9&&unit(x).ward===0).sort((x,y)=>hpRatio(x)-hpRatio(y))[0];
    if(has('radiant_ward')&&wardTarget&&(!abilityEnabled(h,'dawnlight')||h.mp>=quoted(h,mpCost(h,'radiant_ward'))+quotedAfter(h,mpCost(h,'dawnlight'),mpCost(h,'radiant_ward')))){if(approach(a,unit(wardTarget),35,ai.move))use('radiant_ward',name=>ward(a,unit(wardTarget),3+step('radiant_ward'),name));else a.action='Moving to protect';continue}
   }
   if(classId==='sword'&&has('iron_aegis')&&a.guard<=1&&alive.some(e=>dist(a,e)<=35)){
    const nearby=living.filter(x=>dist(a,unit(x))<=30),wounded=nearby.filter(x=>x!==h&&hpRatio(x)<.65);
    if(hpRatio(h)<.45||wounded.length>=2){use('iron_aegis',name=>{a.guard=4;act(a,'buff',a,0,name);for(const ally of nearby)if(ally!==h)ward(a,unit(ally),3+step('iron_aegis'),name)});continue}
   }
   if(classId==='sword'&&has('crescent_slash')&&!has('guard_break')){
    const nearby=alive.filter(e=>dist(a,e)<=20);if(nearby.length>=2){use('crescent_slash',name=>nearby.forEach(e=>hit(a,h,e,1.15+.03*r('crescent_slash'),name)));continue}
   }
   if(!approach(a,target,ai.range,ai.move)){a.action='Advancing';continue}
   if(classId==='sword'){
    if(has('guard_break')){use('guard_break',name=>{a.guard=Math.max(a.guard,3);for(const e of alive)if(dist(a,e)<40){e.taunt=3;e.tauntedBy=a.id;}hit(a,h,target,1.6,name,{pierce:.02*r('guard_break')})});continue}
    const nearby=alive.filter(e=>dist(a,e)<=20);if(has('crescent_slash')&&nearby.length>=2){use('crescent_slash',name=>nearby.forEach(e=>hit(a,h,e,1.15+.03*r('crescent_slash'),name)));continue}
   }else if(classId==='mage'){
    if(has('starfire')){use('starfire',name=>{hit(a,h,target,1.55,name);for(const e of alive)if(e!==target&&dist(target,e)<28)hit(a,h,e,.7+.03*r('starfire'),name)});continue}
    const dangerous=alive.filter(e=>dist(a,e)<=ai.range&&!e.chill&&(e.boss||e.elite||e.hp>=stats(s,h).atk*3)).sort((x,y)=>Number(y.boss)-Number(x.boss)||y.hp-x.hp)[0];
    if(has('frostbind')&&dangerous){use('frostbind',name=>{hit(a,h,dangerous,.95,name);status(dangerous,'chill',3+step('frostbind'))});continue}
    if(has('rift_bolt')){use('rift_bolt',name=>hit(a,h,target,1.8+.03*r('rift_bolt'),name));continue}
   }else if(classId==='ranger'){
    if(has('twin_shot')){use('twin_shot',name=>{hit(a,h,target,.98,name);const second=target.hp>0?target:liveEnemies().filter(e=>dist(a,e)<=ai.range).sort((x,y)=>x.hp-y.hp)[0];if(second)hit(a,h,second,.85+.03*r('twin_shot'),name)});continue}
    const durable=alive.filter(e=>dist(a,e)<=ai.range&&!e.mark&&(e.boss||e.elite||e.hp>=stats(s,h).atk*3)).sort((x,y)=>Number(y.boss)-Number(x.boss)||y.hp-x.hp)[0];
    if(has('hunters_mark')&&durable){use('hunters_mark',name=>{hit(a,h,durable,1.1,name);status(durable,'mark',4+step('hunters_mark'))});continue}
    const reachable=alive.filter(e=>dist(a,e)<=ai.range);if(has('volley')&&reachable.length>=2){use('volley',name=>reachable.forEach(e=>hit(a,h,e,.85+.03*r('volley'),name)));continue}
   }
  }
  if(JobKits.JOB_KITS[j]&&!approach(a,target,ai.range,ai.move)){a.action='Advancing';continue}
  basicHit(a,h,target);restoreMP(h,2+stats(s,h).regen+(j==='void'?3:0));
 }
 for(const e of liveEnemies()){const q=wfScout(e);if(q){const owner=s.heroes.find(h=>h.id===q.source);if(owner)wfMetric(owner,'scoutRounds')}}
 syncEnemy(s);
 if(!liveEnemies().length){recordFight(s,false);const eligible=G?.victoryEligible(s)||[];victory(s,rand);G?.victoryRecovery(s,eligible,events);Gift?.endEncounter(s);return {damage:total,defeated:true,used,events}}
 const drainedHeat=new Map();
 function drainResource(h,requested){
  if(!usesMana(h))return;
  const phoenix=pyrBranch(h)==='phoenix',already=drainedHeat.get(h.id)||0;
  const n=Math.max(0,Math.min(resourceValue(s,h),requested,phoenix?PYR_RULES.drainCap-already:Infinity));
  if(phoenix){pyrState(unit(h)).heat-=n;drainedHeat.set(h.id,already+n);pyrMetric(h,'heatDrained',n)}else h.mp-=n;
  c.metrics.drained+=n;
 }
 const protection=a=>Math.min(a.guard>0?.65:1,a.ward>0?.7:1);
 for(const e of liveEnemies()){
  if(e.hp<=0)continue;
  const live=liveHeroes();if(!live.length)break;
  const tank=live.find(h=>h.id===e.tauntedBy&&def(h).id==='sword')||live.find(h=>def(h).id==='sword'),target=e.taunt&&tank?tank:e.role==='Assassin'?live.slice().sort((x,y)=>unit(x).x-unit(y).x)[0]:live.slice().sort((x,y)=>dist(e,unit(x))-dist(e,unit(y)))[0],a=unit(target);
  const mend=(x,p,name)=>{const n=Math.min(x.maxHP-x.hp,Math.ceil(x.maxHP*p));if(n>0){x.hp+=n;c.metrics.mended+=n;act(e,'heal',x,n,name)}};
  if(e.boss&&c.guardian===0&&s.round%6===0&&liveEnemies().length>1)mend(e,.04,'Root renewal');
  if(e.boss&&c.guardian===2&&s.round%8===0){for(const x of live){drainResource(x,5)}act(e,'hurt',a,0,'Grave toll')}
  if(e.role==='Shaman'&&!e.silence&&s.round%5===0){const x=liveEnemies().sort((u,v)=>u.hp/u.maxHP-v.hp/v.maxHP)[0];if(x.hp<x.maxHP){mend(x,.04,'Mend');continue}}
  if(e.root&&dist(e,a)>e.range){e.action='Rooted';continue}
  if(!approach(e,a,e.range,(e.boss?11:13)*(e.chill>0?.6:1))){e.action='Approaching';continue}
  if(e.boss&&c.encounterTier==='Boss'&&s.expeditionMode==='progression'&&!e.bossPhase&&e.hp<=e.maxHP*EXPEDITION_RULES.bossPhaseHP){e.bossPhase=2;log(s,e.name+' enters its final phase. '+bossPatterns[pattern(species.get(e.name)??{biome:0,kind:0})].name+' intensifies.','bad')}
  if(e.cd>0){e.action=e.cd===1?'Preparing strike':'Recovering';continue}
  if(triggerDelay(e))continue;
  const tm=e.temporalMitigation;if(tm&&tm.charges>0&&tm.until>=s.round){temporalAttack={enemy:e,factor:1-tm.base-tm.first};tm.first=0;tm.charges--;const source=s.heroes.find(h=>h.id===e.temporalOwner);if(source)arcMetric(source,'mitigatedAttacks')}else temporalAttack=null;
  e.cd=e.boss?3:2;e.attackCount++;
  enemyKind={roleRider:!e.silence&&['Nullifier','Hexer'].includes(e.role),multiTarget:false};
  if(e.role==='Nullifier'&&!e.silence){a.guard=0;a.ward=0}
  if(e.role==='Hexer'&&!e.silence){drainResource(target,4)}
  const fury=e.role==='Berserker'&&e.hp<e.maxHP*.5?1.45:e.role==='Devourer'?1+.12*(es.length-liveEnemies().length):1;
  const power=e.atk*fury*(.8+rand()*.4)*(e.chill>0?.75:1)*(e.blind?.75:1),rawAgainst=h=>Math.max(1,power-stats(s,h).def*.65),raw=rawAgainst(target),against=h=>Math.max(1,Math.round(rawAgainst(h)*protection(unit(h))*(1-stats(s,h).resist/100))),harm=against(target);
  const redirected=intercept(e,target,harm,against),primary=redirected||target;
  if(!redirected){const dealt=hurtHero(e,target,harm,'');if(dealt&&target.hp>0)gain(a,target,a.guard?VG_RULES.guardedGain:VG_RULES.hitGain)}
  if(e.boss&&e.attackCount%2===0){
   const x=species.get(e.name),mode=x?.boss?pattern(x):0
   const others=live.filter(h=>h!==target)
   const far=mode===2&&others.sort((u,v)=>dist(e,unit(v))-dist(e,unit(u)))[0]
   for(const h of others){
    const b=unit(h),hit=mode===0?dist(e,b)<38:mode===1?true:mode===2?h===far:dist(a,b)<24
    if(hit)hurtHero(e,h,Math.max(1,Math.round(raw*[.35,.18,.45,.32][mode]*(e.bossPhase===2?EXPEDITION_RULES.bossPhaseSpecial:1)*protection(b)*(1-stats(s,h).resist/100))),bossPatterns[mode].name,1,{roleRider:false,multiTarget:mode!==2})
   }
  }
  temporalAttack=null;enemyKind={roleRider:false,multiTarget:false};counter(e,primary);grRetaliate(e,primary);
  if(!liveEnemies().length){syncEnemy(s);recordFight(s,false);const eligible=G?.victoryEligible(s)||[];victory(s,rand);G?.victoryRecovery(s,eligible,events);Gift?.endEncounter(s);return {damage:total,defeated:true,used,events}}
 }
 syncEnemy(s);if(s.round>=retreatLimit(s)){recordFight(s,true);retreatNative(s);Gift?.endEncounter(s);return {damage:total,used,events,retreated:true}}
 G?.completedRound(s,events);spreadUnits(liveEnemies(),10);spreadUnits(p.filter(a=>!a.stun&&s.heroes.find(h=>h.id===a.id).hp>0),8);

 return {damage:total,used,events};
}
function rallyParty(s){migrate(s);if(s.phase!=='fight'||s.round<60||s.combat.rallied)return false;s.combat.rallied=true;
 log(s,'Crystal Rally! +60% ATK and +35% DEF for this battle.','rare');return true}
function buySkill(s,id,k){const h=s.heroes.find(x=>x.id===id);if(!h||!canBuyPassive(h,k))return false;h.points--;h.skills[k]++;h.hp=Math.min(stats(s,h).maxHP,h.hp+(k===1?def(h).skills[1][3]:0));return true}
function blessingCost(s,id){if(s.version!==1||Object.hasOwn(s,'ascension'))return Infinity;const b=BLESSINGS.find(x=>x.id===id);return b?b.cost+Math.floor(s.bless[id]*1.8)+Math.max(0,s.bless[id]-19)**2:Infinity}
function buyBless(s,id){if(s.version!==1||Object.hasOwn(s,'ascension'))return false;const b=BLESSINGS.find(x=>x.id===id),cost=blessingCost(s,id);if(!b||s.bless[id]>=b.max||s.crystals<cost)return false;s.crystals-=cost;s.bless[id]++;chronicleRecognize(s,['castleRanks']);log(s,'Castle facility upgraded: '+b.name+'.','rare');return true}
function equip(s,id,heroId){const g=inventory(s).find(x=>x.id===id);if(!g)return false;const h=s.heroes.find(x=>x.id===(heroId??g.hero));if(!h||!EQUIPMENT_SLOTS.some(slot=>slot.id===g.slot))return false;
 const old=h.gear[g.slot],src=storage(s,g);
 if(old&&storage(s,old)!==src&&full(s,old))return false;
 src.splice(src.indexOf(g),1);swapGear(s,h,g);return true}
function unequip(s,id,slot){const h=s.heroes.find(x=>x.id===id);if(!h||!EQUIPMENT_SLOTS.some(x=>x.id===slot)||!h.gear[slot]||full(s,h.gear[slot]))return false;const g=h.gear[slot];h.gear[slot]=null;g.kept=true;storage(s,g).push(g);h.hp=Math.min(h.hp,stats(s,h).maxHP);h.mp=Math.min(h.mp,maxMP(h));return true}
function gearComparison(s,h,g){if(!g||!EQUIPMENT_SLOTS.some(x=>x.id===g.slot))return null;const before=stats(s,h),after=stats(s,{...h,gear:{...h.gear,[g.slot]:g}});return {atk:after.atk-before.atk,def:after.def-before.def,maxHP:after.maxHP-before.maxHP}}

function exchange(s,heroId,otherId,slot,expected){
 const a=s.heroes.find(h=>h.id===heroId),b=s.heroes.find(h=>h.id===otherId)
 if(!a||!b||a===b||!EQUIPMENT_SLOTS.some(x=>x.id===slot)||b.gear[slot]?.id!==expected)return false
 ;[a.gear[slot],b.gear[slot]]=[b.gear[slot],a.gear[slot]]
 for(const h of [a,b]){
  if(h.gear[slot])h.gear[slot].hero=h.id
  h.hp=Math.min(h.hp,stats(s,h).maxHP);h.mp=Math.min(h.mp,maxMP(h))
 }
 return true
}
function sell(s,id,allowT0=false){const g=inventory(s).find(x=>x.id===id);if(!g||t0Count(g)&&!allowT0)return false;const src=storage(s,g);src.splice(src.indexOf(g),1);const v=value(g);s.gold+=v;s.totalGold+=v;return true}
// A pending legacy encounter completes under native v0.50 rules. A durable
// caller supplies the atomic commit callback and credited timestamp; headless
// replay must opt in explicitly. Every terminal return is covered by this
// wrapper, without new combat hooks or RNG on the successful path.
// Direct native retreat entrypoint is still available for v1 diagnostics or
// converted play; a pending v2 cannot be moved out of battle without durability.
function retreat(s){if(s.version===2&&s.ascension?.status==='pending')return false;const r=retreatNative(s);if(r&&s.version===2)ascension().COMBAT.endEncounter(s);return r}
function replaceState(s,next){for(const k of Object.keys(s))if(!Object.hasOwn(next,k))delete s[k];Object.assign(s,next)}
function tick(s,rand=Math.random,activation=null){
 if(s.version!==2)return tickNative(s,rand);
 if(s.ascension?.status==='converted'){if(!ascension().COMBAT.runtimeReady(s))return {blocked:true,reason:'invalid_encounter_snapshot'};return tickNative(s,rand)}
 if(s.ascension?.status!=='pending')return {blocked:true,reason:'invalid_ascension_status'};
 if(s.phase!=='fight'||typeof activation?.commit!=='function')return {blocked:true,reason:'durable_activation_required'};
 if(s.combatElapsed+1<COMBAT_ROUND_SECONDS)return tickNative(s,rand);
 const before=structuredClone(s);
 try{
  const result=tickNative(s,rand);
  if(s.phase==='fight')return result;
  const converted=ascension().convertBoundary(s);
  if(!converted.ok){replaceState(s,before);return {blocked:true,reason:converted.reason}}
  const committed=activation.commit(converted.state);
  if(!committed?.ok){replaceState(s,before);return {blocked:true,reason:committed?.reason||'conversion_save_failed'}}
  replaceState(s,converted.state);
  return {...result,conversionCredit:converted.credit,converted:true};
 }catch(e){replaceState(s,before);return {blocked:true,reason:'conversion_boundary_failed'}}
}
function simulate(s,seconds,rand=Math.random,activation=null){
 if(s.version===2&&s.ascension?.status==='pending'&&typeof activation?.commit!=='function')return {seconds:0,blocked:true,reason:'durable_activation_required'};
 migrate(s);
 const before={kills:s.totalKills,gold:s.totalGold,xp:s.totalXP,loot:s.lootCount,clears:s.totalClears,crystals:s.crystals,sold:s.autoSellCount||0,saleGold:s.autoSellGold||0};
 const n=Math.max(0,Math.min(28800,Math.floor(seconds)));let completed=0,credit=0,blocked=null,converted=false;
 for(let i=0;i<n;i++){
  const r=tick(s,rand,activation?{commit:next=>activation.commit(next,i+1)}:null);
  if(r?.blocked){blocked=r.reason;break}
  completed++;if(r?.converted){credit+=r.conversionCredit;converted=true}
 }
 return {seconds:completed,kills:s.totalKills-before.kills,gold:s.totalGold-before.gold,xp:s.totalXP-before.xp,loot:s.lootCount-before.loot,clears:s.totalClears-before.clears,crystals:s.crystals-before.crystals-credit,sold:(s.autoSellCount||0)-before.sold,saleGold:(s.autoSellGold||0)-before.saleGold,...(converted?{conversionCredit:credit,converted:true}:{}),...(blocked?{blocked:true,reason:blocked}:{})};
}
function validVanguardCombat(s){return !s.combat?.party||Array.isArray(s.combat.party)&&s.combat.party.every(a=>{
 const v=a.vanguard,b=a.battleRally;
 return (!v||Number.isInteger(v.resolve)&&v.resolve>=0&&v.resolve<=100&&Number.isInteger(v.gained)&&v.gained>=0&&v.gained<=20&&[v.gainRound,v.capReady,v.empoweredUntil,v.lastRampartReady,v.interceptedRound,v.counterRound,v.counterCount].every(Number.isSafeInteger)&&v.counterCount>=0&&v.counterCount<=2&&v.taunts&&typeof v.taunts==='object'&&Object.values(v.taunts).every(Number.isSafeInteger)&&typeof v.opened==='boolean')&&(!b||Number.isFinite(b.base)&&b.base>=0&&b.base<=.28+1e-9&&Number.isFinite(b.exposed)&&b.exposed>=0&&b.exposed<=.06+1e-9&&Number.isSafeInteger(b.until));
 })}
function validArcCombat(s){const integer=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi,stamp=n=>integer(n,-99,Number.MAX_SAFE_INTEGER),ids=new Set(HEROES.map(h=>h.id));return (s.arcanistVersion===undefined||s.arcanistVersion===1)&&(!s.combat||Array.isArray(s.combat.party)&&Array.isArray(s.combat.enemies)&&s.combat.party.every(a=>{if(!a)return false;const v=a.arcanist;return (a.arcBorrowReady===undefined||stamp(a.arcBorrowReady))&&(!v||integer(v.resonance,0,100)&&integer(v.gained,0,30)&&[v.gainRound,v.capReady,v.lastRound,v.discountUntil,v.overflowUntil].every(stamp)&&integer(v.discount,0,3)&&integer(v.overflow,0,6)&&integer(v.wait,0,2)&&v.threads&&typeof v.threads==='object'&&!Array.isArray(v.threads)&&Object.entries(v.threads).every(([k,n])=>['frostbind','starfire'].includes(k)&&stamp(n))&&(v.lastArt===null||['starfire','frostbind','rift_bolt'].includes(v.lastArt))&&Array.isArray(v.priorThreads)&&v.priorThreads.length<=2&&v.priorThreads.every(k=>['starfire','frostbind'].includes(k)))} )&&s.combat.enemies.every(e=>{if(!e)return false;const m=e.temporalPending,q=e.temporalMitigation,o=e.temporalOpening;return (!m||ids.has(m.source)&&stamp(m.until)&&typeof m.primary==='boolean'&&typeof m.cap==='boolean'&&[m.dilation,m.opening,m.distortion,m.borrow,m.refund].every(n=>integer(n,0,3)))&&(!q||stamp(q.until)&&integer(q.charges,0,2)&&q.base>=0&&q.base<=.151&&[0,.10].includes(q.first))&&(!o||ids.has(o.source)&&stamp(o.until)&&o.bonus>=0&&o.bonus<=.181)&&(e.temporalOwner===undefined||ids.has(e.temporalOwner))&&(e.temporalResist===undefined||stamp(e.temporalResist))}));}
function validWfCombat(s){const int=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi,stamp=n=>int(n,-1,Number.MAX_SAFE_INTEGER),ids=new Set(HEROES.map(h=>h.id));return (s.wayfarerVersion===undefined||s.wayfarerVersion===1)&&(!s.combat||Array.isArray(s.combat.party)&&Array.isArray(s.combat.enemies)&&s.combat.party.every(a=>{const v=a?.wayfarer;return !!a&&(!v||int(v.focus,0,100)&&int(v.gained,0,25)&&[v.gainRound,v.capReady,v.coordinatedRound,v.exploitRound].every(stamp)&&(v.previous===null||typeof v.previous==='string'))})&&s.combat.enemies.every(e=>{const q=e?.scout;return !!e&&(e.scoutReady===undefined||stamp(e.scoutReady))&&(!q||ids.has(q.source)&&stamp(q.until)&&Number.isFinite(q.bonus)&&q.bonus>=.08-1e-9&&q.bonus<=.20+1e-9&&int(q.refund,0,3))}));}
function validLuCombat(s){const i=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max,stamp=x=>i(x,-1,Number.MAX_SAFE_INTEGER),ids=new Set(HEROES.map(h=>h.id));return (s.healerVersion===undefined||s.healerVersion===1)&&(!s.combat||Array.isArray(s.combat.party)&&s.combat.party.every(a=>{if(!a)return false;const v=a.luminary,q=a.divineBarrier;return (a.luThreatRound===undefined||stamp(a.luThreatRound))&&(!v||i(v.radiance,0,100)&&i(v.gained,0,25)&&[v.gainRound,v.capReady,v.miracleReady].every(stamp))&&(!q||ids.has(q.source)&&stamp(q.until)&&i(q.capacity,1,Number.MAX_SAFE_INTEGER)&&i(q.healing,0,Number.MAX_SAFE_INTEGER))}))}
function validPyrCombat(s){const num=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi,integer=(x,lo,hi)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi,stamp=x=>integer(x,-1,Number.MAX_SAFE_INTEGER),ids=new Set(HEROES.map(h=>h.id));return (s.pyromancerVersion===undefined||s.pyromancerVersion===1)&&(!s.combat||Array.isArray(s.combat.party)&&Array.isArray(s.combat.enemies)&&s.combat.party.every(a=>{const v=a?.pyromancer;return !!a&&(!v||num(v.heat,0,100)&&stamp(v.capReady)&&stamp(v.supportWindow)&&num(v.supportUsed,0,10)&&(v.seal===null||typeof v.seal==='string'))})&&s.combat.enemies.every(e=>{const b=e?.pyrBurn;return !!e&&(!b||ids.has(b.source)&&integer(b.intensity,1,5)&&integer(b.ticks,0,Number.MAX_SAFE_INTEGER))&&(!e.molten||typeof e.molten==='object'&&!Array.isArray(e.molten)&&Object.entries(e.molten).every(([id,q])=>ids.has(id)&&q&&integer(q.stacks,1,5)&&integer(q.ticks,0,Number.MAX_SAFE_INTEGER)&&stamp(q.until)&&stamp(q.furnaceUntil))) })) }
function validMoCombat(s){return (s.moonVersion===undefined||s.moonVersion===1)&&(!s.combat||Array.isArray(s.combat.party)&&s.combat.party.every(a=>{if(!a)return false;const v=a.moonstalker;return !v||Number.isSafeInteger(v.focus)&&v.focus>=0&&v.focus<=100&&Number.isSafeInteger(v.capReady)&&v.capReady>=0&&Number.isSafeInteger(v.sharedUntil)&&v.sharedUntil>=0&&(v.quarry===null||typeof v.quarry==='string')&&s.heroes?.some(h=>h.id===a.id&&moBranch(h))}))}
function validGrCombat(s){const int=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi,stamp=n=>int(n,-1,Number.MAX_SAFE_INTEGER),ids=new Set(HEROES.map(h=>h.id));return (s.groveVersion===undefined||s.groveVersion===1)&&(!s.combat||Array.isArray(s.combat.party)&&Array.isArray(s.combat.enemies)&&s.combat.party.every(a=>{if(!a)return false;const v=a.grovekeeper,t=a.livingThorns,w=a.hedgeWall,b=a.springtide;return (!v||int(v.flourish,0,10)&&[v.gainRound,v.capReady,v.thornRound,v.rootRound,v.forestUntil].every(stamp)&&[v.bond,v.focus].every(x=>x===null||ids.has(x))&&int(v.focusRounds,0,6)&&Array.isArray(v.thornHits)&&v.thornHits.length<=3&&v.thornHits.every(x=>typeof x==='string'))&&(!t||ids.has(t.source)&&stamp(t.until)&&stamp(t.empoweredUntil)&&int(t.rank,1,3))&&(!w||ids.has(w.source)&&stamp(w.until)&&int(w.rank,1,3))&&(!b||ids.has(b.source)&&stamp(b.until))})&&s.combat.enemies.every(e=>e&&(e.groveRootReady===undefined||stamp(e.groveRootReady))))}
function validCombatClock(s){return s.combatClockVersion===undefined?s.combatElapsed===undefined:s.combatClockVersion===1&&Number.isInteger(s.combatElapsed)&&s.combatElapsed>=0&&s.combatElapsed<COMBAT_ROUND_SECONDS&&(s.phase==='fight'||s.combatElapsed===0)}
function validExpedition(s){const q=s.stall;return (s.expeditionOrder===undefined||EXPEDITION_ORDERS.includes(s.expeditionOrder))&&(!q||Number.isSafeInteger(q.zone)&&q.zone>=0&&q.zone<=s.unlocked&&Number.isFinite(q.recoveryLevel)&&q.recoveryLevel>=1&&(q.readiness===undefined||Number.isFinite(q.readiness)&&Number.isSafeInteger(q.recoveryClears)&&q.recoveryClears>=0&&Number.isInteger(q.autoRetries)&&q.autoRetries>=0&&q.autoRetries<=EXPEDITION_RULES.maxAutoRetries&&Number.isFinite(q.left)&&q.left>=0&&q.left<=100&&typeof q.retrying==='boolean'))&&(!s.combat?.encounterTier||['Basic','Standard','Elite','Boss'].includes(s.combat.encounterTier))&&(!s.combat?.enemies||s.combat.enemies.every(e=>e.bossPhase===undefined||e.boss&&e.bossPhase===2))}
function validJobCredit(h){return [h,...Object.values(h.jobBook||{})].every(r=>r&& (r.jobHalf===undefined||r.jobHalf===0||r.jobHalf===1&&(r.jobWins||0)<186))}
function validNative(s){return !!(s&&(s.restRequested===undefined||s.restRequested===true)&&validChronicle(s)&&validExpedition(s)&&validCombatClock(s)&&validPyrCombat(s)&&validGraveCombat(s)&&validMoCombat(s)&&validGrCombat(s)&&validLuCombat(s)&&validWfCombat(s)&&validArcCombat(s)&&(s.vanguardVersion===undefined||s.vanguardVersion===1)&&validVanguardCombat(s)&&Smith.valid(s.forge)&&Array.isArray(s.heroes)&&s.heroes.every(h=>h&&validPaths(h)&&validJobCredit(h))&&DominionSim.valid(s.dominion)&&s.version===1&&Number.isInteger(s.zone)&&s.zone>=0&&s.zone<(s.cosmosVersion===1?Number.MAX_SAFE_INTEGER:s.worldVersion===3?DUNGEONS.length:s.worldVersion===2?V11_DUNGEONS.length:V09_DUNGEONS.length)&&Number.isInteger(s.unlocked)&&s.unlocked>=s.zone&&s.unlocked<(s.cosmosVersion===1?Number.MAX_SAFE_INTEGER:s.worldVersion===3?DUNGEONS.length:s.worldVersion===2?V11_DUNGEONS.length:V09_DUNGEONS.length)&&s.heroes?.length===4&&s.heroes.every((h,i)=>h.id===HEROES[i].id&&(!h.classId||HEROES.some(c=>c.id===h.classId))&&(!h.name||(typeof h.name==='string'&&h.name.trim().length<=24&&!/[<>&\x00-\x1f]/.test(h.name)))&&Number.isFinite(h.hp)&&Number.isFinite(h.level)&&Array.isArray(h.skills)&&h.gear)&&s.enemy&&Number.isFinite(s.enemy.hp)&&Number.isFinite(s.gold)&&(Number.isFinite(s.crystals)||Number.isFinite(s.ember))&&s.bless&&Array.isArray(s.bag)&&(!s.vault||Array.isArray(s.vault)&&s.vault.every(g=>g&&SETS[g.setId]))&&s.clears&&s.kills&&s.claimed&&Array.isArray(s.log)&&[1,2,4].includes(s.speed)&&Number.isFinite(s.savedAt)&&(!s.layout||(layoutValid(s.layout)&&Number.isInteger(s.floor)&&s.floor>=0&&s.floor<s.layout.floors.length&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<s.layout.floors[s.floor].order.length&&Number.isFinite(s.roomsDone)&&Number.isFinite(s.floorsDone))))}
function valid(s){
 try{
  if(s?.version===1&&!Object.hasOwn(s,'ascension'))return validNative(s);
  if(s?.version===2)return ascension().validateSave(s,{playable:true}).ok;
  return false;
 }catch{return false}
}
const API={validNative,revelationCount,expeditionResting,setExpeditionRest,CHRONICLE_VERSION,CHRONICLE_DEEDS,chronicleSummary,chronicleUnlocked,selectChronicleTitle,PROGRESSION_RULES,firstClearDevelopmentGold,bossIntent,EXPEDITION_RULES,EXPEDITION_ORDERS,expeditionOrder,setExpeditionOrder,dungeonClass,encounterTier,retryReady,COMBAT_ROUND_SECONDS,PYROMANCER,PYR_RULES,PYR_GATES,PYR_MAX,PYR_COST,pyrBranch,heatValue,GRAVE_KNIGHT,GK_RULES,GK_GATES,GK_MAX,GK_COST,gkBranch,usesMana,resourceName,resourceMax,resourceValue,resourceCost,bloodBonus,MOONSTALKER,MO_RULES,MO_GATES,MO_MAX,MO_COST,moBranch,GROVEKEEPER,GR_GATES,GR_MAX,GR_COST,GR_RULES,grBranch,LUMINARY,LU_RULES,luBranch,WAYFARER,WF_RULES,wfBranch,ARCANIST,ARC_RULES,arcBranch,arcThreads,VANGUARD,VG_RULES,VG_GATES,VG_MAX,VG_COST,vgBranch,specializationNodes,investSpecialization,resetSpecialization,bossPatterns,pattern,fieldGuide,huntTrack,discoveryValue,discoverySteps,rankCost,jobProgress,knightUnlocked,MAX_JOB_WINS,MAX_JOB_RANK,mastered,masteryBonus,reward,instinct,raiseInstinct,pathNodes,investPath,inventory,full,t0Count,fieldGear,exchange,SETS,setCount,setHit,awardSet,biomeName,branchRank,talentRefund,jobRank,requiredRank,mpCost,knownArts,JOBS,jobOf,jobOpen,changeJob,TARGETS,FORMATIONS,ROLES,ROLE_INFO,priority,regionPoints,mapLocation,planJourney,travelPosition,revealedRoomIds,WORLD_SIZE,WORLD_LEVELS,worldName,worldIndex,worldDungeons,worldClearCount,worldCompleted,worldsRestored,worldShardReward,restoreWorld,frontierWorld,dungeonAt,trainingCap,statGrowth,SHARDS,RARITIES,AFFIXES,TRAININGS,trainingRank,trainingValue,autoSellRarity,setAutoSellRarity,setGearKept,lootRarity,liberationReward,liberatedCount,liberate,retreatLimit,retreat,resumeProgression,danger,LEGACY_ZONE_MAP,V11_ZONE_MAP,V11_DUNGEONS,BIOME_COUNTS,SECTOR_NAMES,MP_COST,maxMP,restoreMP,expeditionBudget,partyLevel,biomeZones,biomeCompleted,farmBudget,currentBudget,CASTLE_TIERS,castleStage,rallyParty,selectBiome,abilityUnlocked,abilityRoundCooldown,skillBranches,abilityCost,canBuyAbility,buyAbility,canBuyPassive,healthPacing,rewardPacing,AI,HEROES,ABILITIES,activeAbilities,abilityEnabled,setAbilityAuto,abilityCooldown,validRoster,EQUIPMENT_SLOTS,BAG_CAPACITY,generateGear,chooseGearSlot,autoEquipEnabled,setHeroAutoEquip,setPartyAutoEquip,autoSellEnabled,setAutoSell,receiveGear,unequip,gearComparison,DUNGEONS,BLESSINGS,SAVE_KEY,WORLD_POINTS,TOWN,PHASES,WORLD_REGIONS,BIOMES,generateLayout,layoutValid,roomPath,floorPlan,currentRoom,totalRooms,migrate,setAutoRoute,initial,def,stats,xpNeed,tick,buySkill,buyBless,blessingCost,equip,sell,train,trainCost,simulate,valid,gearScore,value,log};
if(typeof module!=='undefined')module.exports=API;else root.EmberEngine=API;
})(globalThis);
