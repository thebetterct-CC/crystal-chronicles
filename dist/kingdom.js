'use strict'
const D23=window.Dominion
let view23='land',site23=0,moving23=false,result23='',last23=null
const loc23=[[22,43],[23,65],[37,66],[37,43],[63,43],[50,70],[78,43],[77,65],[63,66]]
function cmd23(key,label,v='',disabled=false,cls='secondary'){
 return '<button class="'+cls+' compact" data-realm="'+key+'" data-value="'+v+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
}
function cost23(c){
 return c.map((v,i)=>v?'<span class="'+((i?state.dominion.stock[i-1]:state.gold)<v?'short':'')+'">'+fmt(v)+' '+(['gold',...D23.resources][i])+'</span>':'').filter(Boolean).join(' · ')
}
function sprite23(n,scale=1){
 return '<i class="sprite23" style="background-position:'+n%3*50+'% '+Math.floor(n/3)*50+'%;transform:scale('+scale+')"></i>'
}
function map23(d){
 return loc23.map(([x,y],i)=>{
  const p=d.plots[i],name=p?D23.names[p.k]:!d.open[i/3|0]&&i%3===2?'Expand':'Build'
  const label=name+(p?' · '+p.lv:'')
  return '<button style="left:'+x+'%;top:'+y+'%" class="plot23 '+(i===site23?'chosen':'')+'" data-realm="site" data-value="'+i+'" aria-label="'+label+'">'+(p?sprite23(p.k,.86+.035*p.lv)+(p.lv>=3?'<i class="annex23">'+sprite23(p.k)+'</i>':''):'<b>＋</b>')+'<span>'+label+'</span></button>'
 }).join('')+'<button class="garden23" aria-label="Change plaza decoration" data-realm="art">'+sprite23(d.art+6)+'</button><button class="keep23" data-realm="palace">Sunheart Castle</button>'
}
function inspect23(d){
 const i=site23,w=Math.floor(i/3),p=d.plots[i],cost=D23.price(d,i)
 let out='<div class="eyebrow">'+D23.wards[w]+'</div>'
 if(moving23)return out+'<h3>Move '+D23.names[p.k]+'</h3><p>Select a plot to relocate or swap buildings for free.</p>'+cmd23('move','Cancel move')
 out+='<p>+25% '+D23.special[w].map(k=>D23.resources[k-1]).join(' & ')+' production here</p>'
 if(!p){
  if(i%3===2&&!d.open[w])return out+'<h3>Extend the ridge</h3><p>Open a new building plot.</p><p>'+cost23(D23.expansion)+'</p>'+cmd23('expand','Open plot',w,!D23.can(state,D23.expansion),'primary')
  return out+'<h3>Choose a building</h3><p>'+cost23(cost)+'</p><div class="plans23">'+D23.names.map((n,k)=>cmd23('build',n,k,!D23.can(state,cost))).join('')+'</div>'
 }
 out+='<h3>'+D23.names[p.k]+' · Lv. '+p.lv+'</h3>'
 if(p.k){
  out+='<p>'+D23.output(d,i)*4+' '+D23.resources[p.k-1]+' per minute</p><div class="workers23">'+cmd23('work','−',-1,!p.w)+'<strong>'+p.w+' / '+(p.lv+2)+' workers</strong>'+cmd23('work','+',1,!D23.free(d)||p.w===p.lv+2)+'</div>'
 }else out+='<p>Homes for '+(8+p.lv*4)+' citizens. Each upgrade houses four more.</p>'
 out+=cost?'<p>'+cost23(cost)+'</p>'+cmd23('up','Upgrade','',!D23.can(state,cost),'primary'):'<p>Fully upgraded</p>'
 return out+cmd23('move','Move')+(p.k===3?cmd23('mine','Enter mine'):'')
}
function mining23(d){
 const m=D23.board(d),stones=['Stone','Iron','Aether','Wood'],symbols=['◆','⬢','✦','▰']
 return '<div class="panel shaft23"><div class="eyebrow">SKYVEIN · SHAFT '+(d.depth+1)+'</div><h3>'+m.moves+' picks left · '+m.score+' points</h3><div class="gems23">'+m.cells.map((k,i)=>'<button class="gem23 ore'+k+'" aria-label="'+stones[k]+' tile '+(i+1)+'" data-realm="dig" data-value="'+i+'">'+symbols[k]+'</button>').join('')+'</div><strong role="status">'+(result23||'Choose a vein to begin')+'</strong></div><aside class="panel info23"><h3>Skyvein mines</h3><p>Tap a tile to collect every matching tile connected along its edges. New tiles fall from above.</p><p>Large veins earn more materials. Ten picks clear a shaft and pay an iron bonus based on your score.</p>'+stones.map((n,k)=>'<div class="key23"><b class="ore'+k+'">'+symbols[k]+'</b> '+n+'</div>').join('')+'<p>Best score · '+d.best+'<br>Mining yield · +'+Math.min(100,d.depth*2)+'%</p>'+cmd23('land','Return to city')+'</aside>'
}
function renderRealm(){
 const D=D23,d=D.init(state)
 if(last23!==state){
  last23=state;view23='land';moving23=false;site23=0;result23=''
  $('realm').innerHTML='<div class="head23"><h2>Skybound Dominion</h2><div id="tabs23"></div></div><div id="watch23" class="panel"></div><div id="stock23"></div><div id="city23" class="layout23"><div><div class="isle23"><div id="plots23"></div><div id="folk23"></div></div><div id="civic23" class="panel"></div></div><aside class="panel info23" id="info23"></aside></div><div id="mine23" class="layout23"></div>'
 }
 const land=view23==='land'
 $('palace').hidden=view23!=='palace';$('city23').hidden=!land;$('mine23').hidden=view23!=='mine';$('stock23').hidden=view23==='palace'
 updateMarkup('tabs23',[['land','City'],['mine','Mining'],['palace','Castle']].map(([k,n])=>cmd23(k,n,'',false,view23===k?'primary':'secondary')).join(''))
 const fight=state.phase==='fight',available=!d.delay&&D.can(state,D.cargo)
 updateMarkup('watch23','<button class="watchLink" data-tab="adventure"><b>⚔ '+esc(E.dungeonAt(state.zone).name)+' ›</b><span>'+(state.stall?'Recovery · ':'')+(fight?'Enemy '+Math.ceil(100*state.enemy.hp/state.enemy.maxHP)+'% HP':esc(state.phase))+'</span></button><div class="bars23">'+state.heroes.map(h=>'<div>'+esc(E.def(h).name)+meter(h.hp,E.stats(state,h).maxHP)+meter(h.mp,E.maxMP(h),'mp')+'</div>').join('')+'</div><div>'+cmd23('cargo',d.delay?'Resupply · '+d.delay+'s':'Send supplies','',!available)+'<small>25 Food · 10 Aether · +25% HP & MP</small></div>')
 if(view23==='palace')return true
 const rates=D.rates(d)
 updateMarkup('stock23',D.resources.map((n,i)=>'<div><span>'+n+'</span><b>'+fmt(Math.floor(d.stock[i]))+'</b><small>+'+rates[i]*4+'/min</small></div>').join(''))
 if(!land){updateMarkup('mine23',mining23(d));return false}
 updateMarkup('plots23',map23(d))
 updateMarkup('folk23',Array.from({length:Math.min(18,d.pop)},(_,i)=>'<i style="--j:'+i+';animation-delay:-'+i*3.7+'s;animation-duration:'+(14+i%7)+'s"></i>').join(''))
 updateMarkup('info23',inspect23(d))
 const level=D.rank(d)
 updateMarkup('civic23','<div><h3>'+ (level>=55?'Skybound capital':level>=28?'High city':level>=14?'Market town':'Castle village')+'</h3><p>'+d.pop+' / '+D.capacity(d)+' residents · '+D.free(d)+' available workers</p><small>'+(d.pop>=D.capacity(d)?'Build or upgrade homes to grow.':'One arrival per minute for 10 Food with room to settle.')+'</small></div>'+cmd23('art',D.ornaments[d.art]+' ↻'))
 return false
}
$('realm').addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-realm]');if(!b||b.disabled||!state)return
 const {realm:k,value}=b.dataset,v=Number(value),d=state.dominion
 if(['land','mine','palace'].includes(k)){view23=k;moving23=false}
 else if(k==='site'){
  if(moving23&&site23!==v&&!D23.action(state,'move',site23,v))return notify('Open this plot before moving here.')
  site23=v;moving23=false
 }else if(k==='move')moving23=!moving23
 else if(k==='dig')result23=D23.dig(d,v)
 else if(!D23.action(state,k,k==='expand'?v:site23,v))return notify(k==='cargo'?'Party already fully supplied.':'Check your resources.')
 else if(k==='cargo')notify('Supplies delivered to the party.')
 refresh()
})
