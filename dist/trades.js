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
function level(t){return Math.min(99,Math.floor((1+Math.sqrt(1+4*t.xp/50))/2))}
const boost=t=>2*(level(t)-1)+10*t.tool
const rank=(s,k)=>{const n=s.dominion?.trades?.[k]?.project||0;return Math.min(n,5)+Math.max(0,n-5)/2}
const milestones=[6,10,15]
const perks=['−15 seconds between supply runs','+6 resident capacity','+1 ingot per batch','+5% HP and MP per supply run','+20% echoes per circuit']
const milestone=(d,i)=>milestones.filter(n=>(d?.trades?.[i]?.project||0)>=n).length
const contracts=[
 ['Trail markers','Bridge timbers','Airship ribs','Royal keel'],
 ['River stones','Mosaic tiles','Palace seals','Crown jewels'],
 ['Iron drift','Gilded seam','Starsteel vein','Worldheart shaft'],
 ['Field harvest','Orchard rows','Sungrain terraces','Royal gardens'],
 ['Star lattice','Aurora web','Astral chart','Celestial vault']
]
const stages=['Apprentice','Journeyman','Expert','Master']
const gates=[1,12,35,65]
const stage=t=>gates.filter(n=>level(t)>=n).length-1
function gain(t,xp){t.xp=Math.min(need(99),t.xp+xp)}
function crewRate(d,i){
 const t=d.trades[i]
 return d.plots.reduce((n,p)=>n+(p?.k===i+1?p.w*(1+Math.floor(p.lv/5)+Math.floor(t.tool/5)):0),0)
}
function passive(d){
 init(d).forEach((t,i)=>{
  const n=crewRate(d,i)
  gain(t,n);t.passive+=n
  t.goods+=Math.floor(t.passive/80);t.passive%=80
 })
}
const grades=['Field','Tempered','Artisan','Royal','Astral']
const grade=n=>grades[Math.floor((n-1)/3)]
function order(d,i,type){
 const t=d.trades[i],isTool=type==='tool',n=(isTool?t.tool:t.project)+1
 if(n>15)return null
 const req=n<=5?(isTool?[2,4,7,11,16]:[2,5,10,16,25])[n-1]:Math.round((isTool?16:25)+(n-5)*(isTool?7.9:7.4))
 const raw=[0,0,0,0,0],rare=raw.slice()
 raw[i]=(isTool?50:100)*n*n;raw[(i+2)%5]=25*n*n
 rare[i]=isTool?n:2*n; if(!isTool)rare[(i+1)%5]=n
 if(n>5){
  const m=n-5,j=(i+1+Math.floor(m/3))%5
  raw[i]*=1+m*m
  raw[(i+2)%5]*=1+m*m
  rare[i]+=m*m*(isTool?1:2)
  rare[j]+=3*m
  if(n>=10)rare[(i+2)%5]+=m*m
 }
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
 const w=Math.sqrt(c.length)
 for(const j of [i,i-w,i+w,i%w?i-1:-1,i%w<w-1?i+1:-1])if(j>=0&&j<c.length)c[j]^=1
}
function setup(i,tier){
 if(i===0){
  const cuts=Array.from({length:3+tier},(_,k)=>2+k*3+rnd(3)),left=3+tier
  const target=Array.from({length:left},()=>cuts[rnd(cuts.length)]).reduce((a,b)=>a+b)
  return {tier,cuts,target,left,sum:0}
 }
 if(i===1){
  const pairs=6+2*tier,c=Array.from({length:pairs*2},(_,j)=>j%pairs)
  for(let j=c.length-1;j;j--){const k=rnd(j+1);[c[j],c[k]]=[c[k],c[j]]}
  return {tier,c,shown:[],turns:0}
 }
 if(i===3)return {tier,c:Array.from({length:(4+Math.min(2,tier))**2},()=>1+rnd(4)),left:6+tier*2,score:0}
 const c=Array((3+tier)**2).fill(1)
 for(let j=0;j<5+tier*4;j++)toggle(c,rnd(c.length))
 if(c.every(Boolean))toggle(c,0)
 return {tier,c,original:c.slice(),turns:0}
}
function board(d,i){const t=init(d)[i];return t.game??=setup(i,stage(t))}
function targets(i,r){return [[0,0],[14+6*r,10+4*r],[100+30*r,220+80*r],[27+10*r,32+11*r],[9+6*r,5+4*r]][i]}
function quality(i,r,n){
 const [a,b]=targets(i,r),sign=i===1||i===4?-1:1
 return n*sign>=b*sign?3:n*sign>=a*sign?2:1
}
function finish(d,i,score,quality,r=d.trades[i].game?.tier||0){
 const t=d.trades[i],old=level(t),mult=[1,3,8,16][r],xp=Math.min(need(99)-t.xp,(35+quality*15)*mult),goodsMade=quality*(1+r),amount=Math.ceil(mult*(12+quality*8)*(1+boost(t)/100))
 t.rounds++;t.best=i===1||i===4?Math.min(t.best||Infinity,score):Math.max(t.best,score)
 gain(t,xp);t.goods+=goodsMade;d.stock[i]+=amount;delete t.game
 return '+'+amount+' '+['Wood','Stone','Iron','Food','Aether'][i]+' · +'+goodsMade+' '+goods[i]+' · '+(old===99?'Master':('+'+xp+' XP'))+(level(t)>old?' · Level '+level(t)+'!':'')
}
function play(d,i,j){
 if(!Number.isInteger(j)||![0,1,3,4].includes(i))return
 const g=board(d,i),r=g.tier||0
 if(j===-1&&i===4){g.c=g.original.slice();g.turns=0;return 'Lattice reset'}
 if(j<0||j>=(g.cuts||g.c).length)return
 if(i===0){
  g.sum+=g.cuts[j];g.left--
  if(g.left)return 'Cut '+g.cuts[j]+' ft'
  const off=Math.abs(g.target-g.sum)
  if(off){delete d.trades[i].game;return 'Off by '+off+' ft · Try a new order'}
  return finish(d,i,g.sum,Math.min(3,r+1))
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
  if(g.c.every(x=>x===-1))return finish(d,i,g.turns,quality(i,r,g.turns))
  return 'Pair found!'
 }
 if(i===3){
  const n=g.c[j];if(!n)return
  g.score+=n;g.c[j]=0
  const w=Math.sqrt(g.c.length);for(let k=0;k<g.c.length;k++)if((Math.floor(k/w)===Math.floor(j/w)||k%w===j%w)&&g.c[k])g.c[k]=Math.min(6,g.c[k]+1)
  if(!--g.left)return finish(d,i,g.score,quality(i,r,g.score))
  return '+'+n+' grain'
 }
 toggle(g.c,j);g.turns++
 if(g.c.every(Boolean))return finish(d,i,g.turns,quality(i,r,g.turns))
 return 'Light every star'
}
function valid(a){
 const n=(x,m=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=0&&x<=m
 const list=(c,len,max)=>Array.isArray(c)&&c.length===len&&c.every(x=>n(x,max))
 return a===undefined||Array.isArray(a)&&a.length===5&&a.every((t,i)=>{
  if(!t||!n(t.xp,need(99))||!n(t.goods)||!n(t.tool,15)||!n(t.project,15)||!n(t.rounds)||!n(t.best)||!n(t.passive,79))return false
  const g=t.game;if(g===undefined)return true
  if(!g)return false;const r=g.tier??0;if(!n(r,3))return false
  if(i===0)return list(g.cuts,3+r,10+3*r)&&n(g.target,120)&&n(g.left,3+r)&&g.left>0&&n(g.sum,120)
  if(i===1)return Array.isArray(g.c)&&g.c.length===12+r*4&&g.c.every(x=>x===-1||n(x,5+r*2))&&Array.isArray(g.shown)&&g.shown.length<=2&&g.shown.every(x=>n(x,11+r*4))&&n(g.turns)
  if(i===3)return list(g.c,(4+Math.min(2,r))**2,6)&&n(g.score,36+12*r)&&n(g.left,6+2*r)&&g.left>0
  return i===4&&list(g.c,(3+r)**2,1)&&list(g.original,(3+r)**2,1)&&n(g.turns)
 })
}
const api={milestone,milestones,perks,contracts,grade,gates,stage,stages,targets,quality,crewRate,names,titles,tools,goods,projects,effects,init,need,level,boost,rank,passive,order,craft,board,finish,play,valid}
if(typeof module!=='undefined')module.exports=api;else root.Trades=api
})(globalThis)
