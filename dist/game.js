'use strict';
const E=window.EmberEngine,S=window.CrystalSaves,$=id=>document.getElementById(id),fmt=n=>Math.round(n).toLocaleString(),esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=null,activeSlot=null,activeTab='adventure',lastTick=Date.now(),lastSave=Date.now(),toastTimer,hiddenAt=0,animAt=0,lastResult=null,followParty=true,floorView=false,selectedHero=null,heroPanel='gear',gearFilter='all',partySignature='',mapRegion=0,titleMode='home',pendingSlot=null;
let storage;try{storage=window.localStorage}catch{storage={getItem(){throw Error('Storage unavailable')},setItem(){throw Error('Storage unavailable')}}}
const migration=S.migrateLegacy(storage);
function notify(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800)}
function save(){if(!state||activeSlot===null)return true;if(S.write(storage,activeSlot,state)){lastSave=Date.now();return true}notify('Unable to save in this browser. Export a manual backup.');return false}
function backendElapsed(ms){let seconds=Math.floor(ms/1000);if(!state||seconds<2||!state.running)return;let r=E.simulate(state,seconds);if(seconds>=30){$('offlineText').textContent='While you were away ('+Math.min(8,seconds/3600).toFixed(2)+' hours), the company defeated '+fmt(r.kills)+' enemies, cleared '+fmt(r.clears)+' dungeons, earned '+fmt(r.gold)+' gold and recovered '+fmt(r.loot)+' items. '+(r.sold?'Auto-sold '+fmt(r.sold)+' items for '+fmt(r.saleGold)+' gold. ':'')+(r.ember?'Ember earned: '+r.ember+'.':'');if(!$('offlineDialog').open)$('offlineDialog').showModal()}save()}
function renderTitle(mode='home'){
 titleMode=mode;const slots=S.slots(storage),saved=slots.filter(a=>a.status==='saved').length;
 $('titleHome').hidden=mode!=='home';$('titleSlots').hidden=!['new','continue'].includes(mode);$('titleClosed').hidden=mode!=='closed';$('titleCreator').hidden=mode!=='creator';document.querySelector('.title-shell').classList.toggle('creator-mode',mode==='creator');
 $('savedCount').textContent=saved+' / 3 saves';$('continueChoice').disabled=saved===0;
 const notice=migration.status==='migrated'?'Your previous adventure has been moved into Save 1.':migration.status==='damaged'?'The old save could not be read. Your original data has been kept.':migration.status==='unavailable'?'Local storage is unavailable. Enable browser storage to save progress.':'';
 $('titleNotice').textContent=notice;$('titleNotice').hidden=!notice;
 if(mode==='new'||mode==='continue'){
  $('slotHeading').textContent=mode==='new'?'Start a new adventure':'Continue adventure';
  $('slotHelp').textContent=mode==='new'?'Choose an empty slot, or confirm before replacing an existing adventure.':'Each save has its own characters, loot and offline progress.';
  $('slotCards').innerHTML=slots.map(a=>{const s=a.state,available=mode==='new'||a.status==='saved';
   return '<button class="save-card '+(a.status==='saved'?'filled':'')+'" data-save-slot="'+a.slot+'" '+(available?'':'disabled')+'><div class="save-number">SAVE '+a.slot+'</div><div class="save-content">'+(s?'<strong>'+esc(E.DUNGEONS[s.zone].name)+'</strong><span>Party Lv. '+Math.min(...s.heroes.map(h=>h.level))+' · '+Object.values(s.clears).filter(Boolean).length+'/'+E.DUNGEONS.length+' conquered</span><span class="save-party">'+esc(s.heroes.map(h=>E.def(h).name).join(' · '))+'</span><span class="save-date">'+esc(new Date(s.savedAt).toLocaleString([], {dateStyle:'medium',timeStyle:'short'}))+'</span>':a.status==='damaged'?'<strong>Unreadable save</strong><span>Replace only if you want a new adventure.</span>':'<strong>Empty slot</strong><span>Ready for a new adventure</span>')+'</div><span class="save-slot-action">'+(a.status==='saved'?(mode==='new'?'Replace':'Continue'):a.status==='damaged'?'Replace':'New')+'</span></button>'
  }).join('')
 }
 window.scrollTo({top:0,behavior:'instant'});
}
function leaveGame(mode='home'){
 if(state&&!save())return;
 if($('settingsDialog').open)$('settingsDialog').close();if($('offlineDialog').open)$('offlineDialog').close();
 state=null;activeSlot=null;hiddenAt=0;lastResult=null;document.body.classList.add('at-title');renderTitle(mode);
 if(mode==='closed'&&window.opener){try{window.close()}catch{}}
}
function launchGame(data,slot,continuing){
 state=E.migrate(data);activeSlot=slot;lastTick=Date.now();hiddenAt=0;lastSave=lastTick;animAt=0;lastResult=null;followParty=true;floorView=false;selectedHero=null;heroPanel='gear';gearFilter='all';partySignature='';mapRegion=E.DUNGEONS[state.zone].mapRegion;
 document.body.classList.remove('at-title');$('gameSubtitle').textContent='THE SHATTERED DAWN · SAVE '+slot;
 if(continuing)backendElapsed(Date.now()-state.savedAt);save();showTab(inWorld()?'dungeons':'adventure',true)
}
function chooseSave(slot){
 const entry=S.inspect(storage,slot);
 if(titleMode==='continue'){const data=S.read(storage,slot);if(data)launchGame(data,slot,true);else{notify('This save could not be loaded.');renderTitle('continue')}return}
 if(titleMode==='new'){pendingSlot=slot;showCreator(slot)}
}
function showCreator(slot){
 const defaults=E.HEROES;renderTitle('creator');
 $('creationCards').innerHTML=defaults.map((h,i)=>'<div class="creation-card"><div class="creation-preview"><canvas width="66" height="78" class="portrait creation-portrait" id="createPortrait'+i+'" aria-label="Class preview"></canvas><div><div class="eyebrow">ADVENTURER '+(i+1)+'</div><strong id="createRole'+i+'"></strong><div class="subtle" id="createAbility'+i+'"></div></div></div><label for="createName'+i+'">Name<input id="createName'+i+'" maxlength="24" required value="'+esc(h.name)+'" autocomplete="off"></label><label for="createClass'+i+'">Class<select id="createClass'+i+'">'+E.HEROES.map(c=>'<option value="'+c.id+'" '+(c.id===h.id?'selected':'')+'>'+c.job+'</option>').join('')+'</select></label><div class="create-stats" id="createStats'+i+'"></div><div class="create-desc" id="createDesc'+i+'"></div></div>').join('');
 $('beginAdventure').textContent='Begin Adventure · Save '+slot;
 for(let i=0;i<4;i++)$('createClass'+i).onchange=updateCreation;updateCreation()
}
function updateCreation(){
 const classes=[];
 for(let i=0;i<4;i++){const c=E.HEROES.find(h=>h.id===$('createClass'+i).value),cv=$('createPortrait'+i),ctx=cv.getContext('2d');classes.push(c.id);ctx.clearRect(0,0,66,78);ctx.imageSmoothingEnabled=false;heroSprite(ctx,c.id,33,65,1.65);$('createRole'+i).textContent=c.job;$('createAbility'+i).textContent=E.ABILITIES[c.id].length+' active abilities';$('createStats'+i).textContent=c.hp+' HP · '+c.atk+' ATK · '+c.def+' DEF';$('createDesc'+i).textContent=E.AI[c.id].description+' '+E.ABILITIES[c.id].map(a=>a.name).join(' · ')}
 const needs=[];if(!classes.includes('sword'))needs.push('no Vanguard');if(!classes.includes('healer'))needs.push('no Luminary');$('compositionNote').textContent=needs.length?'Party note: '+needs.join(' and ')+'. This is allowed, but survival may be harder.':'Your party has frontline protection and healing.';
}
$('creationForm').addEventListener('submit',e=>{e.preventDefault();if(titleMode!=='creator'||pendingSlot===null)return;const roster=Array.from({length:4},(_,i)=>({name:$('createName'+i).value.trim(),classId:$('createClass'+i).value}));if(!E.validRoster(roster)){notify('Enter four valid names (1–24 characters; no angle brackets or ampersands).');return}const entry=S.inspect(storage,pendingSlot);if(entry.status!=='empty'&&!confirm('Replace Save '+pendingSlot+' with this new party? Its current progress will be lost.'))return;const data=S.startNew(storage,pendingSlot,entry.status!=='empty',Date.now(),roster);if(!data){notify('Unable to create this save. Check browser storage.');return}const slot=pendingSlot;pendingSlot=null;launchGame(data,slot,false)});
function ratio(a,b){return Math.max(0,Math.min(100,b?a/b*100:0))}
const pct=(a,b)=>ratio(a,b)+'%';
function meter(a,b,cls=''){return '<div class="meter '+cls+'"><i style="width:'+pct(a,b)+'"></i></div>'}
function portrait(h,size=42){return '<canvas class="portrait" width="'+size+'" height="'+size+'" data-portrait="'+h.id+'" aria-label="'+esc(E.def(h).name)+' portrait"></canvas>'}
const inWorld=()=>['travel','return','rest'].includes(state.phase);
function showTab(name,automatic=false){if(!state)return;if(!['adventure','dungeons','party','camp','codex'].includes(name))return;if(!automatic&&['adventure','dungeons'].includes(name))followParty=false;if(name==='party'&&activeTab!=='party'){selectedHero=null;heroPanel='gear';gearFilter='all';partySignature=''}if(name==='dungeons'&&activeTab!=='dungeons')mapRegion=E.DUNGEONS[state.zone].mapRegion;activeTab=name;document.querySelectorAll('.screen').forEach(x=>x.classList.toggle('active',x.id===name));document.querySelectorAll('.nav .tab').forEach(x=>x.classList.toggle('active',x.dataset.tab===name));render();window.scrollTo({top:0,behavior:'instant'})}
function header(){ $('gold').textContent=fmt(state.gold);$('ember').textContent=fmt(state.ember)}
function renderAdventure(){let d=E.DUNGEONS[state.zone],e=state.enemy;
 const world=['travel','return','rest'].includes(state.phase),f=E.floorPlan(state),r=E.currentRoom(state),n=f.order.length,fn=state.layout.floors.length;
 const roomType={encounter:'Encounter',elite:'Elite encounter',cache:'Treasure cache',shrine:'Sanctuary',stairs:'Guarded stairs',boss:'Boss chamber'}[r.kind];
 const phaseNames={travel:'Travelling to '+d.name,explore:'Exploring room '+(state.stage+1)+' of '+n,fight:roomType+' · Room '+(state.stage+1)+' of '+n,loot:r.kind==='shrine'?'Restoring vitality':'Collecting rewards',descend:'Descending to floor '+(state.floor+2),exit:state.failed?'Retreating to the entrance':'Returning to the entrance',return:'Returning to Lantern Refuge',rest:'Resting at Lantern Refuge'};
 $('regionName').textContent=world?E.WORLD_REGIONS[d.mapRegion].toUpperCase():d.biome.toUpperCase();$('dungeonName').textContent=d.name;$('difficulty').textContent='LV. '+d.lvl;$('encounterName').textContent=phaseNames[state.phase];
 const enemies=state.combat.enemies,alive=enemies.filter(a=>a.hp>0);$('enemyName').textContent=(e.boss?e.name+' · BOSS':e.elite?'Elite encounter':enemies.length===1?e.name:'Enemy group')+' · '+alive.length+'/'+enemies.length;$('enemyHP').style.width=pct(e.hp,e.maxHP);$('enemyHPText').textContent=fmt(Math.max(0,e.hp))+' / '+fmt(e.maxHP)+' HP';document.querySelector('.enemy-hud').hidden=state.phase!=='fight';$('zoneLabel').textContent=world?'AWAITING ENTRY':'FLOOR '+(state.floor+1)+' / '+fn;$('turnLabel').textContent=state.phase==='fight'?'ROUND '+(state.round+1):phaseNames[state.phase].toUpperCase();
 $('followDungeon').textContent='Follow party: '+(followParty?'ON':'OFF');$('floorView').hidden=state.phase!=='fight';$('floorView').textContent=floorView?'View combat':'View floor map';$('combatActions').hidden=state.phase!=='fight';$('combatActions').innerHTML=state.phase==='fight'?state.combat.enemies.map(a=>'<div class="enemy-unit '+(a.hp<=0?'defeated':'')+'"><span>'+esc(a.name)+(a.chill?' · Chilled':'')+(a.mark?' · Marked':'')+'</span><strong>'+fmt(a.hp)+' / '+fmt(a.maxHP)+'</strong>'+meter(a.hp,a.maxHP,'red')+'</div>').join(''):'';
 $('runStatus').textContent=state.running?'● '+(state.phase==='fight'?'Battling':state.phase==='rest'?'Resting':'Exploring'):'Ⅱ Paused';$('runStatus').classList.toggle('paused',!state.running);$('pauseBtn').textContent=state.running?'Ⅱ Pause':'▶ Resume';$('speedBtn').textContent='Speed: '+state.speed+'×';$('autoRouteBtn').textContent='Route: '+(state.autoRoute?'AUTO':'FARM');
 const clearedBefore=state.layout.floors.slice(0,state.floor).reduce((sum,a)=>sum+a.order.length,0),roomDone=Math.max(0,Math.min(n,state.roomsDone-clearedBefore));
 $('progressSummary').innerHTML='<span>'+esc(d.name)+'</span><strong>'+state.roomsDone+' / '+E.totalRooms(state)+' rooms</strong>';
 $('floorPips').innerHTML=state.layout.floors.map((floor,i)=>'<div class="floor-chip '+(i<state.floorsDone?'done':'')+' '+(!world&&i===state.floor?'current':'')+'">Floor '+(i+1)+' <span>'+floor.order.length+' rooms</span></div>').join('');
 $('encounterPips').innerHTML=world?'<div class="route-meter"><span>'+esc(phaseNames[state.phase])+'</span>'+meter(state.phaseTotal-state.phaseLeft,state.phaseTotal)+'</div>':Array.from({length:n},(_,i)=>'<div class="pip '+(i<roomDone?'done':i===state.stage?'current':'')+'" title="Room '+(i+1)+'"></div>').join('');
 $('partyMini').innerHTML=state.heroes.map(h=>{let st=E.stats(state,h),def=E.def(h),combatant=state.combat.party.find(a=>a.id===h.id);return '<div class="hero-mini">'+portrait(h)+'<div class="hero-info"><div class="hero-line"><strong>'+esc(def.name)+'</strong><span>Lv. '+h.level+'</span></div>'+meter(h.hp,st.maxHP)+'<div class="hero-sub"><span>'+def.job+'</span><span>'+fmt(h.hp)+' / '+fmt(st.maxHP)+' HP</span></div>'+(state.phase==='fight'?'<div class="ai-action" style="color:'+def.color+'">'+esc(combatant?.action||'Preparing')+(h.hp>0&&combatant?.guard?' <span class="combat-buff">Guard</span>':'')+(h.hp>0&&combatant?.ward?' <span class="combat-buff">Ward</span>':'')+'</div>':'')+'</div></div>'}).join('');
 $('combatLog').innerHTML=state.log.slice(0,8).map(x=>'<div class="log-line '+esc(x.type)+'">'+esc(x.text)+'</div>').join('');
 $('chapterTitle').textContent=d.story;$('chapterText').textContent=d.text;$('battleHint').textContent=state.autoRoute?'Auto route: the company selects the next dungeon based on its level.':'Farm route: '+E.DUNGEONS[state.pinnedZone].name+' after the current trip.'; 
 if(state.queuedZone!==null)$('battleHint').textContent='Next expedition queued: '+E.DUNGEONS[state.queuedZone].name+'.';
}
function range(a,b){return a===b?String(a):a+'–'+b}
function renderDungeons(){ const d=E.DUNGEONS[state.zone],cleared=E.DUNGEONS.filter((_,i)=>state.clears[i]).length;
 $('dungeonCount').textContent=cleared+' / '+E.DUNGEONS.length+' CONQUERED';$('atlasRegion').textContent=E.WORLD_REGIONS[mapRegion];$('atlasStatus').textContent=(state.running?'':'Paused · ')+(state.phase==='travel'?'Travelling to '+d.name:state.phase==='return'?'Returning from '+d.name:state.phase==='rest'?'Resting at Lantern Refuge':'Exploring '+d.name)+' · Expedition '+(state.trips+1);$('followWorld').textContent='Follow party: '+(followParty?'ON':'OFF');$('worldPause').textContent=state.running?'Ⅱ Pause':'▶ Resume';$('worldSpeed').textContent='Speed: '+state.speed+'×';$('autoRouteMap').textContent=state.autoRoute?'Automatic expeditions enabled':'Enable automatic expeditions';$('autoRouteMap').disabled=state.autoRoute;
 $('regionSelector').innerHTML=E.WORLD_REGIONS.map((name,i)=>'<button class="secondary '+(i===mapRegion?'selected-region':'')+'" data-region="'+i+'" aria-pressed="'+(i===mapRegion)+'">'+esc(name)+'</button>').join('');
 $('dungeonList').innerHTML=E.DUNGEONS.map((d,i)=>({d,i})).filter(x=>x.d.mapRegion===mapRegion).map(({d,i})=>'<article class="panel card '+(i>state.unlocked?'locked':i===state.zone?'selected':'')+'"><div class="card-heading"><canvas class="portrait biome-thumb" width="70" height="70" data-terrain="'+d.terrain+'"></canvas><div><span class="tag">'+esc(d.biome)+' · LV. '+d.lvl+'</span><h3>'+esc(d.name)+'</h3><div class="subtle">'+(state.clears[i]?'✓ '+fmt(state.clears[i])+' clears':i>state.unlocked?'Locked':'Not yet conquered')+'</div></div></div><div class="dungeon-size"><span>'+range(d.minFloors,d.maxFloors)+' '+(d.maxFloors===1?'floor':'floors')+'</span><span>'+range(d.minRooms,d.maxRooms)+' rooms / floor</span><span>'+range(d.minFloors*d.minRooms,d.maxFloors*d.maxRooms)+' total</span></div><div class="desc">'+esc(d.desc)+'</div><button class="'+(!state.autoRoute&&i===state.pinnedZone?'secondary':'primary')+'" data-zone="'+i+'" '+(i>state.unlocked||!state.autoRoute&&i===state.pinnedZone?'disabled':'')+'>'+(i>state.unlocked?'Clear previous dungeon':!state.autoRoute&&i===state.pinnedZone?'Farming selected':'Farm this dungeon')+'</button></article>').join('');}
function gearDesc(g){return [['ATK',g.atk],['DEF',g.def],['HP',g.hp]].filter(([,n])=>n>0).map(([label,n])=>'+'+fmt(n)+' '+label).join(' · ')||'No bonus stats'}
function gearRarity(g){return g?['common','uncommon','rare'].includes(g.rarity)?g.rarity:'common':'empty'}
function slotTitle(id){return E.EQUIPMENT_SLOTS.find(slot=>slot.id===id)?.name||id}
function itemIcon(g,slot){return '<span class="item-icon '+gearRarity(g)+'-item" aria-hidden="true"><canvas class="gear-icon" data-gear-icon="'+slot+'" data-gear-rarity="'+gearRarity(g)+'" width="24" height="24"></canvas></span>'}
function compareStats(h,g){const delta=E.gearComparison(state,h,g);if(!delta)return '';const entries=[['ATK',delta.atk],['DEF',delta.def],['HP',delta.maxHP]].filter(([,n])=>n!==0);return entries.length?entries.map(([label,n])=>'<span class="gear-delta '+(n>0?'gain':'loss')+'">'+(n>0?'+':'')+fmt(n)+' '+label+'</span>').join(''):'<span class="gear-delta">No stat change</span>'}
function rosterMarkup(){return state.heroes.map(h=>{const d=E.def(h),st=E.stats(state,h),available=state.bag.filter(g=>g.hero===h.id&&E.gearScore(g)>E.gearScore(h.gear[g.slot])).length,equipped=E.EQUIPMENT_SLOTS.filter(slot=>h.gear[slot.id]).length;return '<button class="roster-row" data-hero="'+h.id+'">'+portrait(h,64)+'<div class="roster-main"><div class="roster-name"><strong>'+esc(d.name)+'</strong><span>Lv. '+h.level+'</span></div><div class="roster-job">'+d.job+'</div>'+meter(h.hp,st.maxHP)+'<div class="roster-hp">'+fmt(h.hp)+' / '+fmt(st.maxHP)+' HP</div></div><div class="roster-summary"><span>'+equipped+'/'+E.EQUIPMENT_SLOTS.length+' equipped</span><span>'+h.points+' MP</span>'+(available?'<span class="gear-upgrade">▲ '+available+' upgrade'+(available===1?'':'s')+'</span>':'')+'</div><span class="roster-open" aria-hidden="true">›</span></button>'}).join('')}
function renderEquipment(h){const d=E.def(h),st=E.stats(state,h),gear=state.bag.filter(g=>g.hero===h.id&&(gearFilter==='all'||g.slot===gearFilter)).sort((a,b)=>(Number(E.gearScore(b)>E.gearScore(h.gear[b.slot]))-Number(E.gearScore(a)>E.gearScore(h.gear[a.slot])))||b.level-a.level||E.gearScore(b)-E.gearScore(a)||b.id-a.id);
 const count=state.bag.filter(g=>g.hero===h.id).length,auto=E.autoEquipEnabled(state,h);
 const tiles=Object.fromEntries(E.EQUIPMENT_SLOTS.map(slot=>{const g=h.gear[slot.id];return [slot.id,'<div class="doll-slot-wrap"><button class="doll-slot '+(gearFilter===slot.id?'selected-slot':'')+' '+gearRarity(g)+'-slot" data-slot="'+slot.id+'" aria-pressed="'+(gearFilter===slot.id)+'"><span class="slot-label">'+slot.name+'</span>'+itemIcon(g,slot.id)+'<strong class="'+gearRarity(g)+'-item">'+(g?esc(g.name):slot.id==='weapon'||slot.id==='armor'?'Starter '+slot.name.toLowerCase():'Empty slot')+'</strong><span class="slot-stats">'+(g?gearDesc(g):'No bonus stats')+'</span></button>'+(g?'<button class="slot-remove text-btn" data-unequip="'+slot.id+'" '+(state.bag.length>=E.BAG_CAPACITY?'disabled title="Storage full — sell an item first"':'')+'>Unequip</button>':'<span class="slot-empty" aria-hidden="true"></span>')+'</div>']}));
 const items=gear.map(g=>{const cur=h.gear[g.slot],diff=E.gearScore(g)-E.gearScore(cur);return '<article class="armory-item">'+itemIcon(g,g.slot)+'<div class="armory-item-info"><strong class="'+gearRarity(g)+'-item">'+esc(g.name)+'</strong><span class="item-meta">'+slotTitle(g.slot)+' · Lv. '+g.level+' · '+gearRarity(g)+(g.kept?' · Held manually':'')+'</span><span class="item-stat-text">'+gearDesc(g)+'</span><div class="gear-deltas">'+compareStats(h,g)+'</div><span class="item-compared">Compared to '+(cur?esc(cur.name):'starter '+slotTitle(g.slot).toLowerCase())+'</span></div><div class="armory-item-actions"><button class="'+(diff>0?'primary':'secondary')+' compact" data-hero-equip="'+g.id+'">Equip</button><button class="secondary compact" data-sell="'+g.id+'">Sell · '+fmt(E.value(g))+'</button></div></article>'}).join('');
 return '<div class="character-grid"><section class="panel character-paper"><div class="panel-title"><h3>Equipped gear</h3><span class="subtle">'+E.EQUIPMENT_SLOTS.filter(slot=>h.gear[slot.id]).length+'/'+E.EQUIPMENT_SLOTS.length+' slots</span></div><div class="paper-doll"><div class="doll-side">'+tiles.weapon+tiles.offhand+tiles.hands+'</div><div class="doll-center"><div class="doll-stage"><canvas class="doll-canvas" width="160" height="176" data-doll="'+h.id+'" aria-label="'+esc(d.name)+' full body character"></canvas><div class="doll-name">'+esc(d.name)+'</div></div>'+tiles.accessory+'</div><div class="doll-side">'+tiles.head+tiles.armor+tiles.feet+'</div></div><div class="character-stat-grid"><div class="stat-cell"><small>MAX HP</small><strong>'+fmt(st.maxHP)+'</strong></div><div class="stat-cell"><small>ATTACK</small><strong>'+fmt(st.atk)+'</strong></div><div class="stat-cell"><small>DEFENSE</small><strong>'+fmt(st.def)+'</strong></div></div><div class="personal-auto"><div><strong>Auto-equip</strong><span class="subtle">'+(typeof h.autoEquip==='boolean'?'Personal setting':'Uses party default')+'</span></div><button class="secondary compact" aria-pressed="'+auto+'" data-personal-auto="'+h.id+'">'+(auto?'ON':'OFF')+'</button>'+(typeof h.autoEquip==='boolean'?'<button class="text-btn" data-default-auto="'+h.id+'">Use default</button>':'')+'</div>'+(state.bag.length>=E.BAG_CAPACITY?'<p class="minor bag-full-note">Shared storage is full. Sell an item before unequipping.</p>':'')+'</section><section class="panel armory-panel"><div class="panel-title"><h3>Spare equipment</h3><span class="subtle">'+count+' stored</span></div><div class="armory-filters"><button class="secondary compact '+(gearFilter==='all'?'active-filter':'')+'" data-slot="all" aria-pressed="'+(gearFilter==='all')+'">All</button>'+E.EQUIPMENT_SLOTS.map(slot=>'<button class="secondary compact '+(gearFilter===slot.id?'active-filter':'')+'" data-slot="'+slot.id+'" aria-pressed="'+(gearFilter===slot.id)+'">'+slot.name+'</button>').join('')+'</div><div class="armory-list">'+(items||'<div class="armory-empty"><span class="empty-glyph">◇</span><strong>No '+(gearFilter==='all'?'compatible items':slotTitle(gearFilter).toLowerCase()+' items')+'</strong><p class="subtle">'+(E.autoSellEnabled(state)?'Obsolete loot is sold automatically. Pending upgrades or manually removed gear appear here.':'Recovered gear for '+esc(d.name)+' will appear here.')+'</p></div>')+'</div><div class="armory-foot"><span class="subtle">Shared storage: '+state.bag.length+' / '+E.BAG_CAPACITY+'</span><span class="subtle">Auto-sell: '+(E.autoSellEnabled(state)?'ON':'OFF')+'</span></div></section></div>'
}
function renderAbilities(h){
 const d=E.def(h),abilities=E.activeAbilities(h),enabled=abilities.filter(a=>E.abilityEnabled(h,a.id)).length;
 return '<section class="panel ability-panel"><div class="panel-title"><h3>Active abilities</h3><span class="ability-count">'+enabled+' / '+abilities.length+' AUTO</span></div><p class="ability-guidance">'+esc(E.AI[d.id].description)+' The first ready, enabled ability with a valid target is used; otherwise the character moves or attacks normally.</p><div class="ability-list">'+abilities.map(a=>{const on=E.abilityEnabled(h,a.id);return '<article class="ability-card '+(on?'':'ability-disabled')+'" data-ability-card="'+a.id+'"><div class="ability-heading"><div class="ability-icon" style="--job-color:'+d.color+'" aria-hidden="true">'+a.icon+'</div><div class="ability-name"><h3>'+esc(a.name)+'</h3><div class="ability-type">'+esc(a.type)+' · '+a.cooldown+' round cooldown</div></div><button class="secondary ability-toggle" data-ability-auto="'+a.id+'" aria-label="Auto-use '+esc(a.name)+'" aria-pressed="'+on+'">AUTO '+(on?'ON':'OFF')+'</button></div><p class="ability-description">'+esc(a.description)+'</p><div class="ability-trigger"><strong>Use when:</strong> '+esc(a.trigger)+'</div><div class="ability-footer"><span data-ability-status="'+a.id+'" class="ability-status"></span><span class="ability-used" data-ability-used="'+a.id+'"></span></div><div class="ability-cooldown" aria-hidden="true"><i data-ability-meter="'+a.id+'"></i></div></article>'}).join('')+'</div><p class="minor ability-note">All three abilities are available from level 1. Cooldowns are measured in combat rounds and reset at the next encounter. Guard and ward use the strongest reduction rather than stacking.</p></section>';
}
function updateAbilityReadouts(h){
 for(const a of E.activeAbilities(h)){const status=$('heroDetail').querySelector('[data-ability-status="'+a.id+'"]'),used=$('heroDetail').querySelector('[data-ability-used="'+a.id+'"]'),meter=$('heroDetail').querySelector('[data-ability-meter="'+a.id+'"]');if(!status||!used||!meter)continue;const on=E.abilityEnabled(h,a.id),cd=E.abilityCooldown(state,h,a.id);
 status.textContent=!on?'Auto-use off':state.phase!=='fight'?'Ready next fight':h.hp<=0?'Character down':cd?cd+' round'+(cd===1?'':'s')+' remaining':'Ready';
 status.classList.toggle('ability-ready',on&&!cd&&h.hp>0);status.classList.toggle('ability-off',!on);used.textContent=fmt(h.abilityUses?.[a.id]||0)+' uses';meter.style.width=(on?100*(1-cd/a.cooldown):0)+'%';
 }
}
function renderMastery(h){const d=E.def(h);return '<div class="panel character-mastery"><div class="panel-title"><h3>Combat mastery</h3><div class="difficulty">'+h.points+' MP</div></div><p class="intro">Improve permanent class attributes with mastery points.</p><div class="skill-grid">'+d.skills.map((sk,j)=>'<div class="skill"><div><strong>'+sk[0]+' · '+h.skills[j]+'</strong><small>'+sk[1]+'</small></div><button class="secondary" data-skill="'+h.id+':'+j+'" '+(h.points<1?'disabled':'')+'>+ Rank</button></div>').join('')+'</div><button class="primary wide" data-train="'+h.id+'" '+(state.gold<E.trainCost(h)?'disabled':'')+'>Train +1 MP · '+fmt(E.trainCost(h))+' gold</button></div>'}
function renderParty(){
 const h=state.heroes.find(x=>x.id===selectedHero);
 $('partyRoster').hidden=!!h;$('heroDetail').hidden=!h;$('partyCount').textContent=h?'CHARACTER PROFILE':'4 ADVENTURERS';
 if(!h){$('storageCount').textContent=state.bag.length+' / '+E.BAG_CAPACITY+' stored';$('autoEquipBtn').textContent=state.autoEquip?'ON':'OFF';$('autoEquipBtn').setAttribute('aria-pressed',state.autoEquip);$('autoSellBtn').textContent=E.autoSellEnabled(state)?'ON':'OFF';$('autoSellBtn').setAttribute('aria-pressed',E.autoSellEnabled(state));$('soldRecord').textContent=fmt(state.autoSellCount)+' gear sold automatically';$('saleGoldRecord').textContent='+'+fmt(state.autoSellGold)+' gold';const markup=rosterMarkup();if(partySignature!==markup){$('partyList').innerHTML=markup;partySignature=markup}return}
 const d=E.def(h),st=E.stats(state,h),gearMarkup=heroPanel==='gear'?renderEquipment(h):heroPanel==='abilities'?renderAbilities(h):renderMastery(h);
 const body='<div class="character-top"><button class="secondary compact" data-party-back="true">‹ Party roster</button><div class="character-switch" aria-label="Select character">'+state.heroes.map(a=>'<button class="secondary compact '+(a.id===h.id?'active-filter':'')+'" data-hero="'+a.id+'" aria-pressed="'+(a.id===h.id)+'">'+esc(E.def(a).name)+'</button>').join('')+'</div></div><div class="panel character-header"><div class="character-info">'+portrait(h,64)+'<div><h2>'+esc(d.name)+'</h2><div class="character-job">'+d.job+' · Level '+h.level+'</div></div></div><div class="character-vitals"><div class="vital-line"><span>HP</span><strong id="profileHP"></strong></div><div id="profileHPMeter"></div><div class="vital-line"><span>XP</span><strong id="profileXP"></strong></div><div id="profileXPMeter"></div></div></div><div class="character-tabs"><button class="secondary '+(heroPanel==='gear'?'active-filter':'')+'" data-hero-panel="gear" aria-pressed="'+(heroPanel==='gear')+'">Equipment</button><button class="secondary '+(heroPanel==='abilities'?'active-filter':'')+'" data-hero-panel="abilities" aria-pressed="'+(heroPanel==='abilities')+'">Abilities</button><button class="secondary '+(heroPanel==='mastery'?'active-filter':'')+'" data-hero-panel="mastery" aria-pressed="'+(heroPanel==='mastery')+'">Mastery'+(h.points?' · '+h.points+' MP':'')+'</button></div>'+gearMarkup;
 if(partySignature!==body){const scroll=partySignature?$('heroDetail').querySelector('.armory-list')?.scrollTop||0:0;$('heroDetail').innerHTML=body;partySignature=body;const list=$('heroDetail').querySelector('.armory-list');if(list)list.scrollTop=scroll}
 $('profileHP').textContent=fmt(h.hp)+' / '+fmt(st.maxHP);$('profileHPMeter').innerHTML=meter(h.hp,st.maxHP);$('profileXP').textContent=fmt(h.xp)+' / '+fmt(E.xpNeed(h));$('profileXPMeter').innerHTML=meter(h.xp,E.xpNeed(h),'xp');if(heroPanel==='abilities')updateAbilityReadouts(h);
}
function renderCamp(){ $('campList').innerHTML=E.BLESSINGS.map(b=>{let r=state.bless[b.id],cost=E.blessingCost(state,b.id);return '<article class="panel card"><div class="card-heading"><div class="item-icon">'+b.icon+'</div><div><h3>'+b.name+'</h3><span class="tag">RANK '+r+' / '+b.max+'</span></div></div><div class="desc">'+b.desc+'</div><button class="primary" data-bless="'+b.id+'" '+(r>=b.max||state.ember<cost?'disabled':'')+'>'+(r>=b.max?'Max rank':'Upgrade · '+cost+' Ember')+'</button></article>'}).join('');
 $('stats').innerHTML=[['Monsters defeated',state.totalKills],['Dungeons cleared',state.totalClears],['Expeditions departed',state.trips],['Retreats',state.retreats],['Gold earned',state.totalGold],['Items recovered',state.lootCount],['Items sold automatically',state.autoSellCount],['Gold from automatic sales',state.autoSellGold],['Experience earned per hero',state.totalXP],['Simulated adventure time',Math.floor(state.seconds/60)+'m '+state.seconds%60+'s']].map(([a,b])=>'<div class="stat-row"><span>'+a+'</span><strong>'+ (typeof b==='number'?fmt(b):b)+'</strong></div>').join('')}
function renderCodex(){let entries=E.DUNGEONS.flatMap((d,i)=>[...d.enemies.map(n=>({n,i,b:false})),{n:d.boss,i,b:true}]);$('codexCount').textContent=entries.filter(x=>state.kills[x.n]).length+' / '+entries.length+' DISCOVERED';$('codexList').innerHTML=entries.map(x=>{let k=state.kills[x.n]||0;return '<article class="panel card '+(!k?'locked':'')+'"><div class="card-heading"><canvas class="portrait" width="55" height="55" data-monster="'+x.i+':'+Number(x.b)+'"></canvas><div><h3>'+(k?esc(x.n):'Unknown creature')+'</h3><div class="tag">'+(x.b?'BOSS · ':'')+E.DUNGEONS[x.i].land+'</div></div></div><div class="desc">'+fmt(k)+' defeated · '+(k>=50?'All milestones completed':k>=10?'Next: 50 kills (+3 Ember)':'Next: 10 kills (+1 Ember)')+'</div>'+meter(k,k>=10?50:10)+'</article>'}).join('')}
function render(){if(!state)return;if(followParty&&['adventure','dungeons'].includes(activeTab)){const desired=inWorld()?'dungeons':'adventure';if(desired!==activeTab){showTab(desired,true);return}if(activeTab==='dungeons')mapRegion=E.DUNGEONS[state.zone].mapRegion;}header();({adventure:renderAdventure,dungeons:renderDungeons,party:renderParty,camp:renderCamp,codex:renderCodex}[activeTab])();paintIcons()}
function refresh(message){if(message)notify(message);save();render()}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(d.titleChoice){if(d.titleChoice==='closed')leaveGame('closed');else renderTitle(d.titleChoice);return}
 if(d.saveSlot){chooseSave(+d.saveSlot);return}
 if(!state)return;if(d.tab){showTab(d.tab);return}
 if(d.hero){if(state.heroes.some(h=>h.id===d.hero)){if(!selectedHero)heroPanel='gear';selectedHero=d.hero;gearFilter='all';partySignature='';render();window.scrollTo({top:0,behavior:'instant'})}return}
 if(d.partyBack){selectedHero=null;partySignature='';render();window.scrollTo({top:0,behavior:'instant'});return}
 if(d.heroPanel){heroPanel=d.heroPanel;partySignature='';render();return}
 if(d.abilityAuto){const h=state.heroes.find(x=>x.id===selectedHero),a=h&&E.activeAbilities(h).find(a=>a.id===d.abilityAuto);if(a&&E.setAbilityAuto(state,h.id,a.id,!E.abilityEnabled(h,a.id)))refresh(a.name+' auto-use '+(E.abilityEnabled(h,a.id)?'enabled.':'disabled.'));return}
 if(d.slot){gearFilter=d.slot;partySignature='';render();return}
 if(d.heroEquip){if(E.equip(state,+d.heroEquip,selectedHero))refresh('Equipment updated.');return}
 if(d.unequip){if(E.unequip(state,selectedHero,d.unequip))refresh('Item stored and protected from automatic sale.');else notify('Make room in storage before unequipping.');return}
 if(d.personalAuto){const h=state.heroes.find(x=>x.id===d.personalAuto);if(h&&E.setHeroAutoEquip(state,h.id,!E.autoEquipEnabled(state,h)))refresh('Auto-equip updated for '+esc(E.def(h).name)+'.');return}
 if(d.defaultAuto){if(E.setHeroAutoEquip(state,d.defaultAuto,null))refresh('Using the party auto-equip default.');return}
 if(d.region!==undefined){followParty=false;mapRegion=+d.region;render();return}
 if(d.zone!==undefined){if(E.selectZone(state,+d.zone)){refresh('Route queued for next trip.')}return}
 if(d.skill){let [id,k]=d.skill.split(':');if(E.buySkill(state,id,+k))refresh('Mastery increased.');return}
 if(d.train){if(E.train(state,d.train))refresh('Mastery point gained.');return}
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
$('autoEquipBtn').onclick=()=>{E.setPartyAutoEquip(state,!state.autoEquip);refresh('Automatic equipment '+(state.autoEquip?'enabled.':'disabled.'))};
$('autoSellBtn').onclick=()=>{const before=state.autoSellCount;E.setAutoSell(state,!E.autoSellEnabled(state));const sold=state.autoSellCount-before;refresh(E.autoSellEnabled(state)?'Auto-sell enabled.'+(sold?' Sold '+sold+' obsolete items.':''):'Auto-sell disabled.')};
$('settings').onclick=()=>{$('settingsDialog').showModal()};$('returnTitleBtn').onclick=()=>leaveGame('home');
$('closeSettings').onclick=()=>$('settingsDialog').close();
$('offlineClose').onclick=()=>$('offlineDialog').close();
$('exportBtn').onclick=()=>{save();const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='crystal-chronicles-slot-'+activeSlot+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);notify('Save exported.')};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async()=>{try{let f=$('importFile').files[0];if(!f)return;let s=JSON.parse(await f.text());if(!E.valid(s))throw Error('Invalid file');if(!confirm('Replace Save '+activeSlot+' with this imported adventure?'))return;s=E.migrate(s);if(!S.write(storage,activeSlot,s)){notify('Unable to save the imported adventure.');return}const slot=activeSlot;$('settingsDialog').close();launchGame(s,slot,false);notify('Save imported.')}catch(e){notify('Invalid or incompatible save file.')}finally{$('importFile').value=''}};
$('resetBtn').onclick=()=>{const slot=activeSlot;if(!save())return;leaveGame('new');pendingSlot=slot;showCreator(slot)};
document.addEventListener('visibilitychange',()=>{if(!state){hiddenAt=0;return}if(document.hidden){save();hiddenAt=Date.now()}else{if(hiddenAt)backendElapsed(Date.now()-hiddenAt);hiddenAt=0;lastTick=Date.now();render()}});
window.addEventListener('pagehide',()=>{if(state&&!document.hidden)save()});
setInterval(()=>{if(!state||document.hidden)return;let now=Date.now(),elapsed=now-lastTick,steps=Math.floor(elapsed/1000);if(steps<1)return;lastTick+=steps*1000;if(steps>20){backendElapsed(elapsed);lastTick=now;render();return}if(state.running){for(let i=0;i<steps*state.speed;i++)lastResult=E.tick(state);if(lastResult?.events?.length){animAt=now;let e=$('battleFloat');e.textContent='−'+lastResult.damage;e.classList.remove('show');void e.offsetWidth;e.classList.add('show')}render()}if(now-lastSave>=5000)save()},200);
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
function drawGearIcon(cv){const c=cv.getContext('2d'),slot=cv.dataset.gearIcon,col={rare:'#cfa7f8',uncommon:'#92dbb6',common:'#d6e5e6',empty:'#7e97b5'}[cv.dataset.gearRarity]||'#c2d1e0',shade='#506c9a',dark='#0b1835';c.clearRect(0,0,24,24);c.imageSmoothingEnabled=false;
 if(slot==='weapon'){for(let i=0;i<11;i++){rect(c,6+i,16-i,3,3,dark);rect(c,7+i,16-i,2,2,col)}rect(c,5,15,7,2,'#c5a36e');rect(c,6,18,3,4,shade);rect(c,4,21,5,2,col)}
 else if(slot==='armor'){poly(c,[[4,5],[9,3],[12,6],[15,3],[20,5],[22,11],[17,13],[17,21],[7,21],[7,13],[2,11]],dark);poly(c,[[5,6],[9,4],[12,8],[15,4],[19,6],[20,10],[16,11],[16,19],[8,19],[8,11],[4,10]],col);rect(c,10,9,4,9,shade);rect(c,8,15,8,2,shade)}
 else if(slot==='head'){poly(c,[[4,10],[5,6],[9,3],[16,3],[20,7],[21,14],[17,20],[7,20],[3,15]],dark);poly(c,[[5,10],[6,6],[10,4],[15,4],[19,7],[20,14],[16,19],[8,19],[4,14]],col);rect(c,8,10,10,4,dark);rect(c,7,15,2,5,shade);rect(c,12,5,2,4,'#f1dba6')}
 else if(slot==='hands'){poly(c,[[4,11],[4,5],[7,4],[7,10],[8,3],[11,3],[11,10],[12,4],[15,4],[15,10],[17,7],[20,8],[20,15],[16,20],[8,20],[4,16]],dark);poly(c,[[5,11],[5,6],[6,6],[6,12],[9,5],[10,5],[10,12],[13,5],[14,5],[14,12],[17,9],[19,9],[18,15],[15,19],[9,19],[5,15]],col);rect(c,8,17,8,3,shade)}
 else if(slot==='feet'){poly(c,[[5,3],[14,3],[14,14],[20,15],[22,20],[21,22],[3,22],[3,16]],dark);poly(c,[[6,4],[13,4],[13,15],[19,16],[20,20],[4,20],[4,16]],col);rect(c,4,18,16,3,shade);rect(c,6,8,7,2,shade)}
 else if(slot==='accessory'){path(c,[[6,4],[4,7],[5,13],[12,19],[19,13],[20,7],[18,4]],col,1.5);poly(c,[[12,9],[16,14],[12,21],[8,14]],'#e8d7a1');poly(c,[[12,10],[15,14],[12,19],[9,14]],col);rect(c,11,12,2,3,'#f2f6ed')}
 else if(slot==='offhand'){poly(c,[[4,4],[20,4],[20,14],[17,19],[12,23],[7,19],[4,14]],dark);poly(c,[[5,5],[19,5],[19,14],[16,18],[12,21],[8,18],[5,14]],col);rect(c,11,7,2,10,shade);rect(c,8,10,8,2,shade)}
}
function paintIcons(){document.querySelectorAll('.screen.active canvas[data-gear-icon]').forEach(drawGearIcon);document.querySelectorAll('.screen.active canvas[data-doll]').forEach(cv=>{const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.imageSmoothingEnabled=false;const h=state.heroes.find(h=>h.id===cv.dataset.doll),d=E.def(h);c.fillStyle='#0a1c3e';c.fillRect(0,0,160,176);c.fillStyle='#182e58';c.fillRect(12,12,136,152);c.fillStyle='#274168';for(let y=24;y<151;y+=16){c.fillRect(12,y,136,1)}for(let x=16;x<153;x+=16)c.fillRect(x,12,1,152);c.fillStyle='#385880';c.fillRect(26,147,108,5);c.fillStyle='#0e1839';c.fillRect(39,152,82,6);heroSprite(c,E.def(h).id,80,139,3.05,h.hp<=0);if(h.gear.armor){c.strokeStyle=d.color;c.lineWidth=2;c.strokeRect(18,18,124,140)}});document.querySelectorAll('.screen.active canvas[data-portrait]').forEach(cv=>{let c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.imageSmoothingEnabled=false;heroSprite(c,E.def(state.heroes.find(h=>h.id===cv.dataset.portrait)).id,cv.width/2,cv.height-6,cv.width/54)});document.querySelectorAll('.screen.active canvas[data-terrain]').forEach(cv=>{let c=cv.getContext('2d');c.imageSmoothingEnabled=false;terrain(c,+cv.dataset.terrain,cv.width,cv.height)});document.querySelectorAll('.screen.active canvas[data-monster]').forEach(cv=>{let c=cv.getContext('2d'),[t,b]=cv.dataset.monster.split(':').map(Number);c.clearRect(0,0,cv.width,cv.height);enemySprite(c,t,!!b,cv.width/2,cv.height-8,.86)})}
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
function partyAt(c,point,scale=.4,combat=false){let elapsed=Date.now()-animAt,shift=combat&&state.running&&elapsed<250?2:0;let bob=state.running?Math.sin(Date.now()/140)*.8:0;let formation=combat?[[-5,3],[-13,-4],[-12,8],[-20,3]]:[[0,0],[-7,4],[-14,0],[-21,4]];for(let i=3;i>=0;i--){let h=state.heroes[i],o=formation[i];heroSprite(c,E.def(h).id,point[0]+o[0]+shift,point[1]+o[1]+bob,scale,h.hp<=0)}}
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
 if(show)combat.events.forEach(ev=>{let from=units.find(u=>u.a.id===ev.from),to=units.find(u=>u.a.id===ev.to);if(!from||!to)return;let a=pos(from.a),b=pos(to.a);path(c,[[a[0],a[1]-11],[b[0],b[1]-11]],ev.type==='heal'?'#b9ffd5aa':ev.type==='buff'?'#90cfffbb':ev.type==='hurt'?'#dc7b7a88':ev.skill==='Starfire'||ev.skill==='Rift Bolt'?'#d6b1ffbb':ev.skill==='Frostbind'?'#b8eeffcc':'#efd9a188',ev.skill?1.8:.8)});
 for(const {a,h,e} of units){let [x,y]=pos(a);let hp=h?h.hp:e.hp,max=h?E.stats(state,h).maxHP:e.maxHP;if(hp<=0&&e){rect(c,x-5,y-1,10,2,p[7]);continue}if(hp>0&&(a.guard||a.ward||a.chill||a.mark)){c.save();c.strokeStyle=a.ward?'#97d6ff':a.guard?'#eacb82':a.chill?'#b7efff':'#d9a1ff';c.globalAlpha=.75;c.lineWidth=1;c.beginPath();c.ellipse(x,y+4,11,4,0,0,Math.PI*2);c.stroke();c.restore()}if(h)heroSprite(c,E.def(h).id,x,y,.64,hp<=0);else enemySprite(c,t,e.boss,x,y,e.boss?.9:e.elite?.68:.56);
  if(hp>0){rect(c,x-11,y+5,22,3,'#162022');rect(c,x-11,y+5,22*ratio(hp,max)/100,3,h?'#88d5b1':'#dc8477');label(c,h?E.def(h).name:e.name,x,h?y+15:Math.max(18,y-(e.boss?37:25)),h?E.def(h).color:'#efe0ca',5.6)}else label(c,'DOWN',x,y+11,'#c99999',5.5);
  if(show){const impact=combat.events.filter(ev=>ev.to===a.id);if(impact.length){const heal=impact.filter(ev=>ev.type==='heal').reduce((n,ev)=>n+ev.amount,0),dmg=impact.filter(ev=>ev.type!=='heal').reduce((n,ev)=>n+ev.amount,0),ys=y-(e?(e.boss?46:34):29)-eventAge/120;if(dmg)label(c,'−'+dmg,x,ys,'#ffdf9a',7);if(heal)label(c,'+'+heal,x,ys-(dmg?9:0),'#adf5c8',7)}}
 }
}
let lastDraw=0;
function draw(now=0){if(state&&!document.hidden&&now-lastDraw>65){lastDraw=now;const mapMode=['travel','return','rest'].includes(state.phase);if(activeTab==='adventure'){ctx.save();ctx.scale(2,2);ctx.imageSmoothingEnabled=false;mapMode?drawWaiting(ctx):state.phase==='fight'&&!floorView?drawArena(ctx):drawDungeon(ctx);ctx.restore()}else if(activeTab==='dungeons'){worldCtx.save();worldCtx.scale(2,2);worldCtx.imageSmoothingEnabled=false;drawWorld(worldCtx,true,mapRegion);worldCtx.restore()}}requestAnimationFrame(draw)}
/* Hand-drawn original title illustration: starfield, broken mountain sanctuary, Sunheart crystal. */
function drawTitleArt(){const cv=$('titleCanvas'),c=cv.getContext('2d');c.save();c.scale(2,2);c.imageSmoothingEnabled=false;let seed=61881;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const sky=c.createLinearGradient(0,0,0,240);sky.addColorStop(0,'#07112c');sky.addColorStop(.55,'#1d3464');sky.addColorStop(1,'#5e7790');c.fillStyle=sky;c.fillRect(0,0,320,240);
 const glow=c.createRadialGradient(174,96,3,174,96,106);glow.addColorStop(0,'#78d6e97a');glow.addColorStop(.55,'#4d8fbc44');glow.addColorStop(1,'#18345700');c.fillStyle=glow;c.fillRect(0,0,320,220);
 for(let i=0;i<170;i++){let x=rnd()*320,y=rnd()*148,w=rnd()<.08?2:1;rect(c,x,y,w,w,i%4===0?'#dbe9ef':'#90a9cc88')}
 for(let i=0;i<26;i++){const x=rnd()*320,y=68+rnd()*45;rect(c,x,y,8+rnd()*24,1,'#9db6cd20')}
 poly(c,[[0,147],[31,101],[46,124],[86,78],[111,112],[151,95],[177,143],[207,111],[239,79],[266,126],[293,94],[320,143],[320,214],[0,214]],'#30496b');
 poly(c,[[0,157],[24,122],[48,145],[77,113],[100,143],[123,134],[160,159],[188,130],[211,150],[250,108],[273,151],[320,130],[320,225],[0,225]],'#1a3450');
 poly(c,[[0,174],[46,145],[63,169],[109,151],[140,189],[184,165],[225,181],[270,143],[320,168],[320,240],[0,240]],'#11243d');
 for(let i=0;i<100;i++){let x=rnd()*320,y=170+rnd()*66;rect(c,x,y,1+rnd()*4,1,'#54728c33')}
 // Platform, fallen columns and small stone stairs.
 poly(c,[[107,206],[128,191],[208,191],[231,206],[212,216],[122,216]],'#152b43');poly(c,[[116,202],[135,189],[204,189],[221,202],[207,208],[128,208]],'#527083');poly(c,[[128,201],[141,193],[200,193],[211,201],[198,205],[142,205]],'#87a2ad');
 for(let i=0;i<5;i++){rect(c,137-i*5,208+i*4,65+i*10,3,i%2?'#46627a':'#6c8596')}
 for(const [x,y,h] of [[92,193,49],[243,193,60],[113,196,27],[220,196,31]]){rect(c,x-6,y-h,12,h,'#44627b');rect(c,x-4,y-h,3,h,'#78939e');rect(c,x+4,y-h,2,h,'#243a57');rect(c,x-9,y-h-4,18,5,'#7995a7');rect(c,x-9,y-4,18,5,'#314d68');}
 // Faceted luminous original crystal and fragments.
 const core=[[174,36],[203,66],[194,115],[168,155],[140,122],[132,79]];
 const halo=c.createRadialGradient(173,91,0,173,91,78);halo.addColorStop(0,'#c7fafd53');halo.addColorStop(1,'#71d1f000');c.fillStyle=halo;c.fillRect(90,12,165,155);
 poly(c,core,'#bfeaf1');poly(c,[[174,36],[168,92],[132,79]],'#d8fbf8');poly(c,[[174,36],[203,66],[183,93]],'#8bd3ed');poly(c,[[132,79],[168,92],[168,155],[140,122]],'#4f96c1');poly(c,[[168,92],[183,93],[194,115],[168,155]],'#76bfd3');poly(c,[[183,93],[203,66],[194,115]],'#3d83b9');poly(c,[[168,92],[174,36],[183,93]],'#f2fff2');path(c,[[174,36],[168,92],[168,155]],'#effffa',1.3);path(c,[[132,79],[168,92],[203,66]],'#c8f5ff',1);
 for(const [x,y] of [[118,96],[221,97],[209,40],[145,21],[231,56],[111,55]]){poly(c,[[x,y-7],[x+4,y],[x,y+8],[x-3,y]],'#8ccce7');rect(c,x-1,y-5,1,8,'#d6f5fc')}
 for(let i=0;i<35;i++){let x=101+rnd()*137,y=30+rnd()*150;if(rnd()>.5)rect(c,x,y,1,1,'#d8f8e9')}
 path(c,[[135,183],[152,177],[183,177],[208,183],[193,189],[148,189],[135,183]],'#b9efe6',1);rect(c,158,182,18,1,'#f3f8d6');rect(c,165,174,3,15,'#e8ffff');
 // Foreground rocks and glimmering plants.
 poly(c,[[0,205],[25,193],[47,202],[81,214],[103,240],[0,240]],'#0b1b30');poly(c,[[320,194],[296,187],[276,201],[260,216],[246,240],[320,240]],'#0b1b30');
 for(let i=0;i<25;i++){let x=i%2?rnd()*96:235+rnd()*85,y=206+rnd()*34;rect(c,x,y-6,1,7,'#29495c');rect(c,x-2,y-5,3,2,'#68b3b4')}
 c.restore()}
renderTitle('home');drawTitleArt();requestAnimationFrame(draw);
