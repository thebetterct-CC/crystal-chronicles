(function(root){
'use strict';
// Every crystal job has its own three abilities, in legacy family-slot order.
// Each passive is connected to precisely one art. Its special effect caps at 10
// ranks, while the linked core stat continues to grow at every rank.
const art=(id,name,icon,type,mp,cooldown,description,trigger,passive,effect)=>({id,name,icon,type,mp,cooldown,description,trigger,passive,effect});
const JOB_KITS={
 grove:[
 art('verdant_circle','Verdant Circle','✿','Group healing',22,5,'Heal allies within 35 units for 105% attack power + 6 HP, then grant 3 rounds of Regrowth (2% maximum HP per round).','At least two nearby allies are below 80% HP.','Deep Roots','+0.1 percentage points Regrowth healing per rank'),
 art('lifebloom','Lifebloom','❀','Single-target restoration',15,3,'Heal the lowest-health ally for 165% attack power + 10 HP. Heal another 5% maximum HP if they have Regrowth.','An ally is below 76% HP.','Spring Renewal','+4% attack power to Lifebloom per rank'),
 art('briar_covenant','Briar Covenant','♧','Root / protection',12,5,'Ward a wounded ally for 3 rounds and root enemies within 20 units of them for 3 rounds. Rooted foes cannot move; Grovekeeper roots have resistance windows and boss duration is one round.','An unwarded living ally is below 85% HP and an enemy is near them.','Thorn Mantle','+1 root round per 3 ranks, maximum 2 extra rounds (normal root cap 5)')
 ],
 moon:[
 art('moonpiercer','Moonpiercer','☽','Precision shot',11,3,'Fire a moonlit arrow for 145% attack power, or 200% against a marked foe.','Prefer marked enemies in bow range.','Silver Fletching','+4% attack power to Moonpiercer per rank'),
 art('lunar_brand','Lunar Brand','◎','Mark / blind',10,5,'Strike for 110% attack power; mark a durable foe for 6 rounds and blind it for 2 rounds. Blinded enemies deal 25% less damage.','An unmarked durable foe is in bow range.','Silver Oath','+1 mark round per 3 ranks'),
 art('eclipse_rain','Eclipse Rain','☾','Area shot',16,5,'Send lunar arrows at an enemy and all foes within 24 units of it, dealing 80% attack power (120% to marked foes).','At least two foes are clustered in range.','Nightfall Quiver','+4% attack power to Eclipse Rain per rank')
 ],
 grave:[
 art('grave_oath','Grave Oath','☠','Life drain / guard',14,6,'Deal 85% attack power to nearby enemies, recover an extra 10% of damage as HP, guard for 4 rounds, and taunt them for 3 rounds.','Below 55% HP or facing two nearby foes without guard.','Ossuary Pact','+1 guard round per 3 ranks'),
 art('soul_reaver','Soul Reaver','⚔','Life-stealing strike',10,3,'Deal 175% attack power, recover an extra 15% of damage dealt as HP, guard and taunt for 3 rounds.','A foe is in melee range.','Reaping Edge','+2 percentage points of extra life steal per rank'),
 art('sepulchral_sweep','Sepulchral Sweep','✕','Area disruption',14,5,'Strike all foes within 20 units for 105% attack power and silence them for 3 rounds, suppressing enemy support abilities.','At least two enemies are nearby or an enemy support is close.','Grave Silence','+1 silence round per 3 ranks')
 ],
 ash:[
 art('inferno','Inferno','♨','Burning area spell',18,4,'Deal 145% attack power to a target and 85% to foes within 27 units. Ignite all struck foes for 3 rounds (18% attack power per round).','An enemy is in casting range; prefer clusters.','Wildfire','+3% attack power per burn tick per rank'),
 art('cinder_seal','Cinder Seal','✶','Armor melt',13,5,'Deal 80% attack power, expose the target’s armor for 4 rounds (20 extra percentage points ignored), and burn it for 4 rounds.','A durable enemy is in range and its armor is unexposed.','Furnace Brand','+1 expose round per 3 ranks'),
 art('phoenix_lance','Phoenix Lance','➴','Finisher',16,4,'Drive a flame lance into a target for 160% attack power, or 225% if it is burning.','Prefer burning targets in casting range.','Phoenix Heart','+4% attack power to Phoenix Lance per rank')
 ],
 star:[
 art('constellation','Constellation','✧','Party mana support',19,6,'Restore 8 MP to all other living allies and inspire them for 3 rounds (+20% damage and healing).','At least two other living allies are below 60% MP.','Celestial Current','+1 MP restored per rank'),
 art('comet_mend','Comet Mend','✦','Restoration',14,3,'Heal the weakest ally for 150% attack power + 8 HP and restore 4 MP to them.','An ally is below 76% HP.','Guiding Star','+4% attack power to Comet Mend per rank'),
 art('astral_benediction','Astral Benediction','◇','Ward / inspiration',12,4,'Ward a living ally for 3 rounds, restore 4 MP, and inspire them for 4 rounds.','An unwarded living ally is wounded or below 65% MP.','Celestial Gift','+1 MP restored per rank')
 ],
 shade:[
 art('executioners_fang','Executioner’s Fang','†','Execution strike',11,3,'Deal 155% attack power, or 220% against a foe below half HP.','Prefer foes below half HP; otherwise select a target.','Final Cut','+5% attack power to Executioner’s Fang per rank'),
 art('shadowstep','Shadowstep','✦','Blind / mobility',10,5,'Dash into a foe’s vicinity, cut it for 115% attack power, blind it for 3 rounds, then retreat along the approach.','An unblinded durable foe is within 50 units.','Veil Walker','+1 blind round per 3 ranks'),
 art('umbral_flurry','Umbral Flurry','⋇','Chain attack',15,5,'Strike up to three separate enemies in bow range for 100% attack power each, starting with the weakest.','At least two foes are in bow range.','Night’s Edge','+4% attack power to each strike per rank')
 ],
 marsh:[
 art('mirepool','Mirepool','☣','Poison area spell',18,5,'Deal 90% attack power to foes within 25 units of a target and poison them for 5 rounds (20% attack power per round).','Two or more enemies are clustered in range.','Venom Harvest','+3% attack power per poison tick per rank'),
 art('bog_hex','Bog Hex','❧','Root / chill',13,5,'Deal 95% attack power to the target; root and chill it and nearby foes within 20 units for 3 rounds.','A durable foe in range is not rooted.','Deep Mire','+1 root round per 3 ranks'),
 art('toadcurse','Toadcurse','☾','Silence / exposure',15,4,'Deal 130% attack power, silence the target for 4 rounds and expose its armor for 4 rounds.','Prefer enemy supports or a dangerous, unexposed foe.','Hex Crafter','+1 silence round per 3 ranks')
 ],
 sand:[
 art('sirocco_bastion','Sirocco Bastion','⛨','Guard / taunt',14,6,'Guard for 5 rounds, taunt foes within 40 units for 3 rounds, and ward nearby allies for 2 rounds.','Wounded or facing two enemies without guard.','Dune Rampart','+1 guard round per 3 ranks'),
 art('dune_spike','Dune Spike','⚔','Piercing strike',10,3,'Strike a foe for 150% attack power, expose its armor for 4 rounds, root it for 2 rounds, and guard and taunt for 3 rounds.','An enemy is within melee range.','Glass Spear','+4% attack power to Dune Spike per rank'),
 art('glassstorm','Glassstorm','☀','Blinding area strike',14,5,'Deal 100% attack power to enemies within 23 units; blind them for 3 rounds.','At least two enemies are nearby.','Scouring Wind','+1 blind round per 3 ranks')
 ],
 ice:[
 art('crystal_flurry','Crystal Flurry','❄','Chilling area spell',18,4,'Deal 125% attack power to the target and 75% to nearby foes, chilling all targets for 3 rounds.','An enemy is in casting range; prefer clusters.','Rime Shards','+4% attack power to splash damage per rank'),
 art('absolute_zero','Absolute Zero','✧','Shatter',13,5,'Deal 105% attack power, doubled against a chilled target; apply chill for 3 rounds.','Prefer chilled durable enemies; otherwise target a durable foe.','Permafrost','+5% attack power before doubling per rank'),
 art('frozen_prison','Frozen Prison','◇','Root / disruption',16,6,'Deal 90% attack power and root, chill and silence a foe for 4 rounds.','A dangerous foe in casting range is not rooted.','Winter’s Grasp','+1 root round per 3 ranks')
 ],
 tide:[
 art('healing_tide','Healing Tide','≈','Party healing / ward',22,5,'Heal allies within 42 units for 105% attack power + 6 HP and 2% of maximum HP. Healing wards recipients.','At least two allies within 42 units are below 80% HP.','High Tide','+0.3 percentage points maximum HP healing per rank'),
 art('riptide_renewal','Riptide Renewal','✚','Rescue / recovery',15,3,'Heal a wounded ally for 165% attack power + 10 HP, restore 3 MP, and shorten their stun by 1 round if stunned.','An ally is below 76% HP or stunned.','Ocean’s Mercy','+4% attack power to Riptide Renewal per rank'),
 art('undertow','Undertow','≋','Displacement',12,5,'Deal 85% attack power to a foe and foes within 24 units, pull them toward the target, and chill them for 3 rounds.','At least two foes cluster within casting range.','Tidal Pull','+1 chill round per 3 ranks')
 ],
 spore:[
 art('needleburst','Needleburst','➶','Poison shot',11,3,'Fire a toxic arrow for 140% attack power and poison the target for 4 rounds (18% attack power per round).','Prefer unpoisoned foes in bow range.','Venom Fletching','+3% attack power per poison tick per rank'),
 art('mycelial_snare','Mycelial Snare','❧','Roots / marks',10,5,'Root and mark foes within 22 units of a target for 3 rounds; deal 65% attack power.','A durable foe or cluster is in range and not rooted.','Mycelial Bond','+1 root and mark round per 3 ranks'),
 art('sporeburst','Sporeburst','☣','Mass infection',15,5,'Mark and poison all foes in bow range for 3 rounds, then hit for 80% attack power. Poison ticks for 14% attack power.','At least two foes are in bow range.','Spore Cloud','+3% attack power per poison tick per rank')
 ],
 prism:[
 art('prism_bulwark','Prism Bulwark','◇','Party protection',14,6,'Guard yourself for 4 rounds and ward every living ally for 3 rounds, regardless of distance.','A wounded ally lacks a ward and a foe is nearby.','Refracted Light','+1 party ward round per 3 ranks'),
 art('refraction_strike','Refraction Strike','✧','Ward-powered strike',10,3,'Strike for 130% attack power, plus 15% for each warded living party member; guard and taunt nearby foes for 3 rounds.','A foe is within melee range.','Diamond Edge','+3% attack power per rank'),
 art('prismatic_pulse','Prismatic Pulse','✺','Radiant area / ward',14,5,'Strike foes within 23 units for 95% attack power and grant unwarded nearby allies a ward for 2 rounds.','At least two nearby foes or a nearby wounded, unwarded ally.','Crystal Chorus','+1 new ward round per 3 ranks')
 ],
 void:[
 art('nullfield','Nullfield','◈','Silencing area spell',18,5,'Deal 115% attack power to foes within 25 units of the target and silence them for 3 rounds.','A cluster or enemy support is in casting range.','Null Geometry','+1 silence round per 3 ranks'),
 art('entropy_brand','Entropy Brand','⊘','Exposure / decay',13,5,'Deal 100% attack power, expose armor for 5 rounds and apply decay for 4 rounds (16% attack power per round).','A durable foe has unexposed armor.','Entropy Script','+1 exposure round per 3 ranks'),
 art('event_horizon','Event Horizon','✦','Armor-piercing bolt',16,4,'Deal 190% attack power while ignoring another 25 percentage points of armor. Recover 5 MP if the target falls.','Prefer a durable or exposed foe in casting range.','Singularity','+3 percentage points armor penetration per rank')
 ]
};
// Automatic art decisions are intentionally distinct for each job.  An action
// can move the caster into range; it cannot cast twice in one combat round.
function perform(j,c){
 const {alive,living,heroes,h,a,range,dist,hit,heal,ward,guard,status,dot,regrow,inspire,mana,taunt,ratio,unit,rank,off,aid,self,choose,near,weak,durable,cluster,mpRatio}=c;
 const around=(e,r)=>alive.filter(x=>dist(e,x)<=r),nearby=r=>alive.filter(e=>dist(a,e)<=r),allies=r=>heroes.filter(x=>dist(a,unit(x))<=r),hurt=()=>weak(heroes.filter(x=>ratio(x)<.76)),n=rank,step=id=>Math.floor(n(id)/3),support=e=>['Guardian','Shaman','Hexer','Nullifier'].includes(e.role);
 const targets=(r=range)=>alive.filter(e=>dist(a,e)<=r);
 const danger=(filter=()=>true)=>choose(alive.filter(e=>durable(e)&&filter(e)));
 const pack=r=>cluster(alive,r,2);
 const main=()=>choose(alive);
 const burn=(e,p,duration,name)=>dot(e,'burn',p,duration,name),poison=(e,p,duration,name)=>dot(e,'poison',p,duration,name);
 switch(j){
 case 'grove':
  if(self('verdant_circle',allies(35).filter(x=>ratio(x)<.8).length>=2,name=>allies(35).forEach(x=>{heal(x,1.05,6,name);regrow(x,2+.2*n('verdant_circle'),3,name)})))return true;
  if(aid('lifebloom',hurt(),35,(x,name)=>heal(x,1.65+.04*n('lifebloom'),10+(unit(x).regenRounds?c.maxHP(x)*.05:0),name)))return true;
  return aid('briar_covenant',weak(living.filter(x=>ratio(x)<.85&&!unit(x).ward&&alive.some(e=>dist(unit(x),e)<=20))),35,(x,name)=>{ward(x,3,name);for(const e of around(unit(x),20))status(e,'root',3+step('briar_covenant'))});
 case 'moon':
  if(off('lunar_brand',danger(e=>!e.mark),range,(e,name)=>{hit(e,1.1,name);status(e,'mark',6+step('lunar_brand'));status(e,'blind',2)}))return true;
  if(off('eclipse_rain',pack(24),range,(e,name)=>around(e,24).forEach(x=>hit(x,(x.mark?1.2:.8)+.04*n('eclipse_rain'),name))))return true;
  return off('moonpiercer',choose(alive.filter(e=>e.mark))||main(),range,(e,name)=>hit(e,(e.mark?2:1.45)+.04*n('moonpiercer'),name));
 case 'grave':
  if(self('grave_oath',a.guard<=1&&nearby(25).length>0&&(ratio(h)<.55||nearby(25).length>=2),name=>{guard(4+step('grave_oath'),name);taunt(nearby(25),3);for(const e of nearby(25))hit(e,.85,name,{leech:.10})}))return true;
  if(self('sepulchral_sweep',nearby(20).length>=2||nearby(20).some(support),name=>nearby(20).forEach(e=>{hit(e,1.05,name);status(e,'silence',3+step('sepulchral_sweep'))})))return true;
  return off('soul_reaver',main(),range,(e,name)=>{taunt(nearby(30),3);guard(3,name);hit(e,1.75,name,{leech:.15+.02*n('soul_reaver')})});
 case 'ash':
  if(off('cinder_seal',danger(e=>!e.expose),range,(e,name)=>{hit(e,.8,name);status(e,'expose',4+step('cinder_seal'));burn(e,.18,4,name)}))return true;
  if(off('inferno',pack(27)||main(),range,(e,name)=>around(e,27).forEach(x=>{hit(x,x===e?1.45:.85,name);burn(x,.18+.03*n('inferno'),3,name)})))return true;
  return off('phoenix_lance',choose(alive.filter(e=>e.burn))||main(),range,(e,name)=>hit(e,(e.burn?2.25:1.6)+.04*n('phoenix_lance'),name));
 case 'star':
  if(self('constellation',living.filter(x=>x!==h&&mpRatio(x)<.6).length>=2,name=>living.filter(x=>x!==h).forEach(x=>{mana(x,8+n('constellation'),name);inspire(x,3,name)})))return true;
  if(aid('comet_mend',hurt(),35,(x,name)=>{heal(x,1.5+.04*n('comet_mend'),8,name);mana(x,4,name)}))return true;
  return aid('astral_benediction',weak(living.filter(x=>!unit(x).ward&&(ratio(x)<.9||mpRatio(x)<.65))),35,(x,name)=>{ward(x,3,name);mana(x,4+n('astral_benediction'),name);inspire(x,4,name)});
 case 'shade':
  if(off('executioners_fang',choose(alive.filter(e=>e.hp/e.maxHP<.5)),range,(e,name)=>hit(e,2.2+.05*n('executioners_fang'),name)))return true;
  if(off('shadowstep',danger(e=>!e.blind&&dist(a,e)<=50),50,(e,name)=>{const old=[a.x,a.y];a.x=Math.max(4,Math.min(96,e.x+Math.sign(a.x-e.x||-1)*9));a.y=e.y;hit(e,1.15,name);status(e,'blind',3+step('shadowstep'));a.x=old[0];a.y=old[1]}))return true;
  if(self('umbral_flurry',targets().length>=2,name=>targets().sort((x,y)=>x.hp-y.hp).slice(0,3).forEach(e=>hit(e,1+.04*n('umbral_flurry'),name))))return true;
  return off('executioners_fang',main(),range,(e,name)=>hit(e,1.55+.05*n('executioners_fang'),name));
 case 'marsh':
  if(off('bog_hex',danger(e=>!e.root),range,(e,name)=>{hit(e,.95,name);for(const x of around(e,20)){status(x,'root',3+step('bog_hex'));status(x,'chill',3)}}))return true;
  if(off('toadcurse',choose(alive.filter(e=>support(e)&&!e.silence))||danger(e=>!e.expose),range,(e,name)=>{hit(e,1.3,name);status(e,'silence',4+step('toadcurse'));status(e,'expose',4)}))return true;
  return off('mirepool',pack(25),range,(e,name)=>around(e,25).forEach(x=>{hit(x,.9,name);poison(x,.2+.03*n('mirepool'),5,name)}));
 case 'sand':
  if(self('sirocco_bastion',a.guard<=1&&nearby(40).length>0&&(ratio(h)<.55||nearby(40).length>=2),name=>{guard(5+step('sirocco_bastion'),name);taunt(nearby(40),3);for(const x of allies(30))if(x!==h&&living.includes(x))ward(x,2,name)}))return true;
  if(self('glassstorm',nearby(23).length>=2,name=>nearby(23).forEach(e=>{hit(e,1,name);status(e,'blind',3+step('glassstorm'))})))return true;
  return off('dune_spike',main(),range,(e,name)=>{hit(e,1.5+.04*n('dune_spike'),name);status(e,'expose',4);status(e,'root',2);guard(3,name);taunt(nearby(30),3)});
 case 'ice':
  if(off('absolute_zero',danger(e=>e.chill)||danger(),range,(e,name)=>{hit(e,(1.05+.05*n('absolute_zero'))*(e.chill?2:1),name);status(e,'chill',3)}))return true;
  if(off('frozen_prison',danger(e=>!e.root),range,(e,name)=>{hit(e,.9,name);status(e,'root',4+step('frozen_prison'));status(e,'chill',4);status(e,'silence',4)}))return true;
  return off('crystal_flurry',pack(28)||main(),range,(e,name)=>around(e,28).forEach(x=>{hit(x,x===e?1.25:.75+.04*n('crystal_flurry'),name);status(x,'chill',3)}));
 case 'tide':
  if(self('healing_tide',allies(42).filter(x=>ratio(x)<.8).length>=2,name=>allies(42).forEach(x=>heal(x,1.05,6+c.maxHP(x)*(.02+.003*n('healing_tide')),name))))return true;
  if(aid('riptide_renewal',weak(heroes.filter(x=>ratio(x)<.76||unit(x).stun>0)),35,(x,name)=>{heal(x,1.65+.04*n('riptide_renewal'),10,name);mana(x,3,name);if(unit(x).stun>1)unit(x).stun--;else if(unit(x).stun===1){unit(x).stun=0;x.hp=Math.max(x.hp,Math.ceil(c.maxHP(x)*.2))}}))return true;
  return off('undertow',pack(24),range,(e,name)=>around(e,24).forEach(x=>{hit(x,.85,name);x.x=(x.x+e.x)/2;x.y=(x.y+e.y)/2;status(x,'chill',3+step('undertow'))}));
 case 'spore':
  if(off('mycelial_snare',choose(alive.filter(e=>!e.root&&around(e,22).length>=2))||danger(e=>!e.root),range,(e,name)=>around(e,22).forEach(x=>{hit(x,.65,name);status(x,'mark',3+step('mycelial_snare'));status(x,'root',3+step('mycelial_snare'))})))return true;
  if(self('sporeburst',targets().length>=2,name=>targets().forEach(e=>{status(e,'mark',3);hit(e,.8,name);poison(e,.14+.03*n('sporeburst'),3,name)})))return true;
  return off('needleburst',choose(alive.filter(e=>!e.poison))||main(),range,(e,name)=>{hit(e,1.4,name);poison(e,.18+.03*n('needleburst'),4,name)});
 case 'prism':
  if(self('prism_bulwark',a.guard<=1&&nearby(35).length>0&&living.some(x=>ratio(x)<.85&&!unit(x).ward),name=>{guard(4,name);taunt(nearby(35),3);living.forEach(x=>ward(x,3+step('prism_bulwark'),name))}))return true;
  if(self('prismatic_pulse',nearby(23).length>=2||nearby(23).length>0&&living.some(x=>dist(a,unit(x))<30&&!unit(x).ward&&ratio(x)<.85),name=>{nearby(23).forEach(e=>hit(e,.95,name));living.filter(x=>dist(a,unit(x))<=30&&!unit(x).ward).forEach(x=>ward(x,2+step('prismatic_pulse'),name))}))return true;
  return off('refraction_strike',main(),range,(e,name)=>{hit(e,1.3+.15*living.filter(x=>unit(x).ward).length+.03*n('refraction_strike'),name);guard(3,name);taunt(nearby(35),3)});
 case 'void':
  if(off('nullfield',choose(alive.filter(e=>support(e)&&!e.silence))||pack(25),range,(e,name)=>around(e,25).forEach(x=>{hit(x,1.15,name);status(x,'silence',3+step('nullfield'))})))return true;
  if(off('entropy_brand',danger(e=>!e.expose),range,(e,name)=>{hit(e,1,name);status(e,'expose',5+step('entropy_brand'));dot(e,'decay',.16,4,name)}))return true;
  return off('event_horizon',danger(e=>e.expose)||danger()||main(),range,(e,name)=>{hit(e,1.9,name,{pierce:.25+.03*n('event_horizon')});if(e.hp<=0)mana(h,5,name)});
 }
 return false
}
const api={JOB_KITS,perform};
if(typeof module!=='undefined')module.exports=api;else root.CrystalJobs=api;
})(typeof globalThis!=='undefined'?globalThis:this);
