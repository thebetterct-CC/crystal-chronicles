'use strict';
const E=window.EmberEngine,S=window.CrystalSaves,Asc=window.CrystalAscension,A=window.CrystalAtlas,$=id=>document.getElementById(id),fmt=n=>Math.abs(n)>=1e12?Number(n).toExponential(2):Math.round(n).toLocaleString(),esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=null,activeSlot=null,activeTab='adventure',lastTick=Date.now(),lastSave=Date.now(),toastTimer,hiddenAt=0,animAt=0,lastResult=null,followParty=true,floorView=false,selectedHero=null,heroPanel='gear',setFilter='',gearFilter='all',partySignature='',mapWorld=0,mapRegion=0,mapSelected=0,overviewOpen=false,codexBiome=0,titleMode='home',pendingSlot=null;
let saveSession=null,saveBlocked=null,slotBusy=false;
const screenScroll={};
let storage;try{storage=window.localStorage}catch{storage={getItem(){throw Error('Storage unavailable')},setItem(){throw Error('Storage unavailable')}}}
const migration=S.migrateLegacy(storage);
function notify(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800)}
function failMessage(reason){
 const messages={exclusive_lock_unavailable:'Exclusive save access is unavailable in this browser.',slot_in_use:'This save is open in another tab. Close that tab first.',stale_slot:'Another client changed this save.',stale_legacy_source:'The original legacy save changed.',unsafe_crystal_credit:'The legacy crystal wallet cannot accept its credit exactly. Export the raw save; no conversion was applied.',backup_write_failed:'Unable to store the original backup. No conversion was applied.',backup_missing_or_changed:'The required original backup is missing or changed.',save_commit_uncertain:'Save write could not be verified. Return to title and inspect the raw save.',slot_write_failed:'The browser could not write the save.',safe_phase_required:'Finish this encounter or use Rest after battle.',stale_adventure_revision:'This action is stale. Review the current adventure and try again.',pending_backup_missing_use_import:'This pending backup needs its original source. Export it and import into an adventure to create a new verified backup.'};
 return messages[reason]||String(reason||'Unable to save').replaceAll('_',' ')+'.';
}
function blockSave(reason){
 saveBlocked=reason||'slot_write_failed';
 $('saveBlockedNotice').hidden=false;$('saveBlockedNotice').textContent=failMessage(saveBlocked)+' Progress is paused. Export the save or return to title to recover.';
 notify(failMessage(saveBlocked));
}
function save(){if(!state||activeSlot===null)return true;if(saveBlocked)return false;
 const result=S.write(saveSession,state,lastTick);
 if(result.ok){lastSave=Date.now();return true}blockSave(result.reason);return false;
}
function offlineSnapshot(s){
 const d=s.dominion
 return {stock:d.stock.map(Math.floor),xp:d.trades.reduce((n,t)=>n+t.xp,0),
  goods:d.trades.reduce((n,t)=>n+t.goods,0),insight:d.arcana.insight,ink:d.arcana.ink,
  discovered:E.fieldGuide.flat().filter(x=>s.kills[x.name]).length,guideGold:s.guideGold||0,jobs:E.JOBS.filter(j=>E.jobOpen(s,j)),levels:s.heroes.map(h=>h.level),ranks:s.heroes.map(E.jobRank)}
}
function duration32(n){
 return [Math.floor(n/3600)+'h',Math.floor(n%3600/60)+'m',n%60+'s'].filter(x=>x[0]!=='0').join(' ')
}
function offlineReport(r,b,a,elapsed){
 const row=(name,value)=>'<div><dt>'+esc(name)+'</dt><dd>'+esc(value)+'</dd></div>'
 const group=(title,rows)=>rows?'<section><h3>'+title+'</h3><dl>'+rows+'</dl></section>':''
 const amounts=entries=>entries.filter(([,n])=>n).map(([k,n])=>row(k,(n>0?'+':'')+fmt(n))).join('')
 const growth=state.heroes.map((h,i)=>{
  const name=E.def(h).name
  return (a.levels[i]>b.levels[i]?row(name+' · Level',b.levels[i]+' → '+a.levels[i]):'')+
   (a.ranks[i]>b.ranks[i]?row(name+' · '+E.jobOf(h).name,b.ranks[i]+' → '+a.ranks[i]):'')
 }).join('')
 const unlocks=a.jobs.filter(j=>!b.jobs.includes(j)).map(j=>row('Job crystal',j.name)+row('Pet',petNames32[j.biome+3])).join('')
 $('away32').textContent=duration32(r.seconds)+(elapsed>r.seconds?' · Offline limit reached':' offline')
 $('offlineText').innerHTML=group('Expedition',row('Enemies defeated',fmt(r.kills))+row('Dungeons cleared',fmt(r.clears))+row('Party XP','+'+fmt(r.xp))+
  (E.expeditionResting(state)?row('Expedition status','Resting · Resume manually'):'')+(state.stall?row('Frontier stalled','Recovery farming'):'') )+
  group('Rewards',row('Gold earned','+'+fmt(r.gold))+row('Items found',fmt(r.loot))+
  (r.sold?row('Items auto-sold',fmt(r.sold))+row('Sale gold included',fmt(r.saleGold)):'')+amounts([['Crystals from expedition',r.crystals],['Legacy crystal conversion credit',r.conversionCredit||0]]))+
  group('Codex',amounts([['Species discovered',a.discovered-b.discovered],['Biomes catalogued',a.guideGold-b.guideGold]]))+group('Company',growth+unlocks)+group('Dominion',amounts([['Profession XP',a.xp-b.xp],['Specialty materials',a.goods-b.goods],['Insight',a.insight-b.insight],['Ink',a.ink-b.ink],...a.stock.map((v,i)=>[Dominion.resources[i],v-b.stock[i]])]))
 const dialog=$('offlineDialog')
 if(!dialog.open)dialog.showModal()
 $('offlineText').scrollTop=0
}
const combatPresentation=CrystalCombatPresentation.create();
const combatReduced=matchMedia("(prefers-reduced-motion: reduce)");
// lastTick is the timestamp through which whole seconds have been credited.
// Preserve fractional remainder across backgrounding and persistence. Excess
// past the offline cap is intentionally discarded, not carried into another catch-up.
function backendElapsed(now,report=true){
 if(!state||saveBlocked)return false;
 combatPresentation.clear();
 if(!Number.isFinite(lastTick)||now<lastTick){lastTick=now;return true}
 const seconds=Math.floor((now-lastTick)/1000);
 if(seconds<1)return true;
 const before=report&&seconds>=30&&offlineSnapshot(state);
 if(activeSlot===null){
  const r=E.simulate(state,seconds);lastTick+=seconds*1000;if(before)offlineReport(r,before,offlineSnapshot(state),seconds);return true;
 }
 const result=S.creditElapsed(saveSession,state,lastTick,now);
 lastTick=result.anchor;
 if(!result.ok){blockSave(result.reason);return false}
 lastSave=Date.now();if(before&&result.report)offlineReport(result.report,before,offlineSnapshot(state),seconds);
 else if(result.report?.converted)notify('Legacy investment archived · +'+fmt(result.report.conversionCredit)+' crystals.');
 return true;
}
function renderTitle(mode='home'){
 titleMode=mode;titleDirty=true;window.CrystalAudio?.scene(mode==='closed'?null:'sanctuary');const slots=S.slots(storage),saved=slots.filter(a=>a.status==='saved').length;
 $('titleHome').hidden=mode!=='home';$('titleSlots').hidden=!['new','continue'].includes(mode);$('titleClosed').hidden=mode!=='closed';$('titleCreator').hidden=mode!=='creator';document.querySelector('.title-shell').classList.toggle('creator-mode',mode==='creator');
 $('savedCount').textContent=saved===0?'No saved adventures':saved+' saved adventure'+(saved===1?'':'s');$('continueChoice').disabled=slots.every(a=>a.status==='empty')&&[1,2,3].every(n=>S.backups(storage,n).length===0);
 const notice=migration.status==='available'?'Your previous adventure is available in Save 1; it will be backed up before activation.':migration.status==='unavailable'?'Local storage is unavailable. Enable browser storage to save progress.':'';
 $('titleNotice').textContent=notice;$('titleNotice').hidden=!notice;
 if(mode==='new'||mode==='continue'){
  $('slotHeading').textContent=mode==='new'?'Start a new adventure':'Continue adventure';
  $('slotHelp').textContent=mode==='new'?'Choose an empty slot, or confirm before replacing an existing adventure.':'Each save has its own characters, loot and offline progress.';
  $('slotCards').innerHTML=slots.map(a=>{const s=a.state,available=mode==='new'||a.status==='saved';
   return '<button class="save-card '+(a.status==='saved'?'filled':'')+'" data-save-slot="'+a.slot+'" '+(available?'':'disabled')+'><div class="save-number">SAVE '+a.slot+'</div><div class="save-content">'+(s?'<strong>'+esc(E.dungeonAt(s.zone).name)+'</strong><span>Party Lv. '+Math.min(...s.heroes.map(h=>h.level))+' · '+esc(E.worldName(E.worldIndex(s.zone)))+'</span><span class="save-party">'+esc(s.heroes.map(h=>E.def(h).name).join(' · '))+'</span><span class="save-date">'+esc(new Date(s.savedAt).toLocaleString([], {dateStyle:'medium',timeStyle:'short'}))+'</span>':a.status==='damaged'?'<strong>Unreadable save</strong><span>Replace only if you want a new adventure.</span>':'<strong>Empty slot</strong><span>Ready for a new adventure</span>')+'</div><span class="save-slot-action">'+(a.status==='saved'?(mode==='new'?'Replace':'Continue'):a.status==='damaged'?'Replace':'New')+'</span></button>'
  }).join('');refreshRecovery();
 }
 window.scrollTo({top:0,behavior:'instant'});
}
function leaveGame(mode='home'){
 if(slotBusy)return;
 if(state&&!save()&&!confirm('Return to title without saving the unsaved progress? The last durable save and backups are retained.'))return;
 if(saveSession)S.closeSession(saveSession);saveSession=null;saveBlocked=null;$('saveBlockedNotice').hidden=true;
 if($('settingsDialog').open)$('settingsDialog').close();if($('offlineDialog').open)$('offlineDialog').close();
 combatPresentation.clear();state=null;activeSlot=null;hiddenAt=0;lastResult=null;document.body.classList.add('at-title');renderTitle(mode);
 if(mode==='closed'&&window.opener){try{window.close()}catch{}}
}
const trialKits=[E.VANGUARD,E.ARCANIST,E.WAYFARER,E.LUMINARY];
let trialMode='founding';
function openTrial(mode){
 trialMode=mode;const biome=mode==='biome',kit=biome?window.CrystalBiomeTrial.kits:trialKits,names=biome?window.CrystalBiomeTrial.names:['Vanguard','Arcanist','Wayfarer','Luminary'];
 $('trialHeading').textContent=biome?'Try Biome Jobs':'Try Founding Jobs';
 $('trialChoices').innerHTML=kit.map((k,i)=>'<label class="choose28"><span>'+names[i]+'</span><select>'+Object.entries(k).map(([id,d])=>'<option value="'+id+'">'+esc(d.name)+'</option>').join('')+'</select></label>').join('');
 $('trialDialog').returnValue='';$('trialDialog').showModal();
}
$('trial40').onclick=()=>openTrial('founding');$('trial46').onclick=()=>openTrial('biome');
$('trialDialog').onclose=()=>{
 if($('trialDialog').returnValue!=='begin')return;
 const choices=Array.from($('trialChoices').querySelectorAll('select'),s=>s.value);
 let trial;
 try{if(trialMode==='biome')trial=window.CrystalBiomeTrial.create(window.foundingTrial,choices);
 else{trial=JSON.parse(JSON.stringify(window.foundingTrial));for(const [i,h] of trial.heroes.entries())for(let j=0;j<7;j++)for(let k=0;k<E.VG_MAX[j];k++)if(!E.investSpecialization(trial,h.id,choices[i],j))throw Error('Could not select branch');}}
 catch{notify('Could not prepare the trial.');return}
 launchGame(trial,null,false);
 notify('Unsaved trial · Use Settings to return and try another party.');
};
function launchGame(data,slot,continuing,session=null){
 if(slot!==null&&(!session||data.version!==2)){notify('This adventure requires verified activation.');return}
 saveSession=session;saveBlocked=null;$('saveBlockedNotice').hidden=true;
 for(const id of ['exportBtn','importBtn','resetBtn'])$(id).hidden=slot===null;
 $('returnTitleBtn').textContent=slot===null?'End trial & return to title':'Save & return to title';

 combatPresentation.clear();state=E.migrate(data);for(const k of Object.keys(screenScroll))delete screenScroll[k];activeTab='adventure';resetArmory();activeSlot=slot;lastTick=Date.now();hiddenAt=0;lastSave=lastTick;animAt=0;lastResult=null;followParty=true;floorView=false;selectedHero=null;heroPanel='gear';gearFilter='all';gearPage=0;setFilter='';partySignature='';const loc=E.travelPosition(state);mapWorld=loc.world;mapRegion=loc.region;mapSelected=state.zone;overviewOpen=false;codexBiome=mapRegion;
 document.body.classList.remove('at-title');$('gameSubtitle').textContent=slot===null?(trialMode==='biome'?'BIOME JOBS · UNSAVED TRIAL':'FOUNDING JOBS · UNSAVED TRIAL'):'THE SHATTERED DAWN · SAVE '+slot;
 const skipOffline=state.skipLegacyOffline;delete state.skipLegacyOffline;customizeId=null;previewId=null;if(continuing&&!skipOffline){lastTick=state.savedAt;backendElapsed(Date.now())}if(!saveBlocked)save();showTab('adventure',true)
}
async function chooseSave(slot){
 if(slotBusy)return;
 if(titleMode==='continue'){
  slotBusy=true;let opened=null;
  try{opened=await S.openSession(storage,slot);if(!opened.ok){notify(failMessage(opened.reason));return}
   const activated=await S.activate(opened.session);
   if(!activated.ok){S.closeSession(opened.session);notify(failMessage(activated.reason)+' Use Save recovery and backups.');renderTitle('continue');return}
   if(titleMode!=='continue'){S.closeSession(opened.session);return}
   launchGame(activated.state,slot,true,opened.session);
   if(activated.conversionCredit)notify('Legacy investment archived · +'+fmt(activated.conversionCredit)+' crystals.');
  }catch{if(opened?.ok)S.closeSession(opened.session);notify('Unable to activate this save; original data retained.')}
  finally{slotBusy=false}
  return
 }
 if(titleMode==='new'){pendingSlot=slot;showCreator(slot)}
}
function showCreator(slot){
 const defaults=E.HEROES;renderTitle('creator');
 $('creationCards').innerHTML=defaults.map((h,i)=>'<div class="creation-card"><div class="creation-preview"><canvas width="66" height="78" class="portrait creation-portrait" id="createPortrait'+i+'" aria-label="Class preview"></canvas><div><div class="eyebrow">ADVENTURER '+(i+1)+'</div><strong id="createRole'+i+'"></strong><div class="subtle" id="createAbility'+i+'"></div></div></div><label for="createName'+i+'">Name<input id="createName'+i+'" maxlength="24" required value="'+esc(h.name)+'" autocomplete="off"></label><label for="createClass'+i+'">Class<select id="createClass'+i+'">'+E.HEROES.map(c=>'<option value="'+c.id+'" '+(c.id===h.id?'selected':'')+'>'+c.job+'</option>').join('')+'</select></label><label for="createSkill'+i+'">Starting ability (1 SP)<select id="createSkill'+i+'"></select></label><div class="create-stats" id="createStats'+i+'"></div><div class="create-desc" id="createDesc'+i+'"></div></div>').join('');
 $('beginAdventure').textContent='Begin Adventure · Save '+slot;
 for(let i=0;i<4;i++)$('createClass'+i).onchange=updateCreation;updateCreation()
}
function updateCreation(){
 const classes=[],recommended={sword:'guard_break',mage:'starfire',ranger:'twin_shot',healer:'dawnlight'};
 for(let i=0;i<4;i++){const c=E.HEROES.find(h=>h.id===$('createClass'+i).value),cv=$('createPortrait'+i),ctx=cv.getContext('2d');classes.push(c.id);const select=$('createSkill'+i);if(select.dataset.classId!==c.id){select.dataset.classId=c.id;select.innerHTML=E.ABILITIES[c.id].map(a=>'<option value="'+a.id+'" '+(a.id===recommended[c.id]?'selected':'')+'>'+esc(a.name)+(a.id===recommended[c.id]?' (recommended)':'')+'</option>').join('')+'<option value="">Save point for later</option>'}ctx.clearRect(0,0,66,78);ctx.imageSmoothingEnabled=false;heroSprite(ctx,c.id,33,65,1.65);$('createRole'+i).textContent=c.job;$('createAbility'+i).textContent=E.ABILITIES[c.id].length+' learnable abilities';$('createStats'+i).textContent=c.hp+' HP · '+E.maxMP({classId:c.id,level:1})+' MP · '+c.atk+' ATK · '+c.def+' DEF';$('createDesc'+i).textContent=E.AI[c.id].description+' '+E.ABILITIES[c.id].map(a=>a.name).join(' · ')}
 const needs=[];if(!classes.includes('sword'))needs.push('no Vanguard');if(!classes.includes('healer'))needs.push('no Luminary');$('compositionNote').textContent=needs.length?'Party note: '+needs.join(' and ')+'. This is allowed, but survival may be harder.':'Choose a starting ability for each hero, or save the point for later. Each level earns 1 SP.';
}
$('creationForm').addEventListener('submit',async e=>{
 e.preventDefault();if(slotBusy||titleMode!=='creator'||pendingSlot===null)return;
 const slot=pendingSlot,roster=Array.from({length:4},(_,i)=>({name:$('createName'+i).value.trim(),classId:$('createClass'+i).value,abilityId:$('createSkill'+i).value}));
 if(!E.validRoster(roster)){notify('Enter four valid names (1–24 characters; no angle brackets or ampersands).');return}
 const entry=S.inspect(storage,slot),replace=entry.status!=='empty';
 if(replace&&!confirm('Replace Save '+slot+' with this new party? Its previous progress will be backed up.'))return;
 slotBusy=true;let opened=null;
 try{
  opened=await S.openSession(storage,slot);if(!opened.ok){notify(failMessage(opened.reason));return}
  const created=await S.startNew(opened.session,replace,Date.now(),roster);
  if(!created.ok){S.closeSession(opened.session);notify(failMessage(created.reason));return}
  pendingSlot=null;launchGame(created.state,slot,false,opened.session);
 }catch{if(opened?.ok)S.closeSession(opened.session);notify('Unable to create this save.')}
 finally{slotBusy=false}
});
function ratio(a,b){return Math.max(0,Math.min(100,b?a/b*100:0))}
const pct=(a,b)=>ratio(a,b)+'%';
function meter(a,b,cls=''){return '<div class="meter '+cls+'"><i style="width:'+pct(a,b)+'"></i></div>'}
function portrait(h,size=42){return '<canvas class="portrait" width="'+size+'" height="'+size+'" data-portrait="'+h.id+'" aria-label="'+esc(E.def(h).name)+' portrait"></canvas>'}
const inWorld=()=>['travel','return','rest'].includes(state.phase);
function showTab(name,automatic=false){
 if(!state||!['adventure','dungeons','party','camp','codex','customize','armory','chronicle'].includes(name))return;
 if(name!==activeTab){combatPresentation.clear();screenScroll[activeTab]=window.scrollY;}
 if(!automatic&&name==='dungeons')followParty=false;
 if(!automatic&&name==='adventure')followParty=true;
 activeTab=name;document.querySelectorAll('.screen').forEach(x=>x.classList.toggle('active',x.id===name));
 document.querySelectorAll('.nav .tab[data-tab]').forEach(x=>{x.classList.toggle('active',x.dataset.tab===name);if(x.dataset.tab===name)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
 $('moreNav').classList.toggle('active',['dungeons','codex','customize','chronicle'].includes(name));
 if($('armDialog').open)$('armDialog').close();
 render();window.scrollTo({top:screenScroll[name]||0,behavior:'instant'})
}
function header(){ $('gold').textContent=fmt(state.gold);$('crystals').textContent=fmt(state.crystals);const points=state.heroes.reduce((n,h)=>n+h.points,0),pill=$('skillPointBadge');pill.textContent=points>99?'99+':points;pill.classList.toggle('visible',points>0)}
const combatVictory=()=>state.phase==='loot'&&state.combat.enemies.length>0&&state.combat.enemies.every(e=>e.hp<=0)&&!['cache','shrine'].includes(E.currentRoom(state).kind);
const arenaHP=new WeakMap();
const arenaVisible=()=>state.phase==='fight'||combatVictory();
function renderAdventure(){let d=E.dungeonAt(state.zone),e=state.enemy;
 for(const h of state.heroes)arenaHP.set(h,E.stats(state,h).maxHP);
 const resting=E.expeditionResting(state),restPending=state.restRequested===true&&!resting;
 const status=resting?'Resting · Expedition paused. Dominion continues.':restPending?'Rest queued · Finishing this battle.':'';
 const restLabel=resting?'Resume expedition':restPending?'Cancel rest':state.phase==='fight'?'Rest after battle':'Rest now';
 if($('expeditionRestStatus').textContent!==status)$('expeditionRestStatus').textContent=status;
 $('expeditionRestBtn').textContent=restLabel;
 const world=inWorld(),r=E.currentRoom(state),loc=E.travelPosition(state);
 const roomType={encounter:'Encounter',elite:'Elite encounter',cache:'Treasure cache',shrine:'Sanctuary',stairs:'Guarded stairs',boss:'Boss chamber'}[r.kind];
 const phaseNames={travel:'Travelling',explore:'Exploring the passages',fight:roomType,loot:r.kind==='shrine'?'Restoring vitality':'Collecting rewards',descend:'Descending into the depths',exit:state.failed?'Retreating to the entrance':'Returning to the entrance',return:'Making camp',rest:'Resting outside the dungeon'};
 $('regionName').textContent=E.worldName(loc.world).split(' · ')[0].toUpperCase()+' · '+E.biomeName(loc.region,loc.world).toUpperCase();$('dungeonName').textContent=d.name;$('expeditionStatus').textContent=state.stall?.retrying?'Retrying':state.stall?'Recovery':state.expeditionMode==='farm'?'Harvest':E.expeditionOrder(state)==='Consolidate'?'Consolidate':'Exploring';$('expeditionStatus').classList.toggle('stalled',!!state.stall);$('difficulty').textContent=E.dungeonClass(state.zone)+' · LV. '+state.expeditionLevel+(state.expeditionMode==='farm'?' · SCALED':'');
 const enemies=state.combat.enemies,alive=enemies.filter(a=>a.hp>0),victory=combatVictory(),show=arenaVisible();$('enemyName').textContent=(victory?'Room cleared':e.boss?e.name+' · Boss & retinue':e.elite?'Elite warband':'Enemy group');$('enemyHP').style.width=pct(e.hp,e.maxHP);$('enemyHPText').textContent=fmt(Math.max(0,e.hp))+' / '+fmt(e.maxHP)+' HP';document.querySelector('.enemy-hud').hidden=!show;$('zoneLabel').textContent=world?'OVERWORLD':'FLOOR '+(state.floor+1)+' · ROOM '+(state.stage+1);$('turnLabel').textContent=resting?'RESTING':victory?'VICTORY · '+state.round+'r':state.phase==='fight'?roomType.toUpperCase()+' · '+state.round+'r':phaseNames[state.phase].toUpperCase();
 $('floorView').hidden=world||!show;$('floorView').textContent=floorView?'Battle view':'Floor map';$('hostiles').hidden=!show;$('combatActions').innerHTML=show?enemies.map(a=>'<div class="enemy-unit '+(a.hp<=0?'defeated':a.action==='Preparing strike'?'windup':'')+'"><span class="enemy-label">'+(a.boss?'★ ':a.elite?'◆ ':'')+esc(a.name)+'</span><strong>'+fmt(a.hp)+' / '+fmt(a.maxHP)+'</strong>'+meter(a.hp,a.maxHP,'red')+'<small>'+esc(a.hp<=0?'Defeated':['blind','mark','root','chill','burn','expose','silence','decay','poison'].filter(k=>a[k]>0).map(k=>k+' '+a[k]).concat(a.temporalPending?.until>=state.round?['Delay pending']:[],a.temporalResist>state.round?['Temporal resistance '+(a.temporalResist-state.round)+'r']:[],a.temporalMitigation?.until>=state.round&&a.temporalMitigation.charges?['Mitigation ×'+a.temporalMitigation.charges]:[],a.temporalOpening?.until>=state.round?['Temporal opening']:[]).join(' · ')||a.action||'Ready')+'</small></div>').join(''):'';
 $('autoRouteBtn').textContent='Expedition orders';
 $('stallPanel').hidden=!state.stall;if(state.stall){$('stallDesc').textContent='Failed at '+E.dungeonAt(state.stall.zone).name+'. The party is earning gold and gear in safer dungeons. Spend gold and skill points, then resume progression.'}
 const rally=state.phase==='fight'&&state.round>=60;$('rallyPanel').hidden=!rally;$('rallyTitle').textContent=state.combat.rallied?'Crystal Rally active':'Crystal Rally available';$('rallyBtn').disabled=!!state.combat.rallied;$('rallyBtn').textContent=state.combat.rallied?'✦ Active':'✦ Rally party';$('rallyDesc').textContent=(state.combat.rallied?'Rally active: +60% ATK and +35% DEF. ':'+60% ATK, +35% DEF and 40 rounds extra time. ')+'Retreat in '+Math.max(0,E.retreatLimit(state)-state.round)+' rounds if this room remains uncleared.';
 $('partyMini').innerHTML=state.heroes.map(h=>{let st=E.stats(state,h),def=E.def(h),combatant=state.combat.party.find(a=>a.id===h.id);return '<div class="hero-mini">'+portrait(h)+'<div class="hero-info"><div class="hero-line"><strong>'+esc(def.name)+'</strong><span>Lv. '+h.level+'</span></div>'+meter(h.hp,st.maxHP)+'<div class="hero-sub"><span>'+def.job+'</span><span>'+fmt(h.hp)+' / '+fmt(st.maxHP)+' HP</span></div>'+meter(E.resourceValue(state,h),E.resourceMax(h),E.pyrBranch(h)==='phoenix'?'heat':E.usesMana(h)?'mp':'blood')+'<div class="hero-sub mana-text"><span>'+E.resourceName(h)+'</span><span>'+fmt(E.resourceValue(state,h))+' / '+E.resourceMax(h)+'</span></div>'+(state.phase==='fight'?'<div class="ai-action" style="color:'+def.color+'">'+esc(combatant?.stun?'Stunned · '+combatant.stun+'r':combatant?.action||'Preparing')+(state.combat.rallied?' <span class="combat-buff rally-buff">Rally</span>':'')+(h.hp>0&&combatant?.guard?' <span class="combat-buff">Guard</span>':'')+(h.hp>0&&combatant?.ward?' <span class="combat-buff">Ward</span>':'')+(combatant?.regenRounds?' <span class="combat-buff">Regrowth</span>':'')+(combatant?.inspired?' <span class="combat-buff">Inspired</span>':'')+(E.gkBranch(h)==='soulreaper'?' <span class="combat-buff">Souls '+(combatant?.grave?.souls??2)+'/10</span>':'')+(E.vgBranch(h)?' <span class="combat-buff">Resolve '+(combatant?.vanguard?.resolve||0)+'</span>':'')+(E.luBranch(h)?' <span class="combat-buff">Radiance '+(combatant?.luminary?.radiance??25)+'</span>':'')+(combatant?.divineBarrier?' <span class="combat-buff">Barrier '+combatant.divineBarrier.capacity+' · '+Math.max(0,combatant.divineBarrier.until-state.round+1)+'r · '+esc(E.def(state.heroes.find(x=>x.id===combatant.divineBarrier.source)||h).name)+'</span>':'')+(E.wfBranch(h)?' <span class="combat-buff">Focus '+(combatant?.wayfarer?.focus??25)+'</span>':'')+(E.arcBranch(h)?' <span class="combat-buff">Resonance '+(combatant?.arcanist?.resonance??20)+'</span>':'')+(combatant?.battleRally?.until>state.round?' <span class="combat-buff">Battle Rally</span>':'')+'</div>':'')+'</div></div>'}).join('');
 const cadence=CrystalCombatPresentation.progress(state,E.COMBAT_ROUND_SECONDS);$('roundCadence').hidden=state.phase!=='fight';$('roundCadenceText').textContent='Next round in '+cadence.remaining+'s';$('roundCadenceMeter').value=cadence.elapsed;$('roundCadenceMeter').max=E.COMBAT_ROUND_SECONDS;
 battleNotes();$('combatLog').innerHTML=state.log.slice(0,8).map(x=>'<div class="log-line '+esc(x.type)+' log-'+CrystalCombatPresentation.logKind(x)+'">'+esc(x.text)+'</div>').join('');
 $('chapterTitle').textContent=d.story;$('chapterText').textContent=d.text;
 const hint=state.stall?'Recovery farming: train your heroes with gold, equip better gear and resume progression when ready.':state.zone===3&&!state.clears[3]?'A dangerous guardian waits ahead. Prepare your company before challenging it.':'';
 $('battleHint').textContent=hint;$('battleHint').hidden=!hint;
}
function range(a,b){return a===b?String(a):a+'–'+b}
const biomeOrder=w=>[...new Set(E.worldDungeons(w).map(d=>d.terrain))];
const mapBiomeOptions=(w=mapWorld)=>biomeOrder(w).map(i=>'<option value="'+i+'">'+esc(E.biomeName(i,w)+' · '+E.BIOMES[i])+'</option>').join('');
function setMapWorld(w){mapWorld=Math.max(0,Math.min(E.frontierWorld(state),w));mapRegion=mapWorld===E.travelPosition(state).world?E.travelPosition(state).region:biomeOrder(mapWorld)[0];mapSelected=E.biomeZones(mapRegion,mapWorld)[0];overviewOpen=true;render();window.scrollTo({top:0,behavior:'instant'})}
function setMapRegion(region){followParty=false;mapRegion=region;const ids=E.biomeZones(region,mapWorld);mapSelected=ids.includes(state.zone)?state.zone:ids.find(i=>!state.clears[i])??ids[0];overviewOpen=false;render();window.scrollTo({top:0,behavior:"instant"})}
function markerStatus(i){return state.clears[i]?'Liberated':i>state.unlocked?'Beyond reach':'Unexplored'}
function markerIcon(i){return state.clears[i]?'✓':i>state.unlocked?'·':'◇'}
function replaceMarkup(el,markup){const focus=document.activeElement,inside=el.contains(focus),attrs=inside?[...focus.attributes].filter(a=>a.name==='id'||a.name.startsWith('data-')).map(a=>[a.name,a.value]):[],scroll=el.scrollTop;el.innerHTML=markup;el.scrollTop=scroll;if(inside&&attrs.length)Array.from(el.querySelectorAll('button,input,select,summary,[tabindex]')).find(x=>attrs.every(([k,v])=>x.getAttribute(k)===v))?.focus({preventScroll:true})}
function updateMarkup(id,markup){const el=$(id);if(el.dataset.markup!==markup){replaceMarkup(el,markup);el.dataset.markup=markup}}
function renderDungeons(){
 const d=E.dungeonAt(state.zone),loc=E.travelPosition(state),ids=E.biomeZones(mapRegion,mapWorld),liberated=E.biomeCompleted(state,mapRegion,mapWorld);
 if(!ids.includes(mapSelected))mapSelected=ids.includes(state.zone)?state.zone:ids.find(i=>!state.clears[i])??ids[0];
 $('atlasWorldName').textContent='World '+(mapWorld+1)+' · '+E.worldName(mapWorld).split(' · ')[0];
 $('atlasWorldStatus').textContent=E.worldCompleted(state,mapWorld)?'✦ Shard restored':mapWorld===loc.world?'The company is adventuring here':'A world awaiting restoration';
 $('worldBack').disabled=mapWorld===0;$('worldNext').disabled=mapWorld>=E.frontierWorld(state);$('worldLive').disabled=mapWorld===loc.world;
 const nav=$('worldJump');nav.max=String(E.frontierWorld(state)+1);if(document.activeElement!==nav)nav.value=mapWorld+1;
 $('worldOverview').hidden=!overviewOpen;$('biomeAtlas').hidden=overviewOpen;$('worldOverviewBtn').textContent=overviewOpen?'Return to biome':'View world';$('worldOverviewBtn').setAttribute('aria-pressed',String(overviewOpen));
 if(overviewOpen){
  const restored=E.worldCompleted(state,mapWorld);
  $('shardStatus').textContent=restored?'✦ World-shard restored':'The Crystal awaits this world’s light';$('sunheartCanvas').setAttribute('aria-label',restored?'Restored world-shard':'Partially restored world-shard');drawSunheart();
  const grid=biomeOrder(mapWorld).map(r=>{
   const name=E.biomeName(r,mapWorld),zones=E.biomeZones(r,mapWorld),finished=E.biomeCompleted(state,r,mapWorld),here=r===loc.region&&mapWorld===loc.world,opened=zones.some(i=>i<=state.unlocked);
   const marks=zones.map(i=>{const [x,y]=mapPoint(i);return '<span class="conquest-dot '+A.markerState(state,i)+' '+(i===state.zone?'current':'')+'" style="left:'+(x/384*100)+'%;top:'+(y/216*100)+'%" title="'+esc(E.dungeonAt(i).name)+' · '+markerStatus(i)+'" aria-label="'+esc(E.dungeonAt(i).name)+' · '+markerStatus(i)+'">'+(state.clears[i]?'✓':'')+'</span>'}).join('');
   const status=finished?'✦ Radiant landscape':here?'Company nearby':opened?'Awaiting liberation':'Uncharted territory';
   return '<button class="conquest-region '+(finished?'liberated':here?'active-biome':'')+'" style="--shard-color:'+E.SHARDS[r].color+'" data-region="'+r+'" aria-label="'+esc(name)+' · '+status+'"><div class="conquest-preview"><canvas width="384" height="216" data-conquest-region="'+r+'" aria-hidden="true"></canvas><div class="conquest-mini-pins" aria-label="Dungeon landmarks">'+marks+'</div></div><div class="conquest-region-info"><div class="conquest-region-name"><strong>'+esc(name)+'</strong></div><span class="region-shard '+(finished?'restored':'')+'" style="--shard-color:'+E.SHARDS[r].color+'">'+status+'</span></div></button>'
  }).join('');
  updateMarkup('worldConquestGrid',grid);return;
 }
 $('atlasRegion').textContent='◆ '+E.SETS[mapRegion].name+' · Boss set';
 $('atlasStatus').textContent=(state.phase==='travel'?'Travelling to '+d.name:state.phase==='rest'?'Camping outside '+d.name:'Exploring '+d.name);
 $('autoRouteMap').textContent='Resume advance';$('autoRouteMap').disabled=E.expeditionOrder(state)==='Advance'&&!state.stall;
 $('expeditionOrder').value=E.expeditionOrder(state);$('expeditionOrder').options[2].disabled=!E.biomeCompleted(state,state.farmBiome,state.farmWorld??0);$('orderDesc').textContent=E.expeditionOrder(state)==='Consolidate'?'Practice in cleared dungeons; no frontier conquest.':E.expeditionOrder(state)==='Harvest'?'Farm your selected liberated biome.':'Explore the frontier and retry after useful recovery.';
 updateMarkup('mapBiome',mapBiomeOptions());$('mapBiome').value=String(mapRegion);const order=biomeOrder(mapWorld);$('biomeBack').disabled=mapRegion===order[0];$('biomeNext').disabled=mapRegion===order.at(-1);
 $('biomeAtlas').classList.toggle('radiant-biome',liberated);$('biomeAtlas').style.setProperty('--shard-color',E.SHARDS[mapRegion].color);$('liberationNote').textContent=liberated?'✦ The land shines once more':'';$('liberationNote').hidden=!liberated;
 const eligible=liberated,selected=!state.autoRoute&&state.farmBiome===mapRegion&&(state.farmWorld??0)===mapWorld;
 $('farmTitle').textContent=eligible?(selected?'Farming here':'Gather supplies'):'Farming unavailable';
 $('farmDesc').textContent=eligible?'Revisit local dungeons scaled to your party.':'Liberate this land to revisit its dungeons freely.';
 $('farmBiomeBtn').disabled=!eligible||selected&&!state.stall;$('farmBiomeBtn').textContent=selected&&!state.stall?'✓ Selected':'Farm biome';
 $('worldMapCanvas').setAttribute('aria-label',E.biomeName(mapRegion,mapWorld)+' landscape and dungeon landmarks');
 const pins=ids.map(i=>{const q=E.dungeonAt(i),[x,y]=mapPoint(i),flag=A.markerState(state,i);return '<button class="conquest-pin '+flag+' '+(i===state.zone?'current ':'')+(i===mapSelected?'chosen':'')+'" data-map-pin="'+i+'" style="left:'+(x/384*100)+'%;top:'+(y/216*100)+'%" aria-pressed="'+(i===mapSelected)+'" aria-label="'+esc(q.name)+' · '+markerStatus(i)+'" title="'+esc(q.name)+' · '+markerStatus(i)+'">'+markerIcon(i)+'</button>'}).join('');
 updateMarkup('mapPins',pins);
 const q=E.dungeonAt(mapSelected),status=markerStatus(mapSelected);
 updateMarkup('destinationDetail','<div class="conquest-detail-head"><div><span class="tag">LV. '+q.lvl+'</span><h3>'+esc(q.name)+'</h3></div><span class="conquest-status '+A.markerState(state,mapSelected)+'">'+(state.clears[mapSelected]?'✓ ':'')+status+(mapSelected===state.zone?' · Objective':'')+'</span></div><div class="subtle">'+esc(q.desc)+'</div>');
 updateMarkup('dungeonList',ids.map(i=>'<button class="destination-list-item '+A.markerState(state,i)+' '+(i===mapSelected?'chosen':'')+'" data-map-pin="'+i+'"><span class="conquest-dot '+A.markerState(state,i)+'">'+markerIcon(i)+'</span><span>'+esc(E.dungeonAt(i).name)+'</span><small>'+markerStatus(i)+(i===state.zone?' · Objective':'')+'</small></button>').join(''));
}
function gearDesc(g){return [['ATK',g.atk],['DEF',g.def],['HP',g.hp],['MP',g.mp]].filter(([,n])=>n>0).map(([label,n])=>'+'+fmt(n)+' '+label).join(' · ')||'No bonus stats'}
function gearRarity(g){return g?E.RARITIES.some(r=>r.id===g.rarity)?g.rarity:'common':'empty'}
function rarityName(g){return E.RARITIES.find(r=>r.id===g?.rarity)?.name||'Common'}
function crest30(g){
 const n=E.t0Count(g)
 if(!n)return ''
 return '<span class="t0mark '+(n===6?'perfect30':'')+'">✦ '+(n===6?'Perfect · ':'')+n+' × T0</span>'
}
function origin30(g){
 const n=E.t0Count(g)
 const origin=g.forged?'Royal Forge':g.inherited?'Inherited':Number.isInteger(g.origin)?E.dungeonAt(g.origin).name:''
 return '<small class="origin30">'+esc(origin)+(n?' · T0 • Drop only • Locked':'')+'</small>'
}
function affixList(g){
 const affixes=g.affixes||[];
 const base=g.base||g;
 return '<div class="affix-block">'+origin30(g)+'<div class="affix-heading"><span class="'+gearRarity(g)+'-item">'+rarityName(g)+' · '+affixes.length+' affix'+(affixes.length===1?'':'es')+'</span><span>Base: '+esc(gearDesc(base))+'</span></div>'+(affixes.length?'<div class="affix-list">'+affixes.map(a=>{const d=E.AFFIXES.find(x=>x.id===a.id);return d?'<div class="affix-row '+(a.tier===0?'zero30':'')+'"><span class="affix-tier" title="T0 is exclusive to drops. T3 is the highest forge tier.">T'+a.tier+'</span><span>'+esc(d.name)+'</span><strong>+'+a.value+(d.percent?'%':'')+' '+esc(d.label)+'</strong></div>':''}).join('')+'</div>':'')+'</div>'
}
function gearExtraDelta(h,g){const cur=h.gear[g.slot];return E.AFFIXES.filter(a=>!['atk','def','hp'].includes(a.id)).map(a=>[a,(g[a.id]||0)-(cur?.[a.id]||0)]).filter(([,v])=>v).map(([a,n])=>'<span class="gear-delta '+(n>0?'gain':'loss')+'">'+(n>0?'+':'')+n+(a.percent?'%':'')+' '+esc(a.label)+'</span>').join('')}
function renderTraining(h){
 const st=E.stats(state,h),values={power:st.atk,vitality:st.maxHP,guard:st.def,focus:E.maxMP(h)},icons={power:'⚔',vitality:'✚',guard:'⛨',focus:'✦'};
 return '<section class="panel hero-training"><div class="panel-title"><h3>Royal training grounds</h3><span class="gold-ink">◈ '+fmt(state.gold)+' gold</span></div><p class="subtle">Permanent training is paid in gold, not skill points. Training bonuses grow with level.</p><div class="training-grid">'+E.TRAININGS.map(t=>{const rank=E.trainingRank(h,t.id),cost=E.trainCost(h,t.id),bonus=rank*E.trainingValue(h,t.id),cap=E.trainingCap(h,t.id);return '<article class="training-card"><div class="training-card-heading"><span class="training-icon">'+icons[t.id]+'</span><div><h3>'+esc(t.name)+'</h3><small>Rank '+rank+'</small></div></div><p>'+esc(t.description)+(t.id==='focus'&&!E.usesMana(h)?' MP is dormant; each 10 bonus MP grants +1 Blood per basic (max +4). Currently +'+E.bloodBonus(h)+'.':'')+'</p><div class="training-value"><strong>'+fmt(values[t.id])+' '+t.label+'</strong><span>+'+fmt(bonus)+' from training</span></div>'+meter(rank,cap)+'<div class="training-gain">Next rank: +'+E.trainingValue(h,t.id)+' base '+t.label+'</div><button class="primary" data-train="'+h.id+':'+t.id+'" '+(state.gold<cost||!Number.isFinite(cost)?'disabled':'')+'>'+(rank>=cap?'Mastered':'Train · '+fmt(cost)+' gold')+'</button></article>'}).join('')+'</div></section>'
}

function slotTitle(id){return E.EQUIPMENT_SLOTS.find(slot=>slot.id===id)?.name||id}
function itemIcon(g,slot){return '<span class="item-icon '+gearRarity(g)+'-item" aria-hidden="true"><canvas class="gear-icon" data-gear-icon="'+slot+'" data-gear-rarity="'+gearRarity(g)+'" width="24" height="24"></canvas></span>'}
function compareStats(h,g){const delta=E.gearComparison(state,h,g);if(!delta)return '';const entries=[['ATK',delta.atk],['DEF',delta.def],['HP',delta.maxHP]].filter(([,n])=>n!==0);return entries.length?entries.map(([label,n])=>'<span class="gear-delta '+(n>0?'gain':'loss')+'">'+(n>0?'+':'')+fmt(n)+' '+label+'</span>').join(''):'<span class="gear-delta">No stat change</span>'}
function rosterMarkup(){return state.heroes.map(h=>{const d=E.def(h),st=E.stats(state,h),available=E.inventory(state).filter(g=>E.gearScore(g,h)>E.gearScore(h.gear[g.slot],h)).length,equipped=E.EQUIPMENT_SLOTS.filter(slot=>h.gear[slot.id]).length;return '<button class="roster-row" data-hero="'+h.id+'">'+portrait(h,64)+'<div class="roster-main"><div class="roster-name"><strong>'+esc(d.name)+'</strong><span>Lv. '+h.level+'</span></div><div class="roster-job">'+d.job+'</div>'+meter(h.hp,st.maxHP)+'<div class="roster-hp">'+fmt(h.hp)+' / '+fmt(st.maxHP)+' HP</div>'+meter(E.resourceValue(state,h),E.resourceMax(h),E.pyrBranch(h)==='phoenix'?'heat':E.usesMana(h)?'mp':'blood')+'<div class="roster-hp mana-text">'+fmt(E.resourceValue(state,h))+' / '+E.resourceMax(h)+' '+E.resourceName(h)+'</div></div><div class="roster-summary"><span>'+equipped+'/'+E.EQUIPMENT_SLOTS.length+' equipped</span><span>'+h.points+' SP</span>'+(available?'<span class="gear-upgrade">▲ '+available+' upgrade'+(available===1?'':'s')+'</span>':'')+'</div><span class="roster-open" aria-hidden="true">›</span></button>'}).join('')}
function setLines(id,count=0){
 const set=E.SETS[id];
 return [2,4].map(n=>'<div class="setLine '+(count>=n?'lit':'')+'"><b>'+n+' pc</b> '+(n===2?set.two:set.four)+'</div>').join('')
}
function setPreview(h,g){
 const old=h.gear[g.slot]?.setId,id=g.setId;
 let text='';
 if(id!=null){
  const before=E.setCount(h,id),after=before+Number(old!==id);
  text='<div class="setPreview"><strong>◆ Set pieces · '+before+' → '+after+' worn</strong>'+setLines(id,after)+'</div>'
 }
 if(old!=null&&old!==id&&[2,4].includes(E.setCount(h,old)))text+='<div class="setLoss">Lose '+E.SETS[old].name+' · '+E.setCount(h,old)+' pc</div>';
 return text
}
function wornSets(h){
 return E.SETS.filter(x=>E.setCount(h,x.id)).map(x=>'<div class="setPreview"><strong>◆ '+x.name+' · '+E.setCount(h,x.id)+' worn</strong>'+setLines(x.id,E.setCount(h,x.id))+'</div>').join('')
}
function filterSets(h){

 const ids=new Set(E.inventory(state).map(g=>g.setId));
 if(setFilter&&!ids.has(Number(setFilter)))ids.add(Number(setFilter));
 return '<select id="vaultChoice" aria-label="Filter by set"><option value="">All sets</option>'+E.SETS.filter(set=>ids.has(set.id)).map(set=>'<option value="'+set.id+'" '+(setFilter===String(set.id)?'selected':'')+'>'+set.name+'</option>').join('')+'</select>'
}
document.addEventListener('change',event=>{
 if(event.target.id==='vaultChoice'){gearPage=0;setFilter=event.target.value;partySignature='';render()}
});
let gearPage=0
function storageLabel(){return state.bag.length+' / '+E.BAG_CAPACITY+' stored · '+(state.vault?.length||0)+' T0 secured'}
function wornElsewhere(h){
 if(!E.EQUIPMENT_SLOTS.some(x=>x.id===gearFilter))return ''
 return state.heroes.filter(x=>x!==h&&x.gear[gearFilter]).map(x=>{
  const g=x.gear[gearFilter]
  return `<details class="swap30"><summary>${esc(E.def(x).name)} · ${esc(g.name)} ${crest30(g)}</summary>${affixList(g)}${setPreview(h,g)}<div class="gear-deltas">${compareStats(h,g)}${gearExtraDelta(h,g)}</div><button class="secondary compact" data-swap="${x.id}" data-pick="${g.id}">${h.gear[gearFilter]?'Swap with':'Take from'} ${esc(E.def(x).name)}</button></details>`
 }).join('')
}
function partyEquipmentSummary(h){
 const st=E.stats(state,h);
 return '<section class="panel party-equip-summary"><div class="panel-title"><h3>Equipped gear</h3><button class="primary" data-open-armory="'+h.id+'">Open Armory</button></div><div class="party-equip-grid">'+E.EQUIPMENT_SLOTS.map(slot=>{const g=h.gear[slot.id];return '<button class="secondary compact" data-open-armory="'+h.id+'" data-armory-slot="'+slot.id+'">'+itemIcon(g,slot.id)+'<span><small>'+slot.name+'</small><strong class="'+gearRarity(g)+'-item">'+esc(g?.name||'Empty')+'</strong></span></button>'}).join('')+'</div><p>'+fmt(st.atk)+' ATK · '+fmt(st.def)+' DEF · '+fmt(st.maxHP)+' HP · '+fmt(E.resourceMax(h))+' '+E.resourceName(h)+'</p>'+wornSets(h)+'</section>'
}
function renderEquipment(h){
 const d=E.def(h),st=E.stats(state,h),pool=E.inventory(state)
 const gear=pool.filter(g=>(!setFilter||String(g.setId)===setFilter)&&(gearFilter==='all'||g.slot===gearFilter||gearFilter==='t0'&&E.t0Count(g))).sort((a,b)=>E.t0Count(b)-E.t0Count(a)||Number(E.gearScore(b)>E.gearScore(h.gear[b.slot]))-Number(E.gearScore(a)>E.gearScore(h.gear[a.slot]))||b.level-a.level||E.gearScore(b)-E.gearScore(a)||b.id-a.id)
 const count=gear.length,auto=E.autoEquipEnabled(state,h),size=12,last=Math.max(0,Math.ceil(count/size)-1)
 gearPage=Math.min(last,gearPage)
 const pager=last?`<div class="pager30"><button class="secondary compact" data-page30="-1" ${gearPage?'':'disabled'}>‹ Previous</button><span>Page ${gearPage+1}</span><button class="secondary compact" data-page30="1" ${gearPage<last?'':'disabled'}>Next ›</button></div>`:''
 const tiles=Object.fromEntries(E.EQUIPMENT_SLOTS.map(slot=>{const g=h.gear[slot.id];return [slot.id,'<div class="doll-slot-wrap"><button class="doll-slot '+(gearFilter===slot.id?'selected-slot':'')+' '+gearRarity(g)+'-slot" data-slot="'+slot.id+'" aria-pressed="'+(gearFilter===slot.id)+'"><span class="slot-label">'+slot.name+'</span>'+itemIcon(g,slot.id)+'<strong class="'+gearRarity(g)+'-item">'+(g?esc(g.name)+crest30(g):slot.id==='weapon'||slot.id==='armor'?'Starter '+slot.name.toLowerCase():'Empty slot')+'</strong><span class="slot-stats">'+(g?gearDesc(g)+' · '+(g.affixes?.length||0)+' affix'+(g.affixes?.length===1?'':'es'):'No bonus stats')+'</span></button>'+(g?'<button class="slot-remove text-btn" data-unequip="'+slot.id+'" '+(E.full(state,g)?'disabled title="Storage full — sell an item first"':'')+'>Unequip</button>':'<span class="slot-empty" aria-hidden="true"></span>')+'</div>']}));
 const items=gear.slice(gearPage*size,(gearPage+1)*size).map(g=>{const cur=h.gear[g.slot],diff=E.gearScore(g,h)-E.gearScore(cur,h);return '<article class="armory-item '+(E.t0Count(g)?'relic30':'')+'">'+itemIcon(g,g.slot)+'<div class="armory-item-info"><strong class="'+gearRarity(g)+'-item">'+esc(g.name)+crest30(g)+'</strong><span class="item-meta">'+slotTitle(g.slot)+' · Lv. '+g.level+(g.kept?' · Protected':'')+'</span><span class="item-stat-text">'+gearDesc(g)+'</span>'+affixList(g)+setPreview(h,g)+'<div class="gear-deltas">'+compareStats(h,g)+gearExtraDelta(h,g)+'</div><span class="item-compared">Compared to '+(cur?esc(cur.name):'starter '+slotTitle(g.slot).toLowerCase())+'</span></div><div class="armory-item-actions"><button class="'+(diff>0?'primary':'secondary')+' compact" data-hero-equip="'+g.id+'">Equip</button><button class="secondary compact" data-sell="'+g.id+'">Sell · '+fmt(E.value(g))+'</button>'+(E.t0Count(g)?'<small class="t0mark">Protected</small>':'<button class="secondary compact" data-keep="'+g.id+'" aria-pressed="'+!!g.kept+'" title="'+(g.kept?'Unprotect; obsolete gear may be sold':'Protect from auto-sale')+'">'+(g.kept?'Protected':'Protect')+'</button>')+'</div></article>'}).join('');
 return '<div class="character-grid"><section class="panel character-paper"><div class="panel-title"><h3>Equipped gear</h3><span class="subtle">'+E.EQUIPMENT_SLOTS.filter(slot=>h.gear[slot.id]).length+'/'+E.EQUIPMENT_SLOTS.length+' slots</span></div><div class="paper-doll"><div class="doll-side">'+tiles.weapon+tiles.offhand+tiles.hands+'</div><div class="doll-center"><div class="doll-stage"><canvas class="doll-canvas" width="160" height="176" data-doll="'+h.id+'" aria-label="'+esc(d.name)+' full body character"></canvas><div class="doll-name">'+esc(d.name)+'</div></div>'+tiles.accessory+'</div><div class="doll-side">'+tiles.head+tiles.armor+tiles.feet+'</div></div><div class="character-stat-grid"><div class="stat-cell"><small>MAX HP</small><strong>'+fmt(st.maxHP)+'</strong></div><div class="stat-cell"><small>ATTACK</small><strong>'+fmt(st.atk)+'</strong></div><div class="stat-cell"><small>DEFENSE</small><strong>'+fmt(st.def)+'</strong></div></div><div class="effective-affixes"><span>Crit '+st.crit+'%</span><span>Crit damage +'+st.critPower+'%</span><span>Healing +'+st.heal+'%</span><span>Penetration '+st.pierce+'%</span><span>Damage reduction '+st.resist+'%</span><span>'+(E.usesMana(h)?'Basic attack MP +'+(2+st.regen):'Basic attack Blood +'+(10+E.bloodBonus(h)))+'</span></div>'+(gearFilter!=='all'&&h.gear[gearFilter]?'<div class="equipped-affixes"><strong class="'+gearRarity(h.gear[gearFilter])+'-item">'+esc(h.gear[gearFilter].name)+'</strong>'+affixList(h.gear[gearFilter])+'</div>':'<p class="subtle equipped-hint">Select an equipped slot to inspect its affixes.</p>')+wornSets(h)+'<div class="personal-auto"><div><strong>Auto-equip</strong><span class="subtle">'+(typeof h.autoEquip==='boolean'?'Personal setting':'Uses party default')+'</span></div><button class="secondary compact" aria-pressed="'+auto+'" data-personal-auto="'+h.id+'">'+(auto?'ON':'OFF')+'</button>'+(typeof h.autoEquip==='boolean'?'<button class="text-btn" data-default-auto="'+h.id+'">Use default</button>':'')+'</div>'+(state.bag.length>=E.BAG_CAPACITY?'<p class="minor bag-full-note">Armory full. T0 drops have reserved storage.</p>':'')+'</section><section class="panel armory-panel"><div class="panel-title"><h3>Shared armory</h3><span class="subtle">'+count+' stored</span></div><div class="armory-filters"><button class="secondary compact '+(gearFilter==='all'?'active-filter':'')+'" data-slot="all" aria-pressed="'+(gearFilter==='all')+'">All</button><button class="secondary compact" data-slot="t0" aria-pressed="'+(gearFilter==='t0')+'">✦ T0</button>'+E.EQUIPMENT_SLOTS.map(slot=>'<button class="secondary compact '+(gearFilter===slot.id?'active-filter':'')+'" data-slot="'+slot.id+'" aria-pressed="'+(gearFilter===slot.id)+'">'+slot.name+'</button>').join('')+'</div>'+filterSets(h)+wornElsewhere(h)+pager+'<div class="armory-list">'+(items||'<div class="armory-empty"><span class="empty-glyph">◇</span><strong>No '+(gearFilter==='t0'?'T0 drops':gearFilter==='all'?'compatible items':slotTitle(gearFilter).toLowerCase()+' items')+'</strong><p class="subtle">'+(gearFilter==='t0'?'T0 affixes drop only in dungeons. Forges cannot create them.':E.autoSellEnabled(state)?'Selected obsolete rarities auto-sell. Protected gear and upgrades stay here.':'Recovered gear for '+esc(d.name)+' will appear here.')+'</p></div>')+'</div><div class="armory-foot"><span class="subtle">'+storageLabel()+'</span><span class="subtle">Auto-sell: '+(E.autoSellEnabled(state)?'ON':'OFF')+'</span></div></section></div>'
}
function mastery19(h){
 const rank=E.jobRank(h),count=E.knownArts(h),need=[1,12,32][count],cost=[1,3,5][count];
 if(rank===E.MAX_JOB_RANK)return '<div class="master19"><div><strong>✦ Mastered · Rank 99</strong><span>'+E.reward(E.jobOf(h)).label+' on all jobs</span></div>'+meter(6,6,'mp')+'<small>Choose a companion crystal in Customize. Hero levels still grant SP.</small></div>';
 const {done,goal,unit}=E.jobProgress(h),left=goal-done;
 const progress=left?left+' '+unit+(left===1?'':'s')+' to rank '+(rank+1):'Training complete';
 const next=count===3?'All three arts learned':rank>=need?'Choose an art · '+cost+' SP':'Next art at job rank '+need+' · '+cost+' SP';
 return '<div class="master19"><div><strong>Job rank '+rank+'</strong><span>'+next+'</span></div>'+meter(done,goal,'mp')+'<small>'+progress+' · '+(rank>=96?'Mastery at 99 · '+E.reward(E.jobOf(h)).label:rank===11?'+3 SP':rank===31?'+5 SP':rank<60||(rank+1)%4===0?'+1 SP':'Next SP at rank '+(4*Math.ceil((rank+1)/4)))+'</small></div>';
}
function instinct25(h){
 const n=E.instinct(h)
 return '<div class="node25 '+(n.rank?'lit25':'')+'"><span class="tree-kicker">JOB INSTINCT · '+n.rank+'/4 · EVERY FIFTH ROUND · NO MP</span><strong>'+n.name+'</strong><p>'+n.desc+'</p><button class="secondary compact" data-instinct="'+h.id+'" '+(n.available?'':'disabled')+'>'+(n.rank===4?'Mastered':E.jobRank(h)<n.gate?'Job rank '+n.gate:'Invest · '+n.cost+' SP')+'</button></div>'
}
function nodes25(h,id){
 if(['sword','mage','ranger','healer','grove','moon','grave','ash'].includes(E.jobOf(h).id))return '';
 return '<div class="paths25">'+E.pathNodes(h,id).map((n,k)=>'<div class="node25 '+(n.rank?'lit25':'')+'"><span class="tree-kicker">'+(k===2?'FINISHER':'ON CAST')+' · '+n.rank+'/'+n.max+'</span><strong>'+n.name+'</strong><p>'+n.desc+(k<2?' Per rank.':'')+'</p><button class="secondary compact wide" data-invest="'+id+'" data-node="'+k+'" '+(n.available?'':'disabled')+'>'+(n.lock||'Invest · '+n.cost+' SP')+'</button></div>').join('')+'</div>'
}
function gravePanel(h){
 const selected=E.gkBranch(h),pending=!!h.graveReset,active=state.phase==='fight',learned=E.activeAbilities(h).filter(a=>E.abilityUnlocked(h,a.id)),unknown=E.activeAbilities(h).filter(a=>!E.abilityUnlocked(h,a.id));
 const cards=Object.entries(E.GRAVE_KNIGHT).map(([key,b])=>{const art=E.activeAbilities(h).find(a=>a.id===b.art);return '<article class="vg-branch '+(selected===key?'vg-selected':'')+'"><h4>'+esc(b.name)+'</h4><p class="subtle">'+esc(art.name)+' · '+(selected===key?'Selected':selected?'Locked':'13 SP to master')+'</p>'+(selected&&selected!==key?'<p class="minor">Reset your specialization to select this branch.</p>':E.specializationNodes(h,key).map((n,i)=>'<div class="node25 '+(n.rank?'lit25':'')+'"><span class="tree-kicker">RANK '+n.gate+' · '+n.rank+'/'+n.max+'</span><strong>'+esc(n.name)+'</strong><p>'+esc(n.desc)+'</p><button class="secondary compact wide" data-vanguard-branch="'+key+'" data-vanguard-node="'+i+'" '+(!n.available||pending||active?'disabled':'')+'>'+esc(n.lock||(active?'Invest outside combat':(!selected?'Choose · ':'Invest · ')+n.cost+' SP'))+'</button></div>').join(''))+'</article>'}).join('');
 const exchange=selected&&unknown.length?'<div class="vg-exchanges"><small>Optional reset with art exchange:</small>'+learned.flatMap(a=>unknown.map(b=>'<button class="secondary compact" data-vanguard-swap="'+a.id+':'+b.id+'" '+(pending?'disabled':'')+'>'+esc(a.name+' → '+b.name)+'</button>')).join('')+'</div>':'';
 return '<section class="vg-panel"><h3>Grave Knight specialization</h3><p class="minor">One branch; shared arts and Last Toll stay available. Blood replaces MP for Bloodreaver. Soulreaper retains MP and spends Souls on Sweep.</p>'+(h.graveMigrationWarning?'<p class="minor">Legacy investment preserved; job record needs review.</p>':'')+(selected?'<div class="vg-controls"><span data-grave-status></span><button class="secondary" data-vanguard-reset="1" '+(pending?'disabled':'')+'>'+(pending?'Reset queued':active?'Queue free reset':'Reset specialization (free)')+'</button></div>':'')+exchange+'<div class="vg-columns">'+cards+'</div></section>'
}
function vanguardPanel(h){
 if(E.jobOf(h).id==='grave')return gravePanel(h);
 if(!['sword','mage','ranger','healer','grove','moon','ash'].includes(E.jobOf(h).id))return '';
 const ash=E.jobOf(h).id==='ash',moon=E.jobOf(h).id==='moon',grove=E.jobOf(h).id==='grove',healer=E.jobOf(h).id==='healer',ranger=E.jobOf(h).id==='ranger',mage=E.jobOf(h).id==='mage',selected=ash?E.pyrBranch(h):moon?E.moBranch(h):grove?E.grBranch(h):healer?E.luBranch(h):ranger?E.wfBranch(h):mage?E.arcBranch(h):E.vgBranch(h),pending=!!(ash?h.pyromancerReset:moon?h.moonReset:grove?h.groveReset:healer?h.healerReset:ranger?h.wayfarerReset:mage?h.arcanistReset:h.vanguardReset),phase=state.phase;
 const cards=Object.entries(ash?E.PYROMANCER:moon?E.MOONSTALKER:grove?E.GROVEKEEPER:healer?E.LUMINARY:ranger?E.WAYFARER:mage?E.ARCANIST:E.VANGUARD).map(([key,b])=>{
 const art=E.activeAbilities(h).find(a=>a.id===b.art),nodes=E.specializationNodes(h,key);
 return '<article class="vg-branch '+(selected===key?'vg-selected':'')+'"><h4>'+esc(b.name)+'</h4><p class="subtle">'+esc(art.name)+' · '+(selected===key?'Selected':selected?'Locked':(ash||grove||moon)?'13 SP to master':'27 SP to master')+'</p>'+(selected===key||!selected?nodes.map((n,i)=>'<div class="node25 '+(n.rank?'lit25':'')+'"><span class="tree-kicker">RANK '+n.gate+' · '+n.rank+'/'+n.max+'</span><strong>'+esc(n.name)+'</strong><p>'+esc(n.desc)+'</p><button class="secondary compact wide" data-vanguard-branch="'+key+'" data-vanguard-node="'+i+'" '+(!n.available||pending||((grove||moon||!selected)&&phase==='fight')?'disabled':'')+'>'+esc(n.lock||((grove||moon||!selected)&&phase==='fight'?'Invest outside combat':(i===0&&!selected?'Choose · ':'Invest · ')+n.cost+' SP'))+'</button></div>').join(''):'<p class="minor">Reset your current specialization to choose this branch.</p>')+'</article>';
 }).join('');
 const learned=E.activeAbilities(h).filter(a=>E.abilityUnlocked(h,a.id)),unknown=E.activeAbilities(h).filter(a=>!E.abilityUnlocked(h,a.id));
 const exchanges=selected&&unknown.length?'<div class="vg-exchanges"><small>Optional reset with a one-for-one art exchange:</small>'+learned.flatMap(a=>unknown.map(b=>'<button class="secondary compact" data-vanguard-swap="'+a.id+':'+b.id+'" '+(pending?'disabled':'')+'>'+esc(a.name+' → '+b.name)+'</button>')).join('')+'</div>':'';
 return '<section class="vg-panel"><h3>'+(ash?'Pyromancer':moon?'Moonstalker':grove?'Grovekeeper':healer?'Luminary':ranger?'Wayfarer':mage?'Arcanist':'Vanguard')+' specialization</h3><p class="minor">Choose exactly one branch. Shared arts, passives and instinct stay available. '+(ash?'Wildfire builds Burn intensity; Hellforger maintains one seal; Phoenix uses encounter Heat instead of MP.':moon?'Lunar Focus starts at 0 each encounter. Successful basic attacks generate 10; hitting a pre-marked foe adds 5 once per action (10 for Moonfang Moonpiercer). Capstone: 50 Focus, 10-round lock.':grove?'Flourish starts at zero; gain at most one per round from effective own Regrowth or productive branch actions (Verdant Circle, bonded Lifebloom, or Living Thorns retaliation). Maximum 10; capstones spend 6.':healer?'Radiance starts at 25, up to 25 earned per round.':ranger?'Focus starts at 25 each encounter; up to 25 earned per round. Empower at 45, spend 40.':mage?'Arcane Resonance starts at 20 each encounter; up to 30 earned per round.':'Resolve resets each encounter; up to 20 earned per round.')+'</p>'+((ash?h.pyromancerMigrationWarning:moon?h.moonMigrationWarning:grove?h.groveMigrationWarning:healer?h.healerMigrationWarning:ranger?h.wayfarerMigrationWarning:mage?h.arcanistMigrationWarning:h.vanguardMigrationWarning)?'<p class="minor">Legacy investment preserved. Job record needs review before choosing a branch.</p>':'')+(selected?'<div class="vg-controls"><span data-vanguard-resolve>'+(ash?'Specialization':moon?'Lunar Focus':grove?'Flourish':healer?'Radiance':ranger?'Focus':mage?'Resonance':'Resolve')+(healer?' 25':ranger?' 25':mage?' 20':' 0')+(grove?' / 10</span>':' / 100</span>')+(moon?'<meter class="arc-meter" data-mo-meter min="0" max="100" value="0" aria-label="Lunar Focus"></meter><span class="minor arc-hint" data-mo-hint></span>':grove?'<meter class="arc-meter" data-gr-meter min="0" max="10" value="0" aria-label="Flourish"></meter><span class="minor arc-hint" data-gr-hint></span>':healer?'<meter class="arc-meter" data-lu-meter min="0" max="100" value="25" aria-label="Radiance"></meter><span class="minor arc-hint" data-lu-hint></span>':mage?'<meter class="arc-meter" data-arc-meter min="0" max="100" value="20" aria-label="Arcane Resonance"></meter><span class="minor arc-hint" data-arc-hint></span>':'')+'<button class="secondary" data-vanguard-reset="1" '+(pending?'disabled':'')+'>'+(pending?'Reset queued':phase==='fight'?'Queue free reset':'Reset specialization (free)')+'</button></div>':'')+exchanges+'<div class="vg-columns">'+cards+'</div></section>';
}
function abilityResourceLabel(h,a){const b=E.pyrBranch(h);return b==='phoenix'&&a.id!=='phoenix_lance'?('+'+(a.id==='inferno'?E.PYR_RULES.infernoHeat:E.PYR_RULES.sealHeat)+' Heat (base)'):E.resourceCost(h,a.id,state.combat.party.find(u=>u.id===h.id),state.round)+' '+E.resourceName(h)}
function renderAbilities(h){
 if(window.CrystalConstellation)return '<section class="panel cc-constellation" data-constellation></section>';
 const d=E.def(h),branches=E.skillBranches(h),count=branches.filter(b=>E.abilityUnlocked(h,b.ability.id)).length;
 const mk=b=>{const a=b.ability,rank=h.abilityRanks[a.id]||0,on=E.abilityEnabled(h,a.id),k=b.passive,sk=d.skills[k],can=E.canBuyAbility(h,a.id),passive=E.canBuyPassive(h,k);
 return '<article class="tree-branch '+(rank?'learned':'unlearned')+'" style="--job-color:'+E.jobOf(h).color+'"><div class="tree-node tree-active"><div class="tree-node-head"><div class="ability-icon" aria-hidden="true">'+a.icon+'</div><div><strong>'+esc(a.name)+'</strong><div class="ability-type">'+esc(a.type)+' · <span data-ability-cost="'+a.id+'">'+abilityResourceLabel(h,a)+'</span> · '+E.abilityRoundCooldown(h,a.id)+' round cooldown</div></div><span class="tree-rank">'+(rank?'Rank '+rank+'/2':'LOCKED')+'</span></div><p>'+esc(E.vgBranch(h)==='retaliator'&&a.id==='crescent_slash'?'Strike nearby foes (115% ATK against a single foe, 41% ATK per foe against multiple targets), gain Guard, and trigger learned Retaliator talents.':a.description)+'</p><div class="ability-trigger"><strong>Use when:</strong> '+esc(E.vgBranch(h)&&a.id==='crescent_slash'&&E.vgBranch(h)==='retaliator'?'When at least one foe is within 20 units; maintain Guard and prioritize missing taunt.':E.vgBranch(h)==='bastion'&&a.id==='iron_aegis'?'Protect wounded or unwarded allies; can open proactively.':E.vgBranch(h)&&a.id==='guard_break'?'Maintain Guard and own taunt; Commander also prioritizes Expose and useful orders.':a.trigger)+'</div>'+(rank?'<div class="tree-actions"><button class="secondary ability-toggle" data-ability-auto="'+a.id+'" aria-label="Auto-use '+esc(a.name)+'" aria-pressed="'+on+'">AUTO '+(on?'ON':'OFF')+'</button><div class="tree-live"><span data-ability-status="'+a.id+'" class="ability-status"></span><small data-ability-used="'+a.id+'"></small></div></div><div class="ability-cooldown"><i data-ability-meter="'+a.id+'"></i></div>':'<button class="primary wide" data-buy-ability="'+a.id+'" '+(can?'':'disabled')+'>'+(E.jobRank(h)<E.requiredRank(h,a.id)?'Job rank '+E.requiredRank(h,a.id):'Learn · '+E.abilityCost(h,a.id)+' SP')+'</button>')+'</div><div class="tree-connector" aria-hidden="true"></div><div class="tree-split"><div class="tree-node tree-passive '+(rank?'':'locked-node')+'"><div class="tree-kicker">PASSIVE</div><strong>'+esc(sk[0])+'</strong><p>'+esc(sk[1])+'</p><span class="tree-rank">Rank '+h.skills[k]+'</span><button class="secondary wide" data-skill="'+h.id+':'+k+'" '+(passive?'':'disabled')+'>'+(rank?'Upgrade · 1 SP':'Learn ability first')+'</button></div><div class="tree-node tree-upgrade '+(rank===2?'mastered':rank?'':'locked-node')+'"><div class="tree-kicker">TECHNIQUE</div><strong>'+esc(a.name)+' mastery</strong><p>Reduce this art’s cooldown by 1 round.</p><span class="tree-rank">'+(rank===2?'Mastered':'Job rank 4')+'</span><button class="secondary wide" data-buy-ability="'+a.id+'" '+(rank===1&&can?'':'disabled')+'>'+(rank===2?'Mastered':'Upgrade · 2 SP')+'</button></div></div>'+nodes25(h,a.id)+'</article>'};
 return '<section class="panel skill-tree"><div class="tree-header"><div><h3>'+esc(d.job)+' skill tree</h3><div class="subtle">1 SP per hero level · Additional SP from job ranks</div></div><div class="sp-counter"><strong>'+h.points+'</strong><span>SKILL POINTS</span></div></div>'+mastery19(h)+instinct25(h)+vanguardPanel(h)+'<div class="tree-root"><span class="root-gem">◆</span><strong>'+esc(d.job)+'</strong><small>'+ (['sword','mage','ranger','healer','grove','moon','grave','ash'].includes(E.jobOf(h).id)?'Shared arts':'Choose a branch') +'</small></div><div class="tree-root-lines" aria-hidden="true"></div><div class="tree-columns">'+branches.map(mk).join('')+'</div>'+'<p class="minor ability-note">Choose arts in any order at ranks 1, 12 and 32. '+(['sword','mage','ranger','healer','grove','moon','grave','ash'].includes(E.jobOf(h).id)?['grove','moon','grave','ash'].includes(E.jobOf(h).id)?'Reach rank 2 in the preceding specialization node. Capstone unlocks at job rank 42.':'Specializations require one rank in the preceding node. Capstones unlock at job rank 75.':'New effects trigger after each cast. Reach rank 2 in the preceding node to advance. Finishers unlock at job rank 42.')+' Gain 1 SP per job rank through 60, then every fourth rank. Ranks 12 and 32 award 3 and 5 SP instead.</p></section>';
}
function updateAbilityReadouts(h){
 const grave=$('heroDetail').querySelector('[data-grave-status]');if(grave){const b=E.gkBranch(h),active=state.phase==='fight',v=active?state.combat.party.find(u=>u.id===h.id)?.grave:null,cap=v?.capReady>state.round?' · Capstone '+(v.capReady-state.round)+'r':'';grave.textContent=b==='bloodreaver'?'Blood '+E.resourceValue(state,h)+'/100 · +'+(10+E.bloodBonus(h))+' per basic · Oath 30 / Rebirth 50'+cap:b==='soulreaper'?'Souls '+(v?.souls??2)+'/'+E.GK_RULES.soulsMax+' · Sweep '+E.GK_RULES.soulSweep+' / Final Harvest '+E.GK_RULES.harvestCost+cap:'Dread · '+(active?state.combat.enemies.filter(e=>e.hp>0&&e.dread?.source===h.id&&e.dread.until>=state.round).length:0)+' afflicted'+cap}

 const vg=$('heroDetail').querySelector('[data-vanguard-resolve]'),v=state.combat.party.find(a=>a.id===h.id)?.vanguard;
 if(vg&&E.pyrBranch(h)){const u=state.combat.party.find(a=>a.id===h.id),p=u?.pyromancer,b=E.pyrBranch(h),active=state.phase==='fight',t=state.round,es=active?state.combat.enemies.filter(e=>e.hp>0):[];vg.textContent=(b==='phoenix'?'Heat '+fmt(E.heatValue(state,h))+' / 100':b==='wildfire'?'Burn intensity '+(es.filter(e=>e.burn&&e.pyrBurn?.source===h.id).map(e=>e.pyrBurn.intensity).join(' / ')||'—'):'Molten Armor '+(es.find(e=>e.id===p?.seal&&e.molten?.[h.id]?.until>=t)?.molten[h.id].stacks||0)+' / 5')+(active&&p?.capReady>t?' · Capstone '+(p.capReady-t)+'r':'')}else if(vg&&E.moBranch(h)){const active=state.phase==='fight',u=state.combat.party.find(x=>x.id===h.id),m=active?u?.moonstalker:null,focus=m?.focus??0,t=state.round,branch=E.moBranch(h),art=E.MOONSTALKER[branch].art,cap=h.specializations.moon.ranks[2],quarry=active&&state.combat.enemies.find(e=>e.id===m?.quarry&&e.hp>0&&e.mark);
 vg.textContent='Lunar Focus '+focus+' / 100'+(active&&m?.capReady>t?' · Capstone '+(m.capReady-t)+'r':'')+(branch==='silverwarden'?(quarry?' · Quarry: '+quarry.name+(m.sharedUntil>=t?' · Shared Hunt '+(m.sharedUntil-t+1)+'r':''):' · No quarry'):'');
 const meter=$('heroDetail').querySelector('[data-mo-meter]'),hint=$('heroDetail').querySelector('[data-mo-hint]');if(meter)meter.value=focus;if(hint)hint.textContent=!E.abilityEnabled(h,art)?'Signature art disabled':!cap?'Capstone unlocks at job rank 42':m?.capReady>t?'Capstone cooling down':focus<50?'Need '+(50-focus)+' more Lunar Focus':branch==='moonfang'?'Apex Predator ready for durable marked foe':branch==='eclipse'?'Total Eclipse ready with an additional reachable foe':'Convergence ready on Lunar Brand';
 }else if(vg&&E.grBranch(h)){const u=state.combat.party.find(x=>x.id===h.id),v=state.phase==='fight'?u?.grovekeeper:null,f=v?.flourish??0,b=E.grBranch(h),bond=state.heroes.find(x=>x.id===v?.bond),meter=$('heroDetail').querySelector('[data-gr-meter]'),hint=$('heroDetail').querySelector('[data-gr-hint]');vg.textContent='Flourish '+f+' / 10'+(v?.capReady>state.round?' · Capstone '+(v.capReady-state.round)+'r':'')+(b==='lifebinder'?' · '+(bond?E.def(bond).name:'No bond'):'');if(meter)meter.value=f;if(hint)hint.textContent=b==='lifebinder'?'Orchid Sap reduces Lifebloom cost only on own Regrowth.':b==='wildbloom'?'Ancient Forest: two nearby allies below 85% HP.':'Wild Reprisal: ally targeted by nearby melee foe.'}else if(vg&&E.luBranch(h)){const u=state.combat.party.find(x=>x.id===h.id),l=u?.luminary,t=state.round;vg.textContent='Radiance '+(state.phase==='fight'?l?.radiance??25:25)+' / 100'+(l?.capReady>t?' · Capstone '+(l.capReady-t)+'r':'')+(l?.miracleReady>t?' · Miracle '+(l.miracleReady-t)+'r':'')}else if(vg&&E.wfBranch(h)){const u=state.combat.party.find(x=>x.id===h.id),w=u?.wayfarer,active=state.phase==='fight';vg.textContent='Focus '+(active?w?.focus??25:25)+' / 100'+(active&&w?.capReady>state.round?' · Capstone '+(w.capReady-state.round)+'r':'')+(E.wfBranch(h)==='pathfinder'?' · '+(state.combat.enemies.filter(e=>e.scout?.source===h.id&&e.scout.until>=state.round&&e.hp>0&&e.mark).map(e=>'Scout '+(e.scout.until-state.round+1)+'r').join(' / ')||'No Scout'):'')}else if(vg&&E.arcBranch(h)){const a=state.combat.party.find(u=>u.id===h.id),arc=a?.arcanist,t=state.round;vg.textContent='Resonance '+(state.phase==='fight'?arc?.resonance??20:20)+' / 100'+(arc?.capReady>t?' · Capstone '+(arc.capReady-t)+'r':'')+(E.arcBranch(h)==='spellweaver'?' · '+(E.arcThreads(a,t).map(id=>(id==='starfire'?'Solar':'Glacial')+' '+(arc.threads[id]-t+1)+'r').join(' / ')||'No threads')+(arc?.overflowUntil>=t&&arc.overflow?' · Overflow +'+arc.overflow+' MP':''):'')+(arc?.discountUntil>=t&&arc.discount?' · Frostbind −'+arc.discount+' MP':'')}else if(vg)vg.textContent='Resolve '+(state.phase==='fight'?v?.resolve||0:0)+' / 100'+(state.phase==='fight'&&v?.capReady>state.round?' · Capstone '+(v.capReady-state.round)+'r':'');
 const luMeter=$('heroDetail').querySelector('[data-lu-meter]'),luHint=$('heroDetail').querySelector('[data-lu-hint]');
 if(luMeter&&luHint){const b=E.luBranch(h),r=h.specializations.healer.ranks,u=state.combat.party.find(x=>x.id===h.id),active=state.phase==='fight',v=active?u?.luminary:null,rad=v?.radiance??25,cost=b==='seraph'?35-2*r[5]:b==='aegis'?30-2*r[4]:24-2*r[5],art=E.LUMINARY[b].art;luMeter.value=rad;luHint.textContent=!E.abilityEnabled(h,art)?'Signature art disabled':rad<cost?'Need '+(cost-rad)+' more Radiance':b==='seraph'?'Miracle: living ally at 35% HP or lower':b==='aegis'?'Barrier: useful Ward on threatened ally':'Judgment: living allies at least 85% HP';if(r[6])luHint.textContent+=' · '+(v?.capReady>state.round?'Capstone cooldown':rad<(b==='seraph'?45:b==='aegis'?60:40)?'Capstone resource not ready':'Capstone resource ready');}
 const arcMeter=$('heroDetail').querySelector('[data-arc-meter]'),arcHint=$('heroDetail').querySelector('[data-arc-hint]');
 if(arcMeter&&arcHint){const u=state.combat.party.find(x=>x.id===h.id),v=u?.arcanist,branch=E.arcBranch(h),active=state.phase==='fight',r=active?v?.resonance??20:20,rank=h.specializations?.mage?.ranks?.[6]||0;arcMeter.value=r;const rules=E.ARC_RULES,threshold=branch==='astralist'?rules.astralThreshold:branch==='chronomancer'?rules.temporalThreshold:rules.weaveThreshold,condition=branch==='astralist'?'clustered targets':branch==='chronomancer'?'a delay-eligible target':'a successful Rift Bolt';arcHint.textContent=r>=threshold?'Empowerment available with '+condition+'.':'Need '+(threshold-r)+' more Resonance for empowerment.';if(rank)arcHint.textContent+=' · '+(v?.capReady>state.round&&active?'Capstone cooldown':r<rules.capThreshold?'Capstone at '+rules.capThreshold+' Resonance':branch==='spellweaver'&&!E.arcThreads(u,state.round).length?'Capstone needs a thread':'Capstone resource ready');}
 for(const a of E.activeAbilities(h)){const status=$('heroDetail').querySelector('[data-ability-status="'+a.id+'"]'),used=$('heroDetail').querySelector('[data-ability-used="'+a.id+'"]'),meter=$('heroDetail').querySelector('[data-ability-meter="'+a.id+'"]');const costLabel=$('heroDetail').querySelector('[data-ability-cost="'+a.id+'"]');if(costLabel)costLabel.textContent=abilityResourceLabel(h,a);
 if(!status||!used||!meter)continue;const on=E.abilityEnabled(h,a.id),cd=E.abilityCooldown(state,h,a.id);
 status.textContent=!on?'Auto-use off':state.phase!=='fight'?(E.pyrBranch(h)==='phoenix'?'Heat resets next encounter':E.usesMana(h)?'Recovering MP':'Blood resets on encounter entry'):state.combat.party.find(u=>u.id===h.id)?.stun?'Stunned':E.resourceValue(state,h)<E.resourceCost(h,a.id,state.combat.party.find(u=>u.id===h.id),state.round)?'Needs '+E.resourceCost(h,a.id,state.combat.party.find(u=>u.id===h.id),state.round)+' '+E.resourceName(h):cd?cd+' round'+(cd===1?'':'s')+' remaining':'Ready';
 status.classList.toggle('ability-ready',on&&!cd&&h.hp>0&&E.resourceValue(state,h)>=E.resourceCost(h,a.id,state.combat.party.find(u=>u.id===h.id),state.round));status.classList.toggle('ability-off',!on);used.textContent=fmt(h.abilityUses?.[a.id]||0)+' uses';meter.style.width=(on?100*(1-Math.min(cd,E.abilityRoundCooldown(h,a.id))/E.abilityRoundCooldown(h,a.id)):0)+'%';
 }
}
function renderParty(){
 const h=state.heroes.find(x=>x.id===selectedHero);
 $('partyRoster').hidden=!!h;$('heroDetail').hidden=!h;$('partyCount').textContent=h?'CHARACTER PROFILE':'4 ADVENTURERS';
 if(!h){const markup=rosterMarkup();if(partySignature!==markup){replaceMarkup($('partyList'),markup);partySignature=markup}return}
 const d=E.def(h),st=E.stats(state,h),gearMarkup=heroPanel==='gear'?partyEquipmentSummary(h):heroPanel==='training'?renderTraining(h):renderAbilities(h);
 const body='<div class="character-top"><button class="secondary compact" data-party-back="true">‹ Party roster</button><div class="character-switch" aria-label="Select character">'+state.heroes.map(a=>'<button class="secondary compact '+(a.id===h.id?'active-filter':'')+'" data-hero="'+a.id+'" aria-pressed="'+(a.id===h.id)+'">'+esc(E.def(a).name)+'</button>').join('')+'</div></div><div class="panel character-header"><div class="character-info">'+portrait(h,64)+'<div><h2>'+esc(d.name)+'</h2><div class="character-job">'+d.job+' · Level '+h.level+'</div></div></div><div class="character-vitals"><div class="vital-line"><span>HP</span><strong id="profileHP"></strong></div><div id="profileHPMeter"></div><div class="vital-line mana-text"><span>'+E.resourceName(h)+'</span><strong id="profileMP"></strong></div><div id="profileMPMeter"></div><div class="vital-line"><span>XP</span><strong id="profileXP"></strong></div><div id="profileXPMeter"></div></div></div><div class="character-tabs"><button class="secondary '+(heroPanel==='gear'?'active-filter':'')+'" data-hero-panel="gear" aria-pressed="'+(heroPanel==='gear')+'">Equipment</button><button class="secondary '+(heroPanel==='abilities'?'active-filter':'')+'" data-hero-panel="abilities" aria-pressed="'+(heroPanel==='abilities')+'">Skill tree'+(h.points?' · '+h.points+' SP':'')+'</button><button class="secondary '+(heroPanel==='training'?'active-filter':'')+'" data-hero-panel="training" aria-pressed="'+(heroPanel==='training')+'">Training</button></div>'+gearMarkup;
 if(partySignature!==body){const scroll=partySignature?$('heroDetail').querySelector('.armory-list')?.scrollTop||0:0;const focus=document.activeElement,attrs=[...focus.attributes||[]].filter(a=>a.name.startsWith('data-')).map(a=>[a.name,a.value]),restore=$('heroDetail').contains(focus)&&attrs.length;$('heroDetail').innerHTML=body;partySignature=body;const constellation=$('heroDetail').querySelector('[data-constellation]');if(constellation)window.CrystalConstellation.update(constellation,E,state,h,mastery19(h));if(restore){Array.from($('heroDetail').querySelectorAll('button,select,input')).find(el=>attrs.every(([k,v])=>el.getAttribute(k)===v))?.focus({preventScroll:true})}const list=$('heroDetail').querySelector('.armory-list');if(list)list.scrollTop=scroll}
 $('profileHP').textContent=fmt(h.hp)+' / '+fmt(st.maxHP);$('profileHPMeter').innerHTML=meter(h.hp,st.maxHP);$('profileMP').textContent=fmt(E.resourceValue(state,h))+' / '+E.resourceMax(h);$('profileMPMeter').innerHTML=meter(E.resourceValue(state,h),E.resourceMax(h),E.pyrBranch(h)==='phoenix'?'heat':E.usesMana(h)?'mp':'blood');$('profileXP').textContent=fmt(h.xp)+' / '+fmt(E.xpNeed(h));$('profileXPMeter').innerHTML=meter(h.xp,E.xpNeed(h),'xp');if(heroPanel==='abilities'){const constellation=$('heroDetail').querySelector('[data-constellation]');if(constellation)window.CrystalConstellation.update(constellation,E,state,h,mastery19(h));updateAbilityReadouts(h);}
}
const FACILITIES={might:'Royal Forge',life:'Infirmary',wealth:'Treasury',wisdom:'Arcane Archive'};
function drawCastle(){
 if(!state||activeTab!=='camp')return;const cv=$('castleCanvas'),c=cv.getContext('2d'),tier=E.castleStage(state);
 c.imageSmoothingEnabled=false;c.fillStyle='#101d2c';c.fillRect(0,0,cv.width,cv.height);
 if(ART.castle?.complete&&ART.castle.naturalWidth){
  const im=ART.castle,w=im.naturalWidth/2,h=im.naturalHeight/3,x=tier.index%2*w,y=Math.floor(tier.index/2)*h;
  c.drawImage(im,x+1,y+1,w-2,h-2,0,0,cv.width,cv.height);
 }else{c.fillStyle='#c9decb';c.font='20px Georgia';c.textAlign='center';c.fillText(tier.name,cv.width/2,cv.height/2);}
}
function renderCamp(){if(!renderRealm())return;
 updateMarkup('trainingHallList',state.heroes.map(h=>'<button class="training-hall-row" data-train-hero="'+h.id+'">'+portrait(h,48)+'<div><strong>'+esc(E.def(h).name)+'</strong><small>'+E.def(h).job+' · '+E.TRAININGS.reduce((n,t)=>n+E.trainingRank(h,t.id),0)+' ranks trained</small></div><span>Train ›</span></button>').join(''));

 const tier=E.castleStage(state),converted=state.ascension?.status==='converted',pending=state.ascension?.status==='pending';
 $('castleTier').textContent='CASTLE TIER '+(tier.index+1);$('castleName').textContent=tier.name;
 $('castleRanks').textContent=converted?tier.revelationCount+' Revelations':tier.ranks+' upgrades';
 $('castleNext').textContent=converted?(tier.nextDiscovery===null?'Citadel fully built':'Next: '+tier.nextDiscovery+' Revelations'):(tier.next?'Next: '+tier.next.name:'Citadel fully built');
 $('castleTotal').textContent=converted?'Legacy stage preserved · '+tier.ranks+' archived ranks':tier.next?(tier.next.min-tier.ranks)+' upgrades to next tier':'Complete';
 $('castleMeter').style.width=converted?(tier.nextDiscovery===null?'100%':pct(tier.revelationCount,tier.nextDiscovery)):(tier.next?pct(tier.ranks-tier.min,tier.next.min-tier.min):'100%');drawCastle();
 const markup=converted?'<article class="panel card"><h3>Legacy investment archived</h3><p>'+fmt(state.ascension.archive.referenceCredit)+' crystals credited once at the v0.50 reference cost. Former facilities are preserved as history, not active bonuses. Revelations and personal Gifts are separate from the archived investment.</p>'+E.BLESSINGS.map(b=>'<div class="stat-row"><span>'+esc(b.name)+'</span><strong>Archived rank '+state.ascension.archive.ranks[b.id]+'</strong></div>').join('')+'</article>':
 pending?'<article class="panel card"><h3>Legacy encounter in progress</h3><p>Existing castle bonuses remain for this battle only. Conversion will occur at its first safe boundary; upgrades are disabled.</p></article>':
 E.BLESSINGS.map(b=>{let r=state.bless[b.id],cost=E.blessingCost(state,b.id);return '<article class="panel card facility-card"><div class="card-heading"><div class="item-icon facility-icon '+b.id+'">'+b.icon+'</div><div><h3>'+FACILITIES[b.id]+'</h3><span class="tag">'+b.name+' · RANK '+r+'</span></div></div><div class="desc">'+b.desc+'</div>'+meter(r,b.max)+'<button class="primary" data-bless="'+b.id+'" '+(r>=b.max||state.crystals<cost?'disabled':'')+'>'+(r>=b.max?'Max rank':'Upgrade · '+cost+' crystals')+'</button></article>'}).join('');
 if($('campList').dataset.markup!==markup){$('campList').innerHTML=markup;$('campList').dataset.markup=markup}
 $('stats').innerHTML=[['Monsters defeated',state.totalKills],['Dungeons cleared',state.totalClears],['Expeditions departed',state.trips],['Gold earned',state.totalGold],['Gold invested in training',state.trainingGold||0],['World-shards restored',E.worldsRestored(state)],['Worlds discovered',E.frontierWorld(state)+1],['Biomes liberated',Object.keys(state.liberated||{}).length],['Safe retreats',state.retreats],['Items recovered',state.lootCount],['Items sold automatically',state.autoSellCount],['Gold from automatic sales',state.autoSellGold],['Experience earned per hero',state.totalXP],['Simulated adventure time',Math.floor(state.seconds/60)+'m '+state.seconds%60+'s']].map(([a,b])=>'<div class="stat-row"><span>'+a+'</span><strong>'+ (typeof b==='number'?fmt(b):b)+'</strong></div>').join('')}
function completionBar(label,current,total){const percent=Math.floor(ratio(current,total));return '<div class="codex-completion-row"><div><strong>'+esc(label)+'</strong><span>'+percent+'%</span></div><div role="progressbar" aria-label="'+esc(label)+'" aria-valuenow="'+percent+'" aria-valuemin="0" aria-valuemax="100">'+meter(current,total)+'</div></div>'}
$('setHunter').onchange=()=>{state.setHunter=$('setHunter').value;refresh('Boss loot preference updated.')};
function renderCodex(){
 const set=E.SETS[codexBiome];
 updateMarkup('setHunter','<option value="">Rotate party</option>'+state.heroes.map(h=>'<option value="'+h.id+'">'+esc(E.def(h).name)+'</option>').join(''));
 $('setHunter').value=state.setHunter||'';
 updateMarkup('setGuide','<div class="eyebrow">BIOME EQUIPMENT</div><h3>◆ '+set.name+'</h3>'+setLines(set.id)+'<p>Every drop here belongs to this set. Bosses award an extra piece. Anyone can wear it. Bonuses apply per wearer.</p>');
 const all=E.fieldGuide.flat(),entries=E.fieldGuide[codexBiome],known=x=>state.kills[x.name]||0
 const found=all.filter(known).length,mastered=all.reduce((v,x)=>v+E.huntTrack(x).filter(([n])=>known(x)>=n).length,0)
 const next=E.discoverySteps.find(([n])=>found<n),showDiscovery=$('codexOverall').querySelector('details')?.open
 $('codexCount').textContent='All worlds'
 updateMarkup('codexOverall',completionBar('Creatures discovered',found,all.length)+completionBar('Hunting milestones',mastered,all.length*6)+
  '<div class="guide33">'+(next?'Discover '+(next[0]-found)+' more for '+next[1]+' crystals':'All discovery rewards earned')+' · +'+(state.guideGold||0)+'% gold from completed biomes</div>'+
  '<details class="guide33"><summary>Discovery rewards</summary>'+E.discoverySteps.map(([n,v])=>'<div class="step33"><span>'+(found>=n?'✓ ':'')+n+' species</span><b>'+v+' crystals</b></div>').join('')+'</details>')
 if(showDiscovery)$('codexOverall').querySelector('details').open=true
 updateMarkup('codexBiome',mapBiomeOptions(E.worldIndex(state.zone)));$('codexBiome').value=String(codexBiome)
 const seen=entries.filter(known).length
 const card=x=>{
  const k=known(x),track=E.huntTrack(x),next=track.find(([n])=>k<n)
  const image=k?[x.biome,+x.boss,x.kind].join(':'):'unknown'
  const origin=E.biomeZones(x.biome,E.worldIndex(state.zone)).map(E.dungeonAt).find(d=>!x.boss||d.boss===x.name)
  const reward=n=>n+' crystal'+(n===1?'':'s')
  return '<article class="panel hunt33 '+(x.boss?'lord33':'')+'"><div><canvas width="92" height="92" data-monster="'+image+'"></canvas><div><h3>'+esc(k?x.name:'Undiscovered')+'</h3><small>'+(k?fmt(k)+' defeated':x.boss?'Boss':'Creature')+'</small></div></div>'+
  (x.boss?'<p>'+esc(k?E.bossPatterns[E.pattern(x)].hint:'Found in '+origin.name)+'</p>':'')+
  meter(k,next?.[0]||track.at(-1)[0])+'<small>'+(!k?'First victory · '+reward(E.discoveryValue(x)):next?fmt(next[0]-k)+' more · '+reward(next[1]):'All rewards earned')+'</small>'+
  '<details><summary>Hunt rewards</summary>'+(x.boss&&k?'<p>Hunt in '+esc(origin.name)+'</p>':'')+[[1,E.discoveryValue(x)],...track].map(([n,v])=>'<div class="step33"><span>'+(k>=n?'✓ ':'')+fmt(n)+(n===1?' defeat':' defeats')+'</span><b>'+reward(v)+'</b></div>').join('')+'</details></article>'
 }
 const markup='<div class="local33">'+completionBar('Biome discoveries',seen,entries.length)+'<small>'+(seen===entries.length?'Earned':'Discover every species here for')+' 10 crystals and +1% gold permanently</small></div>'+
  '<h3>Bosses</h3><div class="species33">'+entries.filter(x=>x.boss).map(card).join('')+'</div><h3>Creatures</h3><div class="species33">'+entries.filter(x=>!x.boss).map(card).join('')+'</div>'
 const el=$('codexList')
 if(el.dataset.markup!==markup){
  const expanded=[...el.querySelectorAll('details')].map(x=>x.open)
  updateMarkup('codexList',markup)
  if(el.dataset.region===String(codexBiome))el.querySelectorAll('details').forEach((d,i)=>d.open=expanded[i])
  el.dataset.region=codexBiome
 }


}
let chronicleFilter='all';
function chronicleTime(n){return Math.floor(n/3600)+'h '+Math.floor(n%3600/60)+'m'}
function renderChronicle(){
 const c=E.chronicleSummary(state),m=c.metrics,rows=(entries)=>entries.map(([title,n])=>'<div class="stat-row"><span>'+esc(title)+'</span><strong>'+esc(typeof n==='number'?fmt(n):n)+'</strong></div>').join('');
 const earned=c.deeds.filter(d=>d.earned);
 updateMarkup('chronicleSummary','<div class="panel chronicle-overview"><h3>'+esc(c.title||'Company of the Dawn')+'</h3>'+rows([['Deeds earned',earned.length+' of '+c.deeds.length],['Adventure time',chronicleTime(c.seconds)],['Monsters defeated',m.kills],['Unique dungeon conquests',m.conquests],['Biomes liberated',m.biomes],['Worlds restored',m.worlds],['Job masteries',m.masteries],['Items recovered',c.loot],['Gold earned',c.gold],['Gold invested in training',c.trainingGold],['Castle upgrades',m.castleRanks],['Highest guild rank',m.maxGuildRank],['Perfect forge batches',m.perfectBatches]])+'</div>');
 updateMarkup('chronicleTitle','<option value="">No title</option>'+earned.filter(d=>d.rewardType==='title').map(d=>'<option value="'+d.id+'">'+esc(d.reward)+'</option>').join(''));
 $('chronicleTitle').value=state.chronicle?.title||'';
 const deeds=c.deeds.filter(d=>chronicleFilter==='all'||(chronicleFilter==='earned')===d.earned);
 updateMarkup('chronicleDeeds',deeds.map(d=>'<article class="panel chronicle-deed'+(d.earned?' earned':'')+'"><div class="panel-title"><h4>'+esc(d.name)+'</h4><span class="tag">'+esc(d.tier)+'</span></div><small>'+esc(d.rewardType==='archive'?'Archive: '+d.reward:d.rewardType==='title'?'Title: '+d.reward:'◆ '+d.reward)+'</small>'+meter(d.progress,d.need)+'<div class="minor">'+(d.earned?'Earned · '+(d.at===null?'Prior adventure; date unknown':chronicleTime(d.at)+' credited play (recognized)') :fmt(d.progress)+' / '+fmt(d.need)+' '+esc(({kills:'kills',conquests:'conquests',biomes:'biomes',worlds:'worlds',species:'species',masteries:'job masteries',maxHeroMasteries:'jobs mastered by one hero',relics:'T0 items',trainingGold:'gold invested',castleRanks:'castle upgrades',maxGuildRank:'guild rank',perfectBatches:'perfect batches'})[d.metric]))+'</div></article>').join('')||'<p class="subtle">No deeds match this filter.</p>');
 const featureBody={
 expedition_archive:()=>rows([['Successful battles',c.records.victories],['Combat time',chronicleTime(c.records.combatSeconds)],['First frontier victories',c.records.frontier],['Repeat progression clears',c.records.repeat],['Harvest clears',c.records.harvest],['Cleared-dungeon recovery',c.records.recovery],['Uncleared practice',c.records.practice]])+(c.legacy?'<p class="minor">These counters begin at '+esc(chronicleTime(c.trackedSince))+' credited play. Earlier route and battle detail was not tracked.</p>':''),
 world_archive:()=>rows([['Worlds restored',m.worlds],['Biomes liberated across worlds',m.biomes],['Unique conquests',m.conquests],['Highest discovered world',E.frontierWorld(state)+1]]),
 mastery_hall:()=>c.heroes.map(h=>'<div class="stat-row"><span>'+esc(h.name)+'</span><strong>'+esc(h.masteries.join(', ')||'No mastered jobs')+'</strong></div>').join(''),
 relic_archive:()=>rows([['T0 items found (known minimum)',m.relics],['All items recovered',c.loot],['Items currently protected',E.inventory(state).filter(g=>g.kept||E.t0Count(g)).length]])
 };
 updateMarkup('chronicleArchives',c.features.map(f=>'<article class="panel chronicle-archive"><h4>'+esc(f.name)+'</h4>'+(f.unlocked?featureBody[f.id]():'<p class="subtle">Unlock with '+esc(c.deeds.find(d=>d.feature===f.id).name)+'.</p>')+'</article>').join(''));
}
$('chronicleTitle').onchange=()=>{if(E.selectChronicleTitle(state,$('chronicleTitle').value||null))refresh('Company title updated.')};
function render(){if(!state)return;window.CrystalAudio?.scene(activeTab==='adventure'?'march':'sanctuary');header();
 if(state.lastT0&&state.lastT0.id!==state.seenT0){
  const g=state.lastT0;state.seenT0=g.id;notify('✦ '+g.name+' · '+g.count+' × T0 · Protected')
 }
 if(state.lastCrystal&&state.lastCrystal!==state.seenCrystal){const j=E.JOBS.find(x=>x.id===state.lastCrystal);if(j)notify('◆ '+j.name+' crystal · '+petNames32[j.biome+3]+' joined');state.seenCrystal=state.lastCrystal}({adventure:renderAdventure,dungeons:renderDungeons,party:renderParty,customize:renderCustomize,camp:renderCamp,codex:renderCodex,armory:renderArmory,chronicle:renderChronicle}[activeTab])();paintIcons()}
let customizeId=null,previewId=null;
const guardianNotes=['Root renewal · Living attendants allow the guardian to heal every 6 rounds.','Moonveil · Attendants absorb 52% of incoming boss damage.','Grave toll · Mana users lose 5 MP every 8 rounds.'];
function battleNotes(){
 const c=state.combat,r=state.stall&&state.lastDefeat||state.lastBattle;
 const effects=a=>[['chill','Chill'],['mark','Mark'],['taunt','Taunt'],['root','Root'],['burn','Burn'],['poison','Poison'],['decay','Decay'],['blind','Blind'],['silence','Silence'],['expose','Exposed']].filter(([id])=>a[id]>0).map(([id,label])=>label+' '+a[id]).join(' · ');
 const roles=[...new Set(c.enemies.filter(e=>e.hp>0&&e.role).map(e=>e.role))];
 const note=state.phase==='fight'?guardianNotes[c.guardian]:'';
 $('guardianNote').textContent=note||'';$('guardianNote').hidden=!note;
 if(state.phase==='fight')document.querySelectorAll('#combatActions .enemy-unit').forEach((el,i)=>{
  const x=c.enemies[i];if(x.hp>0){const line=document.createElement('small');line.className='effect18';line.textContent=[x.role,x.bossPhase===2?'Final phase':null,E.bossIntent(x),effects(x)].filter(Boolean).join(' · ');el.append(line)}
 });
 $('report18').hidden=!r&&!roles.length;
 $('reportLabel').textContent=state.stall&&state.lastDefeat?'Retreat report':r?'Battle report':'Enemy tactics';
 $('reportBody').innerHTML=(r?'<strong>'+esc(E.dungeonAt(r.zone).name)+' · '+(r.lost?'Retreated':'Victory')+' · '+r.round+' rounds</strong><p>'+fmt(r.taken)+' damage taken · '+fmt(r.healed)+' healing · '+fmt(r.stuns)+' stuns</p><p>'+fmt(r.drained)+' MP lost · '+fmt(r.mended)+' enemy healing · '+fmt(r.blocked)+' damage blocked</p>'+(r.lost?'<p>'+fmt(r.left)+'% enemy HP remained. '+esc(r.hint)+'</p>':''):'')+(state.phase==='fight'?roles.map(x=>'<div><b>'+esc(x)+'</b> · '+E.ROLE_INFO[E.ROLES.indexOf(x)]+'</div>').join(''):'');
 if(state.stall&&state.lastDefeat)$('stallDesc').textContent=E.dungeonAt(state.stall.zone).name+' · '+state.lastDefeat.hint+' '+(state.stall.retrying?'Retrying now.':('Recovery clears '+(state.stall.recoveryClears||0)+' · automatic retries '+(state.stall.autoRetries||0)+'/'+E.EXPEDITION_RULES.maxAutoRetries+'. '+((state.stall.autoRetries||0)>=E.EXPEDITION_RULES.maxAutoRetries?'Retry limit reached; resume manually when ready.':'Readiness must improve before an automatic retry.')));
}
function choice18(values,current,id){return '<select id="'+id+'">'+values.map(v=>'<option '+(current===v?'selected':'')+'>'+v+'</option>').join('')+'</select>'}
const petNames32=['Amber Fox','Ribbon Cat','Sky Drake','Briar Fawn','Lunar Owl','Lantern Wisp','Cinder Newt','Starwing','Dusk Bat','Jade Hopper','Dune Fox','Snowcap','Reef Crab','Morel','Gem Shell','Ink Raven']
const petAtlas32=new Image()
petAtlas32.src='art/pets.webp'
const petOpen32=i=>Number.isInteger(i)&&i>=0&&i<petNames32.length&&(i<3||E.jobOpen(state,E.JOBS.find(j=>j.biome===i-3)))
function paintPet32(c,h,x,y,size,opacity=1){
 const i=h.pet
 if(!petOpen32(i)||!petAtlas32.naturalWidth)return
 const t=Date.now()/420+i
 c.save();c.globalAlpha*=opacity
 c.drawImage(petAtlas32,i%4*256,Math.floor(i/4)*256,256,256,Math.round(x-size/2),Math.round(y-size+Math.sin(t)*size*.043),size,size)
 c.restore()
}
function menu32(id,title,selection,content){
 return '<details class="menu32" id="'+id+'"><summary>'+title+'<span>'+esc(selection)+'</span></summary>'+content+'</details>'
}
function collection32(h,current,buttons){
 const pet=petOpen32(h.pet)?h.pet:-1
 const list=petNames32.map((name,i)=>{
  const open=petOpen32(i)
  return '<button class="pet32" data-pet="'+i+'" aria-pressed="'+(pet===i)+'" '+(open?'':'disabled')+'><i style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></i><span>'+name+(open?pet===i?'<small>Equipped</small>':'':'<small>'+E.BIOMES[i-3]+'</small>')+'</span></button>'
 }).join('')
 return '<div class="panel collection18">'+
  menu32('crystals32','Job crystals',current.name,'<div class="jobs18">'+buttons+'</div><p class="subtle">Each hero keeps a separate skill tree and SP for every job.</p>')+
  menu32('pets32','Pets',petNames32[pet]||'None','<p class="subtle">Cosmetic companions follow you across jobs. Liberate a biome to meet its pet.</p><div class="petList32">'+list+'</div><button class="secondary compact" data-pet="-1" '+(pet<0?'disabled':'')+'>Remove pet</button>')+
  legacyMenu(h)+'</div>'
}
function renderCustomize(){
 const expanded=[...$('customBody').querySelectorAll('details')].map(el=>el.open)

 const h=state.heroes.find(x=>x.id===customizeId),last=E.JOBS.find(x=>x.id===state.lastCrystal);
 if(!h){
 updateMarkup('customBody','<h2>Customize</h2>'+(last?'<p class="crystalNews">◆ '+last.name+' crystal found in '+E.BIOMES[last.biome]+'</p>':'')+
 '<div class="crew18">'+state.heroes.map(x=>'<button class="panel crewRow" data-custom="'+x.id+'">'+portrait(x,56)+'<strong>'+esc(E.def(x).name)+'</strong><span>'+E.jobOf(x).name+(E.jobRank(x)===99?' ✦':'')+' · Lv. '+x.level+'</span><b>›</b></button>').join('')+'</div><div class="panel tactics18"><label>Formation '+choice18(E.FORMATIONS,state.formation,'formation18')+'</label><p>'+({Balanced:'Front line ahead, healers behind.',Spread:'Wide spacing limits splash damage.',Phalanx:'Close ranks for group healing and wards.'}[state.formation])+' Applies next encounter.</p></div>');return}
 const current=E.jobOf(h),j=E.JOBS.find(x=>x.id===previewId)||current,open=E.jobOpen(state,j);
 const buttons=E.JOBS.slice().sort((a,b)=>Number(E.jobOpen(state,b))-Number(E.jobOpen(state,a))).map(x=>'<button data-job="'+x.id+'" style="--gem:'+x.color+'" class="job18 '+(x===j?'chosen ':'')+(E.jobOpen(state,x)?'':'sealed')+'" aria-pressed="'+(x===j)+'"><i></i><span>'+x.name+'</span><small>'+(rankFor(h,x)===99?(x===current?'Equipped · ':'')+'✦ Mastered':x===current?'Equipped · R'+E.jobRank(h):E.jobOpen(state,x)?'Rank '+rankFor(h,x):'Locked')+'</small></button>').join('');
 const arts=E.activeAbilities({jobId:j.id,classId:j.base});
 updateMarkup('customBody','<div class="customTop"><button class="secondary compact" data-custom="back">‹ Company</button><h2>'+esc(E.def(h).name)+'</h2><span>Lv. '+h.level+'</span></div><div class="work18"><div class="panel stage18" style="--gem:'+j.color+'"><div class="scene18"><canvas width="384" height="216" id="jobScene"></canvas><span>'+esc(j.biome<0?'Founding job':E.BIOMES[j.biome])+'</span></div><h2>'+j.name+'</h2><p>'+j.trait+'</p><button class="primary" id="equipJob" '+(!open||current===j?'disabled':'')+'>'+(!open?'Liberate '+E.BIOMES[j.biome]:current===j?'Equipped':'Equip '+j.name)+'</button>'+(current===j?'<button class="secondary" id="study19">Skill tree · Rank '+E.jobRank(h)+' · '+h.points+' SP</button>':'')+'</div><div class="panel stage18 extra32" style="--gem:'+j.color+'">'+regaliaMenu(h,j,arts)+'<details><summary>Art descriptions</summary><div class="job-arts21">'+arts.map(a=>'<article><div class="job-art-icon">'+a.icon+'</div><div><strong>'+esc(a.name)+'</strong><small>'+esc(a.type)+' · '+a.mp+' MP</small><p>'+esc(a.description)+'</p></div></article>').join('')+'</div></details><label>Target priority '+choice18(E.TARGETS,h.target||'Instinct','target18')+'</label><div class="subtle">Support targets shamans, guardians and hexers. Retinue targets the boss’s allies.</div></div>'+collection32(h,current,buttons)+'</div>');
 $('customBody').querySelectorAll('details').forEach((el,i)=>el.open=!!expanded[i])
 paintJob();
}
function paintJob(){
 const cv=$('jobScene');if(!cv||!state)return;
 const h=state.heroes.find(x=>x.id===customizeId);if(!h)return;
 const j=E.JOBS.find(x=>x.id===previewId)||E.jobOf(h),b=j.biome<0?[3,4,0,1][E.JOBS.indexOf(j)]:j.biome;
 const c=cv.getContext('2d');c.imageSmoothingEnabled=false;backdrop(c,b);
 rect(c,0,0,384,216,'#04133060');
 const g=c.createRadialGradient(192,114,8,192,114,114);g.addColorStop(0,alphaColor(j.color,.16));g.addColorStop(1,alphaColor(j.color,0));c.fillStyle=g;c.fillRect(0,0,384,216);
 c.beginPath();c.ellipse(192,187,77,13,0,0,2*Math.PI);c.fillStyle='#071437ad';c.fill();c.strokeStyle=j.color;c.lineWidth=2;c.stroke();
 paintFitting(c,h,j,b);
 paintPet32(c,h,castingDemo&&Date.now()-castingDemo.time<1650?42:105,186,58);

}
$('customBody').addEventListener('click',ev=>{
 const btn=ev.target.closest('button');if(!btn||btn.disabled)return;
 if(btn.dataset.pet!==undefined){
  const h=state.heroes.find(x=>x.id===customizeId),i=Number(btn.dataset.pet)
  if(!h||i!==-1&&!petOpen32(i))return
  if(i===-1)delete h.pet;else h.pet=i
  save();renderCustomize()
  if(innerWidth<760)$('jobScene').scrollIntoView({block:'center'})
  return
 }
 if(fittingClick(btn))return;
 if(btn.dataset.custom){customizeId=btn.dataset.custom==='back'?null:btn.dataset.custom;previewId=null;window.scrollTo(0,0)}
 else if(btn.dataset.job){previewId=btn.dataset.job;if(innerWidth<760)window.scrollTo(0,0)}
 else if(btn.id==='study19'){showTab('party');selectedHero=customizeId;heroPanel='abilities';partySignature='';render();window.scrollTo(0,0);return}
 else if(btn.id==='equipJob'){if(E.changeJob(state,customizeId,previewId)){save();notify(E.knownArts(state.heroes.find(x=>x.id===customizeId))?'Job equipped.':'Open Skill tree to learn your first art.');partySignature=''}else notify('Job change unavailable during combat or a queued reset.');}
 else return;render()
});
$('customBody').addEventListener('change',ev=>{
 if(ev.target.id==='formation18')state.formation=ev.target.value;
 if(ev.target.id==='target18')state.heroes.find(h=>h.id===customizeId).target=ev.target.value;
 save();render()
});

function refresh(message){if(message)notify(message);save();render()}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(d.titleChoice){if(slotBusy)return;if(d.titleChoice==='closed')leaveGame('closed');else renderTitle(d.titleChoice);return}
 if(d.saveSlot){chooseSave(+d.saveSlot);return}
 if(!state)return;
 if(d.expeditionRest){if(!backendElapsed(Date.now(),false))return;const requested=state.restRequested!==true;E.setExpeditionRest(state,requested);refresh(requested?(E.expeditionResting(state)?'Expedition resting.':'Rest queued after this battle.'):'Expedition resumed.');return}
 if(d.chronicleFilter){chronicleFilter=d.chronicleFilter;document.querySelectorAll('[data-chronicle-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.chronicleFilter===chronicleFilter)));renderChronicle();return}if(d.tab){showTab(d.tab);return}
 if(d.openArmory){openArmory(d.openArmory,d.armorySlot||'');return}
 if(d.trainHero){showTab('party');selectedHero=d.trainHero;heroPanel='training';partySignature='';render();return}
 if(d.train){const [id,kind]=d.train.split(':');if(E.train(state,id,kind))refresh('Training rank increased.');return}
 if(d.sellRarity){const on=!E.autoSellRarity(state,d.sellRarity);if(E.setAutoSellRarity(state,d.sellRarity,on))refresh(on?'Selected rarity will auto-sell only obsolete items.':'Selected rarity is retained.');return}
 if(d.keep){const g=E.inventory(state).find(g=>g.id===Number(d.keep));if(g){const kept=!g.kept;if(E.setGearKept(state,g.id,kept))refresh(kept?'Item protected from auto-sale.':'Item unprotected.')}return}
 if(d.hero){if(state.heroes.some(h=>h.id===d.hero)){if(!selectedHero)heroPanel='gear';selectedHero=d.hero;partySignature='';render()}return}
 if(d.partyBack){selectedHero=null;partySignature='';render();window.scrollTo({top:0,behavior:'instant'});return}
 if(d.heroPanel){heroPanel=d.heroPanel;partySignature='';render();return}
 if(d.buyAbility){const h=state.heroes.find(x=>x.id===selectedHero);if(h&&E.buyAbility(state,h.id,d.buyAbility))refresh('◆ '+E.activeAbilities(h).find(x=>x.id===d.buyAbility).name+(h.abilityRanks[d.buyAbility]===1?' learned · Auto-use enabled':' · Quickcast learned'));return}
 if(d.abilityAuto){const h=state.heroes.find(x=>x.id===selectedHero),a=h&&E.activeAbilities(h).find(a=>a.id===d.abilityAuto);if(a&&E.setAbilityAuto(state,h.id,a.id,!E.abilityEnabled(h,a.id)))refresh(a.name+' auto-use '+(E.abilityEnabled(h,a.id)?'enabled.':'disabled.'));return}
 if(d.page30){gearPage=Math.max(0,gearPage+Number(d.page30));partySignature='';render();return}
 if(d.swap){
  const other=state.heroes.find(x=>x.id===d.swap),h=state.heroes.find(x=>x.id===selectedHero)
  if(!h||!other)return
  const prev=h.gear[gearFilter]
  if(confirm(E.def(other).name+' will receive '+(prev?prev.name:'an empty slot')+'. Transfer this item to '+E.def(h).name+'?')&&E.exchange(state,h.id,other.id,gearFilter,+d.pick))refresh('Equipment transferred.')
  return
 }
 if(d.slot){gearPage=0;gearFilter=d.slot;partySignature='';render();return}
 if(d.heroEquip){if(E.equip(state,+d.heroEquip,selectedHero))refresh('Equipment updated.');else notify('Free space for the outgoing item first.');return}
 if(d.unequip){if(E.unequip(state,selectedHero,d.unequip))refresh('Item stored and protected from automatic sale.');else notify('Make room in storage before unequipping.');return}
 if(d.personalAuto){const h=state.heroes.find(x=>x.id===d.personalAuto);if(h&&E.setHeroAutoEquip(state,h.id,!E.autoEquipEnabled(state,h)))refresh('Auto-equip updated for '+esc(E.def(h).name)+'.');return}
 if(d.defaultAuto){if(E.setHeroAutoEquip(state,d.defaultAuto,null))refresh('Using the party auto-equip default.');return}
 if(d.mapPin!==undefined){const chosen=Number(d.mapPin);if(E.biomeZones(mapRegion,mapWorld).includes(chosen)){const fromList=b.classList.contains('destination-list-item');mapSelected=chosen;render();document.querySelector((fromList?'#dungeonList':'#mapPins')+' [data-map-pin="'+chosen+'"]')?.focus({preventScroll:true});if(fromList)$('destinationDetail').scrollIntoView({block:'nearest',behavior:'smooth'});}return}
 if(d.region!==undefined){setMapRegion(+d.region);return}
 if(d.vanguardBranch){if(E.investSpecialization(state,selectedHero,d.vanguardBranch,+d.vanguardNode))refresh('Specialization talent unlocked.');else notify('Talent is not currently available.');return}
 if(d.vanguardReset||d.vanguardSwap){const swap=d.vanguardSwap?d.vanguardSwap.split(':'):null,exchange=swap?{from:swap[0],to:swap[1]}:null;if(confirm('Refund all specialization SP'+(swap?' and exchange the selected art, refunding its passive SP':'')+'? Shared upgrades otherwise remain.')){if(E.resetSpecialization(state,selectedHero,exchange))refresh(state.phase==='fight'?'Reset queued until combat ends.':'Specialization reset.');else notify('Reset is not available.')}return}
 if(d.instinct){if(E.raiseInstinct(state,d.instinct))refresh('Instinct strengthened.');return}
 if(d.invest){if(E.investPath(state,selectedHero,d.invest,+d.node))refresh('Art enhanced.');return}
 if(d.skill){let [id,k]=d.skill.split(':');if(E.buySkill(state,id,+k))refresh('Passive rank increased.');return}

 if(d.sell){const g=E.inventory(state).find(x=>x.id===+d.sell)
  if(E.t0Count(g)&&!confirm('Permanently sell '+g.name+' with '+E.t0Count(g)+' drop-only T0 affixes?'))return
  if(E.sell(state,+d.sell,true))refresh('Equipment sold.');return}
 if(d.bless){if(activeSlot===null&&E.buyBless(state,d.bless))refresh('Castle facility upgraded.');return}
});
$('worldBack').onclick=()=>setMapWorld(mapWorld-1);$('worldNext').onclick=()=>setMapWorld(mapWorld+1);$('worldLive').onclick=()=>setMapWorld(E.travelPosition(state).world);$('worldJump').onchange=()=>{const n=Math.round(Number($('worldJump').value));if(Number.isFinite(n)&&n>=1)setMapWorld(n-1);else $('worldJump').value=mapWorld+1};$('mapBiome').onchange=()=>setMapRegion(Number($('mapBiome').value));$('biomeBack').onclick=()=>setMapRegion(biomeOrder(mapWorld)[biomeOrder(mapWorld).indexOf(mapRegion)-1]);$('biomeNext').onclick=()=>setMapRegion(biomeOrder(mapWorld)[biomeOrder(mapWorld).indexOf(mapRegion)+1]);$('worldOverviewBtn').onclick=()=>{overviewOpen=!overviewOpen;render();window.scrollTo({top:0,behavior:'instant'})};$('overviewLive').onclick=()=>showTab('adventure');$('codexBiome').onchange=()=>{codexBiome=Number($('codexBiome').value);render()};
function toggleFollow(){floorView=false;delete screenScroll.adventure;showTab('adventure')}
$('followWorld').onclick=toggleFollow;
$('floorView').onclick=()=>{floorView=!floorView;render()};
$('autoRouteBtn').onclick=()=>showTab('dungeons');$('expeditionOrder').onchange=()=>{if(E.setExpeditionOrder(state,$('expeditionOrder').value))refresh('Expedition order set for the next trip.');else render()};$('autoRouteMap').onclick=()=>{E.setAutoRoute(state,true);refresh('Automatic expeditions enabled.')};
$('farmBiomeBtn').onclick=()=>{if(E.selectBiome(state,mapRegion,mapWorld)){followParty=false;refresh('Biome farming selected for the next trip.')}};
$('resumeFrontier').onclick=()=>{if(E.resumeProgression(state))refresh('The company will resume frontier progression after this trip.')};$('trainFromStall').onclick=()=>showTab('camp');$('rallyBtn').onclick=()=>{if(E.rallyParty(state))refresh('Crystal Rally active until the battle ends.')};
$('autoEquipBtn').onclick=()=>{E.setPartyAutoEquip(state,!state.autoEquip);refresh('Automatic equipment '+(state.autoEquip?'enabled.':'disabled.'))};
$('autoSellBtn').onclick=()=>{const before=state.autoSellCount;E.setAutoSell(state,!E.autoSellEnabled(state));const sold=state.autoSellCount-before;refresh(E.autoSellEnabled(state)?'Auto-sell enabled.'+(sold?' Sold '+sold+' obsolete items.':''):'Auto-sell disabled.')};
$('settings').onclick=()=>{$('settingsDialog').showModal()};$('returnTitleBtn').onclick=()=>leaveGame('home');
$('closeSettings').onclick=()=>$('settingsDialog').close();
$('offlineClose').onclick=()=>$('offlineDialog').close();
function downloadSave(raw,name){if(raw===null)return false;const blob=new Blob([raw],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);return true}
function refreshRecovery(){
 const n=Number($('recoverySlot').value),items=S.backups(storage,n);
 $('recoveryBackup').innerHTML=items.map(x=>'<option value="'+esc(x.key)+'">'+esc(x.kind==='pre-ascension'?'Original input':'Replaced adventure')+' · '+esc(x.savedAt?new Date(x.savedAt).toLocaleString():'Unknown date')+' · '+esc(x.adventureId.slice(0,8))+'</option>').join('');
 $('backupExportBtn').disabled=$('backupRestoreBtn').disabled=!items.length;
 $('rawExportBtn').disabled=S.rawExport(storage,n)===null;
}
$('recoverySlot').onchange=refreshRecovery;
$('rawExportBtn').onclick=()=>{const n=Number($('recoverySlot').value);if(downloadSave(S.rawExport(storage,n),'crystal-chronicles-slot-'+n+'-raw.json'))notify('Original raw save exported.')};
$('backupExportBtn').onclick=()=>{const n=Number($('recoverySlot').value);if(downloadSave(S.backupExport(storage,n,$('recoveryBackup').value),'crystal-chronicles-slot-'+n+'-backup.json'))notify('Raw backup exported.')};
$('backupRestoreBtn').onclick=async()=>{
 if(slotBusy)return;const n=Number($('recoverySlot').value),key=$('recoveryBackup').value;
 if(!key||!confirm('Restore the selected exact backup into Save '+n+'? The current slot will be backed up and replaced.'))return;
 slotBusy=true;let opened;
 try{opened=await S.openSession(storage,n);if(!opened.ok){notify(failMessage(opened.reason));return}
  const restored=await S.restoreBackup(opened.session,key,{confirmed:true});notify(restored.ok?'Original bytes restored. Continue to activate the save, or use its v1 backup with v0.50.':failMessage(restored.reason));
  renderTitle(titleMode);
 }finally{if(opened?.ok)S.closeSession(opened.session);slotBusy=false}
};
$('exportBtn').onclick=()=>{if(activeSlot===null||slotBusy)return;if(!saveBlocked)save();if(downloadSave(JSON.stringify(state,null,2),'crystal-chronicles-slot-'+activeSlot+'.json'))notify('Save exported.')};
$('importBtn').onclick=()=>{if(!slotBusy&&!saveBlocked)$('importFile').click()};
$('importFile').onchange=async()=>{
 const f=$('importFile').files[0];if(!f||slotBusy||saveBlocked||activeSlot===null)return;
 if(!backendElapsed(Date.now(),false)||!save()){$('importFile').value='';return}
 const slot=activeSlot,session=saveSession,adventure=state,expected=Asc.token(state);slotBusy=true;
 try{
  const raw=await f.text();
  if(slot!==activeSlot||session!==saveSession||adventure!==state||!Asc.sameToken(Asc.token(state),expected)){notify('Save changed before import.');return}
  if(!confirm('Replace Save '+slot+' with this imported adventure? Both original inputs will be backed up.'))return;
  const imported=await S.importSave(session,adventure,raw,expected);
  if(!imported.ok){notify(failMessage(imported.reason));if(['save_commit_uncertain','stale_slot','storage_unavailable'].includes(imported.reason))blockSave(imported.reason);return}
  $('settingsDialog').close();launchGame(imported.state,slot,true,session);notify('Save imported.');
 }catch{notify('Invalid or incompatible save file.')}
 finally{slotBusy=false;$('importFile').value=''}
};
$('resetBtn').onclick=()=>{if(activeSlot===null||slotBusy)return;const slot=activeSlot;if(!save())return;leaveGame('new');pendingSlot=slot;showCreator(slot)};
// Only the small recovery controls remain active after a failed durable save;
// no background tick or native mutation can proceed while a slot is blocked.
const recoveryControls=new Set(['moreNav','moreSettings','moreClose','closeSettings','offlineClose','exportBtn','returnTitleBtn']);
for(const type of ['click','change','submit'])document.addEventListener(type,event=>{
 if(state&&(slotBusy||(saveBlocked&&!recoveryControls.has(event.target.closest('button')?.id||event.target.id)))){event.preventDefault();event.stopImmediatePropagation()}
},true);
// Future Sanctum uses this exact quote/command gateway; no new purchase UI in B.
window.CrystalAscensionCommands=Object.freeze({
 token:()=>state&&activeSlot!==null&&!saveBlocked?Asc.token(state):null,
 quote:request=>state&&activeSlot!==null&&!saveBlocked?Asc.quote(state,request):{ok:false,reason:'adventure_unavailable'},
 execute:request=>{
  if(!state||activeSlot===null||saveBlocked||slotBusy)return {ok:false,reason:'adventure_unavailable'};
  const result=S.transact(saveSession,state,request,lastTick,Date.now());
  lastTick=result.anchor;
  if(result.ok){state=result.state;lastSave=Date.now();notify('Ascension selection saved.');render()}
  else{notify(failMessage(result.reason));if(result.report?.blocked||['slot_write_failed','save_commit_uncertain','stale_slot','backup_missing_or_changed','backup_verification_failed','unsafe_crystal_credit','storage_unavailable'].includes(result.reason))blockSave(result.reason);render()}
  return {ok:result.ok,reason:result.reason,cost:result.cost,currency:result.currency};
 }
});
document.addEventListener('visibilitychange',()=>{if(!state||slotBusy||saveBlocked){hiddenAt=0;return}const now=Date.now();if(document.hidden){backendElapsed(now,false);save();hiddenAt=now}else{if(hiddenAt)backendElapsed(now);hiddenAt=0;render()}});
window.addEventListener('pagehide',()=>{if(state&&!document.hidden&&!slotBusy&&!saveBlocked){backendElapsed(Date.now(),false);save()}});
// One simulation second per real elapsed second; offline catch-up uses elapsed wall time.
setInterval(()=>{if(!state||document.hidden||slotBusy||saveBlocked)return;const now=Date.now(),elapsed=now-lastTick,quantum=1000;
 if(elapsed<0){lastTick=now;return}
 if(elapsed>20000){backendElapsed(now);animAt=0;render();return}
 const steps=Math.floor(elapsed/quantum);if(steps<1)return;
 const audioBefore=activeTab==='adventure'?{levels:state.heroes.map(h=>h.level),loot:state.lootCount}:null;
 const beforeResources=steps===1&&activeTab==='adventure'?state.heroes.map(h=>E.resourceValue(state,h)):null;
 const beforeCaps=beforeResources?CrystalCombatPresentation.capstoneState(state):[];
 const beforeCombat=state.combat;
 for(let i=0;i<steps;i++){
  lastResult=activeSlot===null?E.tick(state):S.step(saveSession,state,lastTick+quantum);
  if(lastResult?.blocked){blockSave(lastResult.reason);return}
  lastTick+=quantum;if(lastResult?.converted){lastSave=now;notify('Legacy investment archived · +'+fmt(lastResult.conversionCredit)+' crystals.')}
 }
 if(steps!==1||activeTab!=='adventure'||floorView)combatPresentation.clear();
 else if(Array.isArray(lastResult?.events))combatPresentation.capture(state,lastResult,now,state.heroes.map((h,i)=>({id:h.id,delta:E.resourceValue(state,h)-beforeResources[i],name:E.resourceName(h)})),beforeCombat===state.combat?CrystalCombatPresentation.capstoneChanges(beforeCaps,state):[]);
 if(audioBefore)window.CrystalAudio?.tick(audioBefore,state);
 if(lastResult?.events?.length||(state.phase==='fight'&&state.combat?.casts?.length))animAt=now;
 render();if(now-lastSave>=5000)save();
},60);
/* Original pixel-art rendering, no externally sourced game assets. */
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function poly(c,p,color){c.fillStyle=color;c.beginPath();c.moveTo(p[0][0],p[0][1]);p.slice(1).forEach(a=>c.lineTo(a[0],a[1]));c.closePath();c.fill()}
function legacyHeroSprite(c,id,x,y,size=1,dead=false){c.save();c.translate(Math.round(x),Math.round(y));c.scale(size,size);if(dead)c.globalAlpha=.4;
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
function drawGearIcon(cv){const c=cv.getContext('2d'),slot=cv.dataset.gearIcon,col={legendary:'#ffd784',epic:'#f39bea',rare:'#aabcfb',uncommon:'#92dbb6',common:'#d6e5e6',empty:'#7e97b5'}[cv.dataset.gearRarity]||'#c2d1e0',shade='#506c9a',dark='#0b1835';c.clearRect(0,0,24,24);c.imageSmoothingEnabled=false;
 if(slot==='weapon'){for(let i=0;i<11;i++){rect(c,6+i,16-i,3,3,dark);rect(c,7+i,16-i,2,2,col)}rect(c,5,15,7,2,'#c5a36e');rect(c,6,18,3,4,shade);rect(c,4,21,5,2,col)}
 else if(slot==='armor'){poly(c,[[4,5],[9,3],[12,6],[15,3],[20,5],[22,11],[17,13],[17,21],[7,21],[7,13],[2,11]],dark);poly(c,[[5,6],[9,4],[12,8],[15,4],[19,6],[20,10],[16,11],[16,19],[8,19],[8,11],[4,10]],col);rect(c,10,9,4,9,shade);rect(c,8,15,8,2,shade)}
 else if(slot==='head'){poly(c,[[4,10],[5,6],[9,3],[16,3],[20,7],[21,14],[17,20],[7,20],[3,15]],dark);poly(c,[[5,10],[6,6],[10,4],[15,4],[19,7],[20,14],[16,19],[8,19],[4,14]],col);rect(c,8,10,10,4,dark);rect(c,7,15,2,5,shade);rect(c,12,5,2,4,'#f1dba6')}
 else if(slot==='hands'){poly(c,[[4,11],[4,5],[7,4],[7,10],[8,3],[11,3],[11,10],[12,4],[15,4],[15,10],[17,7],[20,8],[20,15],[16,20],[8,20],[4,16]],dark);poly(c,[[5,11],[5,6],[6,6],[6,12],[9,5],[10,5],[10,12],[13,5],[14,5],[14,12],[17,9],[19,9],[18,15],[15,19],[9,19],[5,15]],col);rect(c,8,17,8,3,shade)}
 else if(slot==='feet'){poly(c,[[5,3],[14,3],[14,14],[20,15],[22,20],[21,22],[3,22],[3,16]],dark);poly(c,[[6,4],[13,4],[13,15],[19,16],[20,20],[4,20],[4,16]],col);rect(c,4,18,16,3,shade);rect(c,6,8,7,2,shade)}
 else if(slot==='accessory'){path(c,[[6,4],[4,7],[5,13],[12,19],[19,13],[20,7],[18,4]],col,1.5);poly(c,[[12,9],[16,14],[12,21],[8,14]],'#e8d7a1');poly(c,[[12,10],[15,14],[12,19],[9,14]],col);rect(c,11,12,2,3,'#f2f6ed')}
 else if(slot==='offhand'){poly(c,[[4,4],[20,4],[20,14],[17,19],[12,23],[7,19],[4,14]],dark);poly(c,[[5,5],[19,5],[19,14],[16,18],[12,21],[8,18],[5,14]],col);rect(c,11,7,2,10,shade);rect(c,8,10,8,2,shade)}
}
function paintIcons(){if(activeTab==='dungeons'&&overviewOpen)document.querySelectorAll('canvas[data-conquest-region]').forEach(cv=>{const c=cv.getContext('2d');c.imageSmoothingEnabled=false;worldBase(c,+cv.dataset.conquestRegion,true)});document.querySelectorAll('.screen.active canvas[data-gear-icon]').forEach(drawGearIcon);document.querySelectorAll('.screen.active canvas[data-doll]').forEach(cv=>{const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.imageSmoothingEnabled=false;const h=state.heroes.find(h=>h.id===cv.dataset.doll),d=E.def(h);c.fillStyle='#0a1c3e';c.fillRect(0,0,160,176);c.fillStyle='#182e58';c.fillRect(12,12,136,152);c.fillStyle='#274168';for(let y=24;y<151;y+=16){c.fillRect(12,y,136,1)}for(let x=16;x<153;x+=16)c.fillRect(x,12,1,152);c.fillStyle='#385880';c.fillRect(26,147,108,5);c.fillStyle='#0e1839';c.fillRect(39,152,82,6);heroSprite(c,E.jobOf(h).id,80,139,3.05,h.hp<=0,h);if(h.gear.armor){c.strokeStyle=d.color;c.lineWidth=2;c.strokeRect(18,18,124,140)}});document.querySelectorAll('.screen.active canvas[data-portrait]').forEach(cv=>{let c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.imageSmoothingEnabled=false;heroSprite(c,E.jobOf(state.heroes.find(h=>h.id===cv.dataset.portrait)).id,cv.width/2,cv.height-6,cv.width/54,false,state.heroes.find(h=>h.id===cv.dataset.portrait))});document.querySelectorAll('.screen.active canvas[data-terrain]').forEach(cv=>{let c=cv.getContext('2d');c.imageSmoothingEnabled=false;if(!paintWorldArt(c,+cv.dataset.terrain,cv.width,cv.height))terrain(c,+cv.dataset.terrain,cv.width,cv.height)});document.querySelectorAll('.screen.active canvas[data-monster]').forEach(cv=>{let c=cv.getContext('2d');if(cv.dataset.monster==='unknown'){c.clearRect(0,0,cv.width,cv.height);c.fillStyle='#202e46';c.fillRect(0,0,cv.width,cv.height);c.fillStyle='#a5b6cd';c.font='bold 25px system-ui';c.textAlign='center';c.fillText('?',cv.width/2,cv.height/2+8);return}let [t,b,kind=0]=cv.dataset.monster.split(':').map(Number);c.clearRect(0,0,cv.width,cv.height);c.imageSmoothingEnabled=false;if(!frame(c,creatureArt(t,{boss:!!b,kind}),cv.width/2,cv.height-5,cv.height-10,cv.width-7))enemySprite(c,t,!!b,cv.width/2,cv.height-8,.86)})}
/* Overworld and room exploration are original map layouts, driven by engine phases. */
const scene=$('battleCanvas'),ctx=scene.getContext('2d'),worldCv=$('worldMapCanvas'),worldCtx=worldCv.getContext('2d');

function path(c,points,color,width){c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.stroke()}
function lerp(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function onPath(points,t){t=Math.max(0,Math.min(1,t));if(points.length===1)return points[0];const d=points.slice(1).map((b,i)=>Math.hypot(b[0]-points[i][0],b[1]-points[i][1]));let target=t*d.reduce((a,b)=>a+b,0);for(let i=0;i<d.length;i++){if(target<=d[i])return lerp(points[i],points[i+1],d[i]?target/d[i]:0);target-=d[i]}return points[points.length-1]}
function label(c,str,x,y,color='#ece6c8',size=5.8){c.font='bold '+size+'px system-ui';c.textAlign='center';c.fillStyle='#13201ee8';let w=c.measureText(str).width;rect(c,x-w/2-2,y-size+1,w+4,size+2,'#182320d9');c.fillStyle=color;c.fillText(str,x,y);c.textAlign='left'}
function tree(c,x,y,col='#416d51'){rect(c,x-1,y,2,4,'#5c4834');poly(c,[[x-5,y+1],[x,y-9],[x+5,y+1]],'#233f35');poly(c,[[x-4,y-1],[x,y-8],[x+4,y-1]],col);rect(c,x-1,y-4,2,2,'#69925b')}
function mountain(c,x,y){poly(c,[[x-10,y+6],[x-2,y-13],[x+11,y+6]],'#55646d');poly(c,[[x-6,y-3],[x-2,y-13],[x+4,y-3],[x,y-5]],'#d2d3bc');poly(c,[[x-2,y-13],[x+11,y+6],[x+1,y+4]],'#384d55')}
function landmark(c,x,y,i,locked){const col=locked?'#777d79':PALETTES[i][5],base=locked?'#37413f':'#b3baa0';rect(c,x-8,y-8,16,13,'#1c312d');rect(c,x-7,y-7,14,11,base);rect(c,x-9,y-11,4,10,col);rect(c,x+5,y-11,4,10,col);poly(c,[[x-10,y-11],[x-7,y-15],[x-4,y-11]],'#b4775b');poly(c,[[x+4,y-11],[x+7,y-15],[x+10,y-11]],'#b4775b');rect(c,x-3,y-2,6,6,'#263631');rect(c,x-2,y-1,4,5,locked?'#454e48':'#e7c37c');if(locked)rect(c,x-1,y,2,2,'#282d31')}
/* Biome routes traced across the original painted world atlas. Logical 384×216. */

const worldArtImages=[];
function worldArt(region){
 const sheet=region<4?0:region<8?1:2;
 if(!worldArtImages[sheet]){const im=new Image();worldArtImages[sheet]=im;im.onload=()=>{if(state&&activeTab==='dungeons'&&overviewOpen)paintIcons()};im.src='art/world-'+['a','b','c'][sheet]+'.webp'}
 const im=worldArtImages[sheet];if(!im.complete||!im.naturalWidth)return null;
 const cols=2,rows=sheet===2?3:2,n=region-(sheet===0?0:sheet===1?4:8);
 const x0=Math.floor((n%cols)*im.width/cols)+2,y0=Math.floor(Math.floor(n/cols)*im.height/rows)+2,x1=Math.floor((n%cols+1)*im.width/cols)-2,y1=Math.floor((Math.floor(n/cols)+1)*im.height/rows)-2;
 return {im,x:x0,y:y0,w:x1-x0,h:y1-y0};
}
function paintWorldArt(c,region,w,h){
 const f=worldArt(region);if(!f)return false;
 let {im,x,y,w:sw,h:sh}=f;
 // Map panels use the entire painting to preserve landmark positions. Square dungeon thumbnails crop centrally.
 if(w===h){const m=Math.min(sw,sh);x+=(sw-m)/2;y+=(sh-m)/2;sw=sh=m}
 c.drawImage(im,x,y,sw,sh,0,0,w,h);return true;
}
function mapPoint(z){return E.mapLocation(z).point}
function alphaColor(hex,a){const n=parseInt(hex.slice(1),16);return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')'}
function crystalShard(c,x,y,h,p,tilt=0,m=1){
 const w=Math.max(2,Math.round(h*p.width*m)),tipX=x+tilt,tipY=y-h,shoulderY=y-Math.round(h*.65);
 poly(c,[[x-w,y-1],[x-w-1,shoulderY],[tipX,tipY],[x+w+1,shoulderY],[x+w,y-1],[x,y+2]],'#17243a');
 poly(c,[[x-w,y-1],[x-w,shoulderY],[tipX,tipY],[x,shoulderY-1],[x,y+1]],p.light);
 poly(c,[[x,shoulderY-1],[tipX,tipY],[x+w,shoulderY],[x+w,y-1],[x,y+1]],p.color);
 poly(c,[[x,shoulderY-1],[x+w,shoulderY],[x+w,y-1],[x,y+1]],p.deep);
 poly(c,[[tipX,tipY],[x-w,shoulderY],[x,shoulderY-1]],p.tip);
 rect(c,x-1,shoulderY,1,Math.max(2,h*.46),p.light);
}
function radiantCluster(c,x,y,h,seed,full,p){
 const pulse=.72+.22*Math.sin(Date.now()/780+seed);c.save();const glow=c.createRadialGradient(x,y-h*.38,1,x,y-h*.35,h*1.8);glow.addColorStop(0,alphaColor(p.tip,pulse*.57));glow.addColorStop(.34,alphaColor(p.glow,pulse*.39));glow.addColorStop(1,alphaColor(p.color,0));c.fillStyle=glow;c.fillRect(x-h*2,y-h*2.5,h*4,h*4);
 c.fillStyle='#102b3aa2';c.beginPath();c.ellipse(x,y+1,h*.75,h*.19,0,0,Math.PI*2);c.fill();
 const spread=p.width>.29?.57:.44,n=seed%3;
 crystalShard(c,x-Math.round(h*spread),y,Math.round(h*(.48+n*.12)),p,-Math.round(h*.12)+p.tilt,.85);
 crystalShard(c,x+Math.round(h*spread),y,Math.round(h*(.74-n*.1)),p,Math.round(h*.14)+p.tilt,.75);
 crystalShard(c,x,y,h,p,p.tilt+Math.round(Math.sin(seed)*2));
 if(full||pulse>.79){const px=x+Math.round(h*.65),py=y-h-3;rect(c,px-2,py,5,1,p.tip);rect(c,px,py-2,1,5,p.tip);rect(c,x-h,y-Math.round(h*.65),1,1,p.light)}c.restore();
}
function paintRestoration(c,region,mini,w=mapWorld){
 const ids=E.biomeZones(region,w),done=ids.filter(i=>state.clears[i]),full=done.length===ids.length,p=E.SHARDS[region];if(!done.length)return;
 if(full){c.save();const light=c.createLinearGradient(0,0,384,216);light.addColorStop(0,alphaColor(p.tip,.21));light.addColorStop(.45,alphaColor(p.light,.10));light.addColorStop(1,alphaColor(p.glow,.22));c.globalCompositeOperation='screen';c.fillStyle=light;c.fillRect(0,0,384,216);c.restore();
  const sites=[[21,83],[98,64],[182,114],[277,153],[365,64],[198,199]];sites.forEach(([x,y],i)=>radiantCluster(c,x,y,mini?14:17+(i%3)*3,region*7+i,true,p));
 }
 for(const i of done){const [x,y]=mapPoint(i),offset=E.dungeonAt(i).localIndex%2?1:-1;const xx=Math.max(13,Math.min(371,x+offset*(full?14:11))),yy=Math.max(22,Math.min(207,y+12));radiantCluster(c,xx,yy,full?(mini?11:15):9,i,full,p)}
}
function drawSunheart(){
 const cv=$('sunheartCanvas'),c=cv.getContext('2d');c.clearRect(0,0,144,144);c.imageSmoothingEnabled=false;
 const t=[72,4],l=[26,43],r=[118,43],lm=[26,100],rm=[118,100],b=[72,140],ct=[72,43],cl=[48,68],cr=[96,68],cm=[72,75],cb=[72,103];
 const facets=[[t,l,ct],[t,ct,r],[l,ct,cl],[ct,cl,cm],[ct,r,cr],[ct,cm,cr],[l,cl,lm],[cl,cm,cb],[cl,cb,lm],[r,rm,cr],[cr,rm,cb,cm],[lm,cb,b],[cb,rm,b]];
 const complete=E.liberatedCount(state,mapWorld),glow=c.createRadialGradient(72,73,3,72,73,72);glow.addColorStop(0,'rgba(245,217,152,'+(.15+.4*complete/E.SHARDS.length)+')');glow.addColorStop(1,'rgba(230,191,100,0)');c.fillStyle=glow;c.fillRect(0,0,144,144);
 facets.forEach((points,i)=>{const restored=E.biomeCompleted(state,i,mapWorld),p=E.SHARDS[i];c.save();c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(pt=>c.lineTo(...pt));c.closePath();const grad=c.createLinearGradient(24,14,116,128);grad.addColorStop(0,restored?p.light:'#223653');grad.addColorStop(.5,restored?p.color:'#15243d');grad.addColorStop(1,restored?p.deep:'#0e1b30');c.fillStyle=grad;c.fill();c.strokeStyle=restored?p.tip:'#63728d';c.lineWidth=restored?1.2:.8;c.stroke();c.restore()});
 if(complete===E.SHARDS.length){c.save();c.strokeStyle='#fff5bb';c.lineWidth=2;path(c,[t,l,lm,b,rm,r,t],'#fff5bb',2);c.restore()}
}
function worldBase(c,region,mini=false,w=mapWorld){
 c.save();if(w>0&&(w+region)%2===1){c.translate(384,0);c.scale(-1,1)}if(!paintWorldArt(c,region,384,216)){const p=PALETTES[region];rect(c,0,0,384,216,p[0]);for(let i=0;i<120;i++)rect(c,(i*41)%384,(i*73)%216,2,2,p[4])}c.restore();
 const dark=c.createLinearGradient(0,0,0,216);dark.addColorStop(0,'#060b1b25');dark.addColorStop(.5,'#0000');dark.addColorStop(1,'#0c142c50');c.fillStyle=dark;c.fillRect(0,0,384,216);
 paintRestoration(c,region,mini,w);
}
const chamberArt=new Image()
chamberArt.src='art/arcana.webp'
function roomMap(c,t,f,center,gate,seen){
 const p=PALETTES[t],now=Date.now()/1000
 backdrop(c,t)
 const shade=c.createRadialGradient(192,108,16,192,108,216)
 shade.addColorStop(0,'#08132977');shade.addColorStop(1,'#02091cf2')
 rect(c,0,0,384,216,shade)
 for(let i=0;i<50;i++){
  const x=(i*113+state.layout.seed)%384,y=(i*71+216-(now*4)%216)%216
  rect(c,x,y,1.2,1.2,i%2?p[6]+'aa':'#fcd98488')
 }
 function bridge(a,b){
  path(c,[a,b],'#030920',15);path(c,[a,b],'#a6916e',12);path(c,[a,b],'#28253b',10)
  const n=Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/6)
  for(let i=0;i<n;i++){
   const [x,y]=lerp(a,b,i/n),v=a[0]===b[0]
   rect(c,x-(v?5:2),y-(v?2:5),v?10:4,v?4:10,i%2?'#75636a':'#625762')
   rect(c,x-1,y-1,2,2,'#ffdf92')
  }
 }
 for(const r of seen)bridge(r.parent<0?gate:center(f.cells[r.parent]),center(r))
 label(c,state.floor?'UP':'EXIT',gate[0],gate[1]+3,'#ffe3a4',8)
 const done=state.roomsDone-state.layout.floors.slice(0,state.floor).reduce((n,v)=>n+v.order.length,0)
 const size=seen.length===1?90:Math.min(70,Math.abs(center({x:0,y:0})[1]-center({x:0,y:1})[1])-16)
 seen.forEach((r,i)=>{
  const [x,y]=center(r),active=i===state.stage,unknown=active&&state.phase==='explore',visited=i<done
  const tile=unknown?3:({encounter:4,elite:5,cache:6,shrine:7,boss:8,stairs:3})[r.kind]
  c.save()
  c.shadowColor=active?'#ffcb5c':visited?'#50eddd':'#030c1f';c.shadowBlur=active?14+5*Math.sin(now*4):5
  if(chamberArt.naturalWidth)c.drawImage(chamberArt,tile%3*418,Math.floor(tile/3)*418,418,418,x-size*.56,y-size*.54,size*1.12,size*.94)
  else rect(c,x-22,y-22,44,40,p[4])
  c.restore()
  const title=unknown?'?':r.kind==='encounter'?'Hall':r.kind[0].toUpperCase()+r.kind.slice(1)
  label(c,(visited?'✓ ':'')+title,x,y+size*.39,active?'#ffdd83':'#9bfae4',9)
 })
}
function phaseFraction(){if(!state.phaseTotal)return 1;if(E.expeditionResting(state))return Math.max(0,Math.min(1,1-state.phaseLeft/state.phaseTotal));let frac=Math.max(0,Math.min(.98,(Date.now()-lastTick)/1000));return Math.max(0,Math.min(1,(state.phaseTotal-state.phaseLeft+frac)/state.phaseTotal))}
function travelPose(i,moving){return moving?Motion29.pose(1,1,Date.now(),i*1.7,false,false,false):null}
function partyAt(c,point,scale=.4,combat=false){let elapsed=Date.now()-animAt,shift=combat&&elapsed<250?2:0;let bob=Math.sin(Date.now()/140)*.8;let formation=combat?[[-5,3],[-13,-4],[-12,8],[-20,3]]:[[0,0],[-7,4],[-14,0],[-21,4]];for(let i=3;i>=0;i--){let h=state.heroes[i],o=formation[i];if(!detailedHero(c,E.jobOf(h).id,point[0]+o[0]+shift,point[1]+o[1]+bob,36*scale,false,h.hp<=0?.45:1,36*scale,h,false,travelPose(i,state.phase==='explore'||state.phase==='exit')))heroSprite(c,E.jobOf(h).id,point[0]+o[0]+shift,point[1]+o[1]+bob,scale,h.hp<=0)}}
function drawWorld(c,party=true,region=E.travelPosition(state).region,live=false){
 const sub=E.expeditionResting(state)?0:Math.max(0,Math.min(.98,(Date.now()-lastTick)/1000)),loc=E.travelPosition(state,sub),w=live?loc.world:mapWorld;
 if(live)region=loc.region;
 worldBase(c,region,false,w);
 if(live){for(const z of E.biomeZones(region,w)){const d=E.dungeonAt(z),[x,y]=mapPoint(z),flag=A.markerState(state,z);c.fillStyle=flag==='cleared'?'#1d614b':flag==='open'?'#674d2e':'#27324a';c.strokeStyle=flag==='cleared'?'#c0f6bc':flag==='open'?'#eed295':'#b2b9c8';c.lineWidth=.9;c.beginPath();c.arc(x,y,6.2,0,Math.PI*2);c.fill();c.stroke();label(c,markerIcon(z),x,y+2.2,flag==='cleared'?'#d5ffca':'#fff2c7',7);if(z===state.zone){c.strokeStyle='#ffe4a4';c.lineWidth=1.5;c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.stroke();label(c,d.name,Math.max(50,Math.min(334,x)),y-12,'#fff1bf',6.5)}}}
 if(w!==loc.world||region!==loc.region||!party)return;
 const pt=loc.point;
 // The only trail is the company’s actual direct, temporary heading.
 if(loc.leg){c.save();c.setLineDash([2,4]);path(c,[pt,loc.leg.to],'#f8dfa8be',1.4);c.restore()}
 const [x,y]=pt,cx=Math.max(22,Math.min(362,x)),cy=Math.max(25,Math.min(202,y));
 c.save();c.fillStyle='#0b1424bb';c.beginPath();c.ellipse(cx,cy+2,17,5,0,0,Math.PI*2);c.fill();c.strokeStyle='#ffdda2';c.lineWidth=1;c.stroke();c.restore();
 const offsets=[[-7,-3],[7,-3],[-15,5],[15,5]];state.heroes.forEach((h,i)=>{const [dx,dy]=offsets[i],bob=Math.sin(Date.now()/180+i)*.7;if(!detailedHero(c,E.jobOf(h).id,cx+dx,cy+dy+bob,19,false,h.hp>0?1:.5,18,h,false,travelPose(i,state.phase==='travel'||state.phase==='return')))legacyHeroSprite(c,E.def(h).id,cx+dx,cy+dy,.4,h.hp<=0)});
 if(state.phase==='rest'){rect(c,cx+8,cy-6,3,5,'#f6a444');rect(c,cx+9,cy-8,1,4,'#fff0aa')}label(c,state.phase==='rest'?'CAMP':'PARTY',cx,Math.min(211,cy+15),'#ffeab7',6.5)
}
function drawDungeon(c){
 const t=E.dungeonAt(state.zone).terrain,f=E.floorPlan(state),r=E.currentRoom(state)
 const seen=E.revealedRoomIds(state).map(id=>f.cells[id])
 const rows=seen.map(q=>q.y),top=Math.min(...rows),bottom=Math.max(...rows),right=Math.max(...seen.map(q=>q.x))
 const dx=right===3?87:101,dy=bottom-top===2?66:91
 const center=q=>[216+(q.x-right/2)*dx,101+(q.y-(top+bottom)/2)*dy]
 const p=center(r),gate=center(f.cells[0]);gate[0]-=right===3?66:78
 roomMap(c,t,f,center,gate,seen)
 let point=p
 if(state.phase==='explore'||state.phase==='exit'){
  const route=state.phase==='exit'?E.roomPath(f,r.id,0).map(id=>center(f.cells[id])).concat([gate]):
   state.stage?E.roomPath(f,f.order[state.stage-1],r.id).map(id=>center(f.cells[id])):[gate,p]
  point=onPath(route,phaseFraction())
 }
 c.save();c.translate(point[0]+8,point[1]+8);c.scale(1.39,1.39)
 partyAt(c,[0,0],.44,state.phase==='fight');c.restore()
}
function drawWaiting(c){let t=E.dungeonAt(state.zone).terrain,p=PALETTES[t];rect(c,0,0,240,150,p[0]);for(let i=0;i<38;i++){let x=(i*73)%240,y=(i*43)%150;rect(c,x,y,2,2,p[3])}landmark(c,120,68,t,false);label(c,E.dungeonAt(state.zone).name,120,89,'#f2d593',9);label(c,state.phase==='travel'?'The company is travelling':state.phase==='return'?'The company is returning':'The company is resting',120,108,'#bdd5cb',7);label(c,'Visit World to follow the journey',120,121,'#acccc1',6)}
/* Original painted pixel-art assets, drawn at a fixed virtual resolution. */
const ART={bg:[],heroes:null,enemies:null,castle:new Image()};ART.castle.onload=drawCastle;ART.castle.src='art/castle.webp';
function loadArt(name,ready){const im=new Image();im.onload=()=>ready(im);im.src='art/'+name+'.png';return im}
function frames(im,boxes){
 const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;
 const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(im,0,0);
 return boxes.map(([x,y,x2,y2])=>{
  const w=x2-x,h=y2-y,rgba=c.getImageData(x,y,w,h).data;let left=w,top=h,right=-1,bottom=-1;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(rgba[(j*w+i)*4+3]>120){left=Math.min(left,i);right=Math.max(right,i);top=Math.min(top,j);bottom=Math.max(bottom,j)}
  return right>=left?{im,x:x+left,y:y+top,w:right-left+1,h:bottom-top+1}:null;
 })
}
function frame(c,f,x,y,height,maxWidth,alpha=1){
 if(!f)return false;let h=height,w=f.w/f.h*h;if(w>maxWidth){h*=maxWidth/w;w=maxWidth}
 c.save();c.globalAlpha*=alpha;c.imageSmoothingEnabled=false;c.drawImage(f.im,f.x,f.y,f.w,f.h,Math.round(x-w/2),Math.round(y-h),Math.round(w),Math.round(h));c.restore();return true;
}
const heroIndex={sword:0,mage:1,ranger:2,healer:3};
function heroSprite(c,id,x,y,size=1,dead=false,h){if(size>=.7&&detailedHero(c,id,x,y,36*size,false,dead?.4:1,36*size,h))return;legacyHeroSprite(c,E.JOBS.find(j=>j.id===id)?.base||id,x,y,size,dead)}
function detailedHero(c,id,x,y,height,action=false,alpha=1,width=height*1.2,h,preview=false,pose=null){
 const j=E.JOBS.find(j=>j.id===id),advanced=j?.biome>=0;
 const knight=h&&ART.knight&&E.knightUnlocked(h)&&h.rainbowKnight!==false;
 const f=knight?ART.knight:advanced?ART.jobs?.[j.biome]:ART.heroes?.[heroIndex[id]+(action?4:0)];
 if(!f)return false;
 c.save();c.translate(x,y);c.globalAlpha*=alpha;
 if(action&&(advanced||knight))c.rotate(.09);
 if(h)paintRegalia(c,h,j,f,Math.min(height,width*f.h/f.w),preview,pose,knight?'knight':id);
 else frame(c,f,0,0,height,width);
 c.restore();return true
}
const prismatic=new Image();
prismatic.onload=()=>{ART.knight=frames(prismatic,[[0,0,prismatic.width,prismatic.height]])[0];updateArt()};
prismatic.src='art/rainbow.webp';
const mantleAtlas=new Image();
mantleAtlas.onload=()=>{
 ART.mantles=frames(mantleAtlas,E.JOBS.map((j,i)=>{
 const x=Math.round(i%5*280.4),y=[0,280,550,818][Math.floor(i/5)];
 return [x,y,x+280,[280,550,818,1122][Math.floor(i/5)]]
 }));updateArt()
};
mantleAtlas.src='art/mantles.webp';
function updateArt(){titleDirty=true;if(state){paintIcons();if(activeTab==="customize")paintJob()}else if(titleMode==='creator')updateCreation()}
ART.bg=[loadArt('biomes-a',()=>{}),loadArt('biomes-b',()=>{}),loadArt('archive',()=>{})];
loadArt('jobs',im=>{
 const cols=[0,314,621,940,1254],rows=[0,311,625,939,1254];
 ART.jobs=frames(im,Array.from({length:13},(_,i)=>[cols[i%4],rows[i>>2],cols[i%4+1],rows[(i>>2)+1]]));updateArt()
});
loadArt('heroes',im=>{
 ART.heroes=frames(im,[
 [0,0,475,418],[475,0,887,418],[887,0,1325,418],[1325,0,1774,418],
 [0,418,475,887],[475,418,887,887],[887,418,1325,887],[1325,418,1774,887]]);
 updateArt();
});
loadArt('enemies',im=>{
 ART.enemies=frames(im,[
 [0,0,398,390],[410,0,744,390],[744,0,1269,390],
 [0,390,375,790],[375,390,736,790],[736,390,1269,790],
 [0,790,345,1240],[345,790,828,1240],[828,790,1269,1240]]);
 updateArt();
});
const creatures33=[]
for(let sheet=0;sheet<5;sheet++){
 const im=new Image(),cols=sheet===4?6:4,rows=sheet===4?7:4
 im.onload=()=>{
  const w=im.width/cols,h=im.height/rows
  creatures33[sheet]=frames(im,Array.from({length:rows*cols},(_,i)=>{
   const x=(i%cols)*w,y=Math.floor(i/cols)*h
   return [x,y,x+w,y+h]
  }))
  updateArt()
 }
 im.src='art/fauna'+sheet+'.webp'
}
function creatureArt(t,e){
 const k=e.boss&&e.name?E.dungeonAt(state.zone).bossKind:e.kind
 const f=e.boss?creatures33[Math.floor(t/4)]?.[4*(t%4)+k]:creatures33[4]?.[t*3+k]
 return f||ART.enemies?.[enemyFrame(t,e)]
}
function enemyFrame(t,e){
 const family=[0,1,1,2,2,1,0,1,2,2,0,2,1][t],kind=e.kind??0;
 if(e.boss)return family*3+2;
 // Different silhouettes within a biome; third regular archetype borrows
 // a nearby family instead of recycling the boss sprite.
 return kind===2?[3,0,4][family]:family*3+kind;
}
function backdrop(c,t){
 const im=ART.bg[t===12?2:t<6?0:1];
 if(!im?.complete||!im.naturalWidth){rect(c,0,0,384,216,PALETTES[t][4]);return}
 let x=0,y=0,w=im.width,h=im.height;
 if(t!==12){let n=t%6;x=(n%2)*768+2;y=Math.floor(Math.floor(n/2)*1024/3)+2;w=764;h=337}
 // Cover rather than stretch each hand-painted panel.
 const wanted=h*384/216;if(w>wanted){x+=(w-wanted)/2;w=wanted}
 c.drawImage(im,x,y,w,h,0,0,384,216);
}
function strokeArc(c,x,y,r,color,progress){
 c.save();c.strokeStyle=color;c.lineWidth=2;c.shadowColor=color;c.shadowBlur=3;c.beginPath();c.arc(x,y-12,r,-1.7+progress*1.3,1.1+progress*1.4);c.stroke();c.restore()
}
function floatingText(c,str,x,y,color,alpha,size=9){
 c.save();c.globalAlpha=alpha;c.font='bold '+size+'px system-ui';c.textAlign='center';c.lineJoin='round';c.strokeStyle='#10121e';c.lineWidth=2.4;c.strokeText(str,x,y);c.fillStyle=color;c.fillText(str,x,y);c.restore()
}
// Reuse the static painting and lighting while the combatants move.
let arenaPlate=null
function paintPlate(t){
 const im=ART.bg[t===12?2:t<6?0:1]
 if(arenaPlate?.terrain===t&&arenaPlate.loaded===im.complete)return arenaPlate.canvas
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=432
 const c=canvas.getContext('2d');c.scale(2,2);c.imageSmoothingEnabled=false
 backdrop(c,t);
 // Gentle atmospheric glow, ground haze and a darkened frame for readable combat.
 const ground=c.createLinearGradient(0,100,0,216);ground.addColorStop(0,'#10152100');ground.addColorStop(.65,'#10152135');ground.addColorStop(1,'#101521a0');c.fillStyle=ground;c.fillRect(0,100,384,116);
 const vignette=c.createRadialGradient(192,108,75,192,108,235);vignette.addColorStop(0,'#060d1800');vignette.addColorStop(1,'#060d18b0');c.fillStyle=vignette;c.fillRect(0,0,384,216);
 arenaPlate={terrain:t,loaded:im.complete,canvas}
 return canvas
}
function drawArena(c){
 const t=E.dungeonAt(state.zone).terrain,combat=state.combat,now=Date.now(),time=now;
 c.drawImage(paintPlate(t),0,0,384,216)
 for(let i=0;i<(combatReduced.matches?0:24);i++){const x=(i*79+time*.004*(i%3+1))%384,y=12+(i*31+Math.sin(time/1700+i)*7)%165;rect(c,x,y,i%5===0?2:1,1,i%3?'#f8d99a78':'#d7f9e78e')}
 const frame=combatPresentation.read(state,now,combatReduced.matches),eventT=frame?.t??1,show=!!frame;
 // Never replay the last step during the victory hold. Attacking units
 // plant their feet sooner, while advancing units keep moving all round.
 const clock=show&&!combatReduced.matches?eventT:1;
 const casts=frame?.casts||[];
 const moves=new Map(),events=frame?.events||[];
 const direct=ev=>!['Burning','Poison','Decay','Regrowth','Recovery'].includes(ev.skill);
 const busy=new Set([...events.filter(direct).map(ev=>ev.from),...casts.map(a=>a.from)]);
 for(const a of [...combat.party,...combat.enemies]){
  const dx=(a.x-a.px)*3.36,dy=(a.y-a.py)*1.39,d=Math.hypot(dx,dy);
  const u=Math.max(0,Math.min(1,clock/(busy.has(a.id)?.38:1)));
  const travel=busy.has(a.id)?1-(1-u)**2:u;
  const stride=clock>=1?0:Math.min(1,d/12)*Math.min(1,u*10,(1-u)*10);
  moves.set(a,{point:[25+a.px*3.36+dx*travel,101+a.py*1.39+dy*travel],stride})
 }
 const pos=a=>moves.get(a).point;
 const units=[...combat.party.map(a=>({a,h:state.heroes.find(h=>h.id===a.id)})),...combat.enemies.map(a=>({a,e:a}))].sort((a,b)=>pos(a.a)[1]-pos(b.a)[1]);
 const byId=new Map(units.map(u=>[u.a.id,u]));
 const incoming=id=>events.filter(ev=>ev.to===id);
 // Render depth-sorted actors; a short death fade preserves each actual finishing blow.
 for(const {a,h,e} of units){
  let [x,y]=pos(a),hp=h?h.hp:e.hp,max=h?(arenaHP.get(h)??E.stats(state,h).maxHP):e.maxHP;
  const hits=incoming(a.id),out=events.filter(ev=>ev.from===a.id&&direct(ev)),isHit=hits.some(ev=>ev.type==='attack'||ev.type==='hurt');
  if(e&&hp<=0&&!(isHit&&eventT<.88))continue;
  const stunned=h&&a.stun>0,alpha=stunned?.55:hp>0?1:h?.36:1-Motion29.ease((eventT-.46)/.42);
  const cast=casts.find(v=>v.from===a.id),acting=!stunned&&busy.has(a.id);
  const depth=.91+(y-101)/630,height=(h?42:e.boss?70:e.elite?44:34)*depth;
  const target=out.length&&byId.get(out[0].to);
  const channel=!!cast||!!(e&&out.some(ev=>ev.type==='heal'||ev.type==='buff'));
  const phase=(h?combat.party:combat.enemies).indexOf(a)*1.87+(e?2:0);
  const pose=Motion29.pose(show?eventT:1,stunned||hp<=0?0:moves.get(a).stride,combatReduced.matches?0:now,phase,acting&&!combatReduced.matches,channel&&acting&&!combatReduced.matches,isHit&&!combatReduced.matches,!!stunned);
  pose.glow=!cast||worn(h,E.jobOf(h),cast.id);
  const facing=h?1:-1;
  const melee=e?e.range<12:E.jobOf(h).base==='sword';
  if(acting&&target&&target.a!==a)x+=Math.sign(pos(target.a)[0]-x)*(pose.push*(melee?7:2)-pose.pull*1.7);
  x-=facing*pose.recoil*2.8;
  const bob=(pose.breath*.72-pose.lift*.39+pose.pull*.85-pose.focus*1.6)*height/42;
  c.save();c.globalAlpha=alpha;c.fillStyle='#07101bb0';c.beginPath();c.ellipse(x,y+1,e?.boss?23:h?13:15,4.5,0,0,Math.PI*2);c.fill();c.restore();
  if(hp>0&&(a.guard||a.ward||a.chill||a.mark||a.root||a.burn||a.poison||a.decay||a.blind||a.expose||a.silence||a.regenRounds||a.inspired||h&&combat.rallied||e?.action==='Preparing strike')){
   c.save();c.strokeStyle=a.ward?'#a9dfff':a.guard?'#f5cc71':a.chill?'#b9efff':a.mark?'#d9a1ff':a.burn?'#ff6738':a.decay?'#a57ce7':a.poison||a.root||a.regenRounds?'#8ee177':a.silence||a.blind?'#b69ee9':a.expose?'#e2b998':a.inspired?'#ffe79d':h&&combat.rallied?'#ffe19c':'#f58765';c.lineWidth=1.2;c.globalAlpha=.85;c.beginPath();c.ellipse(x,y+1,e?.boss?24:15,5,0,0,Math.PI*2);c.stroke();c.restore()
  }
  if(h){paintPet32(c,h,Math.max(10,x-19),y+3,17,alpha);if(!detailedHero(c,E.jobOf(h).id,x,y+bob,height,false,alpha,47,h,false,pose))legacyHeroSprite(c,E.def(h).id,x,y,.95,hp<=0||stunned)}
  else if(creatureArt(t,e)){
   const f=creatureArt(t,e)
   const n=e.boss?[[8,6,6,3],[4,4,5,7],[5,6,8,4],[6,7,6,8],[4,4,6,4],[5,7,8,5],[4,6,6,3],[6,8,3,4],[6,4,6,4],[3,6,8,4],[8,6,6,7],[6,6,7,5],[8,4,4,5]][t][E.dungeonAt(state.zone).bossKind]:enemyFrame(t,e);
   c.save();c.translate(x,y+bob);c.globalAlpha*=alpha;
   Motion29.render(c,f,'e'+n,Math.min(height,(e.boss?95:50)*f.h/f.w),pose,'#ffbe84');c.restore()
  }else{c.save();c.globalAlpha=alpha;enemySprite(c,t,e.boss,x,y,e.boss?1.3:.8);c.restore()}
  if(hp>0){const w=e?.boss?44:h?26:22;rect(c,x-w/2-1,y+3,w+2,4,'#0b1421');rect(c,x-w/2,y+4,w*ratio(hp,max)/100,2,h?'#a7efbd':e.boss?'#ffb05b':'#ed8f82');
   if(h){rect(c,x-w/2-1,y+7,w+2,3,'#0b1421');rect(c,x-w/2,y+8,w*ratio(E.resourceValue(state,h),E.resourceMax(h))/100,1.5,E.pyrBranch(h)==='phoenix'?'#f59e42':E.usesMana(h)?'#71b4ff':'#df4859')}if(h)floatingText(c,stunned?'STUNNED '+a.stun+'r':E.def(h).name,x,y+15,stunned?'#f0cb91':'#f1e9c8',1,7);
   else if(e.boss)floatingText(c,e.name,x,y-height-4,'#ffe0a1',1);
  }else if(h)floatingText(c,'STUNNED '+a.stun+'r',x,y+12,'#f0cb91',.95,7);
 }
 // Capstone cooldown transitions are authoritative; never infer them from damage.
 for(const cap of frame?.capstones||[]){const u=byId.get(cap.id);if(!u)continue;const [x,y]=pos(u.a),r=combatReduced.matches?17:12+eventT*19;c.save();c.strokeStyle='#ffe1a0';c.globalAlpha=Math.min(1,(1-eventT)*2);c.lineWidth=1.5;c.beginPath();c.ellipse(x,y-12,r,r*.65,0,0,Math.PI*2);c.stroke();c.restore();floatingText(c,'CAPSTONE',x,y-58,'#ffe1a0',Math.min(1,(1-eventT)*3),8)}
 // Attacks have distinct motion, color and timing instead of undifferentiated lines.
 const skip=paintCasts(c,casts,byId,pos,(eventT-.25)/.74);
 for(const [i,ev] of events.entries()){
  if(skip.has(i))continue;
  const from=byId.get(ev.from),to=byId.get(ev.to);if(!from||!to)continue;
  const [ax,ay]=pos(from.a),[bx,by]=pos(to.a),role=from.h?E.def(from.h).id:'enemy',skill=ev.skill||'';
  const support=ev.type==='heal'||ev.type==='buff',magic=role==='mage'||role==='healer',ranged=magic||role==='ranger'||from.e?.range>12;
  const col=ev.type==='heal'?'#b6ffbb':ev.type==='buff'?'#a8d8ff':skill==='Burning'?'#ff9660':skill==='Poison'?'#97df76':skill==='Decay'?'#a57ce7':from.h&&E.jobOf(from.h).biome>=0?E.jobOf(from.h).color:skill==='Frostbind'?'#a9eeff':role==='mage'?'#d9acff':role==='enemy'?'#ff937c':'#ffe5a0';
  const prog=Math.min(1,Math.max(0,(eventT-.31)/.22)),fx=ax+(bx-ax)*prog,fy=ay-22+(by-ay)*prog;
  c.save();c.globalAlpha=Math.max(0,1-eventT);c.shadowBlur=5;c.shadowColor=col;c.fillStyle=col;c.strokeStyle=col;
  if(ranged&&eventT>.31&&eventT<.54&&ax!==bx){c.lineWidth=role==='ranger'?1.4:2;c.beginPath();c.moveTo(fx-(bx-ax)*.1,fy-(by-ay)*.1);c.lineTo(fx,fy);c.stroke();c.fillRect(fx-2,fy-2,4,4)}
  if(eventT>.43&&eventT<.83){
   const r=5+eventT*18;
   if(magic||support||skill==='Boss sweep'){c.beginPath();c.ellipse(bx,by-12,r,r*.75,0,0,Math.PI*2);c.stroke();for(let i=0;i<6;i++){let a=i*Math.PI/3+eventT*4;rect(c,bx+Math.cos(a)*r,by-12+Math.sin(a)*r,2,2,col)}}
   else strokeArc(c,bx,by,Math.max(5,r),col,eventT)
  }
  c.restore()
 }
 for(const {a,h,e} of units){
  const hits=incoming(a.id),[x,y]=pos(a),dmg=hits.filter(ev=>ev.type==='attack'||ev.type==='hurt').reduce((n,ev)=>n+ev.amount,0),heal=hits.filter(ev=>ev.type==='heal').reduce((n,ev)=>n+ev.amount,0);
  if(eventT>.46&&eventT<.96){let yy=y-(e?.boss?70:45)-eventT*12,alpha=Math.min(1,(.96-eventT)*5);if(dmg){const critical=hits.some(ev=>ev.critical===true);floatingText(c,'−'+dmg,x,yy,critical?'#ff7777':'#ffde97',alpha,critical?11:9);if(critical)floatingText(c,'CRIT',x,yy-11,'#ff5252',alpha,7)}if(heal)floatingText(c,'+'+heal,x,yy-(dmg?10:0),'#b2ffbe',alpha);const resource=frame?.resources.find(r=>r.id===a.id);if(resource?.delta)floatingText(c,(resource.delta>0?'+':'')+resource.delta+' '+resource.name,x,yy-20,'#a9dfff',alpha,7)}
 }
 if(combatVictory()&&eventT>.65){c.save();c.textAlign='center';c.font='bold 17px Georgia';c.fillStyle='#f9dda3';c.strokeStyle='#111725';c.lineWidth=3;c.strokeText('VICTORY',192,27);c.fillText('VICTORY',192,27);c.restore()}
}
let lastDraw=0;
function draw(now=0){if(!state&&!document.hidden&&(titleDirty||titleMode==='home'&&!titleReduced.matches&&now-titleLastFrame>=32)){drawTitleArt(now)}else if(state&&!document.hidden&&((activeTab==='adventure'&&arenaVisible()&&!floorView)||activeTab==='customize'&&customizeId||now-lastDraw>32)){lastDraw=now;const mapMode=inWorld();if(activeTab==='adventure'){ctx.save();ctx.imageSmoothingEnabled=false;if(mapMode){ctx.scale(2,2);drawWorld(ctx,true,E.travelPosition(state).region,true)}else if(arenaVisible()&&!floorView){ctx.scale(2,2);drawArena(ctx)}else{ctx.scale(2,2);drawDungeon(ctx)}ctx.restore()}else if(activeTab==='customize'&&customizeId)paintJob();else if(activeTab==='dungeons'&&!overviewOpen){worldCtx.save();worldCtx.scale(2,2);worldCtx.imageSmoothingEnabled=false;drawWorld(worldCtx,true,mapRegion);worldCtx.restore()}}requestAnimationFrame(draw)}
/* Hand-drawn original title illustration: starfield, broken mountain sanctuary, Sunheart crystal. */
let titleBackdrop=null,titleClock=0,titleLastFrame=0,titleDirty=true;const titleReduced=matchMedia('(prefers-reduced-motion: reduce)');
function buildTitleBackdrop(){const cv=document.createElement('canvas');cv.width=640;cv.height=480;const c=cv.getContext('2d');c.save();c.scale(2,2);c.imageSmoothingEnabled=false;let seed=61881;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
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
 for(const [x,y] of [[118,96],[221,97],[209,40],[145,21],[231,56],[111,55]]){poly(c,[[x,y-7],[x+4,y],[x,y+8],[x-3,y]],'#8ccce7');rect(c,x-1,y-5,1,8,'#d6f5fc')}
 for(let i=0;i<35;i++){let x=101+rnd()*137,y=30+rnd()*150;if(rnd()>.5)rect(c,x,y,1,1,'#d8f8e9')}
 path(c,[[135,183],[152,177],[183,177],[208,183],[193,189],[148,189],[135,183]],'#b9efe6',1);rect(c,158,182,18,1,'#f3f8d6');rect(c,165,174,3,15,'#e8ffff');
 // Foreground rocks and glimmering plants.
 poly(c,[[0,205],[25,193],[47,202],[81,214],[103,240],[0,240]],'#0b1b30');poly(c,[[320,194],[296,187],[276,201],[260,216],[246,240],[320,240]],'#0b1b30');
 for(let i=0;i<25;i++){let x=i%2?rnd()*96:235+rnd()*85,y=206+rnd()*34;rect(c,x,y-6,1,7,'#29495c');rect(c,x-2,y-5,3,2,'#68b3b4')}
 c.restore();return cv}
function titleCrystalDraw(c,bob){
 c.save();c.translate(0,bob);
 const core=[[174,36],[203,66],[194,115],[168,155],[140,122],[132,79]];
 const halo=c.createRadialGradient(173,91,0,173,91,78);halo.addColorStop(0,'#c7fafd53');halo.addColorStop(1,'#71d1f000');c.fillStyle=halo;c.fillRect(90,12,165,155);
 poly(c,core,'#bfeaf1');poly(c,[[174,36],[168,92],[132,79]],'#d8fbf8');poly(c,[[174,36],[203,66],[183,93]],'#8bd3ed');poly(c,[[132,79],[168,92],[168,155],[140,122]],'#4f96c1');poly(c,[[168,92],[183,93],[194,115],[168,155]],'#76bfd3');poly(c,[[183,93],[203,66],[194,115]],'#3d83b9');poly(c,[[168,92],[174,36],[183,93]],'#f2fff2');path(c,[[174,36],[168,92],[168,155]],'#effffa',1.3);path(c,[[132,79],[168,92],[203,66]],'#c8f5ff',1);
 c.restore()
}
function drawTitleArt(now=0){
 if(document.hidden)return;
 if(!titleBackdrop)titleBackdrop=buildTitleBackdrop();
 const canvas=$('titleCanvas'),ctx=canvas.getContext('2d');
 if(titleMode==='home'&&!titleReduced.matches&&titleLastFrame)titleClock+=Math.min(50,Math.max(0,now-titleLastFrame));
 titleLastFrame=now;titleDirty=false;
 const t=titleReduced.matches||titleMode!=='home'?0:titleClock/1000;
 ctx.clearRect(0,0,640,480);ctx.drawImage(titleBackdrop,0,0);ctx.save();ctx.scale(2,2);ctx.imageSmoothingEnabled=false;
 const points=E.JOBS.map((j,i)=>{const outer=i<9,n=outer?9:8,k=outer?i:i-9,a=k/n*Math.PI*2+(outer?t/39:t/33)*Math.PI*2+(outer?0:.32);return {j,x:169+Math.cos(a)*(outer?127:88),y:102+Math.sin(a)*(outer?73:49),z:Math.sin(a)}});
 const orbit=(p)=>{const size=22+(p.z+1)*2;detailedHero(ctx,p.j.id,p.x,p.y+size/2,size,false,.94,size*1.1)};
 if(titleMode==='home'){
 for(const [rx,ry,col] of [[127,73,'#d8b47776'],[88,49,'#9ae7ed66']]){ctx.beginPath();ctx.ellipse(169,102,rx,ry,0,0,Math.PI*2);ctx.strokeStyle=col;ctx.lineWidth=.7;ctx.stroke()}
 points.filter(p=>p.z<0).sort((a,b)=>a.z-b.z).forEach(orbit)
 }
 titleCrystalDraw(ctx,Math.sin(t*Math.PI*2/5)*4);
 if(titleMode==='home')points.filter(p=>p.z>=0).sort((a,b)=>a.z-b.z).forEach(orbit);
 ctx.restore()
}
titleReduced.addEventListener('change',()=>{titleDirty=true});document.addEventListener('visibilitychange',()=>{titleLastFrame=0;titleDirty=true});renderTitle('home');drawTitleArt();requestAnimationFrame(draw);
