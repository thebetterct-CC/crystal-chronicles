'use strict';
const E=window.EmberEngine,$=id=>document.getElementById(id),fmt=n=>Math.round(n).toLocaleString(),esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state,activeTab='adventure',lastTick=Date.now(),lastSave=Date.now(),toastTimer,hiddenAt=0,animAt=0,lastResult=null;
function load(){try{let data=JSON.parse(localStorage.getItem(E.SAVE_KEY));if(E.valid(data))return data}catch{}return E.initial()}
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
 $('regionName').textContent=d.region;$('dungeonName').textContent=d.name;$('difficulty').textContent='LV. '+d.lvl;$('encounterName').textContent=state.recovery?'Recovering · '+state.recovery+'s':'Encounter '+(state.stage+1)+' of 5'+(e.boss?' · BOSS':'');
 $('enemyName').textContent=e.name+(e.boss?' · BOSS':'');$('enemyHP').style.width=pct(e.hp,e.maxHP);$('enemyHPText').textContent=fmt(Math.max(0,e.hp))+' / '+fmt(e.maxHP)+' HP';$('zoneLabel').textContent=d.land.toUpperCase();$('turnLabel').textContent=state.recovery?'RETREAT':'ROUND '+(state.round+1);
 $('runStatus').textContent=state.running?'● Adventuring':'Ⅱ Paused';$('runStatus').classList.toggle('paused',!state.running);$('pauseBtn').textContent=state.running?'Ⅱ Pause':'▶ Resume';$('speedBtn').textContent='Speed: '+state.speed+'×';
 $('encounterPips').innerHTML=Array.from({length:5},(_,i)=>'<div class="pip '+(i<state.stage?'done':i===state.stage?'current':'')+'" title="Encounter '+(i+1)+'"></div>').join('');
 $('partyMini').innerHTML=state.heroes.map(h=>{let st=E.stats(state,h),def=E.def(h);return '<div class="hero-mini">'+portrait(h)+'<div class="hero-info"><div class="hero-line"><strong>'+def.name+'</strong><span>Lv. '+h.level+'</span></div>'+meter(h.hp,st.maxHP)+'<div class="hero-sub"><span>'+def.job+'</span><span>'+fmt(h.hp)+' / '+fmt(st.maxHP)+' HP</span></div></div></div>'}).join('');
 $('combatLog').innerHTML=state.log.slice(0,8).map(x=>'<div class="log-line '+esc(x.type)+'">'+esc(x.text)+'</div>').join('');
 $('chapterTitle').textContent=d.story;$('chapterText').textContent=d.text;$('battleHint').textContent=state.recovery?'The party is recovering. All permanent progress is safe.':state.unlocked>state.zone?'A new dungeon is available! Change dungeon when ready.':'Your party explores automatically. Bosses unlock new dungeons.';
}
function renderDungeons(){ $('dungeonCount').textContent=(state.unlocked+1)+' / '+E.DUNGEONS.length+' UNLOCKED';$('dungeonList').innerHTML=E.DUNGEONS.map((d,i)=>'<article class="panel card '+(i>state.unlocked?'locked':i===state.zone?'selected':'')+'"><div class="card-heading"><canvas class="portrait" width="70" height="70" data-terrain="'+d.terrain+'"></canvas><div><span class="tag">'+esc(d.land)+' · LV. '+d.lvl+'</span><h3>'+esc(d.name)+'</h3><div class="subtle">'+(state.clears[i]?fmt(state.clears[i])+' clears':i>state.unlocked?'Locked':'Not yet conquered')+'</div></div></div><div class="desc">'+esc(d.desc)+'</div><button class="'+(i===state.zone?'secondary':'primary')+'" data-zone="'+i+'" '+(i>state.unlocked||i===state.zone?'disabled':'')+'>'+(i===state.zone?'Current expedition':i>state.unlocked?'Clear previous dungeon':'Depart')+'</button></article>').join('')}
function gearDesc(g){return g.slot==='weapon'?'+'+g.atk+' ATK':'+'+g.def+' DEF · +'+g.hp+' HP'}
function renderParty(){ $('partyList').innerHTML=state.heroes.map(h=>{let d=E.def(h),st=E.stats(state,h);return '<article class="panel hero-card"><div class="card-heading">'+portrait(h,54)+'<div class="card-info"><h3>'+d.name+' <span class="subtle">Lv. '+h.level+'</span></h3><div class="tag">'+d.job+' · '+d.ability+'</div></div><div class="difficulty">'+h.points+' MP</div></div>'+meter(h.xp,E.xpNeed(h),'xp')+'<div class="subtle">'+fmt(h.xp)+' / '+fmt(E.xpNeed(h))+' XP to next level</div><div class="stats"><div class="stat-cell"><small>HP</small><strong>'+fmt(st.maxHP)+'</strong></div><div class="stat-cell"><small>ATTACK</small><strong>'+fmt(st.atk)+'</strong></div><div class="stat-cell"><small>DEFENSE</small><strong>'+fmt(st.def)+'</strong></div></div><div class="subtle">Weapon: '+(h.gear.weapon?esc(h.gear.weapon.name)+' ('+gearDesc(h.gear.weapon)+')':'Starter weapon')+'</div><div class="subtle">Armor: '+(h.gear.armor?esc(h.gear.armor.name)+' ('+gearDesc(h.gear.armor)+')':'Starter armor')+'</div><div class="skill-grid">'+d.skills.map((sk,j)=>'<div class="skill"><div><strong>'+sk[0]+' · '+h.skills[j]+'</strong><small>'+sk[1]+'</small></div><button class="secondary" data-skill="'+h.id+':'+j+'" '+(h.points<1?'disabled':'')+'>+ Rank</button></div>').join('')+'</div><button class="primary wide" data-train="'+h.id+'" '+(state.gold<E.trainCost(h)?'disabled':'')+'>Train +1 MP · '+fmt(E.trainCost(h))+' gold</button></article>'}).join('')}
function renderBag(){ $('bagCount').textContent=state.bag.length+' / 60 ITEMS';$('autoEquipBtn').textContent='Auto-equip: '+(state.autoEquip?'ON':'OFF');$('bagList').innerHTML=state.bag.length?state.bag.slice().reverse().map(g=>{let h=state.heroes.find(x=>x.id===g.hero),cur=h.gear[g.slot],diff=E.gearScore(g)-E.gearScore(cur);return '<article class="panel card"><div class="card-heading"><div class="item-icon '+g.rarity+'-item">'+(g.slot==='weapon'?'⚔':'♜')+'</div><div><h3 class="'+g.rarity+'-item">'+esc(g.name)+'</h3><div class="tag">'+g.rarity.toUpperCase()+' · LV. '+g.level+' · '+E.def(h).name+'</div></div></div><div class="desc">'+gearDesc(g)+' · '+(diff>0?'Upgrade':diff<0?'Weaker than equipped':'Equal equipment')+'</div><div class="actions"><button class="primary" data-equip="'+g.id+'">Equip</button><button class="secondary" data-sell="'+g.id+'">Sell · '+E.value(g)+' gold</button></div></article>'}).join(''):'<div class="panel empty">No unequipped items yet. Keep adventuring to discover loot.</div>'}
function renderCamp(){ $('campList').innerHTML=E.BLESSINGS.map(b=>{let r=state.bless[b.id],cost=E.blessingCost(state,b.id);return '<article class="panel card"><div class="card-heading"><div class="item-icon">'+b.icon+'</div><div><h3>'+b.name+'</h3><span class="tag">RANK '+r+' / '+b.max+'</span></div></div><div class="desc">'+b.desc+'</div><button class="primary" data-bless="'+b.id+'" '+(r>=b.max||state.ember<cost?'disabled':'')+'>'+(r>=b.max?'Max rank':'Upgrade · '+cost+' Ember')+'</button></article>'}).join('');
 $('stats').innerHTML=[['Monsters defeated',state.totalKills],['Dungeons cleared',state.totalClears],['Gold earned',state.totalGold],['Items recovered',state.lootCount],['Experience earned per hero',state.totalXP],['Simulated adventure time',Math.floor(state.seconds/60)+'m '+state.seconds%60+'s']].map(([a,b])=>'<div class="stat-row"><span>'+a+'</span><strong>'+ (typeof b==='number'?fmt(b):b)+'</strong></div>').join('')}
function renderCodex(){let entries=E.DUNGEONS.flatMap((d,i)=>[...d.enemies.map(n=>({n,i,b:false})),{n:d.boss,i,b:true}]);$('codexCount').textContent=entries.filter(x=>state.kills[x.n]).length+' / '+entries.length+' DISCOVERED';$('codexList').innerHTML=entries.map(x=>{let k=state.kills[x.n]||0;return '<article class="panel card '+(!k?'locked':'')+'"><div class="card-heading"><canvas class="portrait" width="55" height="55" data-monster="'+x.i+':'+Number(x.b)+'"></canvas><div><h3>'+(k?esc(x.n):'Unknown creature')+'</h3><div class="tag">'+(x.b?'BOSS · ':'')+E.DUNGEONS[x.i].land+'</div></div></div><div class="desc">'+fmt(k)+' defeated · '+(k>=50?'All milestones completed':k>=10?'Next: 50 kills (+3 Ember)':'Next: 10 kills (+1 Ember)')+'</div>'+meter(k,k>=10?50:10)+'</article>'}).join('')}
function render(){header();({adventure:renderAdventure,dungeons:renderDungeons,party:renderParty,bag:renderBag,camp:renderCamp,codex:renderCodex}[activeTab])();paintIcons()}
function refresh(message){if(message)notify(message);save();render()}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(d.tab){showTab(d.tab);return}
 if(d.zone!==undefined){if(E.selectZone(state,+d.zone)){refresh('Expedition selected.');showTab('adventure')}return}
 if(d.skill){let [id,k]=d.skill.split(':');if(E.buySkill(state,id,+k))refresh('Mastery increased.');return}
 if(d.train){if(E.train(state,d.train))refresh('Mastery point gained.');return}
 if(d.equip){if(E.equip(state,+d.equip))refresh('Equipment updated.');return}
 if(d.sell){if(E.sell(state,+d.sell))refresh('Equipment sold.');return}
 if(d.bless){if(E.buyBless(state,d.bless))refresh('Permanent blessing upgraded.');return}
});
$('pauseBtn').onclick=()=>{state.running=!state.running;lastTick=Date.now();refresh(state.running?'Expedition resumed.':'Expedition paused.')};
$('speedBtn').onclick=()=>{state.speed=state.speed===1?2:state.speed===2?4:1;refresh('Battle speed: '+state.speed+'×')};
$('routeBtn').onclick=()=>showTab('dungeons');
$('autoEquipBtn').onclick=()=>{state.autoEquip=!state.autoEquip;refresh('Automatic equipment '+(state.autoEquip?'enabled.':'disabled.'))};
$('settings').onclick=()=>{$('settingsDialog').showModal()};$('closeSettings').onclick=()=>$('settingsDialog').close();
$('offlineClose').onclick=()=>$('offlineDialog').close();
$('exportBtn').onclick=()=>{save();const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='emberveil-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);notify('Save exported.')};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async()=>{try{let f=$('importFile').files[0];if(!f)return;let s=JSON.parse(await f.text());if(!E.valid(s))throw Error('Invalid file');if(!confirm('Replace your current adventure with this save?'))return;state=s;state.savedAt=Date.now();lastTick=Date.now();refresh('Save imported.');$('settingsDialog').close();showTab('adventure')}catch(e){notify('Invalid or incompatible save file.')}finally{$('importFile').value=''}};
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
let scene=$('battleCanvas'),ctx=scene.getContext('2d'),bg=document.createElement('canvas');bg.width=240;bg.height=115;let terrainIndex=-1;
function draw(){if(activeTab==='adventure'&&!document.hidden){let t=E.DUNGEONS[state.zone].terrain;if(t!==terrainIndex){terrainIndex=t;terrain(bg.getContext('2d'),t)}
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.scale(2,2);ctx.drawImage(bg,0,0);
 let elapsed=Date.now()-animAt,shift=state.running&&elapsed<250?3-Math.abs(elapsed-125)/45:0,step=Math.sin(Date.now()/330)*.7;
 for(let i=0;i<state.heroes.length;i++){let h=state.heroes[i],x=[58,30,78,48][i]+shift,y=[90,75,73,103][i];heroSprite(ctx,h.id,x,y+((state.running&&h.hp>0)?step:0),.9,h.hp<=0)}
 let boss=state.enemy.boss;enemySprite(ctx,t,boss,175-shift,91+(state.running?step:0),boss?1.43:1.04);
 if(elapsed<180&&lastResult?.damage){rect(ctx,153,66,15,2,'#fff2b6');rect(ctx,160,58,2,18,'#fff2b6')}
 ctx.restore()}requestAnimationFrame(draw)}
render();save();requestAnimationFrame(draw);
