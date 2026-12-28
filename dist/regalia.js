'use strict'
const finery=[
 ['trim',3,'Gold trim'],['aura',8,'Aura'],['motes',16,'Starfall'],
 ['crest',32,'Diadem'],['halo',50,'Halo'],['mantle',75,'Mantle']
]
let fittingHero=null,fittingJob=null,showFuture=false,castingDemo=null
function worn(h,j,key){return h.appearance?.[j.id]?.[key]!==false}
function rankFor(h,j){return E.jobRank(E.jobOf(h)===j?h:h.jobBook?.[j.id]||{})}
function regaliaMenu(h,j,arts){
 if(fittingHero!==h||fittingJob!==j){fittingHero=h;fittingJob=j;castingDemo=null;showFuture=false}
 const rank=rankFor(h,j)
 const pieces=finery.map(([k,r,label])=>{
  const locked=rank<r,on=worn(h,j,k)&&(!locked||showFuture)
  return `<button data-piece="${k}" aria-pressed="${on}" ${locked?'disabled':''}>${label}<small>${locked?'Rank '+r:on?'◆ On':'Off'}</small></button>`
 }).join('')
 return `<section class="radiance"><header>Regalia · Rank ${rank}${rank<75?`<button data-future aria-pressed="${showFuture}">${showFuture?'End preview':'Preview rank 75'}</button>`:''}</header>
 <div class="facets">${pieces}</div>
 <header>Art animations <small>Battle effects</small></header>
 ${arts.map(a=>`<div class="reel"><button data-reel="${a.id}" aria-label="Preview ${esc(a.name)}">▶　${esc(a.name)}</button><button aria-label="${esc(a.name)} battle effect" data-piece="${a.id}" aria-pressed="${worn(h,j,a.id)}">${worn(h,j,a.id)?'◆ On':'Off'}</button></div>`).join('')}</section>`
}
function fittingClick(btn){
 const d=btn.dataset
 if(d.reel){
  castingDemo={id:d.reel,time:Date.now()}
  const cv=$('jobScene')
  if(cv.getBoundingClientRect().top<0)cv.scrollIntoView({block:'center'})
  return true
 }
 if(d.piece){
  const h=fittingHero,j=fittingJob
  h.appearance??={};h.appearance[j.id]??={}
  h.appearance[j.id][d.piece]=!worn(h,j,d.piece)
  save()
 }else if('future' in d)showFuture=!showFuture
 else{castingDemo=null;showFuture=false;return false}
 renderCustomize();paintIcons();return true
}
function paintFitting(c,h,j,b){
 const p=E.SHARDS[b],demo=castingDemo,t=demo?(Date.now()-demo.time)/1650:2
 if(t<1){
  radiantCluster(c,275,166,75,b+1,true,p)
  detailedHero(c,j.id,98,175,95,t<.6,1,105,h,showFuture)
  Arts26.draw(c,demo.id,t,[109,125],[275,124])
 }else{
  for(const x of [52,332])radiantCluster(c,x,181,42,b+1,true,p)
  if(!detailedHero(c,j.id,192,184,135,false,1,150,h,showFuture))heroSprite(c,j.id,192,186,3.4)
 }
}
function paintCasts(c,casts,byId,pos,t){
 const skip=new Set()
 for(const cast of casts||[]){
  const unit=byId.get(cast.from)
  if(!unit?.h||!Arts26.ids.includes(cast.id))continue
  for(let k=cast.start;k<cast.end;k++)skip.add(k)
  if(!worn(unit.h,E.jobOf(unit.h),cast.id))continue
  const center=u=>{const [x,y]=pos(u.a);return [x,y-(u.e?.boss?30:18)]}
  const src=center(unit),targets=cast.targets.map(id=>byId.get(id)).filter(Boolean).map(center)
  Arts26.draw(c,cast.id,t/.96,src,targets[0]||src,targets.slice(1))
 }
 return skip
}
const gilding=new WeakMap()
function gilt(f){
 if(!gilding.has(f)){
  const cv=document.createElement('canvas');cv.width=f.w;cv.height=f.h
  const c=cv.getContext('2d');c.drawImage(f.im,f.x,f.y,f.w,f.h,0,0,f.w,f.h)
  c.globalCompositeOperation='source-in'
  const g=c.createLinearGradient(0,0,0,f.h)
  ;['#ffefa8','#d5883b','#ffda77','#fff9bf','#be7937'].forEach((v,i)=>g.addColorStop(i/4,v))
  c.fillStyle=g;c.fillRect(0,0,f.w,f.h)
  gilding.set(f,{...f,x:0,y:0,im:cv})
 }
 return gilding.get(f)
}
function paintRegalia(c,h,j,f,H,preview){
 const R=preview?75:rankFor(h,j),t=Date.now()/1000%6283,color=j.color
 const [trim,aura,motes,crest,halo,mantle]=finery.map(([key,r])=>R>=r&&worn(h,j,key))
 const tau=Math.PI*2,W=H*f.w/f.h
 c.save();c.scale(H/100,H/100)
 if(aura){
  const g=c.createRadialGradient(0,-54,11,0,-54,76+5*Math.sin(t*2))
  g.addColorStop(0,alphaColor(color,.95));g.addColorStop(.58,alphaColor(color,.42));g.addColorStop(1,alphaColor(color,0))
  c.fillStyle=g;c.fillRect(-85,-140,170,180)
 }
 if(halo){
  c.save();c.translate(0,-65);c.rotate(t*.31)
  for(const r of [53,57]){c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=r===53?'#ffdc8a':color;c.lineWidth=1.4;c.stroke()}
  for(let i=0;i<12;i++){c.rotate(tau/12);c.fillStyle=i%3?'#fff9bd':color;c.fillRect(-1.5,51,3,i%3?7:12)}
  c.restore()
 }
 if(mantle)frame(c,ART.mantles?.[E.JOBS.indexOf(j)],0,-14+2*Math.sin(t*2),107,H<50?142:194)
 c.restore()
 if(trim){
  const edge=gilt(f),p=Math.max(.65,Math.round(H*.016))
  for(const [x,y] of [[p,0],[-p,0],[0,p],[0,-p]])frame(c,edge,x,y,H,W)
 }
 frame(c,f,0,0,H,W)
 c.save();c.scale(H/100,H/100)
 if(crest){
  c.translate(0,-102+1.3*Math.sin(2*t))
  c.fillStyle='#ffd376';c.strokeStyle='#76382b';c.lineWidth=1
  c.beginPath();c.moveTo(-13,-9);for(const [x,y] of [[-5,-4],[0,-16],[5,-4],[13,-9],[9,1],[-9,1]])c.lineTo(x,y)
  c.closePath();c.fill();c.stroke();c.rotate(.785);c.fillStyle=color;c.fillRect(-7,-7,6,6);c.fillStyle='white';c.fillRect(-6,-6,2,2)
 }
 c.restore()
 if(motes)for(let i=0;i<9;i++){
  const a=(t*.34+i/9)%1,x=Math.cos(i*16+t*.8)*H*.62,y=-H*a*1.16,d=Math.max(.8,H*.024)*Math.sin(a*Math.PI)
  c.fillStyle=i%2?color:'#fff9ce';c.fillRect(x-d,y-d*.33,d*2,d*.66);c.fillRect(x-d*.33,y-d,d*.66,d*2)
 }
}
