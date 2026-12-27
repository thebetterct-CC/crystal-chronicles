'use strict';
const E=window.EmberEngine,$=id=>document.getElementById(id),fmt=n=>Math.round(n).toLocaleString(),esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state,activeTab='adventure',lastTick=Date.now(),lastSave=Date.now(),toastTimer,hiddenAt=0,animAt=0,lastResult=null;
function load(){try{let data=JSON.parse(localStorage.getItem(E.SAVE_KEY));if(E.valid(data))return E.migrate(data)}catch{}return E.initial()}
state=load();
function save(){state.savedAt=Date.now();try{localStorage.setItem(E.SAVE_KEY,JSON.stringify(state));lastSave=Date.now()}catch(e){notify('Unable to save in this browser. Export a manual backup.');}}
function notify(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800)}
function backendElapsed(ms){let seconds=Math.floor(ms/1000);if(seconds<2||!state.running)return;let r=E.simulate(state,seconds);if(seconds>=30){$('offlineText').textContent='While you were away ('+Math.min(8,seconds/3600).toFixed(2)+' hours), the company defeated '+fmt(r.kills)+' enemies, cleared '+fmt(r.clears)+' dungeons, earned '+fmt(r.gold)+' gold and recovered '+fmt(r.loot)+' items. '+(r.ember?'Ember earned: '+r.ember+'.':'');if(!$('offlineDialog').open)$('offlineDialog').showModal()}save()}
backendElapsed(Date.now()-state.savedAt);
function ratio(a,b){return Math.max(0,Math.min(100,b?a/b*100:0))}
const pct=(a,b)=>ratio(a,b)+'%';
function meter(a,b,cls=''){return '<div class="meter '+cls+'"><i style="width:'+pct(a,b)+'"></i></div>'}
function portrait(h,size=42){return '<canvas class="portrait" width="'+size+'" height="'+size+'" data-portrait="'+h.id+'" aria-label="'+esc(E.def(h).name)+' portrait"></canvas>'}
function showTab(name){if(!['adventure','dungeons','party','bag','camp','codex'].includes(name))return;activeTab=name;document.querySelectorAll('.screen').forEach(x=>x.classList.toggle('active',x.id===name));document.querySelectorAll('.nav .tab').forEach(x=>x.classList.toggle('active',x.dataset.tab===name));render();window.scrollTo({top:0,behavior:'instant'})}
function header(){ $('gold').textContent=fmt(state.gold);$('ember').textContent=fmt(state.ember);$('bagBadge').textContent=state.bag.length;$('bagBadge').classList.toggle('visible',state.bag.length>0)}
function renderAdventure(){let d=E.DUNGEONS[state.zone],e=state.enemy;
 const world=['travel','return','rest'].includes(state.phase),phaseNames={travel:'Travelling to '+d.name,explore:'Exploring room '+(state.stage+1)+' of 5',fight:'Room '+(state.stage+1)+' of 5 · '+(e.boss?'Boss battle':'Battle'),loot:'Collecting treasure',exit:state.failed?'Retreating to the entrance':'Leaving the cleared dungeon',return:'Returning to Lantern Refuge',rest:'Resting at Lantern Refuge'};
 $('regionName').textContent=world?'THE WORLD OF EMBERVEIL':d.region;$('dungeonName').textContent=world?(state.phase==='rest'?'Lantern Refuge':'Overworld'):d.name;$('difficulty').textContent='LV. '+d.lvl;$('encounterName').textContent=phaseNames[state.phase];
 $('enemyName').textContent=e.name+(e.boss?' · BOSS':'');$('enemyHP').style.width=pct(e.hp,e.maxHP);$('enemyHPText').textContent=fmt(Math.max(0,e.hp))+' / '+fmt(e.maxHP)+' HP';document.querySelector('.enemy-hud').hidden=state.phase!=='fight';$('zoneLabel').textContent=world?'OVERWORLD':d.land.toUpperCase();$('turnLabel').textContent=state.phase==='fight'?'ROUND '+(state.round+1):phaseNames[state.phase].toUpperCase();
 $('runStatus').textContent=state.running?'● '+(state.phase==='fight'?'Battling':state.phase==='rest'?'Resting':'Exploring'):'Ⅱ Paused';$('runStatus').classList.toggle('paused',!state.running);$('pauseBtn').textContent=state.running?'Ⅱ Pause':'▶ Resume';$('speedBtn').textContent='Speed: '+state.speed+'×';$('autoRouteBtn').textContent='Route: '+(state.autoRoute?'AUTO':'FARM');
 $('encounterPips').innerHTML=world?'<div class="route-meter"><span>'+esc(phaseNames[state.phase])+'</span>'+meter(state.phaseTotal-state.phaseLeft,state.phaseTotal)+'</div>':Array.from({length:5},(_,i)=>'<div class="pip '+(i<state.stage||state.phase==='loot'&&i===state.stage||state.phase==='exit'&&!state.failed?'done':i===state.stage?'current':'')+'" title="Room '+(i+1)+'"></div>').join('');
 $('partyMini').innerHTML=state.heroes.map(h=>{let st=E.stats(state,h),def=E.def(h);return '<div class="hero-mini">'+portrait(h)+'<div class="hero-info"><div class="hero-line"><strong>'+def.name+'</strong><span>Lv. '+h.level+'</span></div>'+meter(h.hp,st.maxHP)+'<div class="hero-sub"><span>'+def.job+'</span><span>'+fmt(h.hp)+' / '+fmt(st.maxHP)+' HP</span></div></div></div>'}).join('');
 $('combatLog').innerHTML=state.log.slice(0,8).map(x=>'<div class="log-line '+esc(x.type)+'">'+esc(x.text)+'</div>').join('');
 $('chapterTitle').textContent=d.story;$('chapterText').textContent=d.text;$('battleHint').textContent=state.autoRoute?'Auto route: the company selects the next dungeon based on its level.':'Farm route: '+E.DUNGEONS[state.pinnedZone].name+' after the current trip.'; 
 if(state.queuedZone!==null)$('battleHint').textContent='Next expedition queued: '+E.DUNGEONS[state.queuedZone].name+'.';
}
function renderDungeons(){ $('dungeonCount').textContent=(state.unlocked+1)+' / '+E.DUNGEONS.length+' UNLOCKED';$('autoRouteMap').textContent=state.autoRoute?'Automatic expeditions enabled':'Enable automatic expeditions';$('autoRouteMap').disabled=state.autoRoute;$('dungeonList').innerHTML=E.DUNGEONS.map((d,i)=>'<article class="panel card '+(i>state.unlocked?'locked':i===state.zone?'selected':'')+'"><div class="card-heading"><canvas class="portrait" width="70" height="70" data-terrain="'+d.terrain+'"></canvas><div><span class="tag">'+esc(d.land)+' · LV. '+d.lvl+'</span><h3>'+esc(d.name)+'</h3><div class="subtle">'+(state.clears[i]?fmt(state.clears[i])+' clears':i>state.unlocked?'Locked':'Not yet conquered')+'</div></div></div><div class="desc">'+esc(d.desc)+'</div><button class="'+(!state.autoRoute&&i===state.pinnedZone?'secondary':'primary')+'" data-zone="'+i+'" '+(i>state.unlocked||!state.autoRoute&&i===state.pinnedZone?'disabled':'')+'>'+(i>state.unlocked?'Clear previous dungeon':!state.autoRoute&&i===state.pinnedZone?'Farming selected':'Farm this dungeon')+'</button></article>').join('');}
function gearDesc(g){return g.slot==='weapon'?'+'+g.atk+' ATK':'+'+g.def+' DEF · +'+g.hp+' HP'}
function renderParty(){ $('partyList').innerHTML=state.heroes.map(h=>{let d=E.def(h),st=E.stats(state,h);return '<article class="panel hero-card"><div class="card-heading">'+portrait(h,54)+'<div class="card-info"><h3>'+d.name+' <span class="subtle">Lv. '+h.level+'</span></h3><div class="tag">'+d.job+' · '+d.ability+'</div></div><div class="difficulty">'+h.points+' MP</div></div>'+meter(h.xp,E.xpNeed(h),'xp')+'<div class="subtle">'+fmt(h.xp)+' / '+fmt(E.xpNeed(h))+' XP to next level</div><div class="stats"><div class="stat-cell"><small>HP</small><strong>'+fmt(st.maxHP)+'</strong></div><div class="stat-cell"><small>ATTACK</small><strong>'+fmt(st.atk)+'</strong></div><div class="stat-cell"><small>DEFENSE</small><strong>'+fmt(st.def)+'</strong></div></div><div class="subtle">Weapon: '+(h.gear.weapon?esc(h.gear.weapon.name)+' ('+gearDesc(h.gear.weapon)+')':'Starter weapon')+'</div><div class="subtle">Armor: '+(h.gear.armor?esc(h.gear.armor.name)+' ('+gearDesc(h.gear.armor)+')':'Starter armor')+'</div><div class="skill-grid">'+d.skills.map((sk,j)=>'<div class="skill"><div><strong>'+sk[0]+' · '+h.skills[j]+'</strong><small>'+sk[1]+'</small></div><button class="secondary" data-skill="'+h.id+':'+j+'" '+(h.points<1?'disabled':'')+'>+ Rank</button></div>').join('')+'</div><button class="primary wide" data-train="'+h.id+'" '+(state.gold<E.trainCost(h)?'disabled':'')+'>Train +1 MP · '+fmt(E.trainCost(h))+' gold</button></article>'}).join('')}
function renderBag(){ $('bagCount').textContent=state.bag.length+' / 60 ITEMS';$('autoEquipBtn').textContent='Auto-equip: '+(state.autoEquip?'ON':'OFF');$('bagList').innerHTML=state.bag.length?state.bag.slice().reverse().map(g=>{let h=state.heroes.find(x=>x.id===g.hero),cur=h.gear[g.slot],diff=E.gearScore(g)-E.gearScore(cur);return '<article class="panel card"><div class="card-heading"><div class="item-icon '+g.rarity+'-item">'+(g.slot==='weapon'?'⚔':'♜')+'</div><div><h3 class="'+g.rarity+'-item">'+esc(g.name)+'</h3><div class="tag">'+g.rarity.toUpperCase()+' · LV. '+g.level+' · '+E.def(h).name+'</div></div></div><div class="desc">'+gearDesc(g)+' · '+(diff>0?'Upgrade':diff<0?'Weaker than equipped':'Equal equipment')+'</div><div class="actions"><button class="primary" data-equip="'+g.id+'">Equip</button><button class="secondary" data-sell="'+g.id+'">Sell · '+E.value(g)+' gold</button></div></article>'}).join(''):'<div class="panel empty">No unequipped items yet. Keep adventuring to discover loot.</div>'}
function renderCamp(){ $('campList').innerHTML=E.BLESSINGS.map(b=>{let r=state.bless[b.id],cost=E.blessingCost(state,b.id);return '<article class="panel card"><div class="card-heading"><div class="item-icon">'+b.icon+'</div><div><h3>'+b.name+'</h3><span class="tag">RANK '+r+' / '+b.max+'</span></div></div><div class="desc">'+b.desc+'</div><button class="primary" data-bless="'+b.id+'" '+(r>=b.max||state.ember<cost?'disabled':'')+'>'+(r>=b.max?'Max rank':'Upgrade · '+cost+' Ember')+'</button></article>'}).join('');
 $('stats').innerHTML=[['Monsters defeated',state.totalKills],['Dungeons cleared',state.totalClears],['Expeditions departed',state.trips],['Retreats',state.retreats],['Gold earned',state.totalGold],['Items recovered',state.lootCount],['Experience earned per hero',state.totalXP],['Simulated adventure time',Math.floor(state.seconds/60)+'m '+state.seconds%60+'s']].map(([a,b])=>'<div class="stat-row"><span>'+a+'</span><strong>'+ (typeof b==='number'?fmt(b):b)+'</strong></div>').join('')}
function renderCodex(){let entries=E.DUNGEONS.flatMap((d,i)=>[...d.enemies.map(n=>({n,i,b:false})),{n:d.boss,i,b:true}]);$('codexCount').textContent=entries.filter(x=>state.kills[x.n]).length+' / '+entries.length+' DISCOVERED';$('codexList').innerHTML=entries.map(x=>{let k=state.kills[x.n]||0;return '<article class="panel card '+(!k?'locked':'')+'"><div class="card-heading"><canvas class="portrait" width="55" height="55" data-monster="'+x.i+':'+Number(x.b)+'"></canvas><div><h3>'+(k?esc(x.n):'Unknown creature')+'</h3><div class="tag">'+(x.b?'BOSS · ':'')+E.DUNGEONS[x.i].land+'</div></div></div><div class="desc">'+fmt(k)+' defeated · '+(k>=50?'All milestones completed':k>=10?'Next: 50 kills (+3 Ember)':'Next: 10 kills (+1 Ember)')+'</div>'+meter(k,k>=10?50:10)+'</article>'}).join('')}
function render(){header();({adventure:renderAdventure,dungeons:renderDungeons,party:renderParty,bag:renderBag,camp:renderCamp,codex:renderCodex}[activeTab])();paintIcons()}
function refresh(message){if(message)notify(message);save();render()}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(d.tab){showTab(d.tab);return}
 if(d.zone!==undefined){if(E.selectZone(state,+d.zone)){refresh('Route queued for next trip.');showTab('adventure')}return}
 if(d.skill){let [id,k]=d.skill.split(':');if(E.buySkill(state,id,+k))refresh('Mastery increased.');return}
 if(d.train){if(E.train(state,d.train))refresh('Mastery point gained.');return}
 if(d.equip){if(E.equip(state,+d.equip))refresh('Equipment updated.');return}
 if(d.sell){if(E.sell(state,+d.sell))refresh('Equipment sold.');return}
 if(d.bless){if(E.buyBless(state,d.bless))refresh('Permanent blessing upgraded.');return}
});
$('pauseBtn').onclick=()=>{state.running=!state.running;lastTick=Date.now();refresh(state.running?'Expedition resumed.':'Expedition paused.')};
$('speedBtn').onclick=()=>{state.speed=state.speed===1?2:state.speed===2?4:1;refresh('Battle speed: '+state.speed+'×')};
$('routeBtn').onclick=()=>showTab('dungeons');$('autoRouteBtn').onclick=()=>{E.setAutoRoute(state,!state.autoRoute);refresh(state.autoRoute?'Automatic expeditions enabled.':'Farming the current dungeon.')};$('autoRouteMap').onclick=()=>{E.setAutoRoute(state,true);refresh('Automatic expeditions enabled.')};
$('autoEquipBtn').onclick=()=>{state.autoEquip=!state.autoEquip;refresh('Automatic equipment '+(state.autoEquip?'enabled.':'disabled.'))};
$('settings').onclick=()=>{$('settingsDialog').showModal()};$('closeSettings').onclick=()=>$('settingsDialog').close();
$('offlineClose').onclick=()=>$('offlineDialog').close();
$('exportBtn').onclick=()=>{save();const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='emberveil-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);notify('Save exported.')};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async()=>{try{let f=$('importFile').files[0];if(!f)return;let s=JSON.parse(await f.text());if(!E.valid(s))throw Error('Invalid file');if(!confirm('Replace your current adventure with this save?'))return;state=E.migrate(s);state.savedAt=Date.now();lastTick=Date.now();refresh('Save imported.');$('settingsDialog').close();showTab('adventure')}catch(e){notify('Invalid or incompatible save file.')}finally{$('importFile').value=''}};
$('resetBtn').onclick=()=>{if(confirm('Reset all levels, loot, dungeon unlocks and blessings? This cannot be undone.')){state=E.initial();lastTick=Date.now();refresh('New adventure started.');$('settingsDialog').close();showTab('adventure')}};
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();hiddenAt=Date.now()}else{if(hiddenAt)backendElapsed(Date.now()-hiddenAt);hiddenAt=0;lastTick=Date.now();render()}});
window.addEventListener('pagehide',()=>{if(!document.hidden)save()});
setInterval(()=>{if(document.hidden)return;let now=Date.now(),elapsed=now-lastTick,steps=Math.floor(elapsed/1000);if(steps<1)return;lastTick+=steps*1000;if(steps>20){backendElapsed(elapsed);lastTick=now;render();return}if(state.running){for(let i=0;i<steps*state.speed;i++)lastResult=E.tick(state);if(lastResult?.damage){animAt=now;let e=$('battleFloat');e.textContent='−'+lastResult.damage;e.classList.remove('show');void e.offsetWidth;e.classList.add('show')}render()}if(now-lastSave>=5000)save()},200);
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
 ['#211b2e','#493049','#7a5267','#302437','#4c3b46','#9d6f87','#d1a2a9','#2f1b33']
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
 if(t===0){poly(c,[[-17,3],[-19,-9],[-13,-17],[-6,-22],[0,-19],[7,-26],[15,-17],[19,-5],[15,4]],out);poly(c,[[-15,2],[-17,-9],[-11,-16],[-4,-18],[0,-15],[7,-22],[13,-15],[17,-4],[12,3]],p[5]);rect(c,-9,-12,5,4,p[6]);rect(c,1,-12,5,4,p[6]);rect(c,-12,-5,5,2,p[7]);rect(c,6,-5,4,2,p[7]);if(boss){rect(c,-16,-27,6,32,p[3]);rect(c,11,-31,6,36,p[3]);rect(c,-21,-29,17,6,p[5]);rect(c,6,-32,18,6,p[5]);}}
 else if(t===1||t===2||t===5){poly(c,[[-15,2],[-13,-15],[-9,-23],[-5,-31],[6,-31],[12,-23],[14,-12],[17,3]],out);poly(c,[[-12,1],[-10,-15],[-6,-22],[-3,-28],[5,-28],[9,-21],[11,-9],[14,1]],p[5]);rect(c,-6,-24,12,10,p[3]);rect(c,-5,-21,3,3,p[6]);rect(c,1,-21,3,3,p[6]);rect(c,-9,-12,18,3,p[7]);poly(c,[[10,-10],[20,-22],[22,-18],[14,0]],p[6]);if(boss){rect(c,-11,-32,22,4,p[6]);rect(c,-10,-37,5,5,p[6]);rect(c,-2,-39,4,7,p[6]);rect(c,7,-37,4,5,p[6]);}}
 else{poly(c,[[-19,0],[-16,-16],[-10,-22],[-13,-31],[-4,-25],[6,-26],[17,-34],[13,-21],[19,-17],[18,2]],out);poly(c,[[-16,0],[-13,-15],[-7,-21],[-11,-27],[-3,-22],[6,-23],[15,-30],[11,-19],[16,-15],[15,0]],p[5]);rect(c,-9,-15,5,4,p[6]);rect(c,4,-15,5,4,p[6]);rect(c,-4,-5,8,3,p[7]);if(boss){poly(c,[[-14,-12],[-32,-28],[-25,-3],[-13,2]],p[3]);poly(c,[[14,-12],[32,-28],[25,-3],[13,2]],p[3]);}}
 c.restore()
}
function paintIcons(){document.querySelectorAll('.screen.active canvas[data-portrait]').forEach(cv=>{let c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.imageSmoothingEnabled=false;heroSprite(c,cv.dataset.portrait,cv.width/2,cv.height-6,cv.width/54)});document.querySelectorAll('.screen.active canvas[data-terrain]').forEach(cv=>{let c=cv.getContext('2d');c.imageSmoothingEnabled=false;terrain(c,+cv.dataset.terrain,cv.width,cv.height)});document.querySelectorAll('.screen.active canvas[data-monster]').forEach(cv=>{let c=cv.getContext('2d'),[t,b]=cv.dataset.monster.split(':').map(Number);c.clearRect(0,0,cv.width,cv.height);enemySprite(c,t,!!b,cv.width/2,cv.height-8,.86)})}
/* Overworld and room exploration are original map layouts, driven by engine phases. */
const scene=$('battleCanvas'),ctx=scene.getContext('2d'),worldCv=$('worldMapCanvas'),worldCtx=worldCv.getContext('2d');
const roomCenters=[[43,43],[118,43],[193,43],[193,105],[118,105]];
const entry=[10,43];
function path(c,points,color,width){c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.stroke()}
function lerp(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function onPath(points,t){t=Math.max(0,Math.min(1,t));if(points.length===1)return points[0];const d=points.slice(1).map((b,i)=>Math.hypot(b[0]-points[i][0],b[1]-points[i][1]));let target=t*d.reduce((a,b)=>a+b,0);for(let i=0;i<d.length;i++){if(target<=d[i])return lerp(points[i],points[i+1],d[i]?target/d[i]:0);target-=d[i]}return points[points.length-1]}
function label(c,str,x,y,color='#ece6c8',size=5.8){c.font='bold '+size+'px system-ui';c.textAlign='center';c.fillStyle='#13201ee8';let w=c.measureText(str).width;rect(c,x-w/2-2,y-size+1,w+4,size+2,'#182320d9');c.fillStyle=color;c.fillText(str,x,y);c.textAlign='left'}
function tree(c,x,y,col='#416d51'){rect(c,x-1,y,2,4,'#5c4834');poly(c,[[x-5,y+1],[x,y-9],[x+5,y+1]],'#233f35');poly(c,[[x-4,y-1],[x,y-8],[x+4,y-1]],col);rect(c,x-1,y-4,2,2,'#69925b')}
function mountain(c,x,y){poly(c,[[x-10,y+6],[x-2,y-13],[x+11,y+6]],'#55646d');poly(c,[[x-6,y-3],[x-2,y-13],[x+4,y-3],[x,y-5]],'#d2d3bc');poly(c,[[x-2,y-13],[x+11,y+6],[x+1,y+4]],'#384d55')}
function landmark(c,x,y,i,locked){const col=locked?'#777d79':PALETTES[i][5],base=locked?'#37413f':'#b3baa0';rect(c,x-8,y-8,16,13,'#1c312d');rect(c,x-7,y-7,14,11,base);rect(c,x-9,y-11,4,10,col);rect(c,x+5,y-11,4,10,col);poly(c,[[x-10,y-11],[x-7,y-15],[x-4,y-11]],'#b4775b');poly(c,[[x+4,y-11],[x+7,y-15],[x+10,y-11]],'#b4775b');rect(c,x-3,y-2,6,6,'#263631');rect(c,x-2,y-1,4,5,locked?'#454e48':'#e7c37c');if(locked)rect(c,x-1,y,2,2,'#282d31')}
function routeTo(z){const p=E.WORLD_POINTS[z],town=E.TOWN;return [town,[town[0]+15,town[1]-12],[p[0]-8,p[1]+15],p]}
const names=['Mosslight','Moonwell','Catacombs','Cinderpeak','Observatory','Sunless Throne'];
function worldBase(c){let seed=191;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
rect(c,0,0,240,150,'#45664a');poly(c,[[0,0],[113,0],[124,60],[79,92],[0,78]],'#365a45');poly(c,[[133,0],[240,0],[240,81],[182,76],[150,43]],'#686a56');poly(c,[[132,88],[240,69],[240,150],[106,150]],'#48596c');poly(c,[[0,80],[81,73],[111,150],[0,150]],'#58775a');
for(let i=0;i<380;i++){let x=rnd()*240,y=rnd()*150;rect(c,x,y,2+rnd()*3,1,i%3?'#93a97a22':'#203d332e')}
path(c,[[124,-10],[113,20],[132,44],[121,66],[91,87],[88,108],[98,151]],'#31545c',10);path(c,[[124,-10],[113,20],[132,44],[121,66],[91,87],[88,108],[98,151]],'#739ca0',5);path(c,[[123,-10],[112,20],[131,44],[120,66],[90,87],[87,108],[97,151]],'#9bc2b5',1.25);
for(let i=0;i<64;i++){let x=7+rnd()*104,y=7+rnd()*126;if(E.WORLD_POINTS.concat([E.TOWN]).some(p=>Math.hypot(p[0]-x,p[1]-y)<15))continue;tree(c,x,y,i%3?'#426f4d':'#6d905d')}
for(let i=0;i<14;i++){let x=138+rnd()*99,y=10+rnd()*50;if(E.WORLD_POINTS.some(p=>Math.hypot(p[0]-x,p[1]-y)<15))continue;mountain(c,x,y)}
for(let i=0;i<22;i++){let x=137+rnd()*96,y=78+rnd()*60;if(E.WORLD_POINTS.some(p=>Math.hypot(p[0]-x,p[1]-y)<15))continue;rect(c,x,y,2,5,'#8499a1');rect(c,x-1,y+2,4,1,'#b9c6b0')}
E.WORLD_POINTS.forEach((p,i)=>{path(c,routeTo(i),'#34483b',5);path(c,routeTo(i),i<=state.unlocked?'#b39b6b':'#7e8a6a',3)});
let [tx,ty]=E.TOWN;for(let [dx,dy] of [[-8,-7],[3,-10],[7,1],[-6,2]]){rect(c,tx+dx-3,ty+dy-4,7,6,'#cfb88c');poly(c,[[tx+dx-5,ty+dy-4],[tx+dx,ty+dy-9],[tx+dx+5,ty+dy-4]],'#8e4d42');rect(c,tx+dx,ty+dy,2,3,'#574837')}
rect(c,tx-1,ty-17,2,8,'#d7c4a0');rect(c,tx+1,ty-17,6,3,'#d9c26b');
label(c,'Lantern Refuge',tx,ty+13,'#f6db9b',6.2);
E.WORLD_POINTS.forEach(([x,y],i)=>{let locked=i>state.unlocked;landmark(c,x,y,i,locked);if(i===state.zone){c.strokeStyle='#f5d48d';c.lineWidth=1;c.strokeRect(x-11,y-17,22,23)}label(c,names[i],x,y+12,locked?'#c1c6bf':state.clears[i]?'#a4edbc':'#f1e0ab',5.6);if(state.clears[i])label(c,'✓',x+12,y-11,'#9ce7b0',6)});
c.fillStyle='#162c2ee8';c.fillRect(0,0,240,10);c.font='bold 5.9px system-ui';c.fillStyle='#d5e1bb';c.fillText('MOSSWOOD',6,7);c.fillText('ASHEN MARCH',101,7);c.fillText('VEIL BEYOND',190,7);
}
function roomMap(c,t){let p=PALETTES[t],centers=roomCenters;rect(c,0,0,240,150,'#0c181e');let seed=37+t;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<200;i++){let x=rnd()*240,y=rnd()*150;rect(c,x,y,2,2,'#1e303666')}
path(c,[entry,...centers],p[3],13);path(c,[entry,...centers],p[4],9);path(c,[entry,...centers],'#d5c49b33',1);
centers.forEach(([x,y],i)=>{const visited=i<state.stage||i===state.stage&&['loot','exit'].includes(state.phase)&&!state.failed,active=i===state.stage,discovered=i<=state.stage;
rect(c,x-29,y-24,58,48,discovered?p[3]:'#18272e');rect(c,x-26,y-21,52,42,discovered?p[4]:'#26353b');
for(let k=0;k<34;k++){let xx=x-24+rnd()*47,yy=y-19+rnd()*37;rect(c,xx,yy,3,1,discovered?p[5]+'3b':'#32424a')}
rect(c,x-24,y-19,4,4,p[5]);rect(c,x+21,y-19,4,4,p[5]);rect(c,x-24,y+16,4,4,p[5]);rect(c,x+21,y+16,4,4,p[5]);
if(active){c.strokeStyle='#e6c57b';c.lineWidth=1;c.strokeRect(x-28,y-23,56,46)}
if(visited){rect(c,x+13,y-15,6,5,'#8e7243');rect(c,x+12,y-16,8,2,'#d7b46a');label(c,'CLEARED',x,y+20,'#a3d6ae',5)}
else if(!discovered){label(c,i===4?'BOSS':'ROOM '+(i+1),x,y+3,'#879a99',6.5)}
else {label(c,i===4?'BOSS':'ROOM '+(i+1),x,y-14,'#e9d7ad',5.8)}
});
label(c,'EXIT',9,31,'#e8d093',5.2);rect(c,3,37,10,12,'#576c65');rect(c,5,39,6,8,'#e8c77b');
}
function phaseFraction(){if(!state.phaseTotal)return 1;let frac=state.running?Math.max(0,Math.min(.98,(Date.now()-lastTick)/1000*state.speed)):0;return Math.max(0,Math.min(1,(state.phaseTotal-state.phaseLeft+frac)/state.phaseTotal))}
function partyAt(c,point,scale=.4,combat=false){let elapsed=Date.now()-animAt,shift=combat&&state.running&&elapsed<250?2:0;let bob=state.running?Math.sin(Date.now()/140)*.8:0;let formation=combat?[[-5,3],[-13,-4],[-12,8],[-20,3]]:[[0,0],[-7,4],[-14,0],[-21,4]];for(let i=3;i>=0;i--){let h=state.heroes[i],o=formation[i];heroSprite(c,h.id,point[0]+o[0]+shift,point[1]+o[1]+bob,scale,h.hp<=0)}}
function drawWorld(c,party=true){worldBase(c);let pt=E.TOWN,frac=phaseFraction(),route=routeTo(state.zone);if(state.phase==='travel')pt=onPath(route,frac);else if(state.phase==='return')pt=onPath(route,1-frac);else if(state.phase!=='rest')pt=E.WORLD_POINTS[state.zone];if(party){partyAt(c,[pt[0]+3,pt[1]+13],.35);label(c,'PARTY',pt[0]-3,pt[1]+22,'#f3dea1',5.5)}}
function drawDungeon(c){let t=E.DUNGEONS[state.zone].terrain;roomMap(c,t);let p=roomCenters[state.stage],prev=state.stage?roomCenters[state.stage-1]:entry,f=phaseFraction(),pt=p;if(state.phase==='explore')pt=lerp(prev,[p[0]-1,p[1]+7],f);if(state.phase==='exit')pt=onPath([entry,...roomCenters.slice(0,state.stage+1)],1-f);if(state.phase==='fight'){pt=[p[0]+1,p[1]+9];enemySprite(c,t,state.enemy.boss,p[0]+17,p[1]+7,state.enemy.boss?.65:.42);if(Date.now()-animAt<170&&lastResult?.damage){rect(c,p[0]+11,p[1]-5,9,2,'#fff2b6');rect(c,p[0]+15,p[1]-9,2,10,'#fff2b6')}}if(state.phase==='loot'){pt=[p[0]+2,p[1]+8];rect(c,p[0]+13,p[1]+6,8,6,'#a77c40');rect(c,p[0]+12,p[1]+4,10,3,'#f5d482');rect(c,p[0]+16,p[1]+7,2,2,'#fff2bf')}partyAt(c,pt,.42,state.phase==='fight')}
let lastDraw=0;
function draw(now=0){if(!document.hidden&&now-lastDraw>65){lastDraw=now;const mapMode=['travel','return','rest'].includes(state.phase);if(activeTab==='adventure'){ctx.save();ctx.scale(2,2);ctx.imageSmoothingEnabled=false;mapMode?drawWorld(ctx):drawDungeon(ctx);ctx.restore()}else if(activeTab==='dungeons'){worldCtx.save();worldCtx.scale(2,2);worldCtx.imageSmoothingEnabled=false;drawWorld(worldCtx);worldCtx.restore()}}requestAnimationFrame(draw)}
render();save();requestAnimationFrame(draw);
