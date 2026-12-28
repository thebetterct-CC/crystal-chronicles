// Joint coordinates are percentages of each trimmed sprite. Parts are cut once,
// then posed around the shoulder, wrist, hip and foot on the display clock.
(function(root){
'use strict'
const rigs={
 // action, weapon pivot, weapon/hand mask, leg split and hip height
 sword:['blade',40,68,[28,53,43,57,45,62,84,83,86,90,76,89,41,74,36,82,28,76,31,69,24,66],56,77],
 mage:['staff',83,54,[73,50,85,44,84,12,100,9,100,44,89,57,76,95,71,84],51,87],
 ranger:['bow',79,65,[68,56,76,55,80,0,100,0,100,72,77,81,70,77],50,79],
 healer:['staff',73,49,[66,44,72,40,65,5,100,0,100,37,77,51,58,97,54,96],55,87],
 grove:['staff',74,62,[65,63,74,55,73,20,100,18,100,65,80,68,65,96,61,94],51,82],
 moon:['bow',86,53,[74,45,80,45,71,5,100,3,100,85,78,95,83,68,73,58],52,78],
 grave:['blade',46,60,[31,54,42,46,52,58,100,78,100,100,52,84,40,68,34,71],54,80],
 ash:['staff',79,59,[68,52,76,51,76,12,100,12,100,67,83,67,75,73],55,83],
 star:['staff',76,58,[68,49,74,41,69,18,84,2,100,0,100,57,81,66,70,94,67,86],55,88],
 shade:['dagger',80,67,[66,59,74,58,82,43,100,39,100,72,84,71,81,77,72,73],50,76],
 marsh:['staff',80,53,[71,47,78,45,82,38,98,40,100,100,73,100,74,65,68,58],51,84],
 sand:['blade',76,68,[62,62,71,61,82,56,96,21,100,22,100,75,80,76,74,81],59,85],
 ice:['staff',76,54,[68,50,74,37,65,23,72,4,100,0,100,42,83,57,70,91,65,90],53,88],
 tide:['staff',79,56,[68,53,75,46,72,0,100,0,100,54,85,60,76,99,70,91],51,86],
 spore:['bow',83,55,[69,51,80,49,74,11,100,9,100,95,73,93,81,62,66,60],50,80],
 prism:['blade',67,64,[57,58,67,58,73,55,100,15,100,34,80,62,79,69,68,70,60,74,55,69],57,80],
 void:['staff',78,59,[68,57,66,40,76,20,100,20,100,68,78,68,66,63],53,85],
 knight:['blade',66,61,[54,53,70,52,78,55,100,82,100,100,89,100,64,72,57,75,52,70],51,78],
 // Monsters face left. Fliers beat wings, spirits reach, beasts snap.
 e0:['bite',34,54,[0,23,27,10,61,17,50,40,38,55,32,75,0,82],52,75],
 e1:['wing',34,50,[0,13,27,32,34,48,31,66,0,68],0,0],
 e2:['claw',33,50,[0,51,32,37,42,50,34,66,27,100,0,100],59,81],
 e3:['claw',39,44,[0,60,34,36,45,48,23,77,0,83],54,73],
 e4:['spirit',35,43,[0,39,33,36,43,47,15,67,0,67],0,0],
 e5:['saber',35,60,[0,89,29,54,36,44,46,50,40,66,0,100],58,80],
 e6:['bite',35,59,[0,0,49,0,54,32,36,59,25,74,0,89],56,78],
 e7:['dragon',50,42,[36,4,100,0,100,71,71,62,57,42,49,51,43,31],52,82],
 e8:['claw',25,53,[0,51,22,30,35,42,32,67,15,81,0,76],54,80]
}
const cache=new WeakMap()
function prepare(f,key){
 if(cache.has(f))return cache.get(f)
 const [style,cx,cy,hand,split,hip]=rigs[key]
 // Local raster space is large enough for the fitting room as well as combat.
 const w=Math.ceil(158*f.w/f.h),h=158
 function layer(){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h
  const g=cv.getContext('2d');g.scale(w/100,h/100);return g
 }
 const body=layer()
 body.drawImage(f.im,f.x,f.y,f.w,f.h,0,0,100,100)
 function slice(points,boot=false){
  const g=layer()
  for(const target of [g,body]){
   target.beginPath()
   for(let i=0;i<points.length;i+=2)target.lineTo(points[i],points[i+1])
   target.closePath()
  }
  g.clip();g.drawImage(body.canvas,0,0,100,100)
  body.globalCompositeOperation='destination-out'
  if(boot){
   // Keep a cuff of fabric over the hip joint throughout the stride.
   body.save();body.clip();body.fillRect(0,hip+4,100,100);body.restore()
  }else body.fill()
  return g.canvas
 }
 const arm=slice(hand),far=style==='wing'?slice([55,46,100,0,100,70,60,64]):null
 // Back plates behind an arm, a scabbard or the jaw. Use the adjacent
 // material from the same sprite to keep the costume palette intact.
 const backing={
  sword:[31,50,77,91],grave:[28,43,75,91],knight:[43,44,75,80],
  prism:[40,52,72,82],healer:[45,52,65,96],star:[55,49,71,92],
  grove:[50,50,72,88],ice:[48,51,70,92],moon:[54,46,78,81],
  shade:[54,48,71,76],sand:[53,48,70,76],mage:[58,53,76,91],
  ranger:[50,48,74,79],spore:[50,49,72,78],tide:[55,47,76,91],
  void:[50,45,72,81],ash:[56,45,72,76],marsh:[54,45,73,76],
  e0:[23,25,70,71],e6:[25,31,68,69],e3:[28,31,60,78],
  e2:[21,29,57,84],e5:[32,39,62,80],e8:[22,33,56,76],e7:[28,26,62,70]
 }[key]
 if(backing){
  const [x,y,X,Y]=backing
  body.save();body.globalCompositeOperation='destination-over'
  body.beginPath();body.moveTo(x,y);body.lineTo(X-4,y);body.lineTo(X,Y);body.lineTo(x,Y);body.closePath();body.clip()
  const shift=key[0]==='e'?-11:8
  if(style==='blade'||style==='saber'){
   // Carry the armor down behind the moving sword, without copying the blade.
   body.drawImage(f.im,f.x,f.y+f.h*.37,f.w,f.h*.16,0,48,100,43)
  }else{
   body.drawImage(f.im,f.x,f.y,f.w,f.h,shift,6,100,100)
   body.drawImage(f.im,f.x,f.y,f.w,f.h,shift,15,100,100)
  }
  body.restore()
 }
 const feet=split?[slice([0,hip,split,hip,split,100,0,100],true),slice([split,hip,100,hip,100,100,split,100],true)]:[]
 const rig={body:body.canvas,arm,far,feet,style,cx,cy,split,hip}
 cache.set(f,rig);return rig
}
const clamp=x=>Math.min(1,Math.max(0,x))
function ease(x){x=clamp(x);return x*x*(3-2*x)}
function pose(t,walk,time,offset,acting,casting,hit,stun=false){
 const phase=time*.013+offset
 const pull=acting?ease(t/.24)*(1-ease((t-.24)/.16)):0
 const push=acting?ease((t-.24)/.16)*(1-ease((t-.41)/.46)):0
 const focus=casting?ease(t/.22)*(1-ease((t-.34)/.4)):0
 const recoil=hit?Math.sin(Math.PI*clamp((t-.43)/.27)):0
 const step=stun?0:Math.sin(phase)*walk
 return {phase,step,pull,push,focus,recoil,stun,
  stride:walk,breath:stun?0:Math.sin(time*.0038+offset),
  lift:Math.abs(step)*2.7,charge:casting,acting,t}
}
// Composite the moving outline once, so trim follows the blade and boots.
const surfaces=new Map()
function render(c,f,key,H,p,color,edged){
 if(!edged)return drawParts(c,f,key,H,p,color)
 const size=H>50?384:192
 if(!surfaces.has(size)){
  surfaces.set(size,Array.from({length:2},()=>{
   const cv=document.createElement('canvas');cv.width=cv.height=size;return cv.getContext('2d')
  }))
 }
 const [sprite,edge]=surfaces.get(size),k=size/3
 sprite.clearRect(0,0,size,size);sprite.save();sprite.translate(k*1.5,k*2);sprite.imageSmoothingEnabled=true
 drawParts(sprite,f,key,k,p,color);sprite.restore()
 edge.clearRect(0,0,size,size);edge.drawImage(sprite.canvas,0,0)
 edge.globalCompositeOperation='source-in';edge.fillStyle='#ffd679';edge.fillRect(0,0,size,size);edge.globalCompositeOperation='source-over'
 const x=-1.5*H,y=-2*H,w=3*H,d=Math.max(.55,H*.016)
 c.save();c.imageSmoothingEnabled=true
 for(const [a,b] of [[-d,0],[d,0],[0,-d],[0,d]])c.drawImage(edge.canvas,x+a,y+b,w,w)
 c.drawImage(sprite.canvas,x,y,w,w);c.restore()
}
function drawParts(c,f,key,H,p,color){
 const rig=prepare(f,key)
 const {body,arm,far,feet,style,cx,cy,split,hip}=rig
 const {step,pull,push,focus,recoil,phase,breath,stun}=p
 const enemy=key[0]==='e',dir=enemy?-1:1,wing=style==='wing'||style==='dragon',floating=wing||style==='spirit'
 const blade=['blade','saber','dagger'].includes(style),bow=style==='bow'
 const W=H*f.w/f.h
 c.save();c.imageSmoothingEnabled=true;c.translate(-W/2,-H);c.scale(W/100,H/100)
 // Rotate in physical space so a long blade keeps its length.
 function part(im,x,y,angle,dx=0,dy=0){
  c.save();c.translate(x+dx,y+dy);c.scale(H/W,1);c.rotate(angle);c.scale(W/H,1);c.translate(-x,-y)
  c.drawImage(im,0,0,100,100);c.restore()
 }
 function stroke(x,y,X,Y,width,col){
  c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
 }
 const lean=dir*(.11*push-.065*pull-.085*recoil+.04*p.stride+.12*Number(stun))
 const bounce=floating?3.3*Math.sin(phase*.52):0
 if(floating)c.translate(0,bounce)
 const stride=step*(hip>83?4:6)*dir
 for(let i=0;i<feet.length;i++){
  const side=i?1:-1,x=split+side*15,travel=side*stride
  const rise=Math.max(0,-side*Math.cos(phase))*p.stride*6
  const shift=side*push*3
  if(Math.abs(travel)+rise+shift>.2){
   stroke(x,hip-3,x+travel+shift,hip+4-rise,9,'#25182b')
   stroke(x,hip-3,x+travel+shift,hip+4-rise,5,enemy?'#58435a':'#866055')
  }
  part(feet[i],x,hip,-travel*.025,travel+shift,-1-rise+p.lift)
 }
 c.translate(50,78);c.rotate(lean);c.translate(-50,-78)
 let angle=0,dx=0,dy=0
 if(wing){
  angle=(style==='dragon'?1:-1)*(.19*Math.sin(phase*1.6)+.25*push)
  if(far)part(far,62,50,-angle)
 }else if(blade){
  angle=dir*((style==='saber'?-1.4:key==='prism'||key==='sand'||style==='dagger'?-.65:-1.35)*pull+(key==='sand'||key==='prism'||style==='dagger'?.83:-.22)*push+.1*step)
  dx=dir*(push*13-pull*5);dy=-11*pull-5*push+step*2
 }else if(bow){
  angle=-.24*pull+.07*push;dx=6*pull+10*push;dy=-6*pull-4*push
 }else if(style==='staff'){
  angle=-.32*pull+.49*push-.10*focus+.07*step;dy=-12*pull-6*focus+step;dx=9*push-3*pull
 }else if(style==='bite'){
  angle=-.17*pull+.18*push;dx=3*pull-6*push;dy=-4*pull+push
 }else{
  angle=.26*pull-.32*push+.06*step;dx=6*pull-12*push;dy=-7*pull+3*push
 }
 if(!wing&&(dx||dy||angle)){
  const shoulder=enemy?cx+7:cx-6
  stroke(shoulder,cy-5,cx+dx,cy+dy,11,'#20172e')
  stroke(shoulder,cy-5,cx+dx,cy+dy,7,enemy?'#64476b':'#856451')
  if(!enemy)stroke(shoulder,cy-7,cx+dx,cy+dy-2,1.3,color)
 }
 part(body,50,74,.009*breath,0,0)
 if(bow&&pull>.03){
  const x=cx+dx,y=cy+dy
  stroke(x,y-19,x-28*pull,y,1.5,'#ffeab6');stroke(x,y+19,x-28*pull,y,1.5,'#ffeab6')
  stroke(x-28*pull,y,x+11,y,2,color)
 }
 part(arm,cx,cy,angle,dx,dy)
 if((focus||style==='staff'&&pull)&&p.glow){
  const power=Math.max(focus,pull),x=cx+dx,y=cy+dy-7
  c.save();c.globalAlpha*=power;c.translate(x,y);c.rotate(phase*.38)
  c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.arc(0,0,12+power*5,0,Math.PI*2);c.stroke()
  for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.fillStyle=i%2?color:'#fff';c.fillRect(14,-2,4,4)}
  c.restore()
 }
 if(blade&&p.t>.26&&p.t<.52&&p.acting&&p.glow){
  const k=(p.t-.26)/.26
  c.save();c.translate(cx+dx,cy+dy);c.scale(dir,1);c.globalAlpha*=Math.sin(Math.PI*k)
  c.beginPath();c.arc(0,0,37,-2.1+1.7*k,-1.15+2*k);c.lineWidth=3;c.strokeStyle=color;c.stroke();c.restore()
 }
 c.restore()
}
const api={pose,render,rigs,ease}
if(typeof module!=='undefined')module.exports=api;else root.Motion29=api
})(globalThis)
