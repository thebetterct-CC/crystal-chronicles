'use strict'
const guild=window.Trades
let focus24=2,feedback24=[]
function resetGuild(){focus24=2;feedback24=[]}
function guildAction(d,k,v){
 if(k==='trade'){
  focus24=v
  if(view23==='land')view23='guild'
 }else if(k==='play'){
  const message=focus24===2?D23.dig(d,v):guild.play(d,focus24,v)
  if(!message)return
  feedback24[focus24]=message
 }else if(guild.craft(d,focus24,k)){
  notify((k==='tool'?guild.tools:guild.projects)[focus24]+' upgraded!')
 }else return
 render();save()
}
const symbols34=['♜','✦','☾','⚔','◆','✿','♛','✧','☀','⚓','♥','♣']
function guide34(i,r){
 const [a,b]=guild.targets(i,r)
 return [
  'Fill the order in exactly '+(3+r)+' cuts. Lengths can repeat. A precise fit earns '+(Math.min(3,r+1)*(r+1))+' Heartwood.',
  'Uncover matching pairs. Finish in '+b+' turns for the best yield, or '+a+' for the second grade.',
  'Tap connected veins. Score the square of each vein’s size. Reach '+a+' or '+b+' for higher yields.'+(r?' The highlighted mineral scores '+r+' extra points per tile.':''),
  'Harvest '+(6+2*r)+' plots. Crops in the same row and column grow by one, up to six. Gather '+a+' or '+b+' grain for higher yields.',
  'Light every star. Each tap flips the star and its four nearest neighbors. Solve in '+b+' taps for the best yield, or '+a+' for the second grade.'
 ][i]
}
function level24(t){
 const l=guild.level(t),base=guild.need(l),cap=guild.need(l+1)
 return '<span>Lv. '+l+'</span>'+meter(l===99?1:t.xp-base,l===99?1:cap-base,'xp')+'<small>'+(l===99?'Master':(t.xp-base)+' / '+(cap-base)+' XP')+'</small>'
}
function tasks24(d,i){
 const t=d.trades[i],g=i===2?D23.board(d):guild.board(d,i)
 let status='',tiles='',cols=3,extra=''
 const tile=(j,s,cls='',label='',disabled=false)=>'<button class="tile24 '+cls+'" data-realm="play" data-value="'+j+'" '+(label?'aria-label="'+label+'" ':'')+(disabled?'disabled':'')+'>'+s+'</button>'
 if(i===0){
  cols=g.cuts.length;status='Order · '+g.target+' ft &nbsp; / &nbsp; '+g.left+' cuts left'
  extra='<div class="log24"><i style="width:'+Math.min(100,g.sum/g.target*100)+'%"></i></div><strong>'+g.sum+' ft cut · '+(g.target-g.sum)+' ft remaining</strong>'
  tiles=g.cuts.map((x,j)=>tile(j,'<b>╱</b>'+x+' ft','timber24')).join('')
 }else if(i===1){
  cols=g.c.length%4===0&&g.c.length<24?4:6;status='Pairs · '+g.c.filter(x=>x<0).length/2+' of '+g.c.length/2+' &nbsp; / &nbsp; Turns · '+g.turns
  tiles=g.c.map((x,j)=>tile(j,x<0?'✓':g.shown.includes(j)?symbols34[x]:'◇',g.shown.includes(j)?'lit24':'','Stone '+(j+1)+(g.shown.includes(j)?' '+symbols34[x]:''),x<0)).join('')
 }else if(i===2){
  cols=6;status='Shaft '+(d.depth+1)+' · '+g.moves+' picks · '+g.score+' points'+(g.focus!=null?' · Bonus '+['Stone','Iron','Aether','Wood'][g.focus]:'')
  const minerals=['Stone','Iron','Aether','Wood']
  tiles=g.cells.map((x,j)=>tile(j,'◆⬢✦▰'[x],'ore'+x+(x===g.focus?' bonus34':''),minerals[x]+' tile '+(j+1))).join('')
  extra='<div class="legend24">'+minerals.map((n,j)=>'<span class="ore'+j+'">'+'◆⬢✦▰'[j]+' '+n+'</span>').join('')+'</div>'
 }else if(i===3){
  cols=Math.sqrt(g.c.length);status=g.left+' harvests left · '+g.score+' grain'
  tiles=g.c.map((x,j)=>tile(j,x?'<b>⚘</b>'+x:'·',x>=5?'ripe24':'crop24','Plot '+(j+1)+' yield '+x,!x)).join('')
 }else{
  cols=Math.sqrt(g.c.length);status=g.c.filter(Boolean).length+' stars lit · '+g.turns+' taps'
  tiles=g.c.map((x,j)=>tile(j,x?'✦':'✧',x?'lit24':'dark24','Star '+(j+1)+(x?' lit':' dark'))).join('')
  extra=cmd23('play','Reset puzzle',-1)
 }
 return '<div class="play24"><strong>'+status+'</strong><div class="grid24 grid'+cols+'" style="--cols:'+cols+'">'+tiles+'</div>'+extra+'<div class="reward24" role="status">'+(feedback24[i]||'Earn XP and '+guild.goods[i])+'</div></div>'
}
function recipe24(d,i,k){
 const t=d.trades[i],o=guild.order(d,i,k),tool=k==='tool'
 const row=(n,have,name,trade)=>'<li class="'+(have<n?'missing24':'')+'"><span>'+name+(trade==null?'':' · '+guild.names[trade])+'</span><b>'+fmt(Math.floor(have))+' / '+n+'</b></li>'
 let body='<h3>'+(tool?guild.tools[i]:guild.projects[i])+' · '+t[k]+'/15</h3><p>'+(tool?'+'+(10*t.tool)+'% yield · Crew training improves every five ranks':guild.effects[i]+' per rank through 5, then half per rank')+'</p>'+ (o?'<strong>'+guild.grade(o.n)+' · Rank '+o.n+'</strong>':'')
 if(!tool)body+='<div class="grade34">'+guild.perks[i]+'<small>Each milestone · '+guild.milestones.map(n=>(t.project>=n?'✓ ':'')+n).join(' · ')+'</small></div>'
 if(o){
  body+='<ul>'+row(o.req,guild.level(t),guild.names[i]+' level')+o.raw.map((n,j)=>n?row(n,d.stock[j],D23.resources[j]):'').join('')+o.rare.map((n,j)=>n?row(n,d.trades[j].goods,guild.goods[j],j):'').join('')+'</ul>'+cmd23(k,(tool?'Upgrade tool · ':'Fund project · ')+o.n,'',!o.ready,'primary')
 }else body+='<strong>Fully upgraded</strong>'
 return '<article>'+body+'</article>'
}
function renderGuild(d){
 const i=focus24,t=d.trades[i],shop=view23==='shop'
 const crew=d.plots.reduce((a,p)=>a+(p?.k===i+1?p.w:0),0)
 const banner='<div class="banner24" style="--row:'+(shop?5:i)+'"><div class="eyebrow">'+guild.names[i]+' · LV. '+guild.level(t)+'</div><h3>'+(shop?'Royal workshop':guild.titles[i])+'</h3></div>'
 const rail=d.trades.map((x,j)=>'<button data-realm="trade" data-value="'+j+'" class="skill24" aria-pressed="'+(j===i)+'"><div>'+sprite23(j+1)+'</div><div><strong>'+guild.names[j]+'</strong> '+level24(x)+'<small>'+guild.goods[j]+' × '+fmt(x.goods)+'</small></div></button>').join('')
 const info='<div class="learn24"><h3>'+guild.tools[i]+' · Rank '+t.tool+'</h3><p>+'+guild.boost(t)+'% yield from levels and tools'+(i===2?'<br>+'+Math.min(d.depth*2,100)+'% shaft yield':'')+'</p><p>'+t.rounds+' rounds · Best '+(t.best||'—')+(i===1?' turns':i===4?' taps':i===0?' ft':i===3?' grain':' points')+'</p>'+cmd23('shop','Visit workshop')+'</div>'
 const r=shop?guild.stage(t):((i===2?D23.board(d):guild.board(d,i)).tier||0)
 const challenge='<div class="grade34"><strong>'+guild.contracts[i][r]+' · '+guild.stages[r]+' · ×'+[1,3,8,16][r]+' XP</strong><small>'+(r<3?guild.contracts[i][r+1]+' at Lv. '+guild.gates[r+1]:'Highest difficulty')+'</small></div>'
 const body=shop?'<div class="recipes24">'+recipe24(d,i,'tool')+recipe24(d,i,'project')+'</div>'+cmd23('guild','Practice '+guild.names[i]):'<div class="split24">'+tasks24(d,i)+'<div>'+challenge+'<p>'+guide34(i,r)+'</p>'+info+'</div></div>'
 const rate=guild.crewRate(d,i)
 const foot='<div class="passive24"><div class="phone24">'+guild.names[i]+' · '+(guild.level(t)===99?'Master':(t.xp-guild.need(guild.level(t)))+' / '+(100*guild.level(t))+' XP')+' · '+guild.goods[i]+' × '+fmt(t.goods)+'</div>'+crew+' workers · '+rate+' XP/min · '+t.passive+' / 80 toward next '+guild.goods[i]+'<small>Every five building levels or tool ranks adds 1 XP per worker per minute. Every 80 crew XP yields one specialty material, even offline or at mastery.</small></div>'
 updateMarkup('mine23','<div class="rail24">'+rail+'</div><section class="panel detail24">'+banner+'<div class="inside24">'+body+foot+'</div></section>')
}
