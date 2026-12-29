'use strict'
const F25=window.RoyalSmith
let smithUI
function resetForge(){smithUI={hero:state.heroes[0].id,slot:'weapon',tier:1,item:0,index:0,key:'',message:''}}
const action25=(k,label,enabled=true,main=false)=>'<button class="'+(main?'primary':'secondary')+' compact" data-forge="'+k+'" '+(enabled?'':'disabled')+'>'+label+'</button>'
function pick25(label,key,options){
 return '<label>'+label+'<select data-smith="'+key+'">'+options.map(([v,n])=>'<option value="'+esc(v)+'" '+(smithUI[key]===v?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>'
}
function alloy25(f){
 const b=f.batch,base=1+Trades.milestone(state.dominion,2)+Math.floor(F25.level(f)/5),ready=F25.ready(state)
 const rank=F25.level(f),progress=f.xp-F25.threshold(rank),needed=F25.threshold(rank+1)-F25.threshold(rank)
 const intro='<div class="anvil25"><div class="eyebrow">SMITHING · LV. '+F25.level(f)+'</div><h3>Royal Forge</h3></div><div class="pad25">'+(rank<50?meter(progress,needed,'xp')+'<small>'+progress+' / '+needed+' XP · '+f.perfect+' perfect batches</small>':'Master smith')
 const message='<div role="status" class="msg25">'+esc(smithUI.message)+'</div></div>'
 if(!b)return intro+'<h3>Refine ore</h3><p>'+F25.cost(f).map((n,i)=>n?fmt(n)+' '+D23.resources[i]:'').filter(Boolean).join(' · ')+'</p><p>Quick refinement yields '+base+' ingot'+(base===1?'':'s')+' and 25 XP. Work the anvil for up to 3 more ingots and '+(F25.exactXP(f)*5)+' extra XP. Both use the same materials. Smith levels 25, 35 and 45 each save one ingot per item, down to one.</p>'+action25('quick','Quick refine',ready)+action25('start','Work the anvil',ready,true)+message
 return intro+'<h3>Strike '+(b.hits+1)+' of 5 · '+b.exact+' exact</h3><p>Match the gold target in up to '+F25.heatSteps(f)+' adjustments. Each strike cools the bar by one. A miss still counts toward completion.</p><div class="heat25">'+Array.from({length:13},(_,i)=>'<span class="'+(b.heat===i?'hot25 ':'')+(b.goal===i?'goal25':'')+'">'+i+'</span>').join('')+'</div><p>Heat '+b.heat+' · Target '+b.goal+' · '+b.steps+' adjustments left</p>'+action25('heat','Bellows +3',b.steps&&b.heat<=9)+action25('cool','Quench −2',b.steps&&b.heat>=2)+action25('strike','Strike',true,b.goal===b.heat)+message
}
function aff25(a){
 const type=E.AFFIXES.find(x=>x.id===a.id)
 return type?'T'+a.tier+' · +'+a.value+(type.percent?'%':'')+' '+type.label:'Unknown'
}
function renderForge(){
 const f=F25.init(state),u=smithUI,h=state.heroes.find(x=>x.id===u.hero),t=state.dominion.trades
 const mine=$('mine23')
 if(!$('alloy25')){
  delete mine.dataset.markup
  mine.innerHTML='<div id="forge25"><section class="panel" id="alloy25"></section><div><section class="panel pad25" id="create25"></section><section class="panel pad25" id="change25"></section></div></div>'
 }
 updateMarkup('alloy25',alloy25(f))
 const p=F25.plan(state,h,u.tier),rar=E.RARITIES[u.tier]
 updateMarkup('create25','<div class="eyebrow">'+fmt(f.bars)+' INGOTS · '+fmt(t[2].goods)+' STARSTEEL · '+fmt(t[4].goods)+' AETHERGLASS</div><h3>Forge equipment</h3><div class="pick25">'+pick25('Adventurer','hero',state.heroes.map(x=>[x.id,E.def(x).name]))+pick25('Slot','slot',E.EQUIPMENT_SLOTS.map(x=>[x.id,x.name]))+pick25('Rarity','tier',E.RARITIES.slice(1).map((x,i)=>[i+1,x.name+' · Smith '+F25.requirements[i+1]]))+'</div><p>Lv. '+p.lv+' · '+(rar.min===rar.max?rar.min:rar.min+'–'+rar.max)+' random affixes · Protected · '+E.SETS[E.dungeonAt(state.zone).terrain].name+' set · T1–T3 only</p>'+action25('make',state.bag.length>=E.BAG_CAPACITY?'Bag full':F25.level(f)<p.rank?'Smith level '+p.rank:'Forge · '+p.n+' ingots · '+fmt(p.gold)+' gold'+(p.rare?' · '+p.rare+' Starsteel':''),p.ok,true))
 const items=[h.gear[u.slot],...E.inventory(state)].filter(x=>x&&x.slot===u.slot&&x.affixes?.length)
 const item=items.find(x=>x.id===u.item)
 let body='<h3>Temper or replace an affix</h3>'+pick25('Select '+slotTitle(u.slot).toLowerCase()+' for '+esc(E.def(h).name),'item',[[0,'Choose gear with affixes'],...items.map(x=>[x.id,(x===h.gear[u.slot]?'Worn':'Stored')+' · '+x.name+(E.t0Count(x)?' · '+E.t0Count(x)+' × T0':'')+' · Lv. '+x.level+' #'+x.id])])
 if(item){
  const old=item.affixes[u.index],q=F25.quote(item,u.index,u.key)
  body+='<div class="pick25">'+pick25('Current affix','index',item.affixes.map((a,i)=>[i,aff25(a)]))+pick25('New affix','key',[['','Select an upgrade'],...E.AFFIXES.filter(a=>F25.quote(item,u.index,a.id)).map(a=>[a.id,(old.id===a.id?'Temper · ':'Replace · ')+aff25(F25.quote(item,u.index,a.id).affix)])])+'</div>'
  body+=old?.tier===0?'<p class="t0mark">T0 · Drop only. This affix is permanently locked.</p>':q?'<p>'+aff25(old)+' → '+aff25(q.affix)+'. Permanent change. Other rolls and set bonuses stay intact.</p>'+action25('change','Apply · '+q.cost+' ingots · '+fmt(q.gold)+' gold'+(q.glass?' · 1 Aetherglass':''),f.bars>=q.cost&&state.gold>=q.gold&&t[4].goods>=q.glass,true):'<p>Temper to raise a tier when it improves the roll. Replace to choose a different stat at the same tier.</p>'
 }else body+='<p>Choose a hero and slot above. Choose a worn item or any shared item. T0 affixes cannot be changed.</p>'
 updateMarkup('change25',body)
}
$('realm').addEventListener('change',e=>{
 const k=e.target.dataset.smith;if(!k)return
 const u=smithUI
 u[k]=['item','index','tier'].includes(k)?Number(e.target.value):e.target.value
 if(['hero','slot'].includes(k))u.item=0
 if(['hero','slot','item'].includes(k))u.index=0
 if(k!=='key')u.key=''
 renderForge()
})
$('realm').addEventListener('click',e=>{
 const k=e.target.closest('[data-forge]')?.dataset.forge;if(!k||!state)return
 const u=smithUI
 if(k==='make'){
  const g=F25.make(state,u.hero,u.slot,u.tier)
  if(!g)return renderForge()
  u.item=g.id;u.index=0;u.key='';notify(g.name+' stored in Party equipment.')
 }else if(k==='change'){
  if(!F25.rework(state,u.hero,u.item,u.index,u.key))return renderForge()
  u.key='';notify('Affix updated.')
 }else u.message=F25.smith(state,k)||''
 refresh()
})
