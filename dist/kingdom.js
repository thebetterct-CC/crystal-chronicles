'use strict'
const D23=window.Dominion
let view23='land',site23=0,moving23=false,last23=null
const loc23=[[22,43],[23,65],[37,66],[37,43],[63,43],[50,70],[78,43],[77,65],[63,66]]
function cmd23(key,label,v='',disabled=false,cls='secondary'){
 return '<button class="'+cls+' compact" data-realm="'+key+'" data-value="'+v+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
}
function cost23(c){
 return c.map((v,i)=>v?'<span class="'+((i?state.dominion.stock[i-1]:state.gold)<v?'short':'')+'">'+fmt(v)+' '+(['gold',...D23.resources][i])+'</span>':'').filter(Boolean).join(' · ')
}
function sprite23(n,scale=1){
 if(n>=6&&n<9)return '<i class="sprite23 arc31" style="background-position:'+(n-6)*50+'% 0;transform:scale('+scale+')"></i>'
 if(n>=9)n-=3
 return '<i class="sprite23" style="background-position:'+n%3*50+'% '+Math.floor(n/3)*50+'%;transform:scale('+scale+')"></i>'
}
function map23(d){
 return loc23.map(([x,y],i)=>{
  const p=d.plots[i],name=p?D23.names[p.k]:!d.open[i/3|0]&&i%3===2?'Expand':'Build'
  const label=name+(p?' · '+p.lv:'')
  return '<button style="left:'+x+'%;top:'+y+'%" class="plot23 crest'+Math.floor((p?.lv||0)/10)+' '+(i===site23?'chosen':'')+'" data-realm="site" data-value="'+i+'" aria-label="'+label+'">'+(p?sprite23(p.k,.86+.035*Math.min(10,p.lv))+(p.lv>=3?'<i class="annex23">'+sprite23(p.k)+'</i>':''):'<b>＋</b>')+'<span>'+label+'</span></button>'
 }).join('')+'<button class="garden23" aria-label="Change plaza decoration" data-realm="art">'+sprite23(d.art+9)+'</button><button class="keep23" data-realm="palace">Sunheart Castle</button>'
}
function inspect23(d){
 const i=site23,w=Math.floor(i/3),p=d.plots[i],cost=D23.price(d,i)
 let out='<div class="eyebrow">'+D23.wards[w]+'</div>'
 if(moving23)return out+'<h3>Move '+D23.names[p.k]+'</h3><p>Select a plot to relocate or swap buildings for free.</p>'+cmd23('move','Cancel move')
 out+='<p>+25% '+D23.special[w].map(k=>D23.resources[k-1]).join(' & ')+' production here</p>'
 if(!p){
  if(i%3===2&&!d.open[w])return out+'<h3>Extend the ridge</h3><p>Open a new building plot.</p><p>'+cost23(D23.expansion)+'</p>'+cmd23('expand','Open plot',w,!D23.can(state,D23.expansion),'primary')
  return out+'<h3>Choose a building</h3><p>'+cost23(cost)+'</p><div class="plans23">'+D23.names.map((n,k)=>k>=6&&D23.has(d,k)?'':cmd23('build',n,k,!D23.can(state,cost))).join('')+'</div>'
 }
 const work=D23.works(d,i)
 out+='<h3>'+D23.names[p.k]+' · Lv. '+p.lv+'</h3>'
 if(p.k>0&&p.k<6)out+='<small>'+Trades.names[p.k-1]+' · '+Trades.crewRate(d,p.k-1)+' XP/min across the city</small>'
 if(p.k===8)out+='<small>Circuits expand at Lv. 10 and 20. Finish the current board first.</small>'
 if(p.k){
  out+='<p>'+(p.k>=6?rate31(d,p.k):+(D23.output(d,i)*4).toFixed(2)+' '+D23.resources[p.k-1]+' per minute')+'</p><div class="workers23">'+cmd23('work','−',-1,!p.w)+'<strong>'+p.w+' / '+(p.lv+2)+' workers</strong>'+cmd23('work','+',1,!D23.free(d)||p.w===p.lv+2)+'</div>'
 }else out+='<p>Homes for '+(8+p.lv*4)+' citizens. Each upgrade houses four more.</p>'
 if(work)out+='<div class="grade34"><b>Guild requirements</b><small>'+Trades.tools[work.trade]+' · Rank '+d.trades[work.trade].tool+' / '+work.tool+'</small><small>'+Trades.goods[work.material]+' · '+fmt(d.trades[work.material].goods)+' / '+work.goods+'</small></div>'
 out+=cost?'<p>'+cost23(cost)+'</p>'+cmd23('up','Upgrade to Lv. '+(p.lv+1),'',!D23.can(state,cost)||!!work&&!work.ready,'primary'):'<p>Fully upgraded</p>'
 if(work&&!work.ready)out+=cmd23('supply34',d.trades[work.trade].tool<work.tool?'Upgrade tool':'Gather materials',d.trades[work.trade].tool<work.tool?work.trade:work.material)
 if(p.housing)out+='<small>Annex · '+p.housing+' residents</small>'
 if(D23.canConvert(d,p))out+='<p>Convert this duplicate for free. Level, workers and housing carry over.</p>'+facilities31.map((n,j)=>D23.has(d,j+6)?'':cmd23('convert',D23.names[j+6],j+6)).join('')
 return out+cmd23('move','Move')+(p.k>=6?cmd23('arcana',facilities31[p.k-6],p.k):p.k?cmd23('trade','Practice '+Trades.names[p.k-1],p.k-1):'')
}
function renderRealm(){
 const D=D23,d=D.init(state)
 if(last23!==state){
  chosen31=6;hero31=0;resetForge();resetGuild();last23=state;view23='land';moving23=false;site23=0
  $('realm').innerHTML='<div class="head23"><h2>Skybound Dominion</h2><div id="tabs23"></div></div><div id="watch23" class="panel"></div><div id="stock23"></div><div id="city23" class="layout23"><div><div class="isle23"><div id="plots23"></div><div id="folk23"></div></div><div id="civic23" class="panel"></div></div><aside class="panel info23" id="info23"></aside></div><div id="mine23" class="layout23"></div>'
 }
 const land=view23==='land'
 $('palace').hidden=view23!=='palace';$('city23').hidden=!land;$('mine23').hidden=land||view23==='palace';$('stock23').hidden=view23==='palace'
 updateMarkup('tabs23',[['land','City'],['guild','Guilds'],['shop','Workshop'],['forge','Forge'],['arcana','Arcana'],['palace','Castle']].map(([k,n])=>cmd23(k,n,'',false,view23===k?'primary':'secondary')).join(''))
 const fight=state.phase==='fight',available=!d.delay&&D.can(state,D.cargo)
 updateMarkup('watch23','<button class="watchLink" data-tab="adventure"><b>⚔ '+esc(E.dungeonAt(state.zone).name)+' ›</b><span>'+(state.stall?'Recovery · ':'')+(fight?'Enemy '+Math.ceil(100*state.enemy.hp/state.enemy.maxHP)+'% HP':esc(state.phase))+'</span></button><div class="bars23">'+state.heroes.map(h=>'<div>'+esc(E.def(h).name)+meter(h.hp,E.stats(state,h).maxHP)+meter(h.mp,E.maxMP(h),'mp')+'</div>').join('')+'</div><div>'+cmd23('cargo',d.delay?'Resupply · '+d.delay+'s':'Send supplies','',!available)+'<small>25 Food · 10 Aether · +'+(25+5*Trades.milestone(d,3))+'% HP & MP · '+(120-15*Trades.milestone(d,0))+'s</small></div>')
 if(view23==='palace')return true
 const rates=D.rates(d)
 updateMarkup('stock23',D.resources.map((n,i)=>'<div><span>'+n+'</span><b>'+fmt(Math.floor(d.stock[i]))+'</b><small>+'+ +(rates[i]*4).toFixed(2)+'/min</small></div>').join(''))
 if(view23==='arcana'){renderArc31(d);return false}
 if(view23==='forge'){renderForge();return false}
 if(!land){renderGuild(d);return false}
 updateMarkup('plots23',map23(d))
 updateMarkup('folk23',Array.from({length:Math.min(18,d.pop)},(_,i)=>'<i style="--j:'+i+';animation-delay:-'+i*3.7+'s;animation-duration:'+(14+i%7)+'s"></i>').join(''))
 updateMarkup('info23',inspect23(d))
 const level=D.rank(d)
 updateMarkup('civic23','<div><h3>'+ (level>=270?'Crown of the skies':level>=210?'Astral metropolis':level>=150?'Imperial city':level>=100?'Royal capital':level>=55?'Skybound capital':level>=28?'High city':level>=14?'Market town':'Castle village')+'</h3><p>'+d.pop+' / '+D.capacity(d)+' residents · '+D.free(d)+' available workers</p><small>'+(d.pop>=D.capacity(d)?'Build or upgrade homes to grow.':'One arrival per minute for 10 Food with room to settle.')+'</small></div>'+cmd23('art',D.ornaments[d.art]+' ↻'))
 return false
}
$('realm').addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-realm]');if(!b||b.disabled||!state)return
 const {realm:k,value}=b.dataset,v=Number(value),d=state.dominion
 if(k==='arcana'){view23=k;moving23=false;if(v)chosen31=v}
 else if(k==='supply34'){view23=b.textContent==='Upgrade tool'?'shop':'guild';guildAction(d,'trade',v);return}
 else if(k==='hero31')hero31=v
 else if(['turn','study','bind','engrave'].includes(k)){
  const result=D23.arc(d,k,v,hero31)
  if(result!==true)notify(result||'Check your resources.')
 }
 else if(['land','guild','shop','forge','palace'].includes(k)){view23=k;moving23=false}
 else if(k==='site'){
  if(moving23&&site23!==v&&!D23.action(state,'move',site23,v))return notify('Open this plot before moving here.')
  site23=v;moving23=false
 }else if(k==='move')moving23=!moving23
 else if(['trade','play','tool','project'].includes(k)){guildAction(d,k,v);return}
 else if(!D23.action(state,k,k==='expand'?v:site23,v))return notify(k==='cargo'?'Party already fully supplied.':'Check your resources.')
 else if(k==='cargo')notify('Supplies delivered to the party.')
 refresh()
})

let chosen31=6,hero31=0
const facilities31=['Crystal Research','Enchanting','Resonance']
function rate31(d,k){
 const i=d.plots.findIndex(p=>p?.k===k)
 const amount=k===8?D23.echoes(d):D23.output(d,i)
 return i<0?'Unbuilt':amount+[' insight / min',' ink / min',amount===1?' echo / puzzle':' echoes / puzzle'][k-6]
}
function renderArc31(d){
 const D=D23,a=d.arcana,k=chosen31,j=k-6
 const rail=facilities31.map((n,i)=>'<button class="skill24" data-realm="arcana" data-value="'+(i+6)+'" aria-pressed="'+(i===j)+'"><div>'+sprite23(i+6)+'</div><div>'+n+'<small>'+rate31(d,i+6)+'</small></div></button>').join('')
 let body=''
 if(!D.has(d,k)){
  body='<p>'+['Study crystals to improve the whole party. Advanced ranks require echoes from the Belfry.','Produce ink and bind a rune to each hero. Gear rolls stay fixed.','Rotate conduits to power the lattice and earn echoes for research.'][j]+'</p><p>Build the '+D.names[k]+' on a vacant city plot or convert a duplicate building.</p>'+cmd23('land','Return to city')
 }else if(k===6){
  body='<p>Permanent bonuses for all four heroes. Earn echoes at the Echo Belfry.</p>'+D.effects.map((n,i)=>{
   const rank=a.studies[i],c=D.studyCost(rank),pct=i===1?1:2
   const req='Archive Lv. '+c.lv+' · '+fmt(c.insight)+' insight · '+fmt(c.aether)+' aether'+(c.echo?' · '+fmt(c.echo)+' echoes':'')
   return '<div class="row31"><div>'+n+' · Rank '+rank+' · +'+rank*pct+'%<small>'+(rank===20?'Complete':req)+'</small></div>'+(rank===20?'◆':cmd23('study','Study +'+pct+'%',i,D.facility(d,6)<c.lv||a.insight<c.insight||d.stock[4]<c.aether||a.echo<c.echo))+'</div>'
  }).join('')
 }else if(k===7){
  body='<p>One rune per hero, across all jobs. Replacing a rune costs 3 ink and 5 aether. Equipment is unchanged.</p>'+state.heroes.map((h,i)=>cmd23('hero31',esc(E.def(h).name)+' · '+D.runeNames[a.runes[i]],i,false,i===hero31?'primary':'secondary')).join('')+
  D.runeNames.map((n,i)=>{
   const j=i-1,rank=a.engravings[j],active=a.runes[hero31]===i
   const bind=cmd23('bind',active?'Active':i?'Bind':'Remove',i,active||!!i&&(a.ink<3||d.stock[4]<5))
   if(!i)return '<div class="row31">Unbound'+bind+'</div>'
   const c=D.runeCost(rank)
   return '<div class="row31"><div><b>'+n+' · Rank '+rank+'</b> · +'+D.runeValue(a,j)+'% '+D.effects[j]+'<small>'+(rank===10?'Fully engraved':'Atelier Lv. '+c.lv+' · '+fmt(c.ink)+' ink · '+fmt(c.aether)+' aether · '+c.goods+' '+Trades.goods[D.runeTrade[j]])+'</small></div><div>'+bind+(rank<10?cmd23('engrave','Engrave +'+(i===2?0.5:2)+'%',j,!D.runeReady(d,j,c)):'')+'</div></div>'
  }).join('')+'<small>Engraving strengthens this rune for every wearer, including future bindings.</small>'
 }else{
  const grid=a.grid??=D.lattice(Math.random,D.width(d)),lit=D.lit(grid)
  body='<div class="split24"><div class="grid31" style="grid-template-columns:repeat('+Math.sqrt(grid.length)+',1fr)">'+grid.map((m,i)=>{
   const lines=['M25 25V0','M25 25H50','M25 25V50','M25 25H0'].filter((_,b)=>m&(1<<b)).join('')
   return '<button aria-label="Rotate tile '+(i+1)+(lit.has(i)?', powered':', unlit')+'" data-realm="turn" data-value="'+i+'" class="'+(lit.has(i)?'lit31':'')+'"><svg viewBox="0 0 50 50"><path d="'+lines+'" fill="none" stroke="currentColor" stroke-width="5"/><path fill="'+(i?'currentColor':'#ffe187')+'" d="M25 15L33 25 25 35 17 25Z"/></svg></button>'
  }).join('')+'</div><div><h3>Crystal circuit</h3><p>Tap tiles to rotate them clockwise. Connect every crystal to the gold source in the top left. Powered paths glow cyan. Larger circuits unlock at Belfry levels 10 and 20 for double and triple echoes.</p><small>'+rate31(d,k)+' · '+a.solved+' solved</small></div></div>'
 }
 updateMarkup('mine23','<div class="rail24 arcRail31">'+rail+'</div><section class="panel inside24"><div class="row31"><h3>'+D.names[k]+'</h3><small>'+fmt(a.insight)+' insight · '+fmt(a.ink)+' ink · '+fmt(a.echo)+' echoes</small></div>'+body+'</section>')
}
