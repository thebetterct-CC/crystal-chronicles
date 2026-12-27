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
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function initial(){let s={version:1,gold:0,ember:0,zone:0,unlocked:0,round:0,stage:0,clears:{},kills:{},claimed:{},heroes:HEROES.map(h=>({id:h.id,level:1,xp:0,points:0,skills:[0,0,0],hp:h.hp,gear:{weapon:null,armor:null}})),bless:{might:0,life:0,wealth:0,wisdom:0},bag:[],running:true,speed:1,autoEquip:true,totalKills:0,totalGold:0,totalXP:0,totalClears:0,lootCount:0,seconds:0,nextId:1,recovery:0,enemy:null,savedAt:Date.now(),log:[{text:'Your adventure begins in Mosslight Hollow.',type:'good'}]}; newExpedition(s);spawn(s);s.phase='travel';s.phaseLeft=travelTime(0);s.phaseTotal=s.phaseLeft;s.autoRoute=true;s.pinnedZone=0;s.queuedZone=null;s.trips=0;s.retreats=0;s.failed=false;return s}
function def(h){return HEROES.find(x=>x.id===h.id)}
function stats(s,h){const d=def(h),w=h.gear.weapon,a=h.gear.armor;
 return {maxHP:Math.round((d.hp+(h.level-1)*12+h.skills[1]*d.skills[1][3]+(a?.hp||0))*(1+s.bless.life*.08)),atk:Math.round((d.atk+(h.level-1)*3+h.skills[0]*d.skills[0][3]+(w?.atk||0))*(1+s.bless.might*.05)),def:d.def+Math.floor((h.level-1)*1.2)+h.skills[2]*d.skills[2][3]+(a?.def||0)}
}
const xpNeed=h=>Math.floor(36*Math.pow(h.level,1.34));
function log(s,text,type=''){s.log.unshift({text,type});if(s.log.length>24)s.log.length=24}
const WORLD_POINTS=[[53,49],[104,32],[157,47],[201,26],[192,110],[113,121]];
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
 if(s.layoutVersion!==1||!s.layout){const cells=[[0,0],[1,0],[2,0],[2,1],[1,1]].map(([x,y],i)=>({id:i,x,y,parent:i-1,kind:i===4?'boss':'encounter',enemy:i%3,shape:0}));s.layout={seed:0,floors:[{cells,order:[0,1,2,3,4]}]};s.floor=0;s.stage=clamp(s.stage||0,0,4);s.roomsDone=s.stage+(['loot','exit','return','rest'].includes(s.phase)&&!s.failed?1:0);s.floorsDone=s.roomsDone===5?1:0;s.layoutVersion=1}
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
function spawn(s){const d=DUNGEONS[s.zone],r=currentRoom(s),boss=r.kind==='boss',elite=r.kind==='elite'||r.kind==='stairs',level=ELevel(s),name=boss?d.boss:d.enemies[r.enemy%3];const maxHP=Math.round((85+level*36+level*level*3)*(boss?2.9:elite?1.5:1));s.enemy={name,level,boss,elite,maxHP,hp:maxHP,atk:Math.round((7+level*4.2)*(boss?1.38:elite?1.12:1)),def:Math.round(1+level*1.4)};s.round=0;}
function gearScore(g){return !g?0:g.slot==='weapon'?g.atk:g.def*3+g.hp}
function giveLoot(s,rand,boss){const roll=rand(),rarity=roll<.11||boss&&roll<.34?'rare':roll<.43||boss?'uncommon':'common',tier=rarity==='rare'?2:rarity==='uncommon'?1:0,who=HEROES[Math.floor(rand()*HEROES.length)],slot=rand()<.58?'weapon':'armor',l=s.enemy.level,b=slot==='weapon'?GEAR_NAMES[who.id][tier]:ARMOR[tier];const g={id:s.nextId++,hero:who.id,slot,name:b,rarity,level:l,atk:slot==='weapon'?Math.round((3+l*1.8)*(1+tier*.42)):0,def:slot==='armor'?Math.round((2+l*.75)*(1+tier*.35)):0,hp:slot==='armor'?Math.round((8+l*3)*(1+tier*.4)):0};s.lootCount++;const h=s.heroes.find(x=>x.id===who.id);if(s.autoEquip&&gearScore(g)>gearScore(h.gear[slot])){const old=h.gear[slot];h.gear[slot]=g;if(old)addBag(s,old);log(s,who.name+' equipped '+g.name+'!',rarity==='rare'?'rare':'good');}else {addBag(s,g);log(s,'Found '+g.name+'.',rarity==='rare'?'rare':'');}}
function value(g){return Math.round(8+g.level*4+({common:0,uncommon:12,rare:30}[g.rarity]||0))}
function addBag(s,g){if(s.bag.length>=60){s.gold+=value(g);s.totalGold+=value(g)}else s.bag.push(g)}
function gainXP(s,amt){for(const h of s.heroes){h.xp+=amt;while(h.xp>=xpNeed(h)){h.xp-=xpNeed(h);h.level++;h.points++;h.hp=stats(s,h).maxHP;log(s,def(h).name+' reached level '+h.level+'!','good')}}}
function victory(s,rand){let e=s.enemy;let gold=Math.round((e.level*5+8)*(e.boss?3:e.elite?1.6:1)*(1+s.bless.wealth*.12));let xp=Math.round((e.level*5+9)*(e.boss?2.5:e.elite?1.4:1)*(1+s.bless.wisdom*.10));s.gold+=gold;s.totalGold+=gold;s.totalXP+=xp;s.totalKills++;s.kills[e.name]=(s.kills[e.name]||0)+1;log(s,'Defeated '+e.name+' · +'+gold+' gold, +'+xp+' XP',e.boss?'rare':'good');gainXP(s,xp);
 for(const mark of [10,50])if(s.kills[e.name]>=mark&&!s.claimed[e.name+mark]){s.claimed[e.name+mark]=true;s.ember+=mark===10?1:3;log(s,'Bestiary milestone: '+e.name+' ×'+mark+'.','rare')}
 if(e.boss||rand()<(e.elite?.75:.33))giveLoot(s,rand,e.boss);
 for(const h of s.heroes){const max=stats(s,h).maxHP;h.hp=clamp(h.hp+Math.ceil(max*(e.boss?.5:.22)),0,max)}
 s.roomsDone++;if(s.stage===floorPlan(s).order.length-1)s.floorsDone=Math.max(s.floorsDone,s.floor+1);
 if(e.boss){s.totalClears++;s.clears[s.zone]=(s.clears[s.zone]||0)+1;if(s.clears[s.zone]===1){s.ember+=5+s.zone*2;log(s,'First clear! +'+(5+s.zone*2)+' Ember.','rare');if(s.zone===s.unlocked&&s.unlocked<DUNGEONS.length-1){s.unlocked++;log(s,'Unlocked '+DUNGEONS[s.unlocked].name+'!','rare')}}}
 phase(s,'loot',2);
}
function tick(s,rand=Math.random){migrate(s);if(!s.running)return {damage:0};s.seconds++;if(s.phase!=='fight'){s.phaseLeft--;if(s.phaseLeft<=0)advancePhase(s,rand);return {damage:0}}
 s.round++;let total=0;let used=[];for(const h of s.heroes){if(h.hp<=0)continue;let st=stats(s,h),d=def(h),hit=Math.max(1,Math.round(st.atk*(.85+rand()*.3)-s.enemy.def*.55));if(s.round%3===0){if(h.id==='healer'){const target=s.heroes.filter(x=>x.hp>0).sort((a,b)=>a.hp/stats(s,a).maxHP-b.hp/stats(s,b).maxHP)[0];if(target){target.hp=Math.min(stats(s,target).maxHP,target.hp+Math.round(st.atk*1.7+8));used.push('Dawnlight')}}else{hit=Math.round(hit*(h.id==='mage'?1.85:1.5));used.push(d.ability)}}if(rand()<.08)hit=Math.ceil(hit*1.5);total+=hit;s.enemy.hp-=hit;if(s.enemy.hp<=0)break}
 if(s.enemy.hp<=0){victory(s,rand);return {damage:total,defeated:true,used}}
 const live=s.heroes.filter(h=>h.hp>0),target=live.find(h=>h.id==='sword')&&rand()<.62?live.find(h=>h.id==='sword'):live[Math.floor(rand()*live.length)];
 if(target){let harm=Math.max(1,Math.round(s.enemy.atk*(.8+rand()*.4)-stats(s,target).def*.65));target.hp=Math.max(0,target.hp-harm);if(s.enemy.boss&&s.round%4===0){for(const a of live.filter(h=>h!==target)){a.hp=Math.max(0,a.hp-Math.max(1,Math.round(harm*.28)))}used.push('Boss sweep')}}
 if(s.heroes.every(h=>h.hp<=0)){s.retreats++;s.failed=true;phase(s,'exit',exitTime(s));log(s,'The party retreats to Lantern Refuge. Permanent progress retained.','bad')}
 return {damage:total,used};
}
function selectZone(s,z){if(!Number.isInteger(z)||z<0||z>s.unlocked)return false;migrate(s);s.autoRoute=false;s.pinnedZone=z;s.queuedZone=z;log(s,'Next expedition: '+DUNGEONS[z].name+'.','good');return true}
function buySkill(s,id,k){const h=s.heroes.find(x=>x.id===id);if(!h||h.points<1||!Number.isInteger(k)||k<0||k>2)return false;h.points--;h.skills[k]++;h.hp=Math.min(stats(s,h).maxHP,h.hp+(k===1?def(h).skills[1][3]:0));return true}
function blessingCost(s,id){const b=BLESSINGS.find(x=>x.id===id);return b?b.cost+Math.floor(s.bless[id]*1.8):Infinity}
function buyBless(s,id){const b=BLESSINGS.find(x=>x.id===id),cost=blessingCost(s,id);if(!b||s.bless[id]>=b.max||s.ember<cost)return false;s.ember-=cost;s.bless[id]++;log(s,'Blessing strengthened: '+b.name+'.','rare');return true}
function equip(s,id){let i=s.bag.findIndex(g=>g.id===id);if(i<0)return false;const g=s.bag.splice(i,1)[0],h=s.heroes.find(x=>x.id===g.hero);if(!h){s.bag.push(g);return false}let old=h.gear[g.slot];h.gear[g.slot]=g;if(old)addBag(s,old);h.hp=Math.min(h.hp,stats(s,h).maxHP);return true}
function sell(s,id){let i=s.bag.findIndex(g=>g.id===id);if(i<0)return false;let g=s.bag.splice(i,1)[0],v=value(g);s.gold+=v;s.totalGold+=v;return true}
function train(s,id){let h=s.heroes.find(x=>x.id===id);if(!h)return false;let cost=trainCost(h);if(s.gold<cost)return false;s.gold-=cost;h.points++;h.training=(h.training||0)+1;return true}
function trainCost(h){return 30+10*h.level+35*(h.training||0)}
function simulate(s,seconds,rand=Math.random){const before={kills:s.totalKills,gold:s.totalGold,xp:s.totalXP,loot:s.lootCount,clears:s.totalClears,ember:s.ember};const n=Math.max(0,Math.min(28800,Math.floor(seconds)));if(s.running)for(let i=0;i<n;i++)tick(s,rand);return {seconds:n,kills:s.totalKills-before.kills,gold:s.totalGold-before.gold,xp:s.totalXP-before.xp,loot:s.lootCount-before.loot,clears:s.totalClears-before.clears,ember:s.ember-before.ember}}
function valid(s){return !!(s&&s.version===1&&Number.isInteger(s.zone)&&s.zone>=0&&s.zone<DUNGEONS.length&&Number.isInteger(s.unlocked)&&s.unlocked>=s.zone&&s.unlocked<DUNGEONS.length&&s.heroes?.length===4&&s.heroes.every((h,i)=>h.id===HEROES[i].id&&Number.isFinite(h.hp)&&Number.isFinite(h.level)&&Array.isArray(h.skills)&&h.gear)&&s.enemy&&Number.isFinite(s.enemy.hp)&&Number.isFinite(s.gold)&&Number.isFinite(s.ember)&&s.bless&&Array.isArray(s.bag)&&s.clears&&s.kills&&s.claimed&&Array.isArray(s.log)&&[1,2,4].includes(s.speed)&&Number.isFinite(s.savedAt)&&(!s.layout||(layoutValid(s.layout)&&Number.isInteger(s.floor)&&s.floor>=0&&s.floor<s.layout.floors.length&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<s.layout.floors[s.floor].order.length&&Number.isFinite(s.roomsDone)&&Number.isFinite(s.floorsDone))))}
const API={HEROES,DUNGEONS,BLESSINGS,SAVE_KEY,WORLD_POINTS,TOWN,PHASES,WORLD_REGIONS,BIOMES,generateLayout,layoutValid,roomPath,floorPlan,currentRoom,totalRooms,migrate,setAutoRoute,initial,def,stats,xpNeed,tick,selectZone,buySkill,buyBless,blessingCost,equip,sell,train,trainCost,simulate,valid,gearScore,value,log};
if(typeof module!=='undefined')module.exports=API;else root.EmberEngine=API;
})(globalThis);
