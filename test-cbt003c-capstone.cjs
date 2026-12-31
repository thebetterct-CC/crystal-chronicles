'use strict';
// Deterministic eligible vs cooldown-locked matched fixtures. Only capReady differs.
// Compare actual damage dealt/taken, healing, attack delays, absorbed barrier and ally hits,
// not capstone counters alone. Include investment, toggle and contextual exclusions.
const E=require('./dist/engine'),A=require('node:assert/strict'),fs=require('fs'),{roundTick}=require('./test-round-helper.cjs');
const clone=x=>JSON.parse(JSON.stringify(x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const groups=[
 ['sword','VANGUARD','vanguard',{resolve:100,gainRound:-1,gained:0,taunts:{},capReady:0,empoweredUntil:0,lastRampartReady:0,interceptedRound:-1,counterRound:-1,counterCount:0,opened:false}],
 ['mage','ARCANIST','arcanist',{resonance:100,gainRound:-1,gained:0,capReady:0,threads:{},lastArt:null,lastRound:-99,discount:0,discountUntil:-1,overflow:0,overflowUntil:-1,wait:0,priorThreads:[]}],
 ['ranger','WAYFARER','wayfarer',{focus:100,gainRound:-1,gained:0,capReady:0,previous:null,coordinatedRound:-1,exploitRound:-1}],
 ['healer','LUMINARY','luminary',{radiance:100,gainRound:-1,gained:0,capReady:0,miracleReady:0}],
 ['grove','GROVEKEEPER','grovekeeper',{flourish:6,gainRound:-1,capReady:0,bond:null,focus:null,focusRounds:0,thornRound:-1,thornHits:[],rootRound:-1,forestUntil:0}],
 ['moon','MOONSTALKER','moonstalker',{focus:100,capReady:0,quarry:null,sharedUntil:0}],
 ['grave','GRAVE_KNIGHT','grave',{blood:55,souls:8,gainRound:-1,gained:0,hitRound:-1,capReady:0}],
 ['ash','PYROMANCER','pyromancer',{heat:80,capReady:0,seal:null,supportWindow:-1,supportUsed:0}]
];
const specs=Object.fromEntries(groups.flatMap(g=>Object.keys(E[g[1]]).map(b=>[b,g])));
const arts={bastion:'iron_aegis',commander:'guard_break',retaliator:'crescent_slash',astralist:'starfire',chronomancer:'frostbind',spellweaver:'rift_bolt',deadeye:'twin_shot',pathfinder:'hunters_mark',windrunner:'volley',seraph:'dawnlight',aegis:'radiant_ward',inquisitor:'sanctuary',wildbloom:'verdant_circle',lifebinder:'lifebloom',thornwarden:'briar_covenant',moonfang:'moonpiercer',eclipse:'lunar_brand',silverwarden:'lunar_brand',bloodreaver:'grave_oath',dreadwarden:'grave_oath',soulreaper:'sepulchral_sweep',wildfire:'inferno',hellforger:'cinder_seal',phoenix:'phoenix_lance'};
function setup(b,mode='eligible'){
 const [job,kit,key,res]=specs[b],s=E.initial(),i=job==='grove'||job==='healer'?3:0,h=s.heroes[i];h.jobWins=0;s.jobCrystals[job]=1;if(E.jobOf(h).id!==job)A(E.changeJob(s,h.id,job));h.level=30;h.jobWins=E.rankCost(99);h.points=100;for(const q of E.activeAbilities(h))h.abilityRanks[q.id]=2;
 const ranks=groups.indexOf(specs[b])<4?E.VG_MAX:[3,3,1];for(let j=0;j<ranks.length;j++)for(let n=0;n<(mode==='uninvested'&&j===ranks.length-1?0:ranks[j]);n++)A(E.investSpecialization(s,h.id,b,j),b);
 s.phase='fight';s.round=0;s.combat.guardian=-1;const seed=s.combat.enemies[0],n=['moonfang','deadeye','spellweaver','hellforger','phoenix','bloodreaver'].includes(b)?1:4;
 s.combat.enemies=Array.from({length:n},(_,j)=>({...seed,id:'e'+j,boss:j===0,elite:false,hp:1e7,maxHP:1e7,atk:70,def:5,x:37+j*2,y:30+j*3,px:37+j*2,py:30+j*3,range:9,cd:0,attackCount:0,taunt:0,tauntedBy:null,root:0,weight:1/n,role:null,rewarded:false}));
 const es=s.combat.enemies,p=s.combat.party,a=p[i];for(const [j,x] of s.heroes.entries()){x.level=30;x.hp=E.stats(s,x).maxHP;x.mp=E.maxMP(x);Object.assign(p[j],{x:31,y:30+j*3,px:31,py:30+j*3,guard:0,ward:0,stun:0});for(const q of E.activeAbilities(x)){x.abilityRanks[q.id]=2;x.abilityAuto[q.id]=false;p[j].cooldowns[q.id]=0}}
 h.abilityAuto[arts[b]]=true;a[key]=clone(res);const v=a[key],hurt=(j,r)=>s.heroes[j].hp=Math.floor(E.stats(s,s.heroes[j]).maxHP*r);
 // All allies can act, so rally, Scout, shared quarry and protection must affect real actions.
 if(b==='bastion'){hurt(1,.3);hurt(i,.7);es[0].taunt=0;Object.assign(es[0],{x:31,y:33});}
 if(b==='retaliator')for(const e of es){e.taunt=4;e.tauntedBy=h.id}
 if(b==='chronomancer')for(const e of es)e.cd=0;
 if(b==='spellweaver'){v.threads={starfire:12,frostbind:12};h.abilityAuto.starfire=h.abilityAuto.frostbind=true;a.cooldowns.starfire=a.cooldowns.frostbind=8;}
 if(b==='seraph'){hurt(0,.2);hurt(1,.5)}
 if(b==='aegis'||b==='dreadwarden'){hurt(1,.45);hurt(2,.45);for(const [j,e] of es.entries())Object.assign(e,{x:32,y:30+(j%4)*3});}
 if(b==='wildbloom'){hurt(0,.6);hurt(1,.6);}
 if(b==='lifebinder'){hurt(0,.5);v.bond=s.heroes[0].id}
 if(b==='thornwarden'){for(const e of es){e.taunt=3;e.tauntedBy=s.heroes[0].id;e.atk=35}}
 if(b==='moonfang')es[0].mark=8;
 if(b==='silverwarden'){es[0].mark=8;v.quarry=es[0].id}
 if(b==='bloodreaver')hurt(i,.25);
 if(b==='soulreaper')hurt(i,.6);
 if(b==='wildfire'){es[0].hp=1;Object.assign(es[0],{burn:3,burnDamage:20,burnBy:h.id,burnName:'Inferno',pyrBurn:{source:h.id,intensity:5,ticks:2}})}
 if(b==='hellforger'){v.seal=es[0].id;es[0].molten={[h.id]:{stacks:5,ticks:0,until:6,furnaceUntil:0}};es[0].expose=6}
 if(b==='phoenix'){es[0].burn=4;es[0].burnDamage=5;es[0].burnBy=h.id;hurt(i,.6)}
 if(mode==='locked')v.capReady=100;
 if(mode==='disabled'){h.abilityAuto[arts[b]]=false;if(b==='wildfire')delete es[0].pyrBurn;}
 s.enemy.hp=s.enemy.maxHP=1e7*n;s.enemy.boss=n===1;s.enemy.atk=70;A(E.valid(s),b+': initial');return {s,h,a,v,key,i};
}
function run(b,mode='eligible',rounds=4,mutate=()=>{}){
 const q=setup(b,mode),{s,h,a,v}=q;mutate(q);const seed=q.seed??4182,rand=rng(seed),events=[],castCounts={},caps=[],resources=[],replay=clone(s),p=s.combat;Math.random=rand;
 for(let t=0;t<rounds&&s.phase==='fight';t++){const before=v.capReady,o=roundTick(s,rand);events.push(...o.events.map(e=>({...e,round:s.round})));for(const id of o.used)castCounts[id]=(castCounts[id]||0)+1;if(v.capReady>before)caps.push(s.round);resources.push({round:s.round,state:clone(v),resource:E.resourceValue(s,h),mp:h.mp});A(E.valid(s),b+': round '+t);A(E.resourceValue(s,h)>=0&&E.resourceValue(s,h)<=E.resourceMax(h));}
 const r2=rng(seed);Math.random=r2;E.migrate(replay);for(let t=0;t<rounds&&replay.phase==='fight';t++)roundTick(replay,r2);A.deepEqual(replay,s,b+': replay');
 const damage=events.filter(e=>e.type==='attack'&&s.heroes.some(h=>h.id===e.from)).reduce((n,e)=>n+e.amount,0),ownDamage=events.filter(e=>e.from===h.id&&e.type==='attack').reduce((n,e)=>n+e.amount,0),absorbed=events.filter(e=>e.skill?.startsWith('Barrier absorbs ')).reduce((n,e)=>n+Number(e.skill.split(' ').at(-1)),0);
 return {caps,damage,ownDamage,taken:p.metrics.taken,healed:p.metrics.healed,absorbed,attacks:p.enemies.reduce((n,e)=>n+e.attackCount,0),castCounts,resources,events,metrics:Object.fromEntries(Object.entries(p).filter(([k])=>k.endsWith('Metrics'))),hp:s.heroes.map(h=>h.hp),stuns:p.metrics.stuns};
}
const allAuto=({h})=>{for(const a of E.activeAbilities(h))h.abilityAuto[a.id]=true};
const one=q=>{q.s.combat.enemies=q.s.combat.enemies.slice(0,1)};
const healthy=q=>{for(const h of q.s.heroes)h.hp=E.stats(q.s,h).maxHP};
const isolate=q=>{for(const [j,a] of q.s.combat.party.entries())if(j!==q.i)a.stun=999};
const contexts={
 bastion:isolate,commander:isolate,retaliator:q=>{for(const e of q.s.combat.enemies){e.x=95;e.y=95}},
 astralist:one,chronomancer:q=>{for(const e of q.s.combat.enemies)e.temporalResist=10},
 spellweaver:q=>{q.v.threads={}},deadeye:q=>{q.s.combat.enemies[0].hp=1;q.h.target='Weakest'},
 pathfinder:isolate,windrunner:one,seraph:healthy,aegis:q=>{one(q);healthy(q)},
 inquisitor:q=>{q.s.heroes[1].hp=Math.floor(E.stats(q.s,q.s.heroes[1]).maxHP*.3)},
 wildbloom:healthy,lifebinder:healthy,thornwarden:q=>{for(const e of q.s.combat.enemies)e.range=30},
 moonfang:q=>{q.s.combat.enemies[0].mark=0},eclipse:one,silverwarden:isolate,
 bloodreaver:healthy,dreadwarden:healthy,soulreaper:q=>{q.v.souls=5},
 wildfire:q=>{q.s.combat.enemies[0].pyrBurn.intensity=4},
 hellforger:q=>{q.s.combat.enemies[0].molten[q.h.id].stacks=4},
 phoenix:q=>{q.s.combat.enemies[0].hp=2;q.s.combat.enemies[0].maxHP=100}
};
const payoff={
 bastion:'taken',commander:'damage',retaliator:'ownDamage',astralist:'ownDamage',chronomancer:'taken',spellweaver:'ownDamage',deadeye:'ownDamage',pathfinder:'damage',windrunner:'ownDamage',seraph:'healed',aegis:'absorbed',inquisitor:'ownDamage',wildbloom:'healed',lifebinder:'healed',thornwarden:'ownDamage',moonfang:'ownDamage',eclipse:'taken',silverwarden:'damage',bloodreaver:'healed',dreadwarden:'absorbed',soulreaper:'ownDamage',wildfire:'ownDamage',hellforger:'damage',phoenix:'ownDamage'
};
const edgeCases={
 deadeyeFirstArrowKill:['deadeye',q=>{q.seed=1;const {s,h}=q;h.gear.weapon={...E.fieldGear(s,h,'weapon',30,'rare',()=>.5),crit:55,critPower:150};const e=s.combat.enemies[0];e.hp=Math.ceil(E.stats(s,h).atk*1.6);e.maxHP=e.hp;s.combat.enemies.push({...e,id:'survivor',hp:1e7,maxHP:1e7,boss:false});h.target='Weakest'},q=>!q.caps.length&&q.resources[0].state.focus===100&&q.events.some(e=>e.critical&&e.to==='e0')&&q.events.some(e=>e.to==='survivor'&&e.skill==='Twin Shot')],
 soulreaperDurableNonboss:['soulreaper',q=>{one(q);q.s.combat.enemies[0].boss=false},q=>q.caps.length===1],
 moonfangDurableMarked:['moonfang',q=>{const e=q.s.combat.enemies[0];q.s.combat.enemies.push({...e,id:'weak',hp:10,maxHP:100,boss:false,x:e.x-2});q.h.target='Auto'},q=>q.caps.length===1&&q.events.some(e=>e.skill==='Apex Predator')&&q.events.some(e=>e.skill==='Moonpiercer'&&e.to==='e0')],
 phoenixDurableBurn:['phoenix',q=>{const e=q.s.combat.enemies[0];q.s.combat.enemies.unshift({...e,id:'weak',hp:10,maxHP:100,boss:false,x:e.x-2});q.h.target='Auto'},q=>q.caps.length===1&&q.events.some(e=>e.skill==='Phoenix Ascension'&&e.to==='e0'&&e.amount>10)],
 pathfinderNoFollowup:['pathfinder',q=>{for(const [j,a] of q.s.combat.party.entries())if(j!==q.i){a.x=2;a.y=2}},q=>!q.caps.length&&q.castCounts['Hunter’s Mark']===1],
 phoenixEmergencyHeal:['phoenix',q=>{const e=q.s.combat.enemies[0];e.hp=10;e.maxHP=100;q.h.hp=Math.floor(E.stats(q.s,q.h).maxHP*.2)},q=>q.caps.length===1&&q.events.some(e=>e.skill==='Phoenix Ascension'&&e.type==='heal'&&e.amount>0)],
 phoenixExplicitWeak:['phoenix',q=>{const e=q.s.combat.enemies[0];q.s.combat.enemies.unshift({...e,id:'weak',hp:10,maxHP:100,boss:false,x:e.x-2});q.h.target='Weakest'},q=>!q.caps.length&&q.castCounts['Phoenix Lance']===1],
 moonfangExplicitWeak:['moonfang',q=>{const e=q.s.combat.enemies[0];q.s.combat.enemies.push({...e,id:'weak',hp:10,maxHP:100,boss:false,x:e.x-2});q.h.target='Weakest'},q=>!q.caps.length&&q.castCounts.Moonpiercer===1],
 // Emergency role action remains first even when optional payoff is armed.
 inquisitorEmergency:['inquisitor',q=>{allAuto(q);q.s.heroes[1].hp=Math.floor(E.stats(q.s,q.s.heroes[1]).maxHP*.2)},q=>!q.caps.length&&q.castCounts.Dawnlight===1],
 thornwardenEmergency:['thornwarden',q=>{allAuto(q);q.s.heroes[1].hp=Math.floor(E.stats(q.s,q.s.heroes[1]).maxHP*.2)},q=>!q.caps.length&&q.castCounts.Lifebloom===1],
 bloodreaverEmergency:['bloodreaver',q=>{allAuto(q);q.v.blood=30},q=>!q.caps.length&&q.castCounts['Grave Oath']===1],
 aegisEmergency:['aegis',q=>{allAuto(q);q.s.heroes[1].hp=Math.floor(E.stats(q.s,q.s.heroes[1]).maxHP*.2)},q=>!q.caps.length&&q.castCounts.Dawnlight===1]
};
if(require.main===module){const results={branches:{},edges:{}};
 for(const b of Object.keys(specs)){
  const eligible=run(b),locked=run(b,'locked'),uninvested=run(b,'uninvested'),automatic=run(b,'eligible',8,allAuto),context=run(b,'eligible',1,contexts[b]);
  results.branches[b]={eligible,locked,uninvested,automatic,context};const delta=Object.fromEntries(['damage','ownDamage','taken','healed','absorbed','attacks'].map(k=>[k,eligible[k]-locked[k]]));
  console.log(b,JSON.stringify({cap:eligible.caps,auto:automatic.caps,locked:locked.caps,uninvested:uninvested.caps,context:context.caps,delta,ordinary:automatic.castCounts}));
  A.deepEqual(eligible.caps,[1],b+': eligible');A(!locked.caps.length&&!uninvested.caps.length,b+': lock/investment');A(!context.caps.length,b+': no context');A(automatic.caps.length===1&&automatic.caps[0]<=(b==='soulreaper'?2:1),b+': all-auto opportunity');A(Object.values(automatic.castCounts).reduce((a,x)=>a+x,0)>=2,b+': ordinary casts retained');A(payoff[b]==='taken'?delta.taken<0:delta[payoff[b]]>0,b+': useful payoff');
 }
 for(const [name,[b,setup,check]] of Object.entries(edgeCases)){const q=run(b,'eligible',1,setup);results.edges[name]=q;console.log(name,JSON.stringify({caps:q.caps,casts:q.castCounts}));A(check(q),name);}
 fs.writeFileSync(process.argv[2]||'capstone-results.json',JSON.stringify(results,null,2));}
module.exports={setup,run,specs,arts,edgeCases};
