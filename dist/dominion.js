(function(root){
'use strict'
const T=typeof module!=='undefined'?require('./trades.js'):root.Trades
const names=['Hearthstead','Sawmill','Quarry','Iron mine','Windmill','Aether spire'],
 resources=['Wood','Stone','Iron','Food','Aether'],wards=['Westwood','Crown Heights','Ember Ridge'],
 ornaments=['Fountain','Cherry grove','Winged sentinel'],special=[[1,4],[5],[2,3]]
const make=k=>({k,lv:1,w:k?1:0})
function init(s){
 const d=s.dominion??={pop:8,stock:[50,45,20,35,12],plots:[make(1),make(4),null,make(0),make(5),null,make(3),make(2),null],open:[true,true,false],art:0,clock:0,delay:0,depth:0,best:0}
 T.init(d);return d
}
const capacity=d=>d.plots.reduce((n,p)=>n+(p?.k===0?8+4*p.lv:0),0)
const free=d=>d.pop-d.plots.reduce((n,p)=>n+(p?.w||0),0)
const rank=d=>d.plots.reduce((n,p)=>n+(p?.lv||0),0)
function output(d,i){
 const p=d.plots[i];if(!p?.k)return 0;
 return (1+T.boost(d.trades[p.k-1])/100)*(1+p.w*2)*p.lv*(special[Math.floor(i/3)].includes(p.k)?1.25:1)
}
function rates(d){
 const a=resources.map(()=>0)
 d.plots.forEach((p,i)=>{if(p?.k)a[p.k-1]+=output(d,i)})
 return a
}
function tick(s){
 const d=init(s)
 if(d.delay)d.delay--
 d.clock=(d.clock+1)%60
 if(d.clock%15===0)rates(d).forEach((r,i)=>d.stock[i]+=r)
 if(!d.clock)T.passive(d)
 if(!d.clock&&d.pop<capacity(d)&&d.stock[3]>=10){d.pop++;d.stock[3]-=10}
}
// Costs are in gold followed by the five storehouse resources.
function price(d,i){
 const p=d.plots[i],n=p?p.lv:0
 if(n>=10)return null
 const m=n?n*n:0.5
 return [Math.floor(20*m),20*m,16*m,6*m,0,2*m]
}
const expansion=[150,120,100,40,50,25],cargo=[0,0,0,0,25,10]
function can(s,c){return !!c&&c.every((n,i)=>n<=(i?s.dominion.stock[i-1]:s.gold))}
function pay(s,c){
 if(!can(s,c))return false
 s.gold-=c[0];c.slice(1).forEach((n,i)=>s.dominion.stock[i]-=n);return true
}
function action(s,key,i,v){
 const d=init(s),p=d.plots[i]
 if(!Number.isInteger(i)||i<0||i>8)return false
 if(key==='cargo'){
  if(d.delay||!s.heroes.some(h=>h.mp<engine().maxMP(h)||h.hp>0&&h.hp<engine().stats(s,h).maxHP)||!pay(s,cargo))return false
  for(const h of s.heroes){
   const E=engine(),max=E.stats(s,h).maxHP
   if(h.hp>0)h.hp=Math.min(max,h.hp+Math.ceil(max*.25))
   E.restoreMP(h,Math.ceil(E.maxMP(h)*.25))
  }
  d.delay=120;return true
 }
 if(key==='art'){d.art=(d.art+1)%3;return true}
 if(key==='expand'){
  if(d.open[i]!==false||!pay(s,expansion))return false
  d.open[i]=true;return true
 }
 if(key==='move'){
  if(!p||!Number.isInteger(v)||v<0||v>8||i===v||(!d.open[v/3|0]&&v%3===2))return false
  d.plots[i]=d.plots[v];d.plots[v]=p;return true
 }
 if(key==='build'){
  if(p||(!d.open[i/3|0]&&i%3===2)||!Number.isInteger(v)||!names[v]||!pay(s,price(d,i)))return false
  d.plots[i]=make(v);d.plots[i].w=0;return true
 }
 if(key==='up'&&p&&pay(s,price(d,i))){p.lv++;return true}
 if(key==='work'&&p?.k&&(v===1&&free(d)&&p.w<p.lv+2||v===-1&&p.w>0)){p.w+=v;return true}
 return false
}
function engine(){return typeof module!=='undefined'?require('./engine.js'):root.EmberEngine}
const gem=()=>Math.floor(Math.random()*4)
function board(d){return d.mine??={cells:Array.from({length:36},gem),moves:10,score:0}}
function group(c,i){
 const a=new Set([i])
 for(const j of a)for(const k of [j-6,j+6,j%6?j-1:-1,j%6<5?j+1:-1])if(c[k]===c[i])a.add(k)
 return [...a]
}
function dig(d,i){
 if(!Number.isInteger(i)||i<0||i>=36)return
 const m=board(d),c=m.cells,k=c[i],vein=group(c,i),n=vein.length
 const value=Math.ceil(n*(n+1)/2*(1+Math.min(1,d.depth*.02))*(1+T.boost(d.trades[2])/100))
 const r=[1,2,4,0][k]
 d.stock[r]+=value;m.score+=n*n
 vein.forEach(j=>c[j]=-1)
 for(let x=0;x<6;x++){
  let dest=30+x
  for(let y=30+x;y>=0;y-=6)if(c[y]!==-1){c[dest]=c[y];dest-=6}
  for(;dest>=0;dest-=6)c[dest]=gem()
 }
 let result='+'+value+' '+resources[r]+' · '+n+' tiles'
 if(!--m.moves){
  d.depth++;d.best=Math.max(d.best,m.score)
  const bonus=Math.floor(m.score/8);d.stock[2]+=bonus
  result='Shaft cleared · +'+bonus+' iron · '+T.finish(d,2,m.score,m.score>=220?3:m.score>=100?2:1);delete d.mine
 }
 return result
}
function valid(d){
 if(d===undefined)return true
 const num=(x,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=0&&x<=max
 const arr=(a,n,test)=>Array.isArray(a)&&a.length===n&&a.every(test)
 return !!d&&T.valid(d.trades)&&arr(d.stock,5,x=>Number.isFinite(x)&&x>=0)&&num(d.clock,59)&&num(d.delay,120)&&num(d.depth)&&num(d.best)&&num(d.art,2)&&
 arr(d.open,3,x=>typeof x==='boolean')&&arr(d.plots,9,(p,i)=>p===null||p&&num(p.k,5)&&num(p.lv,10)&&p.lv>0&&num(p.w,p.k?p.lv+2:0)&&(i%3!==2||d.open[i/3|0]))&&
 names.every((_,k)=>d.plots.some(p=>p?.k===k))&&num(d.pop,capacity(d))&&free(d)>=0&&
 (d.mine===undefined||d.mine&&num(d.mine.moves,10)&&d.mine.moves>0&&num(d.mine.score)&&arr(d.mine.cells,36,x=>num(x,3)))
}
const api={valid,names,resources,wards,special,ornaments,init,capacity,free,rank,output,rates,tick,price,expansion,cargo,can,action,board,dig}
if(typeof module!=='undefined')module.exports=api;else root.Dominion=api
})(globalThis)
