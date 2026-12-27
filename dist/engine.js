(function(root){
'use strict';
const HEROES=[
 {id:'sword',name:'Kael',job:'Vanguard',hp:110,atk:15,def:7,color:'#d9a366',ability:'Guard Break',skills:[['Might','+3 attack per rank','atk',3],['Iron Resolve','+12 maximum HP','hp',12],['Bulwark','+2 defense','def',2]]},
 {id:'mage',name:'Lyra',job:'Arcanist',hp:70,atk:22,def:2,color:'#b99cea',ability:'Starfire',skills:[['Astral Force','+4 attack per rank','atk',4],['Ward','+10 maximum HP','hp',10],['Arcane Aegis','+2 defense','def',2]]},
 {id:'ranger',name:'Finn',job:'Wayfarer',hp:86,atk:19,def:3,color:'#86c9a5',ability:'Twin Shot',skills:[['Precision','+3 attack per rank','atk',3],['Survival','+10 maximum HP','hp',10],['Leather Guard','+2 defense','def',2]]},
 {id:'healer',name:'Mira',job:'Luminary',hp:80,atk:9,def:4,color:'#f1dc9e',ability:'Dawnlight',skills:[['Radiance','+3 attack & healing power','atk',3],['Vitality','+12 maximum HP','hp',12],['Sanctuary','+2 defense','def',2]]}
];
const DUNGEONS=[
 {name:'Mosslight Hollow',land:'The Mosswood',region:'CHAPTER I · THE EDGE OF DAWN',lvl:1,terrain:0,desc:'A forest shrine overgrown by living thorns.',story:'A light beneath the roots',text:'The Sunheart has fractured, and the wilds are stirring. Four strangers follow its fading sparks into the Mosswood.',enemies:['Brambleling','Moss Sprite','Thornback'],boss:'Rootwarden'},
 {name:'Moonwell Ruins',land:'The Mosswood',region:'CHAPTER I · THE EDGE OF DAWN',lvl:4,terrain:1,desc:'Moonlit stone halls hide a forgotten guardian.',story:'The buried covenant',text:'Ancient writing in the Moonwell reveals that the Sunheart was broken from within. A fragment trembles beneath the altar.',enemies:['Moon Wisp','Rune Sentinel','Hollow Knight'],boss:'Silver Eidolon'},
 {name:'Twilight Catacombs',land:'The Ashen March',region:'CHAPTER II · ASHES OF MEMORY',lvl:7,terrain:2,desc:'The departed rise as the last lamps dim.',story:'The names of the lost',text:'The party descends into silent tombs, where the dead whisper fragments of a forgotten promise.',enemies:['Grave Moth','Bone Pilgrim','Ash Revenant'],boss:'Mournshade'},
 {name:'Cinderpeak Pass',land:'The Ashen March',region:'CHAPTER II · ASHES OF MEMORY',lvl:10,terrain:3,desc:'Molten valleys and fierce mountain spirits.',story:'A spark in the storm',text:'The road climbs through burning stone. Kael recognizes a crest carved into the ancient gate.',enemies:['Cinder Imp','Ember Drake','Basalt Golem'],boss:'Furnace Tyrant'},
 {name:'Astral Observatory',land:'The Veil Beyond',region:'CHAPTER III · THE VEIL BEYOND',lvl:14,terrain:4,desc:'An abandoned observatory adrift between worlds.',story:'The stars remember',text:'Lyra sees impossible constellations reflecting in shattered lenses. The answers lie beyond the last veil.',enemies:['Star Mote','Astral Sentry','Void Manta'],boss:'The Glass Oracle'},
 {name:'The Sunless Throne',land:'The Veil Beyond',region:'CHAPTER III · THE VEIL BEYOND',lvl:18,terrain:5,desc:'Face the darkness at the heart of the fracture.',story:'A dawn worth saving',text:'Beyond the throne waits the shadow of a broken promise. Reclaim the final ember and return the light.',enemies:['Veil Stalker','Dusk Herald','Crown Phantom'],boss:'The Hollow Sovereign'}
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
 ['Prismfall Labyrinth','Prismwild','The Far Reaches',60,11,'A crystal maze refracting every spark of the Sunheart.','Prism Sprite','Shard Warden','Facet Drake','The Prismatic Chimera'],
 ['Evershade Archive','Prismwild','The Far Reaches',66,12,'A forgotten archive at the edge of the world, where shadow and starlight meet.','Ink Phantom','Archive Sentry','Void Reader','The Eternal Curator']
];
for(const [name,land,territory,lvl,terrain,desc,...foes] of extraDungeons){DUNGEONS.push({name,land,region:territory==='The Reed Sea'?'CHAPTER IV · THE LOST HORIZON':'CHAPTER V · BEYOND THE VEIL',lvl,terrain,desc,story:name,text:desc+' Follow the scattered embers to discover what lies beyond the fracture.',enemies:foes.slice(0,3),boss:foes[3]})}
const BIOMES=['Enchanted woodland','Moonlit ruins','Underground catacombs','Volcanic highlands','Astral expanse','Shadow citadel','Flooded wetlands','Sunscar dunes','Glacial depths','Coral coast','Fungal caverns','Crystal labyrinth','Void archive'];
const WORLD_REGIONS=['The First Kingdom','The Reed Sea','The Far Reaches'];
const SIZE_PROFILES=[
 [1,1,5,5],[1,1,5,6],[1,2,5,6],[1,2,5,7],[2,2,5,7],[2,3,6,8],
 [1,2,5,7],[2,2,5,8],[1,2,6,7],[2,3,6,8],[1,2,5,8],[2,3,6,8],
 [1,2,5,7],[2,3,6,8],[2,2,6,8],[2,3,6,8],[2,3,6,8],[3,3,7,8]
];
DUNGEONS.forEach((d,i)=>{d.biome=BIOMES[d.terrain];d.mapRegion=Math.floor(i/6);d.localIndex=i%6;const [minFloors,maxFloors,minRooms,maxRooms]=SIZE_PROFILES[i];Object.assign(d,{minFloors,maxFloors,minRooms,maxRooms})});
const BLESSINGS=[
 {id:'might',name:'Forge of Dawn',desc:'+5% party attack per rank',icon:'⚔',cost:3,max:20},
 {id:'life',name:'Lantern of Life',desc:'+8% maximum party HP per rank',icon:'✚',cost:3,max:20},
 {id:'wealth',name:'Gilded Oath',desc:'+12% gold gained per rank',icon:'◈',cost:2,max:20},
 {id:'wisdom',name:'Echoes of Valor',desc:'+10% experience per rank',icon:'✧',cost:4,max:20}
];
const GEAR_NAMES={sword:['Ironbrand','Dawnsteel Sword','Sunshard Edge'],mage:['Wispwood Staff','Astral Rod','Starwoven Scepter'],ranger:['Ashwood Bow','Moonleaf Bow','Skyglass Longbow'],healer:['Pilgrim Wand','Lantern Scepter','Aurora Staff']};
const ARMOR=['Traveler Mantle','Runed Vestment','Emberguard Mail'];
const SAVE_KEY='emberveil.save.v1';
const BAG_CAPACITY=200;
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
function validRoster(roster){return Array.isArray(roster)&&roster.length===4&&roster.every(r=>r&&typeof r.name==='string'&&r.name.trim().length>=1&&r.name.trim().length<=24&&!/[<>&\x00-\x1f]/.test(r.name)&&HEROES.some(c=>c.id===r.classId))}
function makeHeroes(roster){const chosen=roster===undefined?HEROES.map(c=>({name:c.name,classId:c.id})):roster;if(!validRoster(chosen))throw new Error('Invalid party');return chosen.map((r,i)=>{const c=HEROES.find(d=>d.id===r.classId);return {id:HEROES[i].id,classId:c.id,name:r.name.trim(),level:1,xp:0,points:0,skills:[0,0,0],hp:c.hp,gear:emptyGear()}})}
function initial(roster){let s={version:1,gold:0,ember:0,zone:0,unlocked:0,round:0,stage:0,clears:{},kills:{},claimed:{},heroes:makeHeroes(roster),bless:{might:0,life:0,wealth:0,wisdom:0},bag:[],running:true,speed:1,autoEquip:true,autoSell:true,autoSellCount:0,autoSellGold:0,totalKills:0,totalGold:0,totalXP:0,totalClears:0,lootCount:0,seconds:0,nextId:1,recovery:0,enemy:null,savedAt:Date.now(),log:[{text:'Your adventure begins in Mosslight Hollow.',type:'good'}]}; newExpedition(s);spawn(s);s.phase='travel';s.phaseLeft=travelTime(0);s.phaseTotal=s.phaseLeft;s.autoRoute=true;s.pinnedZone=0;s.queuedZone=null;s.trips=0;s.retreats=0;s.failed=false;return s}
function def(h){const d=HEROES.find(x=>x.id===(h.classId||h.id));return h.name&&h.name!==d.name?{...d,name:h.name}:d}
function stats(s,h){const d=def(h),bonus=EQUIPMENT_SLOTS.reduce((n,slot)=>{const g=h.gear[slot.id];n.hp+=g?.hp||0;n.atk+=g?.atk||0;n.def+=g?.def||0;return n},{hp:0,atk:0,def:0});
 return {maxHP:Math.round((d.hp+(h.level-1)*12+h.skills[1]*d.skills[1][3]+bonus.hp)*(1+s.bless.life*.08)),atk:Math.round((d.atk+(h.level-1)*3+h.skills[0]*d.skills[0][3]+bonus.atk)*(1+s.bless.might*.05)),def:d.def+Math.floor((h.level-1)*1.2)+h.skills[2]*d.skills[2][3]+bonus.def}
}
const xpNeed=h=>Math.floor(36*Math.pow(h.level,1.34));
function log(s,text,type=''){s.log.unshift({text,type});if(s.log.length>24)s.log.length=24}
const WORLD_POINTS=[[53,53],[104,42],[157,55],[201,40],[192,110],[113,121]];
const TOWN=[39,116];
const PHASES=['travel','explore','fight','loot','descend','exit','return','rest'];
function travelTime(z){return 7+(z%6)*2+Math.floor(z/6)*3}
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
function generateLayout(z,seed){const d=DUNGEONS[z],rand=seeded(seed),n=randomInt(rand,d.minFloors,d.maxFloors),floors=[];for(let i=0;i<n;i++)floors.push(generateFloor(rand,randomInt(rand,d.minRooms,d.maxRooms),i===n-1));return {seed:seed>>>0,floors}}
function newExpedition(s){s.layout=generateLayout(s.zone,(Math.random()*4294967296)>>>0);s.floor=0;s.stage=0;s.roomsDone=0;s.floorsDone=0;s.layoutVersion=1;}
function floorPlan(s){return s.layout.floors[s.floor]}
function currentRoom(s){const f=floorPlan(s);return f.cells[f.order[s.stage]]}
function totalRooms(s){return s.layout.floors.reduce((n,f)=>n+f.cells.length,0)}
// Orthogonal connected tree: route through actual corridors, including backtracking.
function roomPath(f,from,to){if(from===to)return [from];const queue=[[from]],seen=new Set([from]);while(queue.length){const p=queue.shift(),id=p.at(-1);const adjacent=f.cells.filter(r=>r.parent===id||f.cells[id].parent===r.id);for(const r of adjacent){if(seen.has(r.id))continue;const next=[...p,r.id];if(r.id===to)return next;seen.add(r.id);queue.push(next)}}return [from]}
function moveTime(s){const f=floorPlan(s);return s.stage===0?3:Math.max(2,2*roomPath(f,f.order[s.stage-1],f.order[s.stage]).length-2)}
function exitTime(s){const f=floorPlan(s);return Math.max(3,2*roomPath(f,f.order[s.stage],0).length)}
function layoutValid(l){return l&&Number.isInteger(l.seed)&&Array.isArray(l.floors)&&l.floors.length>=1&&l.floors.length<=3&&l.floors.every((f,i)=>Array.isArray(f.cells)&&f.cells.length>=5&&f.cells.length<=8&&Array.isArray(f.order)&&f.order.length===f.cells.length&&new Set(f.order).size===f.cells.length&&f.order[0]===0&&new Set(f.cells.map(r=>r.x+','+r.y)).size===f.cells.length&&f.cells.every((r,j)=>r.id===j&&Number.isInteger(r.x)&&Number.isInteger(r.y)&&r.x>=0&&r.x<4&&r.y>=0&&r.y<3&&(j===0?r.parent===-1:Number.isInteger(r.parent)&&r.parent>=0&&r.parent<j&&Math.abs(f.cells[r.parent].x-r.x)+Math.abs(f.cells[r.parent].y-r.y)===1)&&['encounter','elite','cache','shrine','stairs','boss'].includes(r.kind))&&f.order.every(id=>Number.isInteger(id)&&id>=0&&id<f.cells.length)&&f.cells[f.order.at(-1)].kind===(i===l.floors.length-1?'boss':'stairs'))}
function migrate(s){if(!PHASES.includes(s.phase)){s.phase=s.recovery>0?'exit':'fight';s.phaseLeft=s.recovery>0?5:0;s.phaseTotal=s.phaseLeft;s.failed=s.recovery>0;s.recovery=0;}if(typeof s.autoRoute!=='boolean')s.autoRoute=true;if(!Number.isInteger(s.pinnedZone))s.pinnedZone=s.zone;if(s.queuedZone===undefined)s.queuedZone=null;if(!Number.isFinite(s.trips))s.trips=0;if(!Number.isFinite(s.retreats))s.retreats=0;if(!Number.isFinite(s.phaseLeft)||!Number.isFinite(s.phaseTotal)){s.phase='fight';s.phaseLeft=0;s.phaseTotal=0}
 // Preserve the current five-room expedition from v0.1/v0.2; next departure generates a new dungeon.
 if(s.layoutVersion!==1||!s.layout){const cells=[[0,0],[1,0],[2,0],[2,1],[1,1]].map(([x,y],i)=>({id:i,x,y,parent:i-1,kind:i===4?'boss':'encounter',enemy:i%3,shape:0}));s.layout={seed:0,floors:[{cells,order:[0,1,2,3,4]}]};s.floor=0;s.stage=clamp(s.stage||0,0,4);s.roomsDone=s.stage+(['loot','exit','return','rest'].includes(s.phase)&&!s.failed?1:0);s.floorsDone=s.roomsDone===5?1:0;s.layoutVersion=1;delete s.combat}
 for(const h of s.heroes){if(!h.classId)h.classId=h.id;if(!h.name)h.name=def(h).name;for(const slot of EQUIPMENT_SLOTS)if(!Object.hasOwn(h.gear,slot.id))h.gear[slot.id]=null;}
 if(!combatValid(s.combat))makeCombat(s,true);
 if(!Number.isFinite(s.autoSellCount))s.autoSellCount=0;
 if(!Number.isFinite(s.autoSellGold))s.autoSellGold=0;
 // Only once for pre-0.7 saves. Equipped gear remains unless replaced by a stronger item.
 if(typeof s.autoSell!=='boolean'){s.autoSell=true;pruneAllGear(s);for(const h of s.heroes)if(autoEquipEnabled(s,h))applyStoredUpgrades(s,h);}
 return s}
function depart(s){let chosen=s.autoRoute?s.unlocked:s.pinnedZone;if(s.autoRoute){const lv=Math.min(...s.heroes.map(h=>h.level));while(chosen>0&&DUNGEONS[chosen].lvl>lv+1)chosen--;if(s.failed)chosen=Math.min(chosen,Math.max(0,s.zone-1));}if(Number.isInteger(s.queuedZone)){chosen=s.queuedZone;s.queuedZone=null;}s.zone=Math.max(0,Math.min(s.unlocked,chosen));s.failed=false;s.recovery=0;s.trips++;newExpedition(s);spawn(s);phase(s,'travel',travelTime(s.zone));log(s,'Company leaves Lantern Refuge for '+DUNGEONS[s.zone].name+' · '+s.layout.floors.length+' floor(s), '+totalRooms(s)+' rooms.','good')}
function clearRoom(s,rand){const r=currentRoom(s);if(r.kind==='cache'){const coins=Math.round((12+ELevel(s)*7)*(1+s.bless.wealth*.12));s.gold+=coins;s.totalGold+=coins;giveLoot(s,rand,false);log(s,'Treasure cache! +'+coins+' gold and an item.','rare')}else{for(const h of s.heroes){const m=stats(s,h).maxHP;h.hp=clamp(h.hp+Math.ceil(m*.6),0,m)}log(s,'Restored vitality at a sanctuary.','good')}s.roomsDone++;phase(s,'loot',2)}
function ELevel(s){return DUNGEONS[s.zone].lvl+Math.min(3,s.floor+Math.floor(s.stage/3))}
function advancePhase(s,rand){switch(s.phase){
case 'travel':phase(s,'explore',moveTime(s));log(s,'Entered '+DUNGEONS[s.zone].name+' · Floor 1 of '+s.layout.floors.length+'.','good');break;
case 'explore':{const r=currentRoom(s);if(r.kind==='cache'||r.kind==='shrine'){clearRoom(s,rand);break}phase(s,'fight',0);log(s,'Floor '+(s.floor+1)+' · Room '+(s.stage+1)+': '+(s.enemy.elite?'Elite ':'')+s.enemy.name+'.');break;}
case 'loot': if(s.stage===floorPlan(s).order.length-1){if(s.floor===s.layout.floors.length-1){phase(s,'exit',exitTime(s));log(s,'Dungeon cleared. Retracing the route to the entrance.','good')}else{phase(s,'descend',3);log(s,'Floor cleared. Taking the stairs down.','good')}}else{s.stage++;spawn(s);phase(s,'explore',moveTime(s));}break;
case 'descend':s.floor++;s.stage=0;spawn(s);phase(s,'explore',moveTime(s));log(s,'Entered floor '+(s.floor+1)+' of '+s.layout.floors.length+'.','good');break;
case 'exit':if(s.floor>0){s.floor--;s.stage=floorPlan(s).order.length-1;phase(s,'exit',exitTime(s));log(s,'Ascending to floor '+(s.floor+1)+'.')}else{phase(s,'return',travelTime(s.zone));log(s,'Returning to Lantern Refuge.')}break;
case 'return':phase(s,'rest',4);log(s,'Arrived at Lantern Refuge. Resting and resupplying.','good');break;
case 'rest':for(const h of s.heroes)h.hp=stats(s,h).maxHP;depart(s);break;
}}
function setAutoRoute(s,enabled){migrate(s);s.autoRoute=!!enabled;s.queuedZone=null;if(!enabled)s.pinnedZone=s.zone;log(s,enabled?'Automatic expeditions enabled.':'Farming '+DUNGEONS[s.pinnedZone].name+'.','good')}
const AI={
 sword:{range:10,move:15,skill:3,description:'Engages the closest foe. Guard Break taunts nearby enemies and reduces incoming damage.'},
 mage:{range:32,move:11,skill:3,description:'Seeks clustered enemies. Starfire damages the target and nearby foes.'},
 ranger:{range:38,move:13,skill:3,description:'Prioritizes weakened enemies. Twin Shot strikes twice.'},
 healer:{range:28,move:12,skill:2,description:'Heals the most injured living ally with Dawnlight; attacks when nobody needs healing.'}
};
function makeCombat(s,legacy=false){
 const e=s.enemy,d=DUNGEONS[s.zone],r=currentRoom(s),rand=seeded(s.layout.seed+Math.imul(s.floor+1,177)+Math.imul(r.id+1,517));
 const count=legacy?1:e.boss?(s.zone>=2?2:1):e.elite?2:randomInt(rand,1,s.zone===0?2:3);
 const party=s.heroes.map((h,i)=>{const classId=def(h).id,x=classId==='sword'?27:classId==='healer'?8:15,y=[34,8,60,44][i];return {id:h.id,x,y,px:x,py:y,cd:0,guard:0,action:'Preparing'}});
 const enemies=Array.from({length:count},(_,i)=>{
  const boss=e.boss&&i===0,weight=count===1?1:e.boss?(i===0?.77:.23):1/count,kind=i===0?r.enemy:(r.enemy+i)%3;
  const maxHP=Math.max(1,Math.round(e.maxHP*weight));
  return {id:'e'+i,name:i===0?e.name:d.enemies[kind],level:e.level,boss,elite:e.elite&&i===0,maxHP,hp:legacy?Math.max(0,e.hp):maxHP,atk:Math.max(2,Math.round(e.atk*(count===1?1:e.boss?(i===0?.88:.48):.70/count+.32))),def:e.def,x:count===1?81:(i===0?79:88),y:count===1?34:[20,47,63][i],px:count===1?81:(i===0?79:88),py:count===1?34:[20,47,63][i],range:kind===1&&!boss?30:9,cd:0,taunt:0,weight,action:'Waiting',rewarded:false};
 });
 s.combat={party,enemies,events:[]};syncEnemy(s);
}
function syncEnemy(s){const es=s.combat.enemies;s.enemy.hp=es.reduce((n,e)=>n+Math.max(0,e.hp),0);s.enemy.maxHP=es.reduce((n,e)=>n+e.maxHP,0)}
function combatValid(c){return !!(c&&Array.isArray(c.party)&&c.party.length===4&&c.party.every((a,i)=>a.id===HEROES[i].id&&[a.x,a.y,a.px,a.py,a.cd,a.guard].every(Number.isFinite))&&Array.isArray(c.enemies)&&c.enemies.length>=1&&c.enemies.length<=3&&c.enemies.every(e=>[e.x,e.y,e.px,e.py,e.hp,e.maxHP,e.atk,e.def,e.cd,e.taunt,e.weight].every(Number.isFinite)&&e.maxHP>0&&typeof e.rewarded==='boolean')&&Array.isArray(c.events))}
function spawn(s){const d=DUNGEONS[s.zone],r=currentRoom(s),boss=r.kind==='boss',elite=r.kind==='elite'||r.kind==='stairs',level=ELevel(s),name=boss?d.boss:d.enemies[r.enemy%3];const maxHP=Math.round((85+level*36+level*level*3)*(boss?2.9:elite?1.5:1));s.enemy={name,level,boss,elite,maxHP,hp:maxHP,atk:Math.round((7+level*4.2)*(boss?1.38:elite?1.12:1)),def:Math.round(1+level*1.4)};s.round=0;makeCombat(s);}
function autoEquipEnabled(s,h){return typeof h.autoEquip==='boolean'?h.autoEquip:!!s.autoEquip}
function setHeroAutoEquip(s,id,mode){const h=s.heroes.find(x=>x.id===id);if(!h||!(mode===null||typeof mode==='boolean'))return false;const was=autoEquipEnabled(s,h);if(mode===null)delete h.autoEquip;else h.autoEquip=mode;if(!was&&autoEquipEnabled(s,h))applyStoredUpgrades(s,h);return true}
function gearScore(g){if(!g)return 0;return g.slot==='weapon'?(g.atk||0):(g.atk||0)*4+(g.def||0)*3+(g.hp||0)}
function chooseGearSlot(rand){let roll=rand()*100;for(const slot of EQUIPMENT_SLOTS){roll-=slot.weight;if(roll<0)return slot.id}return 'offhand'}
function generateGear(id,hero,slot,level,rarity,classId=hero){
 const tier=rarity==='rare'?2:rarity==='uncommon'?1:0,l=level,scale=1+tier*.35;
 let atk=0,def=0,hp=0,name;
 if(slot==='weapon'){name=GEAR_NAMES[classId][tier];atk=Math.round((3+l*1.8)*(1+tier*.42))}
 else if(slot==='armor'){name=ARMOR[tier];def=Math.round((2+l*.75)*scale);hp=Math.round((8+l*3)*(1+tier*.4))}
 else if(slot==='head'){name=EXTRA_GEAR.head[tier];def=Math.round((1+l*.22)*scale);hp=Math.round((3+l*.65)*scale)}
 else if(slot==='hands'){name=EXTRA_GEAR.hands[tier];atk=Math.round((1+l*.27)*scale);def=Math.round((.5+l*.10)*scale)}
 else if(slot==='feet'){name=EXTRA_GEAR.feet[tier];def=Math.round((1+l*.17)*scale);hp=Math.round((3+l*.55)*scale)}
 else if(slot==='accessory'){name=EXTRA_GEAR.accessory[tier];atk=Math.round((1+l*.22)*scale);hp=Math.round((4+l*.65)*scale)}
 else if(slot==='offhand'){name=EXTRA_GEAR.offhand[classId][tier];if(classId==='sword'){def=Math.round((1+l*.28)*scale);hp=Math.round((4+l*.6)*scale)}else{atk=Math.round((1+l*.33)*scale);hp=Math.round((2+l*.35)*scale)}}
 else throw new Error('Unknown gear slot');
 return {id,hero,slot,name,rarity,level:l,atk,def,hp}
}
function giveLoot(s,rand,boss,level=s.enemy.level){const roll=rand(),rarity=roll<.11||boss&&roll<.34?'rare':roll<.43||boss?'uncommon':'common',h=s.heroes[Math.floor(rand()*s.heroes.length)],who=def(h),slot=chooseGearSlot(rand),g=generateGear(s.nextId++,h.id,slot,level,rarity,who.id);receiveGear(s,g);}
function value(g){return Math.round(8+g.level*4+({common:0,uncommon:12,rare:30}[g.rarity]||0))}
function autoSellEnabled(s){return s.autoSell!==false}
function liquidate(s,items,reason='Auto-sold'){
 if(!items.length)return;
 const gold=items.reduce((sum,g)=>sum+value(g),0);s.gold+=gold;s.totalGold+=gold;s.autoSellCount=(s.autoSellCount||0)+items.length;s.autoSellGold=(s.autoSellGold||0)+gold;
 log(s,reason+' '+(items.length===1?items[0].name:items.length+' items')+' · +'+gold+' gold.','good');
}
// Compare only gear owned by the same character and fitting the same slot.
// Keep the strongest spare if it beats the equipped item. Deliberately
// unequipped gear is protected until manually sold or re-equipped.
function pruneSlot(s,h,slot){
 if(!autoSellEnabled(s))return;
 const candidates=s.bag.filter(g=>g.hero===h.id&&g.slot===slot&&!g.kept);
 let best=null,score=gearScore(h.gear[slot]);
 for(const g of candidates){const n=gearScore(g);if(n>score){best=g;score=n}}
 const sold=candidates.filter(g=>g!==best);if(!sold.length)return;
 const remove=new Set(sold);s.bag=s.bag.filter(g=>!remove.has(g));liquidate(s,sold);
}
function pruneAllGear(s){for(const h of s.heroes)for(const slot of EQUIPMENT_SLOTS)pruneSlot(s,h,slot.id)}
function addBag(s,g){
 s.bag.push(g);const h=s.heroes.find(x=>x.id===g.hero);if(h)pruneSlot(s,h,g.slot);
 // Prune before applying the capacity limit so a real upgrade replaces junk.
 if(s.bag.length>BAG_CAPACITY){const i=s.bag.indexOf(g);if(i>=0){s.bag.splice(i,1);liquidate(s,[g],'Storage full · sold')}}
 return s.bag.includes(g);
}
function swapGear(s,h,g){const old=h.gear[g.slot];delete g.kept;h.gear[g.slot]=g;if(old)addBag(s,old);pruneSlot(s,h,g.slot);h.hp=Math.min(h.hp,stats(s,h).maxHP)}
function applyStoredUpgrades(s,h){
 for(const slot of EQUIPMENT_SLOTS){let best=null,score=gearScore(h.gear[slot.id]);for(const g of s.bag){if(g.hero!==h.id||g.slot!==slot.id||g.kept)continue;const n=gearScore(g);if(n>score){best=g;score=n}}
  if(best){s.bag.splice(s.bag.indexOf(best),1);swapGear(s,h,best);log(s,def(h).name+' equipped '+best.name+'!',best.rarity==='rare'?'rare':'good')}
 }
}
function setPartyAutoEquip(s,enabled){const before=s.autoEquip;s.autoEquip=!!enabled;if(!before&&s.autoEquip)for(const h of s.heroes)if(typeof h.autoEquip!=='boolean')applyStoredUpgrades(s,h)}
function setAutoSell(s,enabled){s.autoSell=!!enabled;if(s.autoSell)pruneAllGear(s)}
function receiveGear(s,g){
 const h=s.heroes.find(x=>x.id===g.hero);if(!h||!EQUIPMENT_SLOTS.some(slot=>slot.id===g.slot))return false;
 s.lootCount++;
 if(autoEquipEnabled(s,h)&&gearScore(g)>gearScore(h.gear[g.slot])){swapGear(s,h,g);log(s,def(h).name+' equipped '+g.name+'!',g.rarity==='rare'?'rare':'good')}
 else if(addBag(s,g))log(s,'Found '+g.name+'.',g.rarity==='rare'?'rare':'');
 return true;
}
function gainXP(s,amt){for(const h of s.heroes){h.xp+=amt;while(h.xp>=xpNeed(h)){h.xp-=xpNeed(h);h.level++;h.points++;h.hp=stats(s,h).maxHP;log(s,def(h).name+' reached level '+h.level+'!','good')}}}
function rewardEnemy(s,e,rand){
 if(e.rewarded)return;e.rewarded=true;
 const gold=Math.max(1,Math.round((e.level*5+8)*(s.enemy.boss?3:s.enemy.elite?1.6:1)*e.weight*(1+s.bless.wealth*.12))),xp=Math.max(1,Math.round((e.level*5+9)*(s.enemy.boss?2.5:s.enemy.elite?1.4:1)*e.weight*(1+s.bless.wisdom*.10)));
 s.gold+=gold;s.totalGold+=gold;s.totalXP+=xp;s.totalKills++;s.kills[e.name]=(s.kills[e.name]||0)+1;log(s,'Defeated '+e.name+' · +'+gold+' gold, +'+xp+' XP',e.boss?'rare':'good');gainXP(s,xp);
 for(const mark of [10,50])if(s.kills[e.name]>=mark&&!s.claimed[e.name+mark]){s.claimed[e.name+mark]=true;s.ember+=mark===10?1:3;log(s,'Bestiary milestone: '+e.name+' ×'+mark+'.','rare')}
 if(e.boss||rand()<(s.enemy.elite?.75:.33)*e.weight)giveLoot(s,rand,e.boss,e.level);
}
function victory(s,rand){let e=s.enemy;
 for(const h of s.heroes){const max=stats(s,h).maxHP;h.hp=clamp(h.hp+Math.ceil(max*(e.boss?.5:.22)),0,max)}
 s.roomsDone++;if(s.stage===floorPlan(s).order.length-1)s.floorsDone=Math.max(s.floorsDone,s.floor+1);
 if(e.boss){s.totalClears++;s.clears[s.zone]=(s.clears[s.zone]||0)+1;if(s.clears[s.zone]===1){s.ember+=5+s.zone*2;log(s,'First clear! +'+(5+s.zone*2)+' Ember.','rare');if(s.zone===s.unlocked&&s.unlocked<DUNGEONS.length-1){s.unlocked++;log(s,'Unlocked '+DUNGEONS[s.unlocked].name+'!','rare')}}}
 phase(s,'loot',2);
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function approach(a,b,range,move){const d=dist(a,b);if(d<=range)return true;const n=Math.min(move,d-range+0.1);a.x=clamp(a.x+(b.x-a.x)/d*n,4,96);a.y=clamp(a.y+(b.y-a.y)/d*n,5,65);return dist(a,b)<=range+.2}
function tick(s,rand=Math.random){migrate(s);if(!s.running)return {damage:0};s.seconds++;if(s.phase!=='fight'){s.phaseLeft--;if(s.phaseLeft<=0)advancePhase(s,rand);return {damage:0}}
 const c=s.combat,p=c.party,es=c.enemies,events=c.events=[];s.round++;let total=0,used=[];
 for(const a of [...p,...es]){a.px=a.x;a.py=a.y;a.cd=Math.max(0,a.cd-1);if(a.guard)a.guard--;if(a.taunt)a.taunt--;a.action='Waiting'}
 const liveEnemies=()=>es.filter(e=>e.hp>0),liveHeroes=()=>s.heroes.filter(h=>h.hp>0);
 const act=(a,type,target,amount,skill)=>{a.action=skill||({attack:'Attacking',hurt:'Attacking',heal:'Healing'}[type]||type);events.push({type,from:a.id,to:target.id,amount,skill});if(skill)used.push(skill)};
 function hit(a,h,e,mult,skill){if(e.hp<=0)return;const st=stats(s,h),damage=Math.max(1,Math.round((st.atk*(.85+rand()*.3)-e.def*.55)*mult*(rand()<.08?1.5:1)));const dealt=Math.min(e.hp,damage);e.hp-=dealt;total+=dealt;act(a,'attack',e,dealt,skill);if(e.hp<=0)rewardEnemy(s,e,rand);}
 for(const a of p){
  const h=s.heroes.find(h=>h.id===a.id);if(h.hp<=0){a.action='Down';continue}const classId=def(h).id,ai=AI[classId],alive=liveEnemies();if(!alive.length)break;
  if(classId==='healer'&&a.cd===0){const injured=liveHeroes().filter(x=>x.hp/stats(s,x).maxHP<.76).sort((a,b)=>a.hp/stats(s,a).maxHP-b.hp/stats(s,b).maxHP)[0];if(injured){const target=p.find(x=>x.id===injured.id);if(approach(a,target,35,ai.move)){const healed=Math.min(stats(s,injured).maxHP-injured.hp,Math.round(stats(s,h).atk*1.8+10));injured.hp+=healed;act(a,'heal',target,healed,'Dawnlight');a.cd=ai.skill;}else a.action='Moving to heal';continue}}
  const target=alive.slice().sort((x,y)=>classId==='ranger'?x.hp/x.maxHP-y.hp/y.maxHP||dist(a,x)-dist(a,y):classId==='mage'?alive.filter(z=>dist(y,z)<28).length-alive.filter(z=>dist(x,z)<28).length||dist(a,x)-dist(a,y):dist(a,x)-dist(a,y))[0];
  if(!approach(a,target,ai.range,ai.move)){a.action='Advancing';continue}
  if(a.cd===0&&classId==='sword'){a.guard=3;for(const e of alive)if(dist(a,e)<40){e.taunt=3;e.tauntedBy=a.id;}hit(a,h,target,1.6,'Guard Break');a.cd=ai.skill;}
  else if(a.cd===0&&classId==='mage'){hit(a,h,target,1.55,'Starfire');for(const e of alive)if(e!==target&&dist(target,e)<28)hit(a,h,e,.7,'Starfire');a.cd=ai.skill;}
  else if(a.cd===0&&classId==='ranger'){hit(a,h,target,.98,'Twin Shot');const second=target.hp>0?target:liveEnemies().filter(e=>dist(a,e)<=ai.range).sort((x,y)=>x.hp-y.hp)[0];if(second)hit(a,h,second,.85,'Twin Shot');a.cd=ai.skill;}
  else hit(a,h,target,1,'');
 }
 syncEnemy(s);
 if(!liveEnemies().length){victory(s,rand);return {damage:total,defeated:true,used,events}}
 for(const e of liveEnemies()){
  const live=liveHeroes();if(!live.length)break;
  const tank=live.find(h=>h.id===e.tauntedBy&&def(h).id==='sword')||live.find(h=>def(h).id==='sword'),target=e.taunt&&tank?tank:live.slice().sort((x,y)=>dist(e,p.find(a=>a.id===x.id))-dist(e,p.find(a=>a.id===y.id)))[0],a=p.find(a=>a.id===target.id);
  if(!approach(e,a,e.range,e.boss?11:13)){e.action='Approaching';continue}
  const harm=Math.max(1,Math.round((e.atk*(.8+rand()*.4)-stats(s,target).def*.65)*(a.guard?.65:1)));target.hp=Math.max(0,target.hp-harm);act(e,'hurt',a,harm,'');
  if(e.boss&&s.round%4===0){for(const h of live.filter(h=>h!==target)){const b=p.find(a=>a.id===h.id);if(dist(e,b)<38){const splash=Math.max(1,Math.round(harm*.35));h.hp=Math.max(0,h.hp-splash);act(e,'hurt',b,splash,'Boss sweep')}}}
 }
 if(s.heroes.every(h=>h.hp<=0)){s.retreats++;s.failed=true;phase(s,'exit',exitTime(s));log(s,'The party retreats to Lantern Refuge. Permanent progress retained.','bad')}
 return {damage:total,used,events};
}
function selectZone(s,z){if(!Number.isInteger(z)||z<0||z>s.unlocked)return false;migrate(s);s.autoRoute=false;s.pinnedZone=z;s.queuedZone=z;log(s,'Next expedition: '+DUNGEONS[z].name+'.','good');return true}
function buySkill(s,id,k){const h=s.heroes.find(x=>x.id===id);if(!h||h.points<1||!Number.isInteger(k)||k<0||k>2)return false;h.points--;h.skills[k]++;h.hp=Math.min(stats(s,h).maxHP,h.hp+(k===1?def(h).skills[1][3]:0));return true}
function blessingCost(s,id){const b=BLESSINGS.find(x=>x.id===id);return b?b.cost+Math.floor(s.bless[id]*1.8):Infinity}
function buyBless(s,id){const b=BLESSINGS.find(x=>x.id===id),cost=blessingCost(s,id);if(!b||s.bless[id]>=b.max||s.ember<cost)return false;s.ember-=cost;s.bless[id]++;log(s,'Blessing strengthened: '+b.name+'.','rare');return true}
function equip(s,id,heroId){let i=s.bag.findIndex(g=>g.id===id);if(i<0)return false;const g=s.bag[i],h=s.heroes.find(x=>x.id===g.hero);if(!h||(heroId&&h.id!==heroId)||!EQUIPMENT_SLOTS.some(slot=>slot.id===g.slot))return false;s.bag.splice(i,1);swapGear(s,h,g);return true}
function unequip(s,id,slot){const h=s.heroes.find(x=>x.id===id);if(!h||!EQUIPMENT_SLOTS.some(x=>x.id===slot)||!h.gear[slot]||s.bag.length>=BAG_CAPACITY)return false;const g=h.gear[slot];h.gear[slot]=null;g.kept=true;s.bag.push(g);h.hp=Math.min(h.hp,stats(s,h).maxHP);return true}
function gearComparison(s,h,g){if(!g||g.hero!==h.id||!EQUIPMENT_SLOTS.some(x=>x.id===g.slot))return null;const before=stats(s,h),after=stats(s,{...h,gear:{...h.gear,[g.slot]:g}});return {atk:after.atk-before.atk,def:after.def-before.def,maxHP:after.maxHP-before.maxHP}}

function sell(s,id){let i=s.bag.findIndex(g=>g.id===id);if(i<0)return false;let g=s.bag.splice(i,1)[0],v=value(g);s.gold+=v;s.totalGold+=v;return true}
function train(s,id){let h=s.heroes.find(x=>x.id===id);if(!h)return false;let cost=trainCost(h);if(s.gold<cost)return false;s.gold-=cost;h.points++;h.training=(h.training||0)+1;return true}
function trainCost(h){return 30+10*h.level+35*(h.training||0)}
function simulate(s,seconds,rand=Math.random){const before={kills:s.totalKills,gold:s.totalGold,xp:s.totalXP,loot:s.lootCount,clears:s.totalClears,ember:s.ember,sold:s.autoSellCount||0,saleGold:s.autoSellGold||0};const n=Math.max(0,Math.min(28800,Math.floor(seconds)));if(s.running)for(let i=0;i<n;i++)tick(s,rand);return {seconds:n,kills:s.totalKills-before.kills,gold:s.totalGold-before.gold,xp:s.totalXP-before.xp,loot:s.lootCount-before.loot,clears:s.totalClears-before.clears,ember:s.ember-before.ember,sold:(s.autoSellCount||0)-before.sold,saleGold:(s.autoSellGold||0)-before.saleGold}}
function valid(s){return !!(s&&s.version===1&&Number.isInteger(s.zone)&&s.zone>=0&&s.zone<DUNGEONS.length&&Number.isInteger(s.unlocked)&&s.unlocked>=s.zone&&s.unlocked<DUNGEONS.length&&s.heroes?.length===4&&s.heroes.every((h,i)=>h.id===HEROES[i].id&&(!h.classId||HEROES.some(c=>c.id===h.classId))&&(!h.name||(typeof h.name==='string'&&h.name.trim().length<=24&&!/[<>&\x00-\x1f]/.test(h.name)))&&Number.isFinite(h.hp)&&Number.isFinite(h.level)&&Array.isArray(h.skills)&&h.gear)&&s.enemy&&Number.isFinite(s.enemy.hp)&&Number.isFinite(s.gold)&&Number.isFinite(s.ember)&&s.bless&&Array.isArray(s.bag)&&s.clears&&s.kills&&s.claimed&&Array.isArray(s.log)&&[1,2,4].includes(s.speed)&&Number.isFinite(s.savedAt)&&(!s.layout||(layoutValid(s.layout)&&Number.isInteger(s.floor)&&s.floor>=0&&s.floor<s.layout.floors.length&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<s.layout.floors[s.floor].order.length&&Number.isFinite(s.roomsDone)&&Number.isFinite(s.floorsDone))))}
const API={AI,HEROES,validRoster,EQUIPMENT_SLOTS,BAG_CAPACITY,generateGear,chooseGearSlot,autoEquipEnabled,setHeroAutoEquip,setPartyAutoEquip,autoSellEnabled,setAutoSell,receiveGear,unequip,gearComparison,DUNGEONS,BLESSINGS,SAVE_KEY,WORLD_POINTS,TOWN,PHASES,WORLD_REGIONS,BIOMES,generateLayout,layoutValid,roomPath,floorPlan,currentRoom,totalRooms,migrate,setAutoRoute,initial,def,stats,xpNeed,tick,selectZone,buySkill,buyBless,blessingCost,equip,sell,train,trainCost,simulate,valid,gearScore,value,log};
if(typeof module!=='undefined')module.exports=API;else root.EmberEngine=API;
})(globalThis);
