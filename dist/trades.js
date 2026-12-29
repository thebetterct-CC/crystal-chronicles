(function(root){
'use strict'
const names=['Forestry','Stonecraft','Mining','Farming','Aethercraft']
const titles=['Timberwright','Mason’s vault','Skyvein','Sunfield','Star lattice']
const tools=['Felling axe','Chisel','Pickaxe','Sickle','Focus lens']
const goods=['Heartwood','Moonstone','Starsteel','Sungrain','Aetherglass']
const projects=['Trail wagons','Runic bulwark','Starsteel edges','Expedition feast','Prismatic focus']
const effects=['+4% gold','+3% DEF','+2% ATK','+3% max HP','+2% critical chance']
const blank=()=>({xp:0,goods:0,tool:0,project:0,rounds:0,passive:0,best:0})
function init(d){
 if(!d.trades){
  d.trades=names.map(blank)
  const m=d.trades[2]
  m.rounds=d.depth;m.best=d.best;m.xp=Math.min(need(50),d.depth*50)
 }
 return d.trades
}
const need=lv=>50*(lv-1)*lv
function level(t){return Math.min(50,Math.floor((1+Math.sqrt(1+4*t.xp/50))/2))}
const boost=t=>2*(level(t)-1)+10*t.tool
const rank=(s,k)=>s.dominion?.trades?.[k]?.project||0
function gain(t,xp){t.xp=Math.min(need(50),t.xp+xp)}
function passive(d){
 const crew=[0,0,0,0,0]
 for(const p of d.plots)if(p?.k&&p.k<=5)crew[p.k-1]+=p.w
 init(d).forEach((t,i)=>{
  if(!crew[i])return
  const n=Math.min(5,crew[i])
  gain(t,n);t.passive+=n
  if(t.passive>=80){t.goods++;t.passive-=80}
 })
}
function order(d,i,type){
 const t=d.trades[i],isTool=type==='tool',n=(isTool?t.tool:t.project)+1
 if(n>5)return null
 const req=isTool?[2,4,7,11,16][n-1]:[2,5,10,16,25][n-1]
 const raw=[0,0,0,0,0],rare=raw.slice()
 raw[i]=(isTool?50:100)*n*n;raw[(i+2)%5]=25*n*n
 rare[i]=isTool?n:2*n; if(!isTool)rare[(i+1)%5]=n
 const ready=level(t)>=req&&raw.every((x,j)=>d.stock[j]>=x&&d.trades[j].goods>=rare[j])
 return {req,raw,rare,ready,n}
}
function craft(d,i,type){
 if(!d.trades[i]||!['tool','project'].includes(type))return false
 const o=order(d,i,type);if(!o?.ready)return false
 o.raw.forEach((x,j)=>{d.stock[j]-=x;d.trades[j].goods-=o.rare[j]})
 d.trades[i][type]++;return true
}
const rnd=n=>Math.floor(Math.random()*n)
function toggle(c,i){
 for(const j of [i,i-3,i+3,i%3?i-1:-1,i%3<2?i+1:-1])if(j>=0&&j<9)c[j]^=1
}
function setup(i){
 if(i===0){
  const cuts=[2+rnd(3),5+rnd(3),8+rnd(3)]
  const target=cuts[rnd(3)]+cuts[rnd(3)]+cuts[rnd(3)]
  return {cuts,target,left:3,sum:0}
 }
 if(i===1){
  const c=Array.from({length:12},(_,j)=>j%6)
  for(let j=11;j;j--){const k=rnd(j+1);[c[j],c[k]]=[c[k],c[j]]}
  return {c,shown:[],turns:0}
 }
 if(i===3)return {c:Array.from({length:16},()=>1+rnd(4)),left:6,score:0}
 const c=Array(9).fill(1)
 do{for(let j=0;j<5;j++)toggle(c,rnd(9))}while(c.every(Boolean))
 return {c,original:c.slice(),turns:0}
}
function board(d,i){const t=init(d)[i];return t.game??=setup(i)}
function finish(d,i,score,quality){
 const t=d.trades[i],old=level(t),xp=35+quality*15,amount=Math.ceil((12+quality*8)*(1+boost(t)/100))
 t.rounds++;t.best=i===1||i===4?Math.min(t.best||Infinity,score):Math.max(t.best,score)
 gain(t,xp);t.goods+=quality;d.stock[i]+=amount;delete t.game
 return '+'+amount+' '+['Wood','Stone','Iron','Food','Aether'][i]+' · +'+quality+' '+goods[i]+' · '+(old===50?'Master':('+'+xp+' XP'))+(level(t)>old?' · Level '+level(t)+'!':'')
}
function play(d,i,j){
 if(!Number.isInteger(j)||![0,1,3,4].includes(i))return
 const g=board(d,i)
 if(j===-1&&i===4){g.c=g.original.slice();g.turns=0;return 'Lattice reset'}
 if(j<0||j>=[3,12,0,16,9][i])return
 if(i===0){
  g.sum+=g.cuts[j];g.left--
  if(g.left)return 'Cut '+g.cuts[j]+' ft'
  const off=Math.abs(g.target-g.sum)
  if(off){delete d.trades[i].game;return 'Off by '+off+' ft · Try a new order'}
  return finish(d,i,g.sum,1)
 }
 if(i===1){
  if(g.shown.length===2)g.shown=[]
  if(g.c[j]<0||g.shown.includes(j))return
  g.shown.push(j)
  if(g.shown.length===1)return 'Find its twin'
  g.turns++
  if(g.c[g.shown[0]]!==g.c[j])return 'Different stones · Pick again'
  for(const k of g.shown)g.c[k]=-1
  g.shown=[]
  if(g.c.every(x=>x===-1))return finish(d,i,g.turns,g.turns<=10?3:g.turns<=14?2:1)
  return 'Pair found!'
 }
 if(i===3){
  const n=g.c[j];if(!n)return
  g.score+=n;g.c[j]=0
  for(let k=0;k<16;k++)if((Math.floor(k/4)===Math.floor(j/4)||k%4===j%4)&&g.c[k])g.c[k]=Math.min(6,g.c[k]+1)
  if(!--g.left)return finish(d,i,g.score,g.score>=32?3:g.score>=27?2:1)
  return '+'+n+' grain'
 }
 toggle(g.c,j);g.turns++
 if(g.c.every(Boolean))return finish(d,i,g.turns,g.turns<=5?3:g.turns<=9?2:1)
 return 'Light every star'
}
function valid(a){
 const n=(x,m=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=0&&x<=m
 const list=(c,len,max)=>Array.isArray(c)&&c.length===len&&c.every(x=>n(x,max))
 return a===undefined||Array.isArray(a)&&a.length===5&&a.every((t,i)=>{
  if(!t||!n(t.xp,need(50))||!n(t.goods)||!n(t.tool,5)||!n(t.project,5)||!n(t.rounds)||!n(t.best)||!n(t.passive,79))return false
  const g=t.game;if(g===undefined)return true
  if(!g)return false
  if(i===0)return list(g.cuts,3,10)&&n(g.target,30)&&n(g.left,3)&&g.left>0&&n(g.sum,30)
  if(i===1)return Array.isArray(g.c)&&g.c.length===12&&g.c.every(x=>x===-1||n(x,5))&&Array.isArray(g.shown)&&g.shown.length<=2&&g.shown.every(x=>n(x,11))&&n(g.turns)
  if(i===3)return list(g.c,16,6)&&n(g.score,36)&&n(g.left,6)&&g.left>0
  return i===4&&list(g.c,9,1)&&list(g.original,9,1)&&n(g.turns)
 })
}
const api={names,titles,tools,goods,projects,effects,init,need,level,boost,rank,passive,order,craft,board,finish,play,valid}
if(typeof module!=='undefined')module.exports=api;else root.Trades=api
})(globalThis)
