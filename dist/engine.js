(function(root){
'use strict';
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
function restoreMP(h,amount){h.mp=Math.min(maxMP(h),Math.max(0,(Number.isFinite(h.mp)?h.mp:maxMP(h))+amount))}
const SIGNATURE={sword:'guard_break',mage:'starfire',ranger:'twin_shot',healer:'dawnlight'};
function activeAbilities(h){return JOB_ABILITIES[h.jobId||h.classId||h.id]||ABILITIES[h.classId||h.id]||[]}
function abilityUnlocked(h,id){return activeAbilities(h).some(a=>a.id===id)&&!!h.abilityRanks?.[id]}
function abilityEnabled(h,id){return abilityUnlocked(h,id)&&h.abilityAuto?.[id]!==false}
function abilityMap(h,defaultValue){return Object.fromEntries(activeAbilities(h).map(a=>[a.id,defaultValue]))}
function abilityRoundCooldown(h,id){const a=activeAbilities(h).find(a=>a.id===id);return a?Math.max(1,a.cooldown-(h.abilityRanks?.[id]>=2?1:0)):0}
function setAbilityAuto(s,heroId,id,enabled){const h=s.heroes.find(h=>h.id===heroId);if(!h||typeof enabled!=='boolean'||!abilityUnlocked(h,id))return false;if(!h.abilityAuto)h.abilityAuto=abilityMap(h,true);h.abilityAuto[id]=enabled;return true}
const TREE_BRANCHES={sword:[1,2,0],mage:[0,2,1],ranger:[0,2,1],healer:[1,0,2]};
function skillBranches(h){return activeAbilities(h).map((ability,i)=>({ability,passive:TREE_BRANCHES[h.classId||h.id][i]}))}
const JOB_FIELDS=['points','skills','abilityRanks','abilityAuto','abilityUses','jobWins'];
// Training through rank 32 counts battles. Advanced ranks count dungeon bosses.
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
 return {done:(h.jobWins||0)-start,goal,unit:r<32?'battle':'dungeon'}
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
function canBuyAbility(h,id){const cost=abilityCost(h,id);return activeAbilities(h).some(a=>a.id===id)&&cost>0&&h.points>=cost&&jobRank(h)>=requiredRank(h,id)}
function instinct(h){
 const id=jobOf(h).id,[name,desc]=Paths.instincts[id],rank=h.instincts?.[id]||0,gate=[8,22,52,75][rank],cost=rank+2
 return {id,name,desc,rank,gate,cost,available:rank<4&&jobRank(h)>=gate&&h.points>=cost}
}
function raiseInstinct(s,id){
 const h=s.heroes.find(x=>x.id===id)
 if(!h)return false
 const n=instinct(h);if(!n.available)return false
 h.points-=n.cost;h.instincts??={};h.instincts[n.id]=n.rank+1;return true
}
function pathNodes(h,id){
 const i=activeAbilities(h).findIndex(a=>a.id===id)
 if(i<0)return []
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
 if(h.instincts!==undefined&&(!h.instincts||!Object.values(h.instincts).every(n=>Number.isInteger(n)&&n>=0&&n<=4)))return false
 return h.artPaths===undefined||!!h.artPaths&&typeof h.artPaths==='object'&&Object.values(h.artPaths).every(r=>Array.isArray(r)&&r.length===3&&r.every((n,k)=>Number.isInteger(n)&&n>=0&&n<=[3,3,1][k]))
}
function completeMastery(s,h,j,record){
 if(record?.jobWins!==READY)return;
 record.jobWins=MAX_JOB_WINS;
 log(s,'✦ '+def(h).name+' mastered '+j.name+'! '+reward(j).label+' on all jobs. Companion crystal unlocked.','rare');
 if(knightUnlocked(h))log(s,'✦ '+def(h).name+' mastered every job! Rainbow Crystal Knight unlocked in Customize.','rare')
}
function jobVictory(s,h){
 if(h.jobWins>=READY)return;
 if(h.jobWins>=186&&(!s.enemy.boss||(s.expeditionMode==='recovery'&&!s.clears[s.zone])))return;
 const old=jobRank(h);
 h.jobWins=(h.jobWins||0)+1;
 if(h.jobWins===READY)completeMastery(s,h,jobOf(h),h);
 const rank=jobRank(h);
 if(old===rank)return;
 const gain=rank===12?3:rank===32?5:rank<=60||rank%4===0?1:0;
 h.points+=gain;
 if(rank===12||rank===32)log(s,def(h).name+' · '+jobOf(h).name+' rank '+rank+' · +'+gain+' SP. A new art is available.','rare')
}
// Removed talent grid: refund each retired rank at its actual former SP cost.
const RETIRED_TALENT_LIMITS={force:10,reserve:10,precision:10,ward:10,flow:4,pierce:10,ruin:10,rhythm:2,signature:3,heritage:3};
function talentRefund(record){
 let refund=0;for(const [key,max] of Object.entries(RETIRED_TALENT_LIMITS)){
  const count=Math.min(max,Math.max(0,Math.floor(Number(record.talents?.[key])||0)));
  for(let n=0;n<count;n++)refund+=key==='signature'||key==='heritage'?2+Math.floor(n/2):1+Math.floor(n/4)
 }
 return refund
}
function mpCost(h,id){return MP_COST[id]??0}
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
function initial(roster){let s={version:1,guideVersion:1,guideGold:0,armoryVersion:1,rankCurve:2,jobKitVersion:1,formation:"Balanced",jobCrystals:{},timeVersion:1,roamVersion:1,worldVersion:3,cosmosVersion:1,restoredWorlds:{},farmWorld:0,progressionVersion:2,economyVersion:1,liberated:{},autoSellRarities:[...AUTO_SELL_DEFAULT],trainingGold:0,storageMissed:0,stall:null,expeditionBaseXP:0,gold:0,crystals:0,routeVersion:1,farmBiome:null,expeditionMode:"progression",expeditionLevel:1,zone:0,unlocked:0,round:0,stage:0,clears:{},kills:{},claimed:{},heroes:makeHeroes(roster),bless:{might:0,life:0,wealth:0,wisdom:0},bag:[],running:true,speed:1,autoEquip:true,autoSell:true,autoSellCount:0,autoSellGold:0,totalKills:0,totalGold:0,totalXP:0,totalClears:0,lootCount:0,seconds:0,nextId:1,recovery:0,enemy:null,savedAt:Date.now(),log:[{text:'Your adventure begins in Mosslight Hollow.',type:'good'}]}; newExpedition(s);spawn(s);startTravel(s,null);s.autoRoute=true;s.trips=0;s.retreats=0;s.failed=false;DominionSim.init(s);return s}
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
function train(s,heroId,id='power'){const h=s.heroes.find(x=>x.id===heroId),t=TRAININGS.find(x=>x.id===id);if(!h||!t)return false;const cost=trainCost(h,id);if(!Number.isFinite(cost)||s.gold<cost)return false;const hp=stats(s,h).maxHP,mp=maxMP(h);h.trainingRanks||={};h.trainingRanks[id]=trainingRank(h,id)+1;s.gold-=cost;s.trainingGold=(s.trainingGold||0)+cost;h.hp=Math.min(stats(s,h).maxHP,h.hp+Math.max(0,stats(s,h).maxHP-hp));h.mp=Math.min(maxMP(h),h.mp+Math.max(0,maxMP(h)-mp));log(s,def(h).name+' trained '+t.name+' · −'+cost+' gold.','good');return true}
function stats(s,h){const d=def(h),bonus=gearTotals(h),growth=statGrowth(h.level),carry=masteryBonus(h);
 const arc=s.dominion?.arcana,rune=arc?.runes[s.heroes.indexOf(h)],study=arc?.studies||[0,0,0];
 return {maxHP:Math.round((d.hp+(h.level-1)*12+h.skills[1]*d.skills[1][3]+bonus.hp+trainingRank(h,'vitality')*trainingValue(h,'vitality'))*(1+s.bless.life*.08)*(1+.03*TradeSim.rank(s,3))*growth*(1+carry.hp/100)),atk:Math.round((d.atk+(h.level-1)*3+h.skills[0]*d.skills[0][3]+bonus.atk+trainingRank(h,'power')*trainingValue(h,'power'))*(1+s.bless.might*.05)*(1+.02*TradeSim.rank(s,2))*(s.phase==="fight"&&s.combat?.rallied?1.6:1)*growth*(1+carry.atk/100)),def:Math.round((d.def+Math.floor((h.level-1)*1.2)+h.skills[2]*d.skills[2][3]+bonus.def+trainingRank(h,'guard')*trainingValue(h,'guard'))*(1+.03*TradeSim.rank(s,1))*(s.phase==="fight"&&s.combat?.rallied?1.35:1)*growth*(1+carry.def/100)),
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
 const unit=s.combat.party.find(u=>u.id===id),old=activeAbilities(h),hp=h.hp/stats(s,h).maxHP,mp=h.mp/maxMP(h);
 const transfer=map=>Object.fromEntries(JOB_ABILITIES[j.id].map((a,i)=>[a.id,map[old[i].id]||0]));
 h.jobBook??={};
 h.jobBook[jobOf(h).id]=Object.fromEntries(JOB_FIELDS.map(k=>[k,h[k]]));
 unit.cooldowns=transfer(unit.cooldowns);
 h.classId=j.base;h.jobId=j.id;
 const record=h.jobBook[j.id]||{points:1,skills:[0,0,0],abilityRanks:abilityMap(h,0),abilityAuto:abilityMap(h,true),abilityUses:abilityMap(h,0),jobWins:0};
 for(const key of JOB_FIELDS)h[key]=record[key];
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
 e.role=ROLES[(s.zone+s.stage+i+s.floor*3)%8];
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
 const report={zone:s.zone,round:s.round,lost,hint,foes:foes.length,left:Math.ceil(100*s.enemy.hp/s.enemy.maxHP),...m,guardian:c.guardian};
 s.lastBattle=report;if(lost)s.lastDefeat=report;
}

function liberatedCount(s,w=0){return BIOMES.filter((_,i)=>biomeCompleted(s,i,w)).length}
function worldShardReward(w){return {gold:Math.round(25000*(w+1)*economyGrowth((w+1)*WORLD_LEVELS)),crystals:100+40*w}}
function restoreWorld(s,w){if(!worldCompleted(s,w)||s.restoredWorlds?.[w])return false;s.restoredWorlds||={};s.restoredWorlds[w]=true;
 const r=worldShardReward(w);s.gold+=r.gold;s.totalGold+=r.gold;s.crystals+=r.crystals;log(s,'✦ WORLD RESTORED! '+worldName(w)+' rejoins the Crystal. +'+r.gold+' gold · +'+r.crystals+' crystals · +10% permanent battle gold.','rare');return true}
function liberate(s,biome,w=0){const key=w*BIOMES.length+biome;if(!biomeCompleted(s,biome,w)||s.liberated?.[key])return false;s.liberated||={};s.liberated[key]=true;grantJob(s,biome);const r=liberationReward(biome,w);s.gold+=r.gold;s.totalGold+=r.gold;s.crystals+=r.crystals;log(s,'✦ '+biomeName(biome,w)+' LIBERATED in '+worldName(w)+' · +'+r.gold+' gold · +'+r.crystals+' crystals.','rare');restoreWorld(s,w);return true}
const goldBoost=s=>1+(s.guideGold||0)*.01+.04*TradeSim.rank(s,0)+s.bless.wealth*.12+Object.keys(s.liberated||{}).length*.03+worldsRestored(s)*.10;
const RETREAT_ROUNDS=130,RALLY_EXTENSION=40;
function retreatLimit(s){return RETREAT_ROUNDS+(s.combat.rallied?RALLY_EXTENSION:0)}
function retreat(s){if(s.phase!=='fight')return false;const wasRecovery=s.expeditionMode==='recovery';const candidate=firstUncleared(s);const target=s.stall?.zone??(s.expeditionMode==='progression'||candidate<0?s.zone:candidate);const failedLevel=s.expeditionLevel;s.stall={zone:target,attempts:(s.stall?.attempts||0)+1,recoveryLevel:Math.max(1,wasRecovery?failedLevel-3:Math.min(partyLevel(s),dungeonAt(s.zone).lvl)-2)};s.failed=true;s.retreats++;s.autoRoute=true;s.farmBiome=null;log(s,'Expedition stalled. Returning safely; recovery farming until you resume progression. Invest gold in training and improve gear.','bad');phase(s,'exit',exitTime(s));return true}
function resumeProgression(s){if(!s.stall)return false;s.stall=null;s.autoRoute=true;s.farmBiome=null;log(s,'Frontier progression resumes after the current expedition.','good');return true}

function farmBudget(level){return Math.round(xpNeedAt(level)/Math.min(4,1+Math.max(0,level-6)/6))}
function currentBudget(s){return s.expeditionBudgetOverride??(s.expeditionMode==='recovery'?Math.round(farmBudget(s.expeditionLevel)*.75):s.expeditionMode==='farm'?farmBudget(s.expeditionLevel):expeditionBudget(s.zone))}
const CASTLE_TIERS=[{name:'Weathered Keep',min:0},{name:'Restored Keep',min:1},{name:'Fortified Hold',min:6},{name:'Royal Bastion',min:16},{name:'Crystal Palace',min:31},{name:'Sunheart Citadel',min:51}];
function castleStage(s){const ranks=Object.values(s.bless).reduce((a,b)=>a+b,0);let index=0;for(let i=1;i<CASTLE_TIERS.length;i++)if(ranks>=CASTLE_TIERS[i].min)index=i;return {...CASTLE_TIERS[index],index,ranks,next:CASTLE_TIERS[index+1]||null}}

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
function phase(s,name,duration){s.phase=name;s.phaseLeft=duration;s.phaseTotal=duration}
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
function newExpedition(s){s.layout=generateLayout(s.zone,(Math.random()*4294967296)>>>0);s.floor=0;s.stage=0;s.roomsDone=0;s.floorsDone=0;s.layoutVersion=1;s.expeditionBaseXP=0;}
function floorPlan(s){return s.layout.floors[s.floor]}
function currentRoom(s){const f=floorPlan(s);return f.cells[f.order[s.stage]]}
function revealedRoomIds(s){const f=floorPlan(s);return f.order.slice(0,s.stage+1)}
function totalRooms(s){return s.layout.floors.reduce((n,f)=>n+f.cells.length,0)}
// Orthogonal connected tree: route through actual corridors, including backtracking.
function roomPath(f,from,to){if(from===to)return [from];const queue=[[from]],seen=new Set([from]);while(queue.length){const p=queue.shift(),id=p.at(-1);const adjacent=f.cells.filter(r=>r.parent===id||f.cells[id].parent===r.id);for(const r of adjacent){if(seen.has(r.id))continue;const next=[...p,r.id];if(r.id===to)return next;seen.add(r.id);queue.push(next)}}return [from]}
function moveTime(s){const f=floorPlan(s);return s.stage===0?3:Math.max(2,2*roomPath(f,f.order[s.stage-1],f.order[s.stage]).length-2)}
function exitTime(s){const f=floorPlan(s);return Math.max(3,2*roomPath(f,f.order[s.stage],0).length)}
function layoutValid(l){return l&&Number.isInteger(l.seed)&&Array.isArray(l.floors)&&l.floors.length>=1&&l.floors.length<=3&&l.floors.every((f,i)=>Array.isArray(f.cells)&&f.cells.length>=5&&f.cells.length<=8&&Array.isArray(f.order)&&f.order.length===f.cells.length&&new Set(f.order).size===f.cells.length&&f.order[0]===0&&new Set(f.cells.map(r=>r.x+','+r.y)).size===f.cells.length&&f.cells.every((r,j)=>r.id===j&&Number.isInteger(r.x)&&Number.isInteger(r.y)&&r.x>=0&&r.x<4&&r.y>=0&&r.y<3&&(j===0?r.parent===-1:Number.isInteger(r.parent)&&r.parent>=0&&r.parent<j&&Math.abs(f.cells[r.parent].x-r.x)+Math.abs(f.cells[r.parent].y-r.y)===1)&&['encounter','elite','cache','shrine','stairs','boss'].includes(r.kind))&&f.order.every(id=>Number.isInteger(id)&&id>=0&&id<f.cells.length)&&f.cells[f.order.at(-1)].kind===(i===l.floors.length-1?'boss':'stairs'))}
function migrate(s){DominionSim.init(s);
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
 if(!Number.isFinite(s.autoSellCount))s.autoSellCount=0;
 if(!Number.isFinite(s.autoSellGold))s.autoSellGold=0;
 // Only once for pre-0.7 saves. Equipped gear remains unless replaced by a stronger item.
 if(typeof s.autoSell!=='boolean'){s.autoSell=true;pruneAllGear(s);for(const h of s.heroes)if(autoEquipEnabled(s,h))applyStoredUpgrades(s,h);}
 return s}
function depart(s,rand=Math.random){
 const lv=partyLevel(s),fw=s.farmWorld??0,origin=s.zone;let chosen,biome=!s.autoRoute&&biomeCompleted(s,s.farmBiome,fw)?s.farmBiome:null,mode='progression';
 if(s.stall&&s.autoRoute){
  const sw=worldIndex(s.stall.zone),safe=[...worldDungeons(Math.max(0,sw-1)),...(sw?worldDungeons(sw):[])].filter(d=>s.clears[d.id]&&d.lvl<=s.stall.recoveryLevel+2&&d.id<s.stall.zone);
  const candidates=safe.slice(-6),pool=candidates.filter(d=>d.id!==s.zone);
  // If no dungeon was previously cleared, allow a non-conquering practice run through the first dungeon.
  chosen=(pool.length?pool:candidates).at(Math.floor(rand()*(pool.length||candidates.length||1)))?.id??0;mode='recovery';
 }else{
  if(biome===null){chosen=firstUncleared(s);if(chosen<0){chosen=s.unlocked+1;s.unlocked=chosen;}}
  if(biome!==null){const list=biomeZones(biome,fw),other=list.filter(z=>z!==s.zone),pool=other.length?other:list;chosen=pool[Math.min(pool.length-1,Math.floor(rand()*pool.length))];mode='farm';}
 }
 if(chosen===undefined||chosen<0)chosen=s.unlocked;
 delete s.expeditionBudgetOverride;s.zone=chosen;s.expeditionMode=mode;s.expeditionLevel=mode==='progression'?dungeonAt(chosen).lvl:mode==='farm'?Math.max(lv,dungeonAt(chosen).lvl):Math.max(1,Math.min(lv,s.stall?.recoveryLevel??lv,dungeonAt(chosen).lvl));
 s.failed=false;s.recovery=0;s.trips++;newExpedition(s);spawn(s);startTravel(s,origin);
 log(s,(worldIndex(origin)!==worldIndex(chosen)?'The party crosses into '+worldName(worldIndex(chosen))+'. ':'')+'The company sets out for '+dungeonAt(s.zone).name+'.','good')
}
function clearRoom(s,rand){const r=currentRoom(s);if(r.kind==='cache'){const coins=Math.round((12+ELevel(s)*7)*goldBoost(s)*economyGrowth(ELevel(s)));s.gold+=coins;s.totalGold+=coins;giveLoot(s,rand,false);log(s,'Treasure cache! +'+coins+' gold and an item.','rare')}else{for(const h of s.heroes){const m=stats(s,h).maxHP;h.hp=clamp(h.hp+Math.ceil(m*.6),0,m);restoreMP(h,Math.ceil(maxMP(h)*.35))}log(s,'Restored HP and MP at a sanctuary.','good')}s.roomsDone++;phase(s,'loot',2)}
function ELevel(s){return (s.expeditionLevel||dungeonAt(s.zone).lvl)+Math.min(3,s.floor+Math.floor(s.stage/3))}
function advancePhase(s,rand){switch(s.phase){
case 'travel':phase(s,'explore',moveTime(s));log(s,'The party enters '+dungeonAt(s.zone).name+'.','good');break;
case 'explore':{const r=currentRoom(s);if(r.kind==='cache'||r.kind==='shrine'){clearRoom(s,rand);break}phase(s,'fight',0);log(s,'Floor '+(s.floor+1)+' · Room '+(s.stage+1)+': '+(s.enemy.elite?'Elite ':'')+s.enemy.name+'.');break;}
case 'loot': if(s.stage===floorPlan(s).order.length-1){if(s.floor===s.layout.floors.length-1){phase(s,'exit',exitTime(s));log(s,'Dungeon cleared. Retracing the route to the entrance.','good')}else{phase(s,'descend',3);log(s,'Floor cleared. Taking the stairs down.','good')}}else{s.stage++;spawn(s);phase(s,'explore',moveTime(s));}break;
case 'descend':s.floor++;s.stage=0;spawn(s);phase(s,'explore',moveTime(s));log(s,'Discovered a deeper level. Floor '+(s.floor+1)+'.','good');break;
case 'exit':if(s.floor>0){s.floor--;s.stage=floorPlan(s).order.length-1;phase(s,'exit',exitTime(s));log(s,'Ascending to floor '+(s.floor+1)+'.')}else{phase(s,'rest',4);log(s,'The party makes camp outside '+dungeonAt(s.zone).name+'.','good')}break;
case 'return':phase(s,'rest',4);log(s,'The party makes camp.','good');break;
case 'rest':for(const h of s.heroes){h.hp=stats(s,h).maxHP;h.mp=maxMP(h)}depart(s,rand);break;
}}
function setAutoRoute(s,enabled){migrate(s);if(enabled){s.stall=null;s.autoRoute=true;s.farmBiome=null;log(s,'Automatic expeditions enabled for the next trip.','good');return true}return false}
function selectBiome(s,biome,w=0){migrate(s);if(!Number.isInteger(biome)||!Number.isSafeInteger(w)||w<0||w>frontierWorld(s)||!biomeCompleted(s,biome,w))return false;s.stall=null;s.autoRoute=false;s.farmBiome=biome;s.farmWorld=w;log(s,'Next expedition: level-scaled farming in '+worldName(w)+' · '+BIOMES[biome]+'.','good');return true}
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
 s.combat={party,enemies,events:[],rallied:false};prepareBattle(s);syncEnemy(s);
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
function spawn(s){const d=dungeonAt(s.zone),r=currentRoom(s),boss=r.kind==='boss',elite=r.kind==='elite'||r.kind==='stairs',level=ELevel(s),name=boss?d.boss:d.enemies[r.enemy%3],threat=danger(s);const maxHP=Math.round((85+level*36+level*level*3)*healthPacing(level)*(boss?2.6+.7*(1-Math.exp(-(level-1)/10)):elite?1.55:1)*threat.hp*magnitude(level));s.enemy={name,level,boss,elite,maxHP,hp:maxHP,atk:Math.max(2,Math.round((7+level*4.2)*(boss?1.48:elite?1.20:1.10)*(.58+.42*(1-Math.exp(-(level-1)/12)))*threat.atk*statGrowth(level))),def:Math.round((1+level*1.4)*threat.def*statGrowth(level))};s.round=0;makeCombat(s);}
function autoEquipEnabled(s,h){return typeof h.autoEquip==='boolean'?h.autoEquip:!!s.autoEquip}
function setHeroAutoEquip(s,id,mode){const h=s.heroes.find(x=>x.id===id);if(!h||!(mode===null||typeof mode==='boolean'))return false;const was=autoEquipEnabled(s,h);if(mode===null)delete h.autoEquip;else h.autoEquip=mode;if(!was&&autoEquipEnabled(s,h))applyStoredUpgrades(s,h);return true}
function gearScore(g){if(!g)return 0;const flat=(g.atk||0)*4+(g.def||0)*3+(g.hp||0),extra=(g.mp||0)*1.8+(g.crit||0)*3+(g.critPower||0)*.8+(g.heal||0)*.7+(g.pierce||0)*2+(g.resist||0)*4+(g.regen||0)*8;return g.slot==='weapon'?(g.atk||0)+((g.def||0)*3+(g.hp||0)+extra)/4:flat+extra}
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
 for(const slot of EQUIPMENT_SLOTS){let best=null,score=gearScore(h.gear[slot.id]);for(const g of s.bag){if(g.hero!==h.id||g.slot!==slot.id||g.kept||!mayReplace(h,g))continue;const n=gearScore(g);if(n>score){best=g;score=n}}
  if(best){s.bag.splice(s.bag.indexOf(best),1);swapGear(s,h,best);log(s,def(h).name+' equipped '+best.name+'!',best.rarity==='rare'?'rare':'good')}
 }
}
function setPartyAutoEquip(s,enabled){const before=s.autoEquip;s.autoEquip=!!enabled;if(!before&&s.autoEquip)for(const h of s.heroes)if(typeof h.autoEquip!=='boolean')applyStoredUpgrades(s,h)}
function setAutoSell(s,enabled){s.autoSell=!!enabled;if(s.autoSell)pruneAllGear(s)}
function receiveGear(s,g){
 const h=s.heroes.find(x=>x.id===g.hero);if(!h||!EQUIPMENT_SLOTS.some(slot=>slot.id===g.slot))return false;
 s.lootCount++;
 if(t0Count(g)){
  s.t0Found=(s.t0Found||0)+1
  s.lastT0={id:g.id,name:g.name,count:t0Count(g)}
  log(s,'✦ '+g.name+' · '+t0Count(g)+' T0 · Safeguarded','rare')
  return addBag(s,g)
 }
 if(mayReplace(h,g)&&autoEquipEnabled(s,h)&&gearScore(g)>gearScore(h.gear[g.slot])&&(!h.gear[g.slot]||s.bag.length<BAG_CAPACITY||h.gear[g.slot].setId===g.setId&&autoSellEnabled(s)&&autoSellRarity(s,h.gear[g.slot].rarity))){swapGear(s,h,g);log(s,def(h).name+' equipped '+g.name+'!',g.rarity==='rare'?'rare':'good')}
 else if(addBag(s,g))log(s,'Found '+g.name+'.',g.rarity==='legendary'?'rare':'');
 return true;
}
function gainXP(s,amt){for(const h of s.heroes){h.xp+=amt;while(h.xp>=xpNeed(h)){h.xp-=xpNeed(h);h.level++;h.points++;h.hp=stats(s,h).maxHP;log(s,def(h).name+' reached level '+h.level+'!','good')}}

}
// Normalize XP by expedition, not room count or pack size. Kills provide
// roughly 60%, and the final boss awards the remainder exactly once.
function grantExpeditionXP(s,base){const remaining=Math.max(0,currentBudget(s)-s.expeditionBaseXP);base=Math.max(0,Math.min(remaining,Math.round(base)));s.expeditionBaseXP+=base;const xp=Math.round(base*(1+s.bless.wisdom*.10));s.totalXP+=xp;gainXP(s,xp);return xp}
function killXP(s,e){const rooms=s.layout.floors.flatMap(f=>f.cells).filter(r=>r.kind!=='cache'&&r.kind!=='shrine');const weights=rooms.reduce((n,r)=>n+(r.kind==='boss'?2:r.kind==='elite'||r.kind==='stairs'?1.5:1),0);const w=s.enemy.boss?2:s.enemy.elite?1.5:1;return grantExpeditionXP(s,Math.floor(currentBudget(s)*.6*w*e.weight/Math.max(1,weights)))}
function rewardEnemy(s,e,rand){
 if(e.rewarded)return;e.rewarded=true;
 const gold=Math.max(1,Math.round((e.level*5+8)*(s.enemy.boss?3:s.enemy.elite?1.6:1)*e.weight*rewardPacing(e.level)*goldBoost(s)*economyGrowth(e.level))),xp=killXP(s,e);
 s.gold+=gold;s.totalGold+=gold;s.totalKills++;s.kills[e.name]=(s.kills[e.name]||0)+1;log(s,'Defeated '+e.name+' · +'+gold+' gold, +'+xp+' XP',e.boss?'rare':'good');
 const entry=species.get(e.name);if(entry)creditGuide(s,entry);
 if(e.boss||rand()<(s.enemy.elite?.82:.45)*e.weight)giveLoot(s,rand,e.boss,e.level);
}
function victory(s,rand){let e=s.enemy;for(const h of s.heroes)jobVictory(s,h);
 for(const h of s.heroes){const max=stats(s,h).maxHP;h.hp=clamp(h.hp+Math.ceil(max*(e.boss?.5:.30)),0,max)}
 s.roomsDone++;if(s.stage===floorPlan(s).order.length-1)s.floorsDone=Math.max(s.floorsDone,s.floor+1);
 if(e.boss){awardSet(s,e.level);const xp=grantExpeditionXP(s,currentBudget(s)-s.expeditionBaseXP);log(s,'Expedition complete · +'+xp+' clear XP','good');s.totalClears++;if(s.expeditionMode==='recovery'&&!s.clears[s.zone]){phase(s,'loot',3);return}s.clears[s.zone]=(s.clears[s.zone]||0)+1;if(s.clears[s.zone]===1){const reward=5+Math.floor(dungeonAt(s.zone).terrain/2);s.crystals+=reward;log(s,'First clear! +'+reward+' crystals.','rare');const w=worldIndex(s.zone);liberate(s,dungeonAt(s.zone).terrain,w);if(s.zone===s.unlocked&&(s.zone%WORLD_SIZE!==WORLD_SIZE-1||worldCompleted(s,w))){s.unlocked++;log(s,worldIndex(s.unlocked)>w?'A passage opens to '+worldName(w+1)+' · World '+(w+2)+'!':'Unlocked '+dungeonAt(s.unlocked).name+'!','rare')}if(worldCompleted(s,w)&&s.unlocked<worldFirst(w+1)){s.unlocked=worldFirst(w+1);log(s,'A passage opens to '+worldName(w+1)+'!','rare')}}}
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
function tick(s,rand=Math.random){migrate(s);s.seconds++;DominionSim.tick(s);if(s.phase!=='fight'){if(s.seconds%3===0)for(const h of s.heroes)restoreMP(h,1);s.phaseLeft--;if(s.phaseLeft<=0)advancePhase(s,rand);return {damage:0}}
 const c=s.combat,p=c.party,es=c.enemies,events=c.events=[];c.casts=[];s.round++;if(s.round%3===0)for(const h of s.heroes)restoreMP(h,1);let total=0,used=[];
 for(const a of [...p,...es]){a.px=a.x;a.py=a.y;a.cd=Math.max(0,a.cd-1);for(const status of ['guard','ward','taunt','chill','mark','root','blind','silence','expose','inspired'])if(a[status]>0)a[status]--;a.action='Waiting'}
 for(const a of p){for(const id of Object.keys(a.cooldowns))a.cooldowns[id]=Math.max(0,a.cooldowns[id]-1);
  if(a.stun>0){a.stun--;const h=s.heroes.find(h=>h.id===a.id);if(a.stun===0){const recovered=Math.min(stats(s,h).maxHP,Math.max(h.hp,Math.ceil(stats(s,h).maxHP*.20))),amount=recovered-h.hp;h.hp=recovered;if(amount>0)events.push({type:'heal',from:a.id,to:a.id,amount,skill:'Recovery'});log(s,def(h).name+' recovered from stun.','good')}}
 }
 const liveEnemies=()=>es.filter(e=>e.hp>0),liveHeroes=()=>s.heroes.filter(h=>h.hp>0&&!p.find(a=>a.id===h.id).stun);
 const unit=h=>p.find(a=>a.id===h.id),hpRatio=h=>h.hp/stats(s,h).maxHP;
 const act=(a,type,target,amount,skill)=>{a.action=skill||({attack:'Attacking',hurt:'Attacking',heal:'Healing',buff:'Protecting'}[type]||type);events.push({type,from:a.id,to:target.id,amount,skill})};
 const ready=(a,h,id)=>abilityEnabled(h,id)&&a.cooldowns[id]===0&&h.mp>=mpCost(h,id);
 function cast(a,h,id,apply){const ability=activeAbilities(h).find(q=>q.id===id);h.mp-=mpCost(h,id);a.cooldowns[id]=abilityRoundCooldown(h,id);if(id===SIGNATURE[def(h).id])a.cd=a.cooldowns[id];h.abilityUses[id]++;used.push(ability.name);log(s,def(h).name+' uses '+ability.name+'.','good');const start=events.length;apply(ability.name);
  if(h.artPaths?.[id]){
   const index=activeAbilities(h).findIndex(b=>b.id===id);
   Paths.apply(Paths.paths[jobOf(h).id][index],h.artPaths[id],{a,h,unit,hit,heal,ward,status,dot,restoreMP,stats,s,liveEnemies,dist,id,setCount});
  }
  c.casts.push({id,from:a.id,start,end:events.length,targets:[...new Set(events.slice(start).map(ev=>ev.to))]});
  a.action=ability.name;}
 function hit(a,h,e,mult,skill,options={}){
  if(e.hp<=0)return 0;
  const st=stats(s,h),j=jobOf(h).id,penetration=Math.min(1,st.pierce/100+(e.expose?(setCount(h,7)>=4?.55:.20):0)+(options.pierce||0)),damage=Math.max(1,Math.round((st.atk*(.85+rand()*.3)-e.def*.55*(1-penetration))*mult*(rand()<st.crit/100?1+st.critPower/100:1)*(e.mark>0?1.2:1)));
  const shield=liveEnemies().some(x=>x!==e&&x.role==='Guardian'&&!x.silence&&dist(x,e)<30),barrier=e.boss&&c.guardian===1&&liveEnemies().length>1;
  const boost=j==='moon'&&e.mark?1.30:j==='ash'&&skill?1.16:j==='shade'&&e.hp<e.maxHP*.5?1.35:j==='ice'&&e.chill?1.32:1;
  const base=Math.round(damage*boost*(a.inspired?1.2:1)*(gearTotals(h).hasSet?setHit(h,a,e,skill):1)),dealt=Math.min(e.hp,Math.max(1,Math.round(base*(barrier?.48:shield?.78:1))));
  if(barrier||shield)c.metrics.blocked+=Math.max(0,Math.min(e.hp,base)-dealt);
  const drain=setCount(h,2);
  const leech=(j==='grave'?.08+(options.leech||0):0)+(drain>=2?.05:0)+(drain>=4&&h.hp<st.maxHP/2?.10:0);
  if(leech)h.hp=Math.min(st.maxHP,h.hp+Math.round(dealt*leech));
  if((e.mark&&setCount(h,1)>=4)||(a.inspired&&setCount(h,4)>=4))restoreMP(h,2);
  if(!skill&&j==='marsh')e.chill=Math.max(e.chill,3);
  if(!skill&&j==='spore')e.mark=Math.max(e.mark,3);
  e.hp-=dealt;total+=dealt;act(a,'attack',e,dealt,skill);if(e.hp<=0)rewardEnemy(s,e,rand);return dealt
 }
 function heal(a,h,target,mult,flat,skill){
  const amount=Math.min(Math.max(0,stats(s,target).maxHP-target.hp),Math.round((stats(s,h).atk*mult+flat)*(1+stats(s,h).heal/100)*(setCount(h,0)>=2?1.2:1)*(a.inspired?1.2:1)));
  if(amount>0){target.hp+=amount;c.metrics.healed+=amount;if(h.jobId==='tide')unit(target).ward=Math.max(2,unit(target).ward);act(a,'heal',unit(target),amount,skill)}
 }
 function hurtHero(e,h,harm,skill){const a=unit(h);if(a.stun||h.hp<=0)return;const reduction=a.guard&&jobOf(h).id==='sand'?.25:0,dealt=Math.min(h.hp,Math.max(1,Math.round(harm*(1-reduction)*(a.guard&&setCount(h,11)>=2?.8:1)*(a.ward&&setCount(h,9)>=2?.85:1))));c.metrics.taken+=dealt;h.hp-=dealt;act(e,'hurt',a,dealt,skill);if(h.hp===0){c.metrics.stuns++;a.stun=4;a.action='Stunned · 4s';log(s,def(h).name+' is stunned for 4 seconds.','bad')}}
 function ward(a,target,duration,skill){target.ward=Math.max(target.ward||0,duration+(setCount(s.heroes.find(x=>x.id===a.id),9)>=4?2:0));act(a,'buff',target,0,skill)}
 function status(e,key,duration){if(e.hp>0)e[key]=Math.max(e[key]||0,duration)}
 function dot(a,h,e,key,mult,duration,name){
  if(e.hp<=0)return;
  if(key==='burn'&&setCount(h,3)>=2){mult*=1.3;if(setCount(h,3)>=4)duration+=2}
  if(key==='poison'&&setCount(h,10)>=2){mult*=1.35;if(setCount(h,10)>=4)status(e,'mark',3)}
  if(key==='decay'&&setCount(h,12)>=4)status(e,'silence',3);
  const amount=Math.max(1,Math.round(stats(s,h).atk*mult*(a.inspired?1.2:1)*(h.jobId==='ash'&&key==='burn'?1.16:1)));
  if(!e[key]||amount>=e[key+'Damage']){e[key+'Damage']=amount;e[key+'By']=a.id;e[key+'Name']=name}
  e[key]=Math.max(e[key]||0,duration)
 }
 // Non-stacking damage over time and healing over time are saved with units.
 // Apply them before actions; reward each enemy using the usual one-time path.
 for(const e of es)for(const key of ['burn','poison','decay'])if(e.hp>0&&e[key]>0){
  const amount=Math.min(e.hp,Math.max(1,e[key+'Damage']||1));e[key]--;e.hp-=amount;total+=amount;
  events.push({type:'attack',from:e[key+'By'],to:e.id,amount,skill:key==='burn'?'Burning':key==='decay'?'Decay':'Poison'});
  if(e.hp<=0)rewardEnemy(s,e,rand);
 }
 for(const x of s.heroes){const u=unit(x);if(u.regenRounds>0){
  u.regenRounds--;const amount=Math.min(Math.max(0,stats(s,x).maxHP-x.hp),Math.ceil(stats(s,x).maxHP*(u.regenPct||0)/100));if(amount>0){x.hp+=amount;c.metrics.healed+=amount;events.push({type:'heal',from:u.regenBy||x.id,to:x.id,amount,skill:'Regrowth'})}
 }}
 for(const a of p){
  const h=s.heroes.find(h=>h.id===a.id);if(a.stun>0||h.hp<=0){a.action='Stunned · '+a.stun+'s';continue}
  const classId=def(h).id,j=jobOf(h).id,ai=AI[classId];
  if(s.round%5===0&&h.instincts?.[j])Paths.pulse(j,h.instincts[j],{a,h,s,unit,liveEnemies,hit,ward,heal,stats,status,dot,restoreMP,maxMP,dist,setCount});
  const alive=liveEnemies();if(!alive.length)break;
  const has=id=>ready(a,h,id),use=(id,f)=>cast(a,h,id,f),living=liveHeroes(),r=id=>branchRank(h,id),step=id=>Math.floor(r(id)/3);
  if(j==='star'&&s.round%5===0)s.heroes.forEach(x=>restoreMP(x,3));
  if(j==='prism'&&s.round%6===0)for(const x of living)ward(a,unit(x),2,'Prism');
  if(j==='grove'&&s.round%6===0){const x=s.heroes.slice().sort((u,v)=>hpRatio(u)-hpRatio(v))[0];heal(a,h,x,0,Math.ceil(stats(s,x).maxHP*.05),'Regrowth')}
  const choose=pool=>pool.length?(priority(a,h,pool)||pool.slice().sort((x,y)=>classId==='ranger'?x.hp/x.maxHP-y.hp/y.maxHP||dist(a,x)-dist(a,y):classId==='mage'?pool.filter(z=>dist(y,z)<28).length-pool.filter(z=>dist(x,z)<28).length||dist(a,x)-dist(a,y):dist(a,x)-dist(a,y))[0]):null;
  const target=choose(alive);
  if(JobKits.JOB_KITS[j]){
   const attempt=(id,selected,range,fn,ally=false)=>{
    if(!has(id)||!selected)return false;
    if(!approach(a,ally?unit(selected):selected,range,ai.move)){a.action=ally?'Moving to aid':'Advancing';return true}
    use(id,name=>fn(selected,name));return true
   };
   const done=JobKits.perform(j,{
    a,h,alive,living,heroes:s.heroes,range:ai.range,dist,ratio:hpRatio,unit,rank:r,choose,mpRatio:x=>x.mp/maxMP(x),maxHP:x=>stats(s,x).maxHP,
    weak:pool=>pool.slice().sort((x,y)=>hpRatio(x)-hpRatio(y))[0],
    durable:e=>e.boss||e.elite||e.hp>=stats(s,h).atk*3||['Shaman','Guardian','Hexer','Nullifier'].includes(e.role),
    cluster:(pool,radius,count)=>choose(pool.filter(e=>pool.filter(x=>dist(e,x)<=radius).length>=count)),
    near:radius=>alive.filter(e=>dist(a,e)<=radius),
    hit:(e,mult,name,opts)=>hit(a,h,e,mult,name,opts),heal:(x,mult,flat,name)=>heal(a,h,x,mult,flat,name),
    ward:(x,duration,name)=>ward(a,unit(x),duration,name),guard:(duration,name)=>{a.guard=Math.max(a.guard,duration);act(a,'buff',a,0,name)},
    status:(e,key,d)=>status(e,key,d+((key==='blind'&&setCount(h,5)>=4||key==='root'&&setCount(h,6)>=4)?2:0)),dot:(e,key,mult,duration,name)=>dot(a,h,e,key,mult,duration,name),
    regrow:(x,pct,duration,name)=>{const u=unit(x);if(!u.regenRounds||pct>=u.regenPct){u.regenPct=pct;u.regenBy=a.id}u.regenRounds=Math.max(u.regenRounds||0,duration+(setCount(h,0)>=4?2:0));act(a,'buff',u,0,name)},
    inspire:(x,duration,name)=>{const u=unit(x);u.inspired=Math.max(u.inspired||0,duration);act(a,'buff',u,0,name)},
    mana:(x,n,name)=>{const before=x.mp;restoreMP(x,n);if(x.mp>before)act(a,'buff',unit(x),0,name)},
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
    if(has('radiant_ward')&&wardTarget&&(!abilityEnabled(h,'dawnlight')||h.mp>=mpCost(h,'radiant_ward')+mpCost(h,'dawnlight'))){if(approach(a,unit(wardTarget),35,ai.move))use('radiant_ward',name=>ward(a,unit(wardTarget),3+step('radiant_ward'),name));else a.action='Moving to protect';continue}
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
  hit(a,h,target,1,'');restoreMP(h,2+stats(s,h).regen+(j==='void'?3:0));
 }
 syncEnemy(s);
 if(!liveEnemies().length){recordFight(s,false);victory(s,rand);return {damage:total,defeated:true,used,events}}
 const protection=a=>Math.min(a.guard>0?.65:1,a.ward>0?.7:1);
 for(const e of liveEnemies()){
  const live=liveHeroes();if(!live.length)break;
  const tank=live.find(h=>h.id===e.tauntedBy&&def(h).id==='sword')||live.find(h=>def(h).id==='sword'),target=e.taunt&&tank?tank:e.role==='Assassin'?live.slice().sort((x,y)=>unit(x).x-unit(y).x)[0]:live.slice().sort((x,y)=>dist(e,unit(x))-dist(e,unit(y)))[0],a=unit(target);
  const mend=(x,p,name)=>{const n=Math.min(x.maxHP-x.hp,Math.ceil(x.maxHP*p));if(n>0){x.hp+=n;c.metrics.mended+=n;act(e,'heal',x,n,name)}};
  if(e.boss&&c.guardian===0&&s.round%6===0&&liveEnemies().length>1)mend(e,.04,'Root renewal');
  if(e.boss&&c.guardian===2&&s.round%8===0){for(const x of live){const n=Math.min(5,x.mp);x.mp-=n;c.metrics.drained+=n}act(e,'hurt',a,0,'Grave toll')}
  if(e.role==='Shaman'&&!e.silence&&s.round%5===0){const x=liveEnemies().sort((u,v)=>u.hp/u.maxHP-v.hp/v.maxHP)[0];if(x.hp<x.maxHP){mend(x,.04,'Mend');continue}}
  if(e.root&&dist(e,a)>e.range){e.action='Rooted';continue}
  if(!approach(e,a,e.range,(e.boss?11:13)*(e.chill>0?.6:1))){e.action='Approaching';continue}
  if(e.cd>0){e.action=e.cd===1?'Preparing strike':'Recovering';continue}
  e.cd=e.boss?3:2;e.attackCount++;
  if(e.role==='Nullifier'&&!e.silence){a.guard=0;a.ward=0}
  if(e.role==='Hexer'&&!e.silence){const n=Math.min(target.mp,4);target.mp-=n;c.metrics.drained+=n}
  const fury=e.role==='Berserker'&&e.hp<e.maxHP*.5?1.45:e.role==='Devourer'?1+.12*(es.length-liveEnemies().length):1;
  const raw=Math.max(1,e.atk*fury*(.8+rand()*.4)*(e.chill>0?.75:1)*(e.blind?.75:1)-stats(s,target).def*.65),harm=Math.max(1,Math.round(raw*protection(a)*(1-stats(s,target).resist/100)));hurtHero(e,target,harm,'');
  if(e.boss&&e.attackCount%2===0){
   const x=species.get(e.name),mode=x?.boss?pattern(x):0
   const others=live.filter(h=>h!==target)
   const far=mode===2&&others.sort((u,v)=>dist(e,unit(v))-dist(e,unit(u)))[0]
   for(const h of others){
    const b=unit(h),hit=mode===0?dist(e,b)<38:mode===1?true:mode===2?h===far:dist(a,b)<24
    if(hit)hurtHero(e,h,Math.max(1,Math.round(raw*[.35,.18,.45,.32][mode]*protection(b)*(1-stats(s,h).resist/100))),bossPatterns[mode].name)
   }
  }
 }
 syncEnemy(s);if(s.round>=retreatLimit(s)){recordFight(s,true);retreat(s);return {damage:total,used,events,retreated:true}}
 spreadUnits(liveEnemies(),10);spreadUnits(p.filter(a=>!a.stun&&s.heroes.find(h=>h.id===a.id).hp>0),8);

 return {damage:total,used,events};
}
function rallyParty(s){migrate(s);if(s.phase!=='fight'||s.round<60||s.combat.rallied)return false;s.combat.rallied=true;
 log(s,'Crystal Rally! +60% ATK and +35% DEF for this battle.','rare');return true}
function buySkill(s,id,k){const h=s.heroes.find(x=>x.id===id);if(!h||!canBuyPassive(h,k))return false;h.points--;h.skills[k]++;h.hp=Math.min(stats(s,h).maxHP,h.hp+(k===1?def(h).skills[1][3]:0));return true}
function blessingCost(s,id){const b=BLESSINGS.find(x=>x.id===id);return b?b.cost+Math.floor(s.bless[id]*1.8)+Math.max(0,s.bless[id]-19)**2:Infinity}
function buyBless(s,id){const b=BLESSINGS.find(x=>x.id===id),cost=blessingCost(s,id);if(!b||s.bless[id]>=b.max||s.crystals<cost)return false;s.crystals-=cost;s.bless[id]++;log(s,'Castle facility upgraded: '+b.name+'.','rare');return true}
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
function simulate(s,seconds,rand=Math.random){migrate(s);const before={kills:s.totalKills,gold:s.totalGold,xp:s.totalXP,loot:s.lootCount,clears:s.totalClears,crystals:s.crystals,sold:s.autoSellCount||0,saleGold:s.autoSellGold||0};const n=Math.max(0,Math.min(28800,Math.floor(seconds)));for(let i=0;i<n;i++)tick(s,rand);return {seconds:n,kills:s.totalKills-before.kills,gold:s.totalGold-before.gold,xp:s.totalXP-before.xp,loot:s.lootCount-before.loot,clears:s.totalClears-before.clears,crystals:s.crystals-before.crystals,sold:(s.autoSellCount||0)-before.sold,saleGold:(s.autoSellGold||0)-before.saleGold}}
function valid(s){return !!(s&&Smith.valid(s.forge)&&Array.isArray(s.heroes)&&s.heroes.every(h=>h&&validPaths(h))&&DominionSim.valid(s.dominion)&&s.version===1&&Number.isInteger(s.zone)&&s.zone>=0&&s.zone<(s.cosmosVersion===1?Number.MAX_SAFE_INTEGER:s.worldVersion===3?DUNGEONS.length:s.worldVersion===2?V11_DUNGEONS.length:V09_DUNGEONS.length)&&Number.isInteger(s.unlocked)&&s.unlocked>=s.zone&&s.unlocked<(s.cosmosVersion===1?Number.MAX_SAFE_INTEGER:s.worldVersion===3?DUNGEONS.length:s.worldVersion===2?V11_DUNGEONS.length:V09_DUNGEONS.length)&&s.heroes?.length===4&&s.heroes.every((h,i)=>h.id===HEROES[i].id&&(!h.classId||HEROES.some(c=>c.id===h.classId))&&(!h.name||(typeof h.name==='string'&&h.name.trim().length<=24&&!/[<>&\x00-\x1f]/.test(h.name)))&&Number.isFinite(h.hp)&&Number.isFinite(h.level)&&Array.isArray(h.skills)&&h.gear)&&s.enemy&&Number.isFinite(s.enemy.hp)&&Number.isFinite(s.gold)&&(Number.isFinite(s.crystals)||Number.isFinite(s.ember))&&s.bless&&Array.isArray(s.bag)&&(!s.vault||Array.isArray(s.vault)&&s.vault.every(g=>g&&SETS[g.setId]))&&s.clears&&s.kills&&s.claimed&&Array.isArray(s.log)&&[1,2,4].includes(s.speed)&&Number.isFinite(s.savedAt)&&(!s.layout||(layoutValid(s.layout)&&Number.isInteger(s.floor)&&s.floor>=0&&s.floor<s.layout.floors.length&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<s.layout.floors[s.floor].order.length&&Number.isFinite(s.roomsDone)&&Number.isFinite(s.floorsDone))))}
const API={bossPatterns,pattern,fieldGuide,huntTrack,discoveryValue,discoverySteps,rankCost,jobProgress,knightUnlocked,MAX_JOB_WINS,MAX_JOB_RANK,mastered,masteryBonus,reward,instinct,raiseInstinct,pathNodes,investPath,inventory,full,t0Count,fieldGear,exchange,SETS,setCount,setHit,awardSet,biomeName,branchRank,talentRefund,jobRank,requiredRank,mpCost,knownArts,JOBS,jobOf,jobOpen,changeJob,TARGETS,FORMATIONS,ROLES,ROLE_INFO,priority,regionPoints,mapLocation,planJourney,travelPosition,revealedRoomIds,WORLD_SIZE,WORLD_LEVELS,worldName,worldIndex,worldDungeons,worldClearCount,worldCompleted,worldsRestored,worldShardReward,restoreWorld,frontierWorld,dungeonAt,trainingCap,statGrowth,SHARDS,RARITIES,AFFIXES,TRAININGS,trainingRank,trainingValue,autoSellRarity,setAutoSellRarity,setGearKept,lootRarity,liberationReward,liberatedCount,liberate,retreatLimit,retreat,resumeProgression,danger,LEGACY_ZONE_MAP,V11_ZONE_MAP,V11_DUNGEONS,BIOME_COUNTS,SECTOR_NAMES,MP_COST,maxMP,restoreMP,expeditionBudget,partyLevel,biomeZones,biomeCompleted,farmBudget,currentBudget,CASTLE_TIERS,castleStage,rallyParty,selectBiome,abilityUnlocked,abilityRoundCooldown,skillBranches,abilityCost,canBuyAbility,buyAbility,canBuyPassive,healthPacing,rewardPacing,AI,HEROES,ABILITIES,activeAbilities,abilityEnabled,setAbilityAuto,abilityCooldown,validRoster,EQUIPMENT_SLOTS,BAG_CAPACITY,generateGear,chooseGearSlot,autoEquipEnabled,setHeroAutoEquip,setPartyAutoEquip,autoSellEnabled,setAutoSell,receiveGear,unequip,gearComparison,DUNGEONS,BLESSINGS,SAVE_KEY,WORLD_POINTS,TOWN,PHASES,WORLD_REGIONS,BIOMES,generateLayout,layoutValid,roomPath,floorPlan,currentRoom,totalRooms,migrate,setAutoRoute,initial,def,stats,xpNeed,tick,buySkill,buyBless,blessingCost,equip,sell,train,trainCost,simulate,valid,gearScore,value,log};
if(typeof module!=='undefined')module.exports=API;else root.EmberEngine=API;
})(globalThis);
