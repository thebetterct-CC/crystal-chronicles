'use strict';
const E=window.EmberEngine,$=id=>document.getElementById(id),fmt=n=>Math.round(n).toLocaleString(),esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state,activeTab='adventure',lastTick=Date.now(),lastSave=Date.now(),toastTimer,hiddenAt=0,animAt=0,lastResult=null,followParty=true,floorView=false;
function load(){try{let data=JSON.parse(localStorage.getItem(E.SAVE_KEY));if(E.valid(data))return E.migrate(data)}catch{}return E.initial()}
state=load();let mapRegion=E.DUNGEONS[state.zone].mapRegion;
function save(){state.savedAt=Date.now();try{localStorage.setItem(E.SAVE_KEY,JSON.stringify(state));lastSave=Date.now()}catch(e){notify('Unable to save in this browser. Export a manual backup.');}}
function notify(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800)}
function backendElapsed(ms){let seconds=Math.floor(ms/1000);if(seconds<2||!state.running)return;let r=E.simulate(state,seconds);if(seconds>=30){$('offlineText').textContent='While you were away ('+Math.min(8,seconds/3600).toFixed(2)+' hours), the company defeated '+fmt(r.kills)+' enemies, cleared '+fmt(r.clears)+' dungeons, earned '+fmt(r.gold)+' gold and recovered '+fmt(r.loot)+' items. '+(r.ember?'Ember earned: '+r.ember+'.':'');if(!$('offlineDialog').open)$('offlineDialog').showModal()}save()}
backendElapsed(Date.now()-state.savedAt);
function ratio(a,b){return Math.max(0,Math.min(100,b?a/b*100:0))}
const pct=(a,b)=>ratio(a,b)+'%';
function meter(a,b,cls=''){return '<div class="meter '+cls+'"><i style="width:'+pct(a,b)+'"></i></div>'}
function portrait(h,size=42){return '<canvas class="portrait" width="'+size+'" height="'+size+'" data-portrait="'+h.id+'" aria-label="'+esc(E.def(h).name)+' portrait"></canvas>'}
const inWorld=()=>['travel','return','rest'].includes(state.phase);
function showTab(name,automatic=false){if(!['adventure','dungeons','party','bag','camp','codex'].includes(name))return;if(!automatic&&['adventure','dungeons'].includes(name))followParty=false;if(name==='dungeons'&&activeTab!=='dungeons')mapRegion=E.DUNGEONS[state.zone].mapRegion;activeTab=name;document.querySelectorAll('.screen').forEach(x=>x.classList.toggle('active',x.id===name));document.querySelectorAll('.nav .tab').forEach(x=>x.classList.toggle('active',x.dataset.tab===name));render();window.scrollTo({top:0,behavior:'instant'})}
function header(){ $('gold').textContent=fmt(state.gold);$('ember').textContent=fmt(state.ember);$('bagBadge').textContent=state.bag.length;$('bagBadge').classList.toggle('visible',state.bag.length>0)}
function renderAdventure(){let d=E.DUNGEONS[state.zone],e=state.enemy;
 const world=['travel','return','rest'].includes(state.phase),f=E.floorPlan(state),r=E.currentRoom(state),n=f.order.length,fn=state.layout.floors.length;
 const roomType={encounter:'Encounter',elite:'Elite encounter',cache:'Treasure cache',shrine:'Sanctuary',stairs:'Guarded stairs',boss:'Boss chamber'}[r.kind];
 const phaseNames={travel:'Travelling to '+d.name,explore:'Exploring room '+(state.stage+1)+' of '+n,fight:roomType+' · Room '+(state.stage+1)+' of '+n,loot:r.kind==='shrine'?'Restoring vitality':'Collecting rewards',descend:'Descending to floor '+(state.floor+2),exit:state.failed?'Retreating to the entrance':'Returning to the entrance',return:'Returning to Lantern Refuge',rest:'Resting at Lantern Refuge'};
 $('regionName').textContent=world?E.WORLD_REGIONS[d.mapRegion].toUpperCase():d.biome.toUpperCase();$('dungeonName').textContent=d.name;$('difficulty').textContent='LV. '+d.lvl;$('encounterName').textContent=phaseNames[state.phase];
 const enemies=state.combat.enemies,alive=enemies.filter(a=>a.hp>0);$('enemyName').textContent=(e.boss?e.name+' · BOSS':e.elite?'Elite encounter':enemies.length===1?e.name:'Enemy group')+' · '+alive.length+'/'+enemies.length;$('enemyHP').style.width=pct(e.hp,e.maxHP);$('enemyHPText').textContent=fmt(Math.max(0,e.hp))+' / '+fmt(e.maxHP)+' HP';document.querySelector('.enemy-hud').hidden=state.phase!=='fight';$('zoneLabel').textContent=world?'AWAITING ENTRY':'FLOOR '+(state.floor+1)+' / '+fn;$('turnLabel').textContent=state.phase==='fight'?'ROUND '+(state.round+1):phaseNames[state.phase].toUpperCase();
 $('followDungeon').textContent='Follow party: '+(followParty?'ON':'OFF');$('floorView').hidden=state.phase!=='fight';$('floorView').textContent=floorView?'View combat':'View floor map';$('combatActions').hidden=state.phase!=='fight';$('combatActions').innerHTML=state.phase==='fight'?state.combat.enemies.map(a=>'<div class="enemy-unit '+(a.hp<=0?'defeated':'')+'"><span>'+esc(a.name)+'</span><strong>'+fmt(a.hp)+' / '+fmt(a.maxHP)+'</strong>'+meter(a.hp,a.maxHP,'red')+'</div>').join(''):'';
 $('runStatus').textContent=state.running?'● '+(state.phase==='fight'?'Battling':state.phase==='rest'?'Resting':'Exploring'):'Ⅱ Paused';$('runStatus').classList.toggle('paused',!state.running);$('pauseBtn').textContent=state.running?'Ⅱ Pause':'▶ Resume';$('speedBtn').textContent='Speed: '+state.speed+'×';$('autoRouteBtn').textContent='Route: '+(state.autoRoute?'AUTO':'FARM');
 const clearedBefore=state.layout.floors.slice(0,state.floor).reduce((sum,a)=>sum+a.order.length,0),roomDone=Math.max(0,Math.min(n,state.roomsDone-clearedBefore));
 $('progressSummary').innerHTML='<span>'+esc(d.name)+'</span><strong>'+state.roomsDone+' / '+E.totalRooms(state)+' rooms</strong>';
 $('floorPips').innerHTML=state.layout.floors.map((floor,i)=>'<div class="floor-chip '+(i<state.floorsDone?'done':'')+' '+(!world&&i===state.floor?'current':'')+'">Floor '+(i+1)+' <span>'+floor.order.length+' rooms</span></div>').join('');
 $('encounterPips').innerHTML=world?'<div class="route-meter"><span>'+esc(phaseNames[state.phase])+'</span>'+meter(state.phaseTotal-state.phaseLeft,state.phaseTotal)+'</div>':Array.from({length:n},(_,i)=>'<div class="pip '+(i<roomDone?'done':i===state.stage?'current':'')+'" title="Room '+(i+1)+'"></div>').join('');
 $('partyMini').innerHTML=state.heroes.map(h=>{let st=E.stats(state,h),def=E.def(h);return '<div class="hero-mini">'+portrait(h)+'<div class="hero-info"><div class="hero-line"><strong>'+def.name+'</strong><span>Lv. '+h.level+'</span></div>'+meter(h.hp,st.maxHP)+'<div class="hero-sub"><span>'+def.job+'</span><span>'+fmt(h.hp)+' / '+fmt(st.maxHP)+' HP</span></div>'+(state.phase==='fight'?'<div class="ai-action" style="color:'+def.color+'">'+esc(state.combat.party.find(a=>a.id===h.id)?.action||'Preparing')+'</div>':'')+'</div></div>'}).join('');
 $('combatLog').innerHTML=state.log.slice(0,8).map(x=>'<div class="log-line '+esc(x.type)+'">'+esc(x.text)+'</div>').join('');
 $('chapterTitle').textContent=d.story;$('chapterText').textContent=d.text;$('battleHint').textContent=state.autoRoute?'Auto route: the company selects the next dungeon based on its level.':'Farm route: '+E.DUNGEONS[state.pinnedZone].name+' after the current trip.'; 
 if(state.queuedZone!==null)$('battleHint').textContent='Next expedition queued: '+E.DUNGEONS[state.queuedZone].name+'.';
}
function range(a,b){return a===b?String(a):a+'–'+b}
function renderDungeons(){ const d=E.DUNGEONS[state.zone],cleared=E.DUNGEONS.filter((_,i)=>state.clears[i]).length;
 $('dungeonCount').textContent=cleared+' / '+E.DUNGEONS.length+' CONQUERED';$('atlasRegion').textContent=E.WORLD_REGIONS[mapRegion];$('atlasStatus').textContent=(state.running?'':'Paused · ')+(state.phase==='travel'?'Travelling to '+d.name:state.phase==='return'?'Returning from '+d.name:state.phase==='rest'?'Resting at Lantern Refuge':'Exploring '+d.name)+' · Expedition '+(state.trips+1);$('followWorld').textContent='Follow party: '+(followParty?'ON':'OFF');$('worldPause').textContent=state.running?'Ⅱ Pause':'▶ Resume';$('worldSpeed').textContent='Speed: '+state.speed+'×';$('autoRouteMap').textContent=state.autoRoute?'Automatic expeditions enabled':'Enable automatic expeditions';$('autoRouteMap').disabled=state.autoRoute;
 $('regionSelector').innerHTML=E.WORLD_REGIONS.map((name,i)=>'<button class="secondary '+(i===mapRegion?'selected-region':'')+'" data-region="'+i+'" aria-pressed="'+(i===mapRegion)+'">'+esc(name)+'</button>').join('');
 $('dungeonList').innerHTML=E.DUNGEONS.map((d,i)=>({d,i})).filter(x=>x.d.mapRegion===mapRegion).map(({d,i})=>'<article class="panel card '+(i>state.unlocked?'locked':i===state.zone?'selected':'')+'"><div class="card-heading"><canvas class="portrait biome-thumb" width="70" height="70" data-terrain="'+d.terrain+'"></canvas><div><span class="tag">'+esc(d.biome)+' · LV. '+d.lvl+'</span><h3>'+esc(d.name)+'</h3><div class="subtle">'+(state.clears[i]?'✓ '+fmt(state.clears[i])+' clears':i>state.unlocked?'Locked':'Not yet conquered')+'</div></div></div><div class="dungeon-size"><span>'+range(d.minFloors,d.maxFloors)+' '+(d.maxFloors===1?'floor':'floors')+'</span><span>'+range(d.minRooms,d.maxRooms)+' rooms / floor</span><span>'+range(d.minFloors*d.minRooms,d.maxFloors*d.maxRooms)+' total</span></div><div class="desc">'+esc(d.desc)+'</div><button class="'+(!state.autoRoute&&i===state.pinnedZone?'secondary':'primary')+'" data-zone="'+i+'" '+(i>state.unlocked||!state.autoRoute&&i===state.pinnedZone?'disabled':'')+'>'+(i>state.unlocked?'Clear previous dungeon':!state.autoRoute&&i===state.pinnedZone?'Farming selected':'Farm this dungeon')+'</button></article>').join('');}
function gearDesc(g){return g.slot==='weapon'?'+'+g.atk+' ATK':'+'+g.def+' DEF · +'+g.hp+' HP'}
function renderParty(){ $('partyList').innerHTML=state.heroes.map(h=>{let d=E.def(h),st=E.stats(state,h);return '<article class="panel hero-card"><div class="card-heading">'+portrait(h,54)+'<div class="card-info"><h3>'+d.name+' <span class="subtle">Lv. '+h.level+'</span></h3><div class="tag">'+d.job+' · '+d.ability+'</div></div><div class="difficulty">'+h.points+' MP</div></div><div class="ai-description"><span>COMBAT AI</span> '+esc(E.AI[h.id].description)+'</div>'+meter(h.xp,E.xpNeed(h),'xp')+'<div class="subtle">'+fmt(h.xp)+' / '+fmt(E.xpNeed(h))+' XP to next level</div><div class="stats"><div class="stat-cell"><small>HP</small><strong>'+fmt(st.maxHP)+'</strong></div><div class="stat-cell"><small>ATTACK</small><strong>'+fmt(st.atk)+'</strong></div><div class="stat-cell"><small>DEFENSE</small><strong>'+fmt(st.def)+'</strong></div></div><div class="subtle">Weapon: '+(h.gear.weapon?esc(h.gear.weapon.name)+' ('+gearDesc(h.gear.weapon)+')':'Starter weapon')+'</div><div class="subtle">Armor: '+(h.gear.armor?esc(h.gear.armor.name)+' ('+gearDesc(h.gear.armor)+')':'Starter armor')+'</div><div class="skill-grid">'+d.skills.map((sk,j)=>'<div class="skill"><div><strong>'+sk[0]+' · '+h.skills[j]+'</strong><small>'+sk[1]+'</small></div><button class="secondary" data-skill="'+h.id+':'+j+'" '+(h.points<1?'disabled':'')+'>+ Rank</button></div>').join('')+'</div><button class="primary wide" data-train="'+h.id+'" '+(state.gold<E.trainCost(h)?'disabled':'')+'>Train +1 MP · '+fmt(E.trainCost(h))+' gold</button></article>'}).join('')}
function renderBag(){ $('bagCount').textContent=state.bag.length+' / 60 ITEMS';$('autoEquipBtn').textContent='Auto-equip: '+(state.autoEquip?'ON':'OFF');$('bagList').innerHTML=state.bag.length?state.bag.slice().reverse().map(g=>{let h=state.heroes.find(x=>x.id===g.hero),cur=h.gear[g.slot],diff=E.gearScore(g)-E.gearScore(cur);return '<article class="panel card"><div class="card-heading"><div class="item-icon '+g.rarity+'-item">'+(g.slot==='weapon'?'⚔':'♜')+'</div><div><h3 class="'+g.rarity+'-item">'+esc(g.name)+'</h3><div class="tag">'+g.rarity.toUpperCase()+' · LV. '+g.level+' · '+E.def(h).name+'</div></div></div><div class="desc">'+gearDesc(g)+' · '+(diff>0?'Upgrade':diff<0?'Weaker than equipped':'Equal equipment')+'</div><div class="actions"><button class="primary" data-equip="'+g.id+'">Equip</button><button class="secondary" data-sell="'+g.id+'">Sell · '+E.value(g)+' gold</button></div></article>'}).join(''):'<div class="panel empty">No unequipped items yet. Keep adventuring to discover loot.</div>'}
function renderCamp(){ $('campList').innerHTML=E.BLESSINGS.map(b=>{let r=state.bless[b.id],cost=E.blessingCost(state,b.id);return '<article class="panel card"><div class="card-heading"><div class="item-icon">'+b.icon+'</div><div><h3>'+b.name+'</h3><span class="tag">RANK '+r+' / '+b.max+'</span></div></div><div class="desc">'+b.desc+'</div><button class="primary" data-bless="'+b.id+'" '+(r>=b.max||state.ember<cost?'disabled':'')+'>'+(r>=b.max?'Max rank':'Upgrade · '+cost+' Ember')+'</button></article>'}).join('');
 $('stats').innerHTML=[['Monsters defeated',state.totalKills],['Dungeons cleared',state.totalClears],['Expeditions departed',state.trips],['Retreats',state.retreats],['Gold earned',state.totalGold],['Items recovered',state.lootCount],['Experience earned per hero',state.totalXP],['Simulated adventure time',Math.floor(state.seconds/60)+'m '+state.seconds%60+'s']].map(([a,b])=>'<div class="stat-row"><span>'+a+'</span><strong>'+ (typeof b==='number'?fmt(b):b)+'</strong></div>').join('')}
function renderCodex(){let entries=E.DUNGEONS.flatMap((d,i)=>[...d.enemies.map(n=>({n,i,b:false})),{n:d.boss,i,b:true}]);$('codexCount').textContent=entries.filter(x=>state.kills[x.n]).length+' / '+entries.length+' DISCOVERED';$('codexList').innerHTML=entries.map(x=>{let k=state.kills[x.n]||0;return '<article class="panel card '+(!k?'locked':'')+'"><div class="card-heading"><canvas class="portrait" width="55" height="55" data-monster="'+x.i+':'+Number(x.b)+'"></canvas><div><h3>'+(k?esc(x.n):'Unknown creature')+'</h3><div class="tag">'+(x.b?'BOSS · ':'')+E.DUNGEONS[x.i].land+'</div></div></div><div class="desc">'+fmt(k)+' defeated · '+(k>=50?'All milestones completed':k>=10?'Next: 50 kills (+3 Ember)':'Next: 10 kills (+1 Ember)')+'</div>'+meter(k,k>=10?50:10)+'</article>'}).join('')}
function render(){if(followParty&&['adventure','dungeons'].includes(activeTab)){const desired=inWorld()?'dungeons':'adventure';if(desired!==activeTab){showTab(desired,true);return}if(activeTab==='dungeons')mapRegion=E.DUNGEONS[state.zone].mapRegion;}header();({adventure:renderAdventure,dungeons:renderDungeons,party:renderParty,bag:renderBag,camp:renderCamp,codex:renderCodex}[activeTab])();paintIcons()}
function refresh(message){if(message)notify(message);save();render()}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(d.tab){showTab(d.tab);return}
 if(d.region!==undefined){followParty=false;mapRegion=+d.region;render();return}
 if(d.zone!==undefined){if(E.selectZone(state,+d.zone)){refresh('Route queued for next trip.')}return}
 if(d.skill){let [id,k]=d.skill.split(':');if(E.buySkill(state,id,+k))refresh('Mastery increased.');return}
 if(d.train){if(E.train(state,d.train))refresh('Mastery point gained.');return}
 if(d.equip){if(E.equip(state,+d.equip))refresh('Equipment updated.');return}
 if(d.sell){if(E.sell(state,+d.sell))refresh('Equipment sold.');return}
 if(d.bless){if(E.buyBless(state,d.bless))refresh('Permanent blessing upgraded.');return}
});
$('pauseBtn').onclick=()=>{state.running=!state.running;lastTick=Date.now();refresh(state.running?'Expedition resumed.':'Expedition paused.')};
$('speedBtn').onclick=()=>{state.speed=state.speed===1?2:state.speed===2?4:1;refresh('Battle speed: '+state.speed+'×')};
function toggleFollow(){followParty=!followParty;render()}
$('followDungeon').onclick=toggleFollow;$('followWorld').onclick=toggleFollow;
$('floorView').onclick=()=>{floorView=!floorView;render()};
$('worldPause').onclick=()=>$('pauseBtn').click();$('worldSpeed').onclick=()=>$('speedBtn').click();
$('routeBtn').onclick=()=>showTab('dungeons');$('autoRouteBtn').onclick=()=>{E.setAutoRoute(state,!state.autoRoute);refresh(state.autoRoute?'Automatic expeditions enabled.':'Farming the current dungeon.')};$('autoRouteMap').onclick=()=>{E.setAutoRoute(state,true);refresh('Automatic expeditions enabled.')};
$('autoEquipBtn').onclick=()=>{state.autoEquip=!state.autoEquip;refresh('Automatic equipment '+(state.autoEquip?'enabled.':'disabled.'))};
$('settings').onclick=()=>{$('settingsDialog').showModal()};$('closeSettings').onclick=()=>$('settingsDialog').close();
$('offlineClose').onclick=()=>$('offlineDialog').close();
$('exportBtn').onclick=()=>{save();const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='emberveil-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);notify('Save exported.')};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async()=>{try{let f=$('importFile').files[0];if(!f)return;let s=JSON.parse(await f.text());if(!E.valid(s))throw Error('Invalid file');if(!confirm('Replace your current adventure with this save?'))return;state=E.migrate(s);state.savedAt=Date.now();lastTick=Date.now();followParty=true;refresh('Save imported.');$('settingsDialog').close();showTab(inWorld()?'dungeons':'adventure',true)}catch(e){notify('Invalid or incompatible save file.')}finally{$('importFile').value=''}};
$('resetBtn').onclick=()=>{if(confirm('Reset all levels, loot, dungeon unlocks and blessings? This cannot be undone.')){state=E.initial();lastTick=Date.now();followParty=true;refresh('New adventure started.');$('settingsDialog').close();showTab('dungeons',true)}};
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();hiddenAt=Date.now()}else{if(hiddenAt)backendElapsed(Date.now()-hiddenAt);hiddenAt=0;lastTick=Date.now();render()}});
window.addEventListener('pagehide',()=>{if(!document.hidden)save()});
setInterval(()=>{if(document.hidden)return;let now=Date.now(),elapsed=now-lastTick,steps=Math.floor(elapsed/1000);if(steps<1)return;lastTick+=steps*1000;if(steps>20){backendElapsed(elapsed);lastTick=now;render();return}if(state.running){for(let i=0;i<steps*state.speed;i++)lastResult=E.tick(state);if(lastResult?.events?.length){animAt=now;let e=$('battleFloat');e.textContent='−'+lastResult.damage;e.classList.remove('show');void e.offsetWidth;e.classList.add('show')}render()}if(now-lastSave>=5000)save()},200);
/* Original pixel-art rendering, no externally sourced game assets. */
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function poly(c,p,color){c.fillStyle=color;c.beginPath();c.moveTo(p[0][0],p[0][1]);p.slice(1).forEach(a=>c.lineTo(a[0],a[1]));c.closePath();c.fill()}
function heroSprite(c,id,x,y,size=1,dead=false){c.save();c.translate(Math.round(x),Math.round(y));c.scale(size,size);if(dead)c.globalAlpha=.4;
 const h=E.HEROES.find(a=>a.id===id), col=h.color, dark={sword:'#775c48',mage:'#66578a',ranger:'#446958',healer:'#8b785b'}[id],skin='#e7ba91',shade='#b77f65',outline='#131a23';
 rect(c,-12,5,25,4,'#15202188');rect(c,-7,-7,14,13,outline);rect(c,-6,-5,5,10,dark);rect(c,1,-5,5,10,dark);rect(c,-8,3,7,4,outline);rect(c,2,3,7,4,outline);
 if(id==='mage'||id==='healer'){poly(c,[[-7,-15],[7,-15],[10,4],[-10,4]],outline);poly(c,[[-6,-13],[6,-13],[8,3],[-8,3]],dark);rect(c,-2,-13,4,16,col);rect(c,-7,-8,14,2,col)}
 else {rect(c,-9,-15,18,13,outline);rect(c,-7,-14,14,10,dark);rect(c,-5,-13,10,7,col);rect(c,-8,-11,3,9,col);rect(c,5,-11,3,9,col);rect(c,-5,-5,10,2,'#3c3c38')}
 rect(c,-7,-26,14,12,outline);rect(c,-5,-24,10,9,skin);rect(c,-5,-18,10,3,shade);rect(c,2,-21,2,2,outline);
 if(id==='sword'){rect(c,-8,-28,16,7,outline);rect(c,-7,-27,14,5,'#a4b9bc');rect(c,-5,-28,10,2,'#dae1d5');rect(c,-1,-22,2,5,'#859698');rect(c,-12,-11,5,11,'#536b71');rect(c,-11,-10,3,8,'#d9b469');rect(c,10,-19,2,19,'#d2e7df');rect(c,10,-20,1,13,'#f9fff0');rect(c,7,-2,8,2,col);rect(c,10,0,2,5,'#634a37')}
 if(id==='mage'){poly(c,[[-10,-24],[-1,-38],[7,-25],[10,-24]],outline);poly(c,[[-8,-25],[-1,-35],[6,-25]],col);rect(c,-10,-24,20,3,dark);rect(c,11,-23,2,29,'#8e7552');rect(c,8,-28,8,8,outline);rect(c,9,-27,6,6,'#83e0dd');rect(c,10,-26,2,2,'#fbffdb')}
 if(id==='ranger'){poly(c,[[-8,-25],[-1,-31],[8,-25],[7,-19],[-8,-19]],outline);poly(c,[[-7,-24],[-1,-29],[7,-24],[6,-20],[-7,-20]],dark);rect(c,-6,-24,11,3,col);poly(c,[[10,-20],[15,-15],[16,-9],[15,-3],[10,2],[12,-7],[12,-13]],'#b58c56');rect(c,10,-19,1,21,'#ebce9d');rect(c,-9,-12,2,15,'#7d5b3d')}
 if(id==='healer'){rect(c,-8,-29,16,8,outline);rect(c,-7,-28,14,7,'#e6d7bc');rect(c,-6,-23,3,10,'#dad6b7');rect(c,5,-23,3,10,'#dad6b7');rect(c,10,-24,2,30,'#ac8453');rect(c,8,-29,6,8,'#e9c675');rect(c,6,-26,10,2,'#e9c675');rect(c,10,-28,2,6,'#fff1b4')}
 c.restore()
}
const PALETTES=[
 ['#18393c','#355652','#617b59','#213e38','#314a35','#719264','#adc384','#203a37'],
 ['#1a253a','#35405a','#64798a','#2d4147','#45514b','#a1afad','#d0c6aa','#26313d'],
 ['#1d2234','#2c3548','#56596b','#28343c','#3f4148','#727a8f','#b3afcc','#252b36'],
 ['#412a34','#733b37','#b85b44','#49363a','#503632','#bf7842','#e2b266','#32292c'],
 ['#172840','#37345c','#6e5b86','#2c3857','#4d476b','#9688b8','#ded4eb','#252e43'],
 ['#211b2e','#493049','#7a5267','#302437','#4c3b46','#9d6f87','#d1a2a9','#2f1b33'],
 ['#142c26','#2a5046','#577b57','#26443b','#3c6049','#83b786','#c0d99b','#203e38'],
 ['#6a482d','#a37943','#d3b26f','#674f35','#917344','#d9b570','#f5d695','#503921'],
 ['#1c3648','#426777','#99c6cf','#2b4d60','#496a7a','#9cd5e4','#e6f4ed','#254352'],
 ['#16394b','#266570','#5ea4ab','#274d5b','#376e78','#eaad84','#f5d2a3','#214352'],
 ['#30273d','#4e3a62','#9c668d','#413049','#594361','#cd87b5','#f1c4e0','#34283d'],
 ['#25314e','#414c75','#829fca','#343b5f','#4c5b83','#94d0ee','#ddd0ff','#22314a'],
 ['#231c33','#503d64','#9278a2','#352943','#594463','#dcbd8e','#e4d4ed','#241a33']
];
function terrain(c,t,w=240,h=115){let p=PALETTES[t],rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},seed=42+t*239;
 rect(c,0,0,w,h,p[0]);for(let i=0;i<9;i++)rect(c,0,i*h*.065,w,h*.07,[p[0],p[0],p[1],p[1],p[1],p[2],p[2],p[2],p[2]][i]);
 if(t===0||t===1||t===4){rect(c,w*.74,h*.12,w*.09,w*.09,p[6]);rect(c,w*.75,h*.10,w*.07,w*.12,p[6]);}
 for(let i=0;i<9;i++){let x=i*w/7-25,y=h*.35+rng()*h*.24;poly(c,[[x,h*.7],[x+w*.12,y],[x+w*.27,h*.7]],p[3]);}
 if(t===0){for(let i=0;i<20;i++){let x=rng()*w,y=h*.13+rng()*h*.33,ht=h*.38+rng()*h*.23;rect(c,x,y,4,ht,'#263d32');poly(c,[[x-15,y+20],[x+2,y-7],[x+18,y+20]],p[3]);poly(c,[[x-12,y+34],[x+2,y+7],[x+16,y+34]],p[3]);rect(c,x-5,y+13,5,4,p[5]);}}
 else{for(let i=0;i<7;i++){let x=8+i*w/6,top=h*.14+rng()*h*.26;rect(c,x,top,w*.065,h*.61-top,p[3]);rect(c,x-2,top,w*.09,4,p[5]);rect(c,x,top+4,2,h*.58-top,p[5]);if(i%2===0)rect(c,x-8,h*.49,w*.13,5,p[3]);}}
 rect(c,0,h*.58,w,h*.42,p[4]);poly(c,[[0,h*.78],[w*.2,h*.61],[w*.8,h*.61],[w,h*.78],[w,h*.98],[0,h*.98]],p[7]);
 for(let i=0;i<135;i++){let x=rng()*w,y=h*.61+rng()*h*.38,sz=1+rng()*4;rect(c,x,y,sz,1,i%5===0?p[5]:i%2?p[4]:p[3]);}
 if(t===0){for(let i=0;i<32;i++){let x=rng()*w,y=h*.61+rng()*h*.36;rect(c,x,y,1,3,p[5]);rect(c,x-1,y+1,3,1,p[5]);}}
 else if(t===3){for(let i=0;i<16;i++){let x=rng()*w,y=h*.62+rng()*h*.36;rect(c,x,y,3,1,p[6]);}}
 else if(t===4){for(let i=0;i<45;i++){let x=rng()*w,y=rng()*h*.5;rect(c,x,y,1,1,p[6]);}}
}
function enemySprite(c,t,boss,x,y,scale=1){c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);const p=PALETTES[t],out='#192029';rect(c,-18,4,36,5,'#10191577');
 if([0,6,10].includes(t)){poly(c,[[-17,3],[-19,-9],[-13,-17],[-6,-22],[0,-19],[7,-26],[15,-17],[19,-5],[15,4]],out);poly(c,[[-15,2],[-17,-9],[-11,-16],[-4,-18],[0,-15],[7,-22],[13,-15],[17,-4],[12,3]],p[5]);rect(c,-9,-12,5,4,p[6]);rect(c,1,-12,5,4,p[6]);rect(c,-12,-5,5,2,p[7]);rect(c,6,-5,4,2,p[7]);if(boss){rect(c,-16,-27,6,32,p[3]);rect(c,11,-31,6,36,p[3]);rect(c,-21,-29,17,6,p[5]);rect(c,6,-32,18,6,p[5]);}}
 else if([1,2,5,7,8,12].includes(t)){poly(c,[[-15,2],[-13,-15],[-9,-23],[-5,-31],[6,-31],[12,-23],[14,-12],[17,3]],out);poly(c,[[-12,1],[-10,-15],[-6,-22],[-3,-28],[5,-28],[9,-21],[11,-9],[14,1]],p[5]);rect(c,-6,-24,12,10,p[3]);rect(c,-5,-21,3,3,p[6]);rect(c,1,-21,3,3,p[6]);rect(c,-9,-12,18,3,p[7]);poly(c,[[10,-10],[20,-22],[22,-18],[14,0]],p[6]);if(boss){rect(c,-11,-32,22,4,p[6]);rect(c,-10,-37,5,5,p[6]);rect(c,-2,-39,4,7,p[6]);rect(c,7,-37,4,5,p[6]);}}
 else{poly(c,[[-19,0],[-16,-16],[-10,-22],[-13,-31],[-4,-25],[6,-26],[17,-34],[13,-21],[19,-17],[18,2]],out);poly(c,[[-16,0],[-13,-15],[-7,-21],[-11,-27],[-3,-22],[6,-23],[15,-30],[11,-19],[16,-15],[15,0]],p[5]);rect(c,-9,-15,5,4,p[6]);rect(c,4,-15,5,4,p[6]);rect(c,-4,-5,8,3,p[7]);if(boss){poly(c,[[-14,-12],[-32,-28],[-25,-3],[-13,2]],p[3]);poly(c,[[14,-12],[32,-28],[25,-3],[13,2]],p[3]);}}
 c.restore()
}
function paintIcons(){document.querySelectorAll('.screen.active canvas[data-portrait]').forEach(cv=>{let c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.imageSmoothingEnabled=false;heroSprite(c,cv.dataset.portrait,cv.width/2,cv.height-6,cv.width/54)});document.querySelectorAll('.screen.active canvas[data-terrain]').forEach(cv=>{let c=cv.getContext('2d');c.imageSmoothingEnabled=false;terrain(c,+cv.dataset.terrain,cv.width,cv.height)});document.querySelectorAll('.screen.active canvas[data-monster]').forEach(cv=>{let c=cv.getContext('2d'),[t,b]=cv.dataset.monster.split(':').map(Number);c.clearRect(0,0,cv.width,cv.height);enemySprite(c,t,!!b,cv.width/2,cv.height-8,.86)})}
/* Overworld and room exploration are original map layouts, driven by engine phases. */
const scene=$('battleCanvas'),ctx=scene.getContext('2d'),worldCv=$('worldMapCanvas'),worldCtx=worldCv.getContext('2d');

function path(c,points,color,width){c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.stroke()}
function lerp(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function onPath(points,t){t=Math.max(0,Math.min(1,t));if(points.length===1)return points[0];const d=points.slice(1).map((b,i)=>Math.hypot(b[0]-points[i][0],b[1]-points[i][1]));let target=t*d.reduce((a,b)=>a+b,0);for(let i=0;i<d.length;i++){if(target<=d[i])return lerp(points[i],points[i+1],d[i]?target/d[i]:0);target-=d[i]}return points[points.length-1]}
function label(c,str,x,y,color='#ece6c8',size=5.8){c.font='bold '+size+'px system-ui';c.textAlign='center';c.fillStyle='#13201ee8';let w=c.measureText(str).width;rect(c,x-w/2-2,y-size+1,w+4,size+2,'#182320d9');c.fillStyle=color;c.fillText(str,x,y);c.textAlign='left'}
function tree(c,x,y,col='#416d51'){rect(c,x-1,y,2,4,'#5c4834');poly(c,[[x-5,y+1],[x,y-9],[x+5,y+1]],'#233f35');poly(c,[[x-4,y-1],[x,y-8],[x+4,y-1]],col);rect(c,x-1,y-4,2,2,'#69925b')}
function mountain(c,x,y){poly(c,[[x-10,y+6],[x-2,y-13],[x+11,y+6]],'#55646d');poly(c,[[x-6,y-3],[x-2,y-13],[x+4,y-3],[x,y-5]],'#d2d3bc');poly(c,[[x-2,y-13],[x+11,y+6],[x+1,y+4]],'#384d55')}
function landmark(c,x,y,i,locked){const col=locked?'#777d79':PALETTES[i][5],base=locked?'#37413f':'#b3baa0';rect(c,x-8,y-8,16,13,'#1c312d');rect(c,x-7,y-7,14,11,base);rect(c,x-9,y-11,4,10,col);rect(c,x+5,y-11,4,10,col);poly(c,[[x-10,y-11],[x-7,y-15],[x-4,y-11]],'#b4775b');poly(c,[[x+4,y-11],[x+7,y-15],[x+10,y-11]],'#b4775b');rect(c,x-3,y-2,6,6,'#263631');rect(c,x-2,y-1,4,5,locked?'#454e48':'#e7c37c');if(locked)rect(c,x-1,y,2,2,'#282d31')}
function routeTo(z){const p=E.WORLD_POINTS[z%6],town=E.TOWN;return [town,[town[0]+15,town[1]-12],[p[0]-8,p[1]+15],p]}
const names=['Mosslight','Moonwell','Catacombs','Cinderpeak','Observatory','Sunless Throne','Whisperfen','Siltglass','Saffron Dunes','Mirage Citadel','Frostbloom','Glacial Tomb','Pearlreef','Stormtide','Sporeheart','Luminous Nexus','Prismfall','Evershade'];
function worldBase(c,region){let seed=191+region*417;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const lands=[['#45664a','#365a45','#686a56','#48596c','#58775a'],['#667a59','#395e51','#b2925b','#73969d','#486e5d'],['#4c7890','#3f6d78','#695779','#55597b','#416579']][region];
rect(c,0,0,240,150,lands[0]);poly(c,[[0,0],[113,0],[124,60],[79,92],[0,78]],lands[1]);poly(c,[[133,0],[240,0],[240,81],[182,76],[150,43]],lands[2]);poly(c,[[132,88],[240,69],[240,150],[106,150]],lands[3]);poly(c,[[0,80],[81,73],[111,150],[0,150]],lands[4]);
for(let i=0;i<380;i++){let x=rnd()*240,y=rnd()*150;rect(c,x,y,2+rnd()*3,1,i%3?'#d5cfa022':'#203d332e')}
path(c,[[124,-10],[113,20],[132,44],[121,66],[91,87],[88,108],[98,151]],region===2?'#244d70':'#31545c',10);path(c,[[124,-10],[113,20],[132,44],[121,66],[91,87],[88,108],[98,151]],'#739ca0',5);path(c,[[123,-10],[112,20],[131,44],[120,66],[90,87],[87,108],[97,151]],'#9bc2b5',1.25);
for(let i=0;i<52;i++){let x=7+rnd()*104,y=7+rnd()*126;if(E.WORLD_POINTS.concat([E.TOWN]).some(p=>Math.hypot(p[0]-x,p[1]-y)<15))continue;if(region===2){rect(c,x-3,y,7,1,'#a5d5dc');rect(c,x,y+3,5,1,'#91c3cf')}else tree(c,x,y,i%3?'#426f4d':'#6d905d')}
for(let i=0;i<21;i++){let x=138+rnd()*99,y=10+rnd()*50;if(E.WORLD_POINTS.some(p=>Math.hypot(p[0]-x,p[1]-y)<15))continue;if(region===1){poly(c,[[x-10,y+3],[x,y-5],[x+10,y+3]],'#d8b678');rect(c,x,y+3,9,1,'#9a7548')}else if(region===2){rect(c,x-1,y-2,2,6,'#ddc0be');poly(c,[[x-4,y-1],[x-2,y-6],[x+3,y-6],[x+5,y-1]],'#d19baa')}else mountain(c,x,y)}
for(let i=0;i<22;i++){let x=137+rnd()*96,y=78+rnd()*60;if(E.WORLD_POINTS.some(p=>Math.hypot(p[0]-x,p[1]-y)<15))continue;if(region===1)mountain(c,x,y);else if(region===2){poly(c,[[x-3,y],[x,y-9],[x+4,y]],'#a9bde0');rect(c,x,y-6,1,4,'#eee3fa')}else{rect(c,x,y,2,5,'#8499a1');rect(c,x-1,y+2,4,1,'#b9c6b0')}}
E.WORLD_POINTS.forEach((p,i)=>{const z=region*6+i;path(c,routeTo(z),'#34483b',5);path(c,routeTo(z),z<=state.unlocked?'#b39b6b':'#7e8a6a',3)});
let [tx,ty]=E.TOWN;for(let [dx,dy] of [[-8,-7],[3,-10],[7,1],[-6,2]]){rect(c,tx+dx-3,ty+dy-4,7,6,'#cfb88c');poly(c,[[tx+dx-5,ty+dy-4],[tx+dx,ty+dy-9],[tx+dx+5,ty+dy-4]],'#8e4d42');rect(c,tx+dx,ty+dy,2,3,'#574837')}
rect(c,tx-1,ty-17,2,8,'#d7c4a0');rect(c,tx+1,ty-17,6,3,'#d9c26b');
label(c,'Lantern Refuge',tx,ty+13,'#f6db9b',6.2);
E.WORLD_POINTS.forEach(([x,y],i)=>{let z=region*6+i,locked=z>state.unlocked;landmark(c,x,y,E.DUNGEONS[z].terrain,locked);if(z===state.zone){c.strokeStyle='#f5d48d';c.lineWidth=1;c.strokeRect(x-11,y-17,22,23)}label(c,names[z],x,y+12,locked?'#c1c6bf':state.clears[z]?'#a4edbc':'#f1e0ab',5.6);if(state.clears[z]){let by=Math.max(17,y-23);c.beginPath();c.arc(x,by,7,0,Math.PI*2);c.fillStyle='#194f39';c.fill();c.strokeStyle='#a6f4bb';c.lineWidth=1.1;c.stroke();path(c,[[x-3.3,by],[x-1,by+2.4],[x+3.7,by-3.2]],'#c4ffcf',1.7)}});
c.fillStyle='#162c2ee8';c.fillRect(0,0,240,10);c.font='bold 5.9px system-ui';c.fillStyle='#d5e1bb';const sub=[['MOSSWOOD','ASHEN MARCH','VEIL BEYOND'],['WHISPERFEN','SUNSCAR','SILVERFROST'],['AZURE COAST','MYCELIAL DEEP','PRISMWILD']][region];c.fillText(sub[0],6,7);c.fillText(sub[1],100,7);c.fillText(sub[2],190,7);
}
function center(r){const cells=E.floorPlan(state).cells,loX=Math.min(...cells.map(a=>a.x)),hiX=Math.max(...cells.map(a=>a.x)),loY=Math.min(...cells.map(a=>a.y)),hiY=Math.max(...cells.map(a=>a.y));return [Math.round(120+(r.x-(loX+hiX)/2)*57),Math.round(74+(r.y-(loY+hiY)/2)*47)]}
function entrance(f){const root=center(f.cells[0]);return [Math.max(8,root[0]-28),root[1]]}
function roomDecor(c,t,x,y,p){
 if([0,6].includes(t)){rect(c,x-1,y,2,5,p[5]);rect(c,x-4,y+1,8,2,p[5]);rect(c,x-2,y-1,4,2,p[6])}
 else if(t===3){rect(c,x-4,y,8,2,'#b86f43');rect(c,x-1,y-3,3,3,'#e8b268')}
 else if([4,8,11].includes(t)){poly(c,[[x-4,y+4],[x,y-5],[x+4,y+4]],p[5]);rect(c,x,y-2,1,4,p[6])}
 else if(t===9){rect(c,x,y-3,2,7,p[5]);rect(c,x-3,y,7,2,p[5]);rect(c,x-3,y-2,2,3,p[6])}
 else if(t===10){rect(c,x,y,2,4,'#edb8a8');poly(c,[[x-4,y],[x-2,y-4],[x+4,y-4],[x+6,y]],p[5]);rect(c,x,y-3,2,1,p[6])}
 else if(t===7){rect(c,x-3,y-2,6,7,p[5]);rect(c,x-2,y-4,4,2,p[6]);rect(c,x-1,y,2,2,p[3])}
 else if(t===12){rect(c,x-4,y-5,8,10,p[3]);rect(c,x-3,y-4,6,3,p[5]);rect(c,x-3,y+1,6,2,p[5])}
 else{rect(c,x-3,y-3,6,6,p[5]);rect(c,x-2,y-2,4,1,p[6])}
}
function roomMap(c,t){let p=PALETTES[t],f=E.floorPlan(state);rect(c,0,0,240,150,p[0]);let seed=(state.layout.seed+state.floor*177+t)>>>0;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<190;i++){let x=rnd()*240,y=rnd()*150;rect(c,x,y,2,2,p[3]+'88')}
const root=center(f.cells[0]);path(c,[entrance(f),root],p[3],12);path(c,[entrance(f),root],p[4],8);
f.cells.forEach(r=>{if(r.parent<0)return;let a=center(f.cells[r.parent]),b=center(r);path(c,[a,b],p[3],12);path(c,[a,b],p[4],8);path(c,[a,b],p[5]+'66',1)});
const done=Math.max(0,Math.min(f.order.length,state.roomsDone-state.layout.floors.slice(0,state.floor).reduce((n,v)=>n+v.order.length,0)));
f.order.forEach((id,i)=>{const r=f.cells[id],[x,y]=center(r),w=[42,46,40][r.shape||0],h=[32,30,35][r.shape||0],visited=i<done,active=i===state.stage,discovered=i<=Math.max(done,state.stage);
rect(c,x-w/2,y-h/2,w,h,discovered?p[3]:'#18272f');rect(c,x-w/2+3,y-h/2+3,w-6,h-6,discovered?p[4]:'#243640');
for(let k=0;k<19;k++){let xx=x-w/2+4+rnd()*(w-8),yy=y-h/2+4+rnd()*(h-8);rect(c,xx,yy,2,1,discovered?p[5]+'44':'#32444a')}
if(discovered){roomDecor(c,t,x-w/2+6,y-h/2+6,p);roomDecor(c,t,x+w/2-7,y+h/2-7,p)}
if(active){c.strokeStyle='#eacb79';c.lineWidth=1.4;c.strokeRect(Math.round(x-w/2),Math.round(y-h/2),w,h)}
const kind={encounter:String(i+1),elite:'ELITE',cache:'CACHE',shrine:'SHRINE',stairs:'STAIRS',boss:'BOSS'}[r.kind];const clr=r.kind==='boss'?'#eea6a0':r.kind==='cache'?'#f4d78f':r.kind==='shrine'?'#8bdcbe':r.kind==='stairs'?'#bad6ee':'#e9d7ad';
if(visited){label(c,'✓ '+kind,x,y+h/2-3,'#a3d6ae',5.6)}
else if(!discovered){label(c,r.kind==='boss'?'BOSS':r.kind==='stairs'?'STAIRS':'?',x,y+2,'#879a99',6.9)}
else{label(c,kind,x,y-h/2+7,clr,6)}
if(r.kind==='stairs'){for(let j=0;j<4;j++)rect(c,x+7,y-2+j*3,8-j,1,p[6]);}
});
let en=entrance(f);rect(c,en[0]-4,en[1]-5,8,10,'#576c65');rect(c,en[0]-2,en[1]-3,4,6,'#e8c77b');label(c,state.floor?'UP':'EXIT',en[0],en[1]-7,'#e8d093',5);
}
function phaseFraction(){if(!state.phaseTotal)return 1;let frac=state.running?Math.max(0,Math.min(.98,(Date.now()-lastTick)/1000*state.speed)):0;return Math.max(0,Math.min(1,(state.phaseTotal-state.phaseLeft+frac)/state.phaseTotal))}
function partyAt(c,point,scale=.4,combat=false){let elapsed=Date.now()-animAt,shift=combat&&state.running&&elapsed<250?2:0;let bob=state.running?Math.sin(Date.now()/140)*.8:0;let formation=combat?[[-5,3],[-13,-4],[-12,8],[-20,3]]:[[0,0],[-7,4],[-14,0],[-21,4]];for(let i=3;i>=0;i--){let h=state.heroes[i],o=formation[i];heroSprite(c,h.id,point[0]+o[0]+shift,point[1]+o[1]+bob,scale,h.hp<=0)}}
function drawWorld(c,party=true,region=E.DUNGEONS[state.zone].mapRegion){worldBase(c,region);if(region!==E.DUNGEONS[state.zone].mapRegion||!party)return;let pt=E.TOWN,frac=phaseFraction(),route=routeTo(state.zone);if(state.phase==='travel')pt=onPath(route,frac);else if(state.phase==='return')pt=onPath(route,1-frac);else if(state.phase!=='rest')pt=onPath(route,.85);const yy=Math.min(135,pt[1]+23);partyAt(c,[pt[0]+3,yy],.35);label(c,'PARTY',pt[0]-3,Math.min(145,yy+10),'#f3dea1',5.5)}
function drawDungeon(c){let t=E.DUNGEONS[state.zone].terrain,f=E.floorPlan(state),r=E.currentRoom(state),p=center(r),fraction=phaseFraction(),pt=[p[0]+3,p[1]+6];roomMap(c,t);
 if(state.phase==='explore'){let route=state.stage?E.roomPath(f,f.order[state.stage-1],r.id).map(id=>center(f.cells[id])):[entrance(f),p];pt=onPath(route,fraction);pt=[Math.max(21,pt[0]+Math.min(12,(1-fraction)*12)+2),pt[1]+6]}
 if(state.phase==='exit'){let route=E.roomPath(f,r.id,0).map(id=>center(f.cells[id])).concat([entrance(f)]);pt=onPath(route,fraction);pt=[Math.max(21,pt[0]),pt[1]+5]}
 if(state.phase==='fight'){const e=state.combat.enemies.filter(a=>a.hp>0)[0];if(e)enemySprite(c,t,e.boss,p[0]+13,p[1]+8,e.boss?.53:.38)}
 if(state.phase==='loot'&&r.kind!=='shrine'){rect(c,p[0]+9,p[1]+4,8,6,'#a77c40');rect(c,p[0]+8,p[1]+2,10,3,'#f5d482');rect(c,p[0]+12,p[1]+5,2,2,'#fff2bf')}
 if(state.phase==='loot'&&r.kind==='shrine'){rect(c,p[0]+5,p[1]-3,3,11,'#b0f0c1');rect(c,p[0]+1,p[1]+1,11,3,'#b0f0c1')}
 if(state.phase==='descend')label(c,'DESCENDING',p[0],p[1]-10,'#e9d7ad',5);
 partyAt(c,pt,.36,state.phase==='fight');
}
function drawWaiting(c){let t=E.DUNGEONS[state.zone].terrain,p=PALETTES[t];rect(c,0,0,240,150,p[0]);for(let i=0;i<38;i++){let x=(i*73)%240,y=(i*43)%150;rect(c,x,y,2,2,p[3])}landmark(c,120,68,t,false);label(c,E.DUNGEONS[state.zone].name,120,89,'#f2d593',9);label(c,state.phase==='travel'?'The company is travelling':state.phase==='return'?'The company is returning':'The company is resting',120,108,'#bdd5cb',7);label(c,'Visit World to follow the journey',120,121,'#acccc1',6)}
function drawArena(c){
 const t=E.DUNGEONS[state.zone].terrain,p=PALETTES[t],combat=state.combat;
 rect(c,0,0,240,150,p[0]);rect(c,7,15,226,116,p[3]);rect(c,12,20,216,106,p[4]);
 let seed=(state.layout.seed+state.stage*517)>>>0;for(let i=0;i<170;i++){seed=(seed*1664525+1013904223)>>>0;let x=14+seed%211;seed=(seed*1664525+1013904223)>>>0;let y=22+seed%101;rect(c,x,y,2,1,i%3?p[5]+'44':p[7]+'66')}
 for(let x=17;x<230;x+=22){roomDecor(c,t,x,23,p);roomDecor(c,t,x,124,p)}
 rect(c,4,62,8,23,p[5]);rect(c,228,62,8,23,p[5]);label(c,'FLOOR '+(state.floor+1)+' · ROOM '+(state.stage+1),120,12,'#efd9a2',7);
 let f=state.running?Math.min(1,Math.max(0,(Date.now()-lastTick)/500*state.speed)):1;const pos=a=>[22+(a.px+(a.x-a.px)*f)*1.96,45+(a.py+(a.y-a.py)*f)*1.02];
 const units=[...combat.party.map(a=>({a,h:state.heroes.find(h=>h.id===a.id)})),...combat.enemies.map(a=>({a,e:a}))].sort((a,b)=>pos(a.a)[1]-pos(b.a)[1]);
 const eventAge=Date.now()-animAt;const show=eventAge<700&&state.running;
 if(show)combat.events.forEach(ev=>{let from=units.find(u=>u.a.id===ev.from),to=units.find(u=>u.a.id===ev.to);if(!from||!to)return;let a=pos(from.a),b=pos(to.a);path(c,[[a[0],a[1]-11],[b[0],b[1]-11]],ev.type==='heal'?'#b9ffd5aa':ev.type==='hurt'?'#dc7b7a88':ev.skill==='Starfire'?'#d6b1ffbb':'#efd9a188',ev.skill?1.8:.8)});
 for(const {a,h,e} of units){let [x,y]=pos(a);let hp=h?h.hp:e.hp,max=h?E.stats(state,h).maxHP:e.maxHP;if(hp<=0&&e){rect(c,x-5,y-1,10,2,p[7]);continue}if(h)heroSprite(c,h.id,x,y,.64,hp<=0);else enemySprite(c,t,e.boss,x,y,e.boss?.9:e.elite?.68:.56);
  if(hp>0){rect(c,x-11,y+5,22,3,'#162022');rect(c,x-11,y+5,22*ratio(hp,max)/100,3,h?'#88d5b1':'#dc8477');label(c,h?E.def(h).name:e.name,x,h?y+15:Math.max(18,y-(e.boss?37:25)),h?E.def(h).color:'#efe0ca',5.6)}else label(c,'DOWN',x,y+11,'#c99999',5.5);
  if(show){const impact=combat.events.filter(ev=>ev.to===a.id);if(impact.length){const heal=impact.filter(ev=>ev.type==='heal').reduce((n,ev)=>n+ev.amount,0),dmg=impact.filter(ev=>ev.type!=='heal').reduce((n,ev)=>n+ev.amount,0),ys=y-(e?(e.boss?46:34):29)-eventAge/120;if(dmg)label(c,'−'+dmg,x,ys,'#ffdf9a',7);if(heal)label(c,'+'+heal,x,ys-(dmg?9:0),'#adf5c8',7)}}
 }
}
let lastDraw=0;
function draw(now=0){if(!document.hidden&&now-lastDraw>65){lastDraw=now;const mapMode=['travel','return','rest'].includes(state.phase);if(activeTab==='adventure'){ctx.save();ctx.scale(2,2);ctx.imageSmoothingEnabled=false;mapMode?drawWaiting(ctx):state.phase==='fight'&&!floorView?drawArena(ctx):drawDungeon(ctx);ctx.restore()}else if(activeTab==='dungeons'){worldCtx.save();worldCtx.scale(2,2);worldCtx.imageSmoothingEnabled=false;drawWorld(worldCtx,true,mapRegion);worldCtx.restore()}}requestAnimationFrame(draw)}
render();save();requestAnimationFrame(draw);
