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
function initial(){let s={version:1,gold:0,ember:0,zone:0,unlocked:0,round:0,stage:0,clears:{},kills:{},claimed:{},heroes:HEROES.map(h=>({id:h.id,level:1,xp:0,points:0,skills:[0,0,0],hp:h.hp,gear:{weapon:null,armor:null}})),bless:{might:0,life:0,wealth:0,wisdom:0},bag:[],running:true,speed:1,autoEquip:true,totalKills:0,totalGold:0,totalXP:0,totalClears:0,lootCount:0,seconds:0,nextId:1,recovery:0,enemy:null,savedAt:Date.now(),log:[{text:'Your adventure begins in Mosslight Hollow.',type:'good'}]}; spawn(s);s.phase='travel';s.phaseLeft=travelTime(0);s.phaseTotal=s.phaseLeft;s.autoRoute=true;s.pinnedZone=0;s.queuedZone=null;s.trips=0;s.retreats=0;s.failed=false;return s}
function def(h){return HEROES.find(x=>x.id===h.id)}
function stats(s,h){const d=def(h),w=h.gear.weapon,a=h.gear.armor;
 return {maxHP:Math.round((d.hp+(h.level-1)*12+h.skills[1]*d.skills[1][3]+(a?.hp||0))*(1+s.bless.life*.08)),atk:Math.round((d.atk+(h.level-1)*3+h.skills[0]*d.skills[0][3]+(w?.atk||0))*(1+s.bless.might*.05)),def:d.def+Math.floor((h.level-1)*1.2)+h.skills[2]*d.skills[2][3]+(a?.def||0)}
}
const xpNeed=h=>Math.floor(36*Math.pow(h.level,1.34));
function log(s,text,type=''){s.log.unshift({text,type});if(s.log.length>24)s.log.length=24}
const WORLD_POINTS=[[53,49],[104,32],[157,47],[201,26],[192,110],[113,121]];
const TOWN=[39,116];
const PHASES=['travel','explore','fight','loot','exit','return','rest'];
function travelTime(z){return 7+z*2}
function phase(s,name,duration){s.phase=name;s.phaseLeft=duration;s.phaseTotal=duration}
function migrate(s){if(!PHASES.includes(s.phase)){s.phase=s.recovery>0?'exit':'fight';s.phaseLeft=s.recovery>0?5:0;s.phaseTotal=s.phaseLeft;s.failed=s.recovery>0;s.recovery=0;}if(typeof s.autoRoute!=='boolean')s.autoRoute=true;if(!Number.isInteger(s.pinnedZone))s.pinnedZone=s.zone;if(s.queuedZone===undefined)s.queuedZone=null;if(!Number.isFinite(s.trips))s.trips=0;if(!Number.isFinite(s.retreats))s.retreats=0;if(!Number.isFinite(s.phaseLeft)||!Number.isFinite(s.phaseTotal)){s.phase='fight';s.phaseLeft=0;s.phaseTotal=0}return s}
function depart(s){let chosen=s.autoRoute?s.unlocked:s.pinnedZone;if(s.autoRoute){const lv=Math.min(...s.heroes.map(h=>h.level));while(chosen>0&&DUNGEONS[chosen].lvl>lv+1)chosen--;if(s.failed)chosen=Math.min(chosen,Math.max(0,s.zone-1));}if(Number.isInteger(s.queuedZone)){chosen=s.queuedZone;s.queuedZone=null;}s.zone=Math.max(0,Math.min(s.unlocked,chosen));s.stage=0;s.failed=false;s.recovery=0;s.trips++;spawn(s);phase(s,'travel',travelTime(s.zone));log(s,'Company leaves Lantern Refuge for '+DUNGEONS[s.zone].name+'.','good')}
function advancePhase(s){switch(s.phase){
case 'travel': phase(s,'explore',3);log(s,'Entered '+DUNGEONS[s.zone].name+'.','good');break;
case 'explore': phase(s,'fight',0);log(s,'Room '+(s.stage+1)+': '+s.enemy.name+'.');break;
case 'loot': if(s.stage===4){phase(s,'exit',6);log(s,'Dungeon cleared. Retracing the route to the entrance.','good')}else{s.stage++;spawn(s);phase(s,'explore',3);}break;
case 'exit':phase(s,'return',travelTime(s.zone));log(s,'Returning to Lantern Refuge.');break;
case 'return':phase(s,'rest',4);log(s,'Arrived at Lantern Refuge. Resting and resupplying.','good');break;
case 'rest': for(const h of s.heroes)h.hp=stats(s,h).maxHP;depart(s);break;
}}
function setAutoRoute(s,enabled){migrate(s);s.autoRoute=!!enabled;s.queuedZone=null;if(!enabled)s.pinnedZone=s.zone;log(s,enabled?'Automatic expeditions enabled.':'Farming '+DUNGEONS[s.pinnedZone].name+'.','good')}
function spawn(s){const d=DUNGEONS[s.zone],boss=s.stage===4,level=d.lvl+Math.floor(s.stage/2),name=boss?d.boss:d.enemies[s.stage%3];const maxHP=Math.round((85+level*36+level*level*3)*(boss?2.9:1));s.enemy={name,level,boss,maxHP,hp:maxHP,atk:Math.round((7+level*4.2)*(boss?1.38:1)),def:Math.round(1+level*1.4)};s.round=0;}
function gearScore(g){return !g?0:g.slot==='weapon'?g.atk:g.def*3+g.hp}
function giveLoot(s,rand,boss){const roll=rand(),rarity=roll<.11||boss&&roll<.34?'rare':roll<.43||boss?'uncommon':'common',tier=rarity==='rare'?2:rarity==='uncommon'?1:0,who=HEROES[Math.floor(rand()*HEROES.length)],slot=rand()<.58?'weapon':'armor',l=s.enemy.level,b=slot==='weapon'?GEAR_NAMES[who.id][tier]:ARMOR[tier];const g={id:s.nextId++,hero:who.id,slot,name:b,rarity,level:l,atk:slot==='weapon'?Math.round((3+l*1.8)*(1+tier*.42)):0,def:slot==='armor'?Math.round((2+l*.75)*(1+tier*.35)):0,hp:slot==='armor'?Math.round((8+l*3)*(1+tier*.4)):0};s.lootCount++;const h=s.heroes.find(x=>x.id===who.id);if(s.autoEquip&&gearScore(g)>gearScore(h.gear[slot])){const old=h.gear[slot];h.gear[slot]=g;if(old)addBag(s,old);log(s,who.name+' equipped '+g.name+'!',rarity==='rare'?'rare':'good');}else {addBag(s,g);log(s,'Found '+g.name+'.',rarity==='rare'?'rare':'');}}
function value(g){return Math.round(8+g.level*4+({common:0,uncommon:12,rare:30}[g.rarity]||0))}
function addBag(s,g){if(s.bag.length>=60){s.gold+=value(g);s.totalGold+=value(g)}else s.bag.push(g)}
function gainXP(s,amt){for(const h of s.heroes){h.xp+=amt;while(h.xp>=xpNeed(h)){h.xp-=xpNeed(h);h.level++;h.points++;h.hp=stats(s,h).maxHP;log(s,def(h).name+' reached level '+h.level+'!','good')}}}
function victory(s,rand){let e=s.enemy;let gold=Math.round((e.level*5+8)*(e.boss?3:1)*(1+s.bless.wealth*.12));let xp=Math.round((e.level*5+9)*(e.boss?2.5:1)*(1+s.bless.wisdom*.10));s.gold+=gold;s.totalGold+=gold;s.totalXP+=xp;s.totalKills++;s.kills[e.name]=(s.kills[e.name]||0)+1;log(s,'Defeated '+e.name+' · +'+gold+' gold, +'+xp+' XP',e.boss?'rare':'good');gainXP(s,xp);
 for(const mark of [10,50])if(s.kills[e.name]>=mark&&!s.claimed[e.name+mark]){s.claimed[e.name+mark]=true;s.ember+=mark===10?1:3;log(s,'Bestiary milestone: '+e.name+' ×'+mark+'.','rare')}
 if(e.boss||rand()<.33)giveLoot(s,rand,e.boss);
 for(const h of s.heroes){const max=stats(s,h).maxHP;h.hp=clamp(h.hp+Math.ceil(max*(e.boss?.5:.22)),0,max)}
 if(e.boss){s.totalClears++;s.clears[s.zone]=(s.clears[s.zone]||0)+1;if(s.clears[s.zone]===1){s.ember+=5+s.zone*2;log(s,'First clear! +'+(5+s.zone*2)+' Ember.','rare');if(s.zone===s.unlocked&&s.unlocked<DUNGEONS.length-1){s.unlocked++;log(s,'Unlocked '+DUNGEONS[s.unlocked].name+'!','rare')}}}
 phase(s,'loot',2);
}
function tick(s,rand=Math.random){migrate(s);if(!s.running)return {damage:0};s.seconds++;if(s.phase!=='fight'){s.phaseLeft--;if(s.phaseLeft<=0)advancePhase(s);return {damage:0}}
 s.round++;let total=0;let used=[];for(const h of s.heroes){if(h.hp<=0)continue;let st=stats(s,h),d=def(h),hit=Math.max(1,Math.round(st.atk*(.85+rand()*.3)-s.enemy.def*.55));if(s.round%3===0){if(h.id==='healer'){const target=s.heroes.filter(x=>x.hp>0).sort((a,b)=>a.hp/stats(s,a).maxHP-b.hp/stats(s,b).maxHP)[0];if(target){target.hp=Math.min(stats(s,target).maxHP,target.hp+Math.round(st.atk*1.7+8));used.push('Dawnlight')}}else{hit=Math.round(hit*(h.id==='mage'?1.85:1.5));used.push(d.ability)}}if(rand()<.08)hit=Math.ceil(hit*1.5);total+=hit;s.enemy.hp-=hit;if(s.enemy.hp<=0)break}
 if(s.enemy.hp<=0){victory(s,rand);return {damage:total,defeated:true,used}}
 const live=s.heroes.filter(h=>h.hp>0),target=live.find(h=>h.id==='sword')&&rand()<.62?live.find(h=>h.id==='sword'):live[Math.floor(rand()*live.length)];
 if(target){let harm=Math.max(1,Math.round(s.enemy.atk*(.8+rand()*.4)-stats(s,target).def*.65));target.hp=Math.max(0,target.hp-harm);if(s.enemy.boss&&s.round%4===0){for(const a of live.filter(h=>h!==target)){a.hp=Math.max(0,a.hp-Math.max(1,Math.round(harm*.28)))}used.push('Boss sweep')}}
 if(s.heroes.every(h=>h.hp<=0)){s.retreats++;s.failed=true;phase(s,'exit',6);log(s,'The party retreats to Lantern Refuge. Permanent progress retained.','bad')}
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
function valid(s){return !!(s&&s.version===1&&Number.isInteger(s.zone)&&s.zone>=0&&s.zone<DUNGEONS.length&&Number.isInteger(s.unlocked)&&s.unlocked>=s.zone&&s.unlocked<DUNGEONS.length&&s.heroes?.length===4&&s.heroes.every((h,i)=>h.id===HEROES[i].id&&Number.isFinite(h.hp)&&Number.isFinite(h.level)&&Array.isArray(h.skills)&&h.gear)&&s.enemy&&Number.isFinite(s.enemy.hp)&&Number.isFinite(s.gold)&&Number.isFinite(s.ember)&&s.bless&&Array.isArray(s.bag)&&s.clears&&s.kills&&s.claimed&&Array.isArray(s.log)&&[1,2,4].includes(s.speed)&&Number.isFinite(s.savedAt))}
const API={HEROES,DUNGEONS,BLESSINGS,SAVE_KEY,WORLD_POINTS,TOWN,PHASES,migrate,setAutoRoute,initial,def,stats,xpNeed,tick,selectZone,buySkill,buyBless,blessingCost,equip,sell,train,trainCost,simulate,valid,gearScore,value,log};
if(typeof module!=='undefined')module.exports=API;else root.EmberEngine=API;
})(globalThis);
