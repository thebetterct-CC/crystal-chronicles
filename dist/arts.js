// Timelines use arena coordinates. Each cast owns one main animation, even on a crowded floor.
(function(root){
'use strict'
const ids=[
 'iron_aegis','guard_break','crescent_slash','starfire','frostbind','rift_bolt',
 'twin_shot','hunters_mark','volley','sanctuary','dawnlight','radiant_ward',
 'verdant_circle','lifebloom','briar_covenant','moonpiercer','lunar_brand','eclipse_rain',
 'grave_oath','soul_reaver','sepulchral_sweep','inferno','cinder_seal','phoenix_lance',
 'constellation','comet_mend','astral_benediction','executioners_fang','shadowstep','umbral_flurry',
 'mirepool','bog_hex','toadcurse','sirocco_bastion','dune_spike','glassstorm',
 'crystal_flurry','absolute_zero','frozen_prison','healing_tide','riptide_renewal','undertow',
 'needleburst','mycelial_snare','sporeburst','prism_bulwark','refraction_strike','prismatic_pulse',
 'nullfield','entropy_brand','event_horizon'
]
const colors='ffdf88 fdb353 fff2b9 f987ff 88f4ff cc86ff 87ffb0 ffc871 cbf879 fff4b2 ffc265 9deeff 76ffb2 ffa3cf b5f05a bad6ff eda8ff 9989ff ad87f8 e177ff b7a6ff ff772e ffa143 ff5536 a7c2ff 7affed fff2b1 ff468e dd75ff 9e8aff 59e7ae 89eb77 c9ff58 f5c87b ff9d51 fff2ad 99fcff 57caff d3f8ff 69e7ff 86fff3 539eff b4ff65 fb99ef ff88aa 9fffea ffc3ff 85eeff b698fa e074f8 8978ff'.split(' ')
const pi=Math.PI,tau=pi*2,cl=t=>Math.min(1,Math.max(0,t))
function draw(c,id,t,source,target,others=[]){
 const n=ids.indexOf(id)
 if(n<0||t<0||t>=1)return
 const [x,y]=target,dx=source[0]-x,dy=source[1]-y,col='#'+colors[n],ice='#ecffff',gold='#ffda78',ink='#190d38'
 const p=cl((t-.28)/.65),q=cl(t/.48),s=Math.sin(pi*t),r=6+22*p
 c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,t*10,(1-t)*4);c.lineCap='round';c.lineJoin='round'
 const each=(count,f)=>{for(let i=0;i<count;i++)f(i*tau/count,i)}
 function line(points,color=col,w=1,fill=false){
  c.beginPath();c.moveTo(...points[0]);for(const a of points.slice(1))c.lineTo(...a)
  if(fill){c.closePath();c.fillStyle=color;c.fill()}else{c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 }
 function ring(u,v,a,b=a,rot=0,color=col,w=1,start=0,end=tau,fill=false){
  c.beginPath();c.ellipse(u,v,Math.abs(a),Math.abs(b),rot,start,end)
  if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=w;c.stroke()}
 }
 function shard(u,v,h,angle=0,color=col,width=.32){
  c.save();c.translate(u,v);c.rotate(angle);const k=h*width
  line([[0,-h],[k,0],[0,h],[-k,0]],color,1,true);line([[0,-h],[0,h*.5],[-k,0]],ice,1,true);c.restore()
 }
 function star(u,v,h,color=col){shard(u,v,h,0,color);shard(u,v,h*.78,pi/2,color)}
 function wheel(count,radius,angle=0,kind=shard,size=4,ratio=1){
  each(count,a=>{const z=a+angle;kind(Math.cos(z)*radius,Math.sin(z)*radius*ratio,size,z+pi/2)})
 }
 function arc(a,rad=20,w=3,span=3,clr=col){
  ring(0,0,rad,rad*.65,a,clr,w,-span/2,span/2)
  ring(0,0,rad-1,rad*.65-1,a,ice,.85,-span*.4,span*.4)
 }
 function beam(u,v,b,d,color=col,w=3){
  line([[u,v],[b,d]],color,w);line([[u,v],[b,d]],ice,.85)
 }
 function dart(u,v,z,off=0,size=5,color=col){
  if(z<0||z>1)return
  const X=k=>[u*(1-k),v*(1-k)+off*Math.sin(pi*k)]
  const head=X(z),tail=X(Math.max(0,z-.23))
  beam(...tail,...head,color,2.4);shard(...head,size,Math.atan2(head[1]-tail[1],head[0]-tail[0])+pi/2,color)
 }
 function petals(count,rad,h,angle=0,color=col){
  each(count,a=>{a+=angle;ring(Math.sin(a)*rad,-Math.cos(a)*rad,3,h,a,color,1.4)})
 }
 function burst(k=10,d=25,color=col){
  if(!p)return
  each(k,(a,i)=>{const l=(.35+.2*(i%4))*d*p;shard(l*Math.cos(a),l*Math.sin(a),4*(1-p)+1,a+pi/2,color)})
 }
 function shield(a,clr){
  const points=[[-.72,-.67],[0,-1],[.72,-.67],[.6,.32],[0,1],[-.6,.32],[-.72,-.67]].map(([u,v])=>[u*a,v*a])
  line(points,clr+'40',1,true);line(points,clr,1.7)
 }
 function rune(sides,rad,angle,skip=1,color=col){
  line(Array.from({length:sides+1},(_,i)=>[rad*Math.cos(angle+tau*i*skip/sides),rad*Math.sin(angle+tau*i*skip/sides)]),color,1.1)
 }
 function spikes(count,h,clr=col){
  each(count,(_,i)=>{const a=(i-(count-1)/2);shard(a*7,15-h*.55+Math.abs(a)*2,h*(1-Math.abs(a)*.1),.16*a,clr)})
 }
 function spiral(turns,rad,angle,clr=col){
  line(Array.from({length:48},(_,i)=>{const f=i/47,z=f*tau*turns+angle;return [Math.cos(z)*f*rad,Math.sin(z)*f*rad*.64]}),clr,1.6)
 }
 const glow=c.createRadialGradient(0,0,0,0,0,28)
 glow.addColorStop(0,col+'70');glow.addColorStop(1,col+'00');c.fillStyle=glow;c.fillRect(-28,-28,56,56)
 star(dx,dy,5*Math.sin(pi*q),col)
 switch(id){
 case 'iron_aegis':shield(21*s,col);shield(15*s,ice);star(0,-2,8*s,gold);break
 case 'guard_break':dart(dx,dy,t*2.7,0,8);for(const k of [-1,1]){line([[k*2*r/3,-16],[k*7*p,-4],[k*r/2,2],[k*9*p,15]],col,2)}burst(9,34);break
 case 'crescent_slash':arc(t*4-2,12+16*s,5,2.8);arc(t*4-2.6,11+12*s,1,2);break
 case 'starfire':dart(-35,-62,t*2,-8,8);if(p){rune(5,r,t*3,2);burst(15,40,gold)}break
 case 'frostbind':each(6,a=>{c.save();c.rotate(a);const d=20*s;line([[0,0],[0,-d]],col,2);line([[-5,-d],[0,-d*.65],[5,-d]],ice);c.restore()});break
 case 'rift_bolt':for(const k of [-1,1])ring(dx*(1-q),dy*(1-q),4,13,k*t*5);beam(dx,dy,dx*(1-q),dy*(1-q),col,4*s+1);burst();break
 case 'twin_shot':dart(dx,dy,t*1.9,-12);dart(dx,dy,(t-.19)*1.9,12);break
 case 'hunters_mark':ring(0,0,28-17*q);each(4,a=>line([[Math.cos(a)*7,Math.sin(a)*7],[Math.cos(a)*19,Math.sin(a)*19]],gold,2));shard(0,0,6*s);break
 case 'volley':each(7,(_,i)=>dart(-24+i*3,-50,t*2.2-i*.14,0,5,i%2?col:gold));burst();break
 case 'sanctuary':ring(0,14,25*s,7*s);each(6,a=>{const u=22*s*Math.cos(a+t);beam(u,14,u,14-32*s,col,1.5)});star(0,-5,11*s,gold);break
 case 'dawnlight':beam(0,-65,0,14,col,12*s);line([[-10,0],[10,0]],ice,3);line([[0,-10],[0,11]],ice,3);burst(8,32);break
 case 'radiant_ward':ring(0,0,17*s,23*s,0,col,2);rune(6,19*s,t);wheel(6,19*s,t,shard,3);break
 case 'verdant_circle':ring(0,13,r,7);each(10,a=>shard(Math.cos(a+t)*r,13+Math.sin(a+t)*6-27*p,5,a+t));break
 case 'lifebloom':petals(7,10*s,9*s,t);petals(5,5*s,5*s,-t,gold);star(0,0,5*s);break
 case 'briar_covenant':for(const k of [-1,1])each(8,(_,i)=>shard(k*(12+3*Math.sin(i+t*6)),15-i*5*q,4,k*.75,i%2?col:'#63ba61'));break
 case 'moonpiercer':dart(dx,dy,t*2,-9,11);if(p){beam(0,0,-dx*p*.5,-dy*p*.5);arc(p*2,r,3,4)}break
 case 'lunar_brand':ring(0,-5,16*s,16*s,0,col,1,0,tau,true);ring(5*s,-8,14*s,14*s,0,ink,1,0,tau,true);star(3,0,6*s);break
 case 'eclipse_rain':ring(0,-31,10*s,10*s,0,ink,1,0,tau,true);ring(0,-31,10*s,10*s,0,col,2);each(6,(a,i)=>dart(19*Math.cos(a),-31,t*2.4-i*.23,0,6));break
 case 'grave_oath':rune(5,19*s,-t,2);each(5,a=>shard(Math.cos(a-t)*20,Math.sin(a-t)*10+8-14*p,8));break
 case 'soul_reaver':arc(-t*4,20,3,3.8);each(4,(a,i)=>dart(dx,dy,1-t*1.4+i*.13,15*Math.cos(a),4));break
 case 'sepulchral_sweep':arc(t*6,27*s,4,4);arc(t*6+pi,18*s,2,3,ice);burst(7);break
 case 'inferno':each(13,(a,i)=>{const f=(t+i*.31)%1;shard(Math.sin(a)*16+4*Math.sin(6*f),16-44*f,14*(1-f),.22*Math.cos(a+t*9),i%2?col:gold)});break
 case 'cinder_seal':rune(3,17*s,t);rune(3,17*s,t+pi,1,gold);ring(0,0,21*s);burst(6);break
 case 'phoenix_lance':dart(dx,dy,t*2,0,12);for(const k of [-1,1])each(5,(_,i)=>shard(k*(4+4*i)*s,-i*3,14-i,-k*(.28+i*.16),i%2?gold:col));break
 case 'constellation':rune(7,24*s,t,3);each(7,a=>star(Math.cos(a+t)*24*s,Math.sin(a+t)*24*s,4,gold));break
 case 'comet_mend':dart(42,-48,t*1.8,-10,9);if(p){star(0,0,r*.55);ring(0,8,r,5)}break
 case 'astral_benediction':each(3,a=>ring(0,0,23*s,8*s,a+t));star(0,0,10*s);break
 case 'executioners_fang':for(const k of [-1,1])shard(k*9*(1-q),0,24*s,k*.67);burst(6,18);break
 case 'shadowstep':each(6,(_,i)=>ring(dx*(1-i/6),dy*(1-i/6),5,13,t,ink,1,0,tau,true));arc(3-t*5,19,4);break
 case 'umbral_flurry':each(5,(a,i)=>shard(0,0,22*Math.sin(pi*cl(t*2-i*.23)),a+t,i%2?col:'#fc8afd'));break
 case 'mirepool':each(3,(_,i)=>ring(0,12,8+((t+i/3)%1)*19,3+i*2,0,col,1.5));each(9,(a,i)=>ring(Math.cos(a)*15,12-32*((t+i*.22)%1),2));break
 case 'bog_hex':spiral(2,23,7*t);spikes(3,13*s,'#72b849');break
 case 'toadcurse':for(const k of [-1,1]){ring(8*k,-7,6*s);shard(8*k,-7,4*s)}ring(0,2,15*s,7*s,0,col,2,0,pi);dart(dx,dy,t*2,-18);break
 case 'sirocco_bastion':each(5,(_,i)=>ring(0,15-7*i,(10+3*i)*s,4,.2*Math.sin(t*9+i),i%2?gold:col));break
 case 'dune_spike':spikes(3,21*s);burst(9,30,gold);break
 case 'glassstorm':each(13,(a,i)=>shard(Math.cos(a+t*6)*22,20-45*((t+i*.13)%1),5,a+t*8,i%2?col:'#98e6ff'));break
 case 'crystal_flurry':wheel(8,31-26*q,t*4,shard,8);burst(8,32);break
 case 'absolute_zero':ring(0,0,32*(1-q),32*(1-q),0,col,3);if(p){wheel(12,r,t,shard,10);star(0,0,18*(1-p))}break
 case 'frozen_prison':spikes(5,18*q);rune(6,22*q,pi/6);break
 case 'healing_tide':each(3,(_,i)=>line(Array.from({length:26},(_,j)=>[j*2-25,16-28*t+Math.sin(j*.4+t*8)*5-i*5]),i===1?ice:col,2));break
 case 'riptide_renewal':spiral(3,24*s,t*8);star(0,0,8*s,gold);break
 case 'undertow':for(const k of [0,pi])spiral(1.4,34-28*t,k-t*8);wheel(6,30-26*t,t*7,shard,4,.6);break
 case 'needleburst':each(5,(_,i)=>dart(dx,dy,t*2-i*.09,(i-2)*8,8));break
 case 'mycelial_snare':each(7,a=>{const X=Math.cos(a)*23*s,Y=Math.sin(a)*22*s;line([[0,8],[X*.6,Y*.3],[X,Y]],col,1.4);ring(X,Y,3)});break
 case 'sporeburst':each(12,(a,i)=>ring(Math.cos(a)*r,Math.sin(a)*r-10*t,2+i%4,2+i%4,0,i%2?col:'#c0f58e',1.5));break
 case 'prism_bulwark':each(3,(a,i)=>rune(4,(10+5*i)*s,pi/4+a+t,1,[col,gold,'#ff90fa'][i]));shield(16*s,ice);break
 case 'refraction_strike':beam(dx,dy,dx*(1-q),dy*(1-q));if(p)each(5,(a,i)=>beam(0,0,33*p*Math.cos(a),33*p*Math.sin(a),['#fd86a9',gold,'#a4ffa1',col,'#a88aff'][i]));break
 case 'prismatic_pulse':each(6,(a,i)=>arc(a+t*4,r,4,.92,['#ff617f',gold,'#8effbd',col,'#9e93ff','#fe85ff'][i]));star(0,0,9*s);break
 case 'nullfield':rune(6,r,t);rune(6,26-16*p,-t);line([[-14*s,14*s],[14*s,-14*s]],ice,3);break
 case 'entropy_brand':each(4,(_,i)=>rune(3,5+i*5,t*4+i*.7,1,i%2?col:ink));shard(0,0,10*s);break
 case 'event_horizon':ring(0,0,13*s,13*s,0,'#050216',1,0,tau,true);ring(0,0,14*s,14*s,0,col,2);ring(0,0,28*s,5*s,-.4,ice,1.5);wheel(10,35-32*t,t*6,shard,3);break
 }
 for(const [u,v] of others){const X=u-x,Y=v-y;ring(X,Y,10*s,6*s,0,col);star(X,Y,5*s)}
 c.restore()
}
const api={draw,ids}
if(typeof module!=='undefined')module.exports=api;else root.Arts26=api
})(globalThis)
