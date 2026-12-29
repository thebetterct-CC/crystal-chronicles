(function(root){
'use strict'
const T=typeof module!=='undefined'?require('./trades.js'):root.Trades
const names=['Hearthstead','Sawmill','Quarry','Iron mine','Windmill','Aether spire','Crystal Archive','Rune Atelier','Echo Belfry'],
 resources=['Wood','Stone','Iron','Food','Aether'],wards=['Westwood','Crown Heights','Ember Ridge'],
 ornaments=['Fountain','Cherry grove','Winged sentinel'],special=[[1,4],[5],[2,3]]
const make=k=>({k,lv:1,w:k?1:0})
function init(s){
 const d=s.dominion??={pop:8,stock:[50,45,20,35,12],plots:[make(1),make(4),null,make(0),make(5),null,make(3),make(2),null],open:[true,true,false],art:0,clock:0,delay:0,depth:0,best:0}
 T.init(d);d.arcana??={insight:0,ink:0,echo:0,studies:[0,0,0],runes:[0,0,0,0],solved:0};d.arcana.engravings??=[0,0,0];return d
}
const capacity=d=>6*T.milestone(d,1)+d.plots.reduce((n,p)=>n+(p?.k===0?8+4*p.lv:(p?.housing||0)),0)
const free=d=>d.pop-d.plots.reduce((n,p)=>n+(p?.w||0),0)
const rank=d=>d.plots.reduce((n,p)=>n+(p?.lv||0),0)
function output(d,i){
 const p=d.plots[i];if(!p?.k)return 0;
 if(p.k>=6)return p.lv*(1+p.w)
 return (1+T.boost(d.trades[p.k-1])/100)*(1+p.w*2)*p.lv*(special[Math.floor(i/3)].includes(p.k)?1.25:1)
}
function rates(d){
 const a=resources.map(()=>0)
 d.plots.forEach((p,i)=>{if(p?.k&&p.k<6)a[p.k-1]+=output(d,i)})
 return a
}
function tick(s){
 const d=init(s)
 if(d.delay)d.delay--
 d.clock=(d.clock+1)%60
 if(d.clock%15===0)rates(d).forEach((r,i)=>d.stock[i]+=r)
 if(!d.clock){
  T.passive(d)
  d.plots.forEach((p,i)=>{
   if(p?.k===6)d.arcana.insight+=output(d,i)
   if(p?.k===7)d.arcana.ink+=output(d,i)
  })
 }
 if(!d.clock&&d.pop<capacity(d)&&d.stock[3]>=10){d.pop++;d.stock[3]-=10}
}
// Costs are in gold followed by the five storehouse resources.
function price(d,i){
 const p=d.plots[i],n=p?p.lv:0
 if(n>=30)return null
 const m=n?n*n:0.5,scale=1+Math.ceil(Math.max(0,n-5)**2/5)
 return [Math.floor(20*m),20*m*scale,16*m*scale,6*m*scale,4*m*(scale-1),2*m*scale]
}
// Higher works draw on guild tools and the specialty material of a second trade.
function works(d,i){
 const p=d.plots[i]
 if(!p||p.lv<10||p.lv>=30)return null
 const trade=[3,0,1,2,3,4,4,2,1][p.k],material=[0,2,3,0,1,3,1,4,2][p.k]
 const tool=2+Math.floor((p.lv-10)*.6),goods=Math.ceil((p.lv-9)**2/4)
 return {trade,material,tool,goods,ready:d.trades[trade].tool>=tool&&d.trades[material].goods>=goods}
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
  const recovery=(25+5*T.milestone(d,3))/100
  for(const h of s.heroes){
   const E=engine(),max=E.stats(s,h).maxHP
   if(h.hp>0)h.hp=Math.min(max,h.hp+Math.ceil(max*recovery))
   E.restoreMP(h,Math.ceil(E.maxMP(h)*recovery))
  }
  d.delay=120-15*T.milestone(d,0);return true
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
 if(key==='convert'&&canConvert(d,p)&&Number.isInteger(v)&&v>=6&&v<=8&&!has(d,v)){
  if(p.k===0)p.housing=8+4*p.lv
  p.k=v;return true
 }
 if(key==='build'){
  if(v>=6&&has(d,v))return false
  if(p||(!d.open[i/3|0]&&i%3===2)||!Number.isInteger(v)||!names[v]||!pay(s,price(d,i)))return false
  d.plots[i]=make(v);d.plots[i].w=0;return true
 }
 if(key==='up'&&p){
  const w=works(d,i)
  if((w&&!w.ready)||!pay(s,price(d,i)))return false
  if(w)d.trades[w.material].goods-=w.goods
  p.lv++;return true
 }
 if(key==='work'&&p?.k&&(v===1&&free(d)&&p.w<p.lv+2||v===-1&&p.w>0)){p.w+=v;return true}
 return false
}
function engine(){return typeof module!=='undefined'?require('./engine.js'):root.EmberEngine}
const gem=()=>Math.floor(Math.random()*4)
function board(d){
 const tier=T.stage(T.init(d)[2])
 return d.mine??={tier,cells:Array.from({length:36},gem),moves:10+2*tier,score:0}
}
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
 d.stock[r]+=value;m.score+=n*n+(m.tier&&k===m.focus?n*m.tier:0)
 vein.forEach(j=>c[j]=-1)
 for(let x=0;x<6;x++){
  let dest=30+x
  for(let y=30+x;y>=0;y-=6)if(c[y]!==-1){c[dest]=c[y];dest-=6}
  for(;dest>=0;dest-=6)c[dest]=gem()
 }
 let result='+'+value+' '+resources[r]+' · '+n+' tiles'
 if(m.tier){
  m.focus=(k+1)%4
  result+=' · Next bonus '+resources[[1,2,4,0][m.focus]]
 }
 if(!--m.moves){
  d.depth++;d.best=Math.max(d.best,m.score)
  const bonus=Math.floor(m.score/8);d.stock[2]+=bonus
  result='Shaft cleared · +'+bonus+' iron · '+T.finish(d,2,m.score,T.quality(2,m.tier||0,m.score),m.tier||0);delete d.mine
 }
 return result
}
function valid(d){
 if(d===undefined)return true
 const num=(x,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=0&&x<=max
 const arr=(a,n,test)=>Array.isArray(a)&&a.length===n&&a.every(test)
 return !!d&&T.valid(d.trades)&&arr(d.stock,5,x=>Number.isFinite(x)&&x>=0)&&num(d.clock,59)&&num(d.delay,120)&&num(d.depth)&&num(d.best)&&num(d.art,2)&&
 arr(d.open,3,x=>typeof x==='boolean')&&arr(d.plots,9,(p,i)=>p===null||p&&num(p.k,8)&&(p.housing===undefined||p.k>=6&&num(p.housing,128))&&num(p.lv,30)&&p.lv>0&&num(p.w,p.k?p.lv+2:0)&&(i%3!==2||d.open[i/3|0]))&&
 names.every((_,k)=>k<6?has(d,k):d.plots.filter(p=>p?.k===k).length<=1)&&validArc(d.arcana,num,arr)&&num(d.pop,capacity(d))&&free(d)>=0&&
 (d.mine===undefined||d.mine&&num(d.mine.tier??0,3)&&num(d.mine.focus??0,3)&&num(d.mine.moves,10+2*(d.mine.tier||0))&&d.mine.moves>0&&num(d.mine.score)&&arr(d.mine.cells,36,x=>num(x,3)))
}
const has=(d,k)=>d.plots.some(p=>p?.k===k)
const canConvert=(d,p)=>p&&p.k<6&&d.plots.filter(q=>q?.k===p.k).length>1
const runeNames=['Unbound','Flare','Bastion','Spring']
const effects=['Critical damage','Damage resistance','Healing power']
const rotate=m=>(m<<1&15)|(m>>3)
// Four ports clockwise from north. Only reciprocal connections conduct.
function neighbors(i,w){
 return [i-w,i%w===w-1?-1:i+1,i+w,i%w?i-1:-1]
}
function lit(c){
 const seen=new Set([0])
 for(const i of seen)neighbors(i,Math.sqrt(c.length)).forEach((j,k)=>{
  if(c[i]&(1<<k)&&c[j]&(1<<((k+2)%4)))seen.add(j)
 })
 return seen
}
function lattice(rand=Math.random,w=4){
 const c=Array(w*w).fill(0),tree=[0]
 while(tree.length<c.length){
  const edges=[]
  for(const i of tree)neighbors(i,Math.sqrt(c.length)).forEach((j,k)=>{if(j>=0&&j<c.length&&!tree.includes(j))edges.push([i,j,k])})
  const [i,j,k]=edges[Math.floor(rand()*edges.length)]
  c[i]|=1<<k;c[j]|=1<<((k+2)%4);tree.push(j)
 }
 for(let i=0;i<c.length;i++)for(let j=Math.floor(rand()*4);j;j--)c[i]=rotate(c[i])
 if(lit(c).size===c.length)c[0]=rotate(c[0])
 return c
}
const facility=(d,k)=>d.plots.find(p=>p?.k===k)?.lv||0
const width=d=>facility(d,8)>=20?6:facility(d,8)>=10?5:4
function echoes(d){
 const size=d.arcana.grid?Math.sqrt(d.arcana.grid.length):width(d)
 return Math.ceil((size-3)*output(d,d.plots.findIndex(p=>p?.k===8))*(5+T.milestone(d,4))/5)
}
function studyCost(n){
 const m=n+1,extra=Math.max(0,m-3)
 return {insight:4*m*m+6*extra**4,aether:5*m+extra**4,echo:Math.floor(n/2)+extra**3,lv:1+Math.floor(Math.max(0,n-4)*1.8)}
}
function runeCost(n){
 const m=n+1
 return {ink:50*m**4,aether:15*m**3,lv:1+3*n,goods:m*m}
}
const runeTrade=[2,1,3]
function runeReady(d,i,c){
 return facility(d,7)>=c.lv&&d.arcana.ink>=c.ink&&d.stock[4]>=c.aether&&d.trades[runeTrade[i]].goods>=c.goods
}
const runeValue=(a,i)=>[12,5,12][i]+(i===1?.5:2)*(a?.engravings?.[i]||0)

function arc(d,key,i,h){
 const a=d.arcana
 if(!Number.isInteger(i)||i<0)return false
 if(key==='study'&&has(d,6)&&i<3){
  const n=a.studies[i],c=studyCost(n)
  if(n>=20||facility(d,6)<c.lv||a.insight<c.insight||d.stock[4]<c.aether||a.echo<c.echo)return false
  a.insight-=c.insight;d.stock[4]-=c.aether;a.echo-=c.echo;a.studies[i]++
  return effects[i]+' research · Rank '+(n+1)
 }
 if(key==='engrave'&&i<3){
  const n=a.engravings[i],c=runeCost(n)
  if(n>=10||!runeReady(d,i,c))return false
  a.ink-=c.ink;d.stock[4]-=c.aether;d.trades[runeTrade[i]].goods-=c.goods
  a.engravings[i]++
  return runeNames[i+1]+' · Engraving '+(n+1)
 }
 if(key==='bind'&&has(d,7)&&i<=3&&Number.isInteger(h)&&h>=0&&h<4&&a.runes[h]!==i){
  if(i){if(a.ink<3||d.stock[4]<5)return false;a.ink-=3;d.stock[4]-=5}
  a.runes[h]=i;return runeNames[i]+' · '+(i?'Enchantment applied':'Enchantment removed')
 }
 if(key==='turn'&&has(d,8)&&a.grid&&i<a.grid.length){
  a.grid[i]=rotate(a.grid[i])
  if(lit(a.grid).size<a.grid.length)return true
  const reward=echoes(d)
  a.echo+=reward;a.solved++;a.grid=lattice(Math.random,width(d))
  return 'Perfect resonance · +'+reward+' echoes'
 }
 return false
}
function validArc(a,num,arr){
 return a===undefined||a&&num(a.insight)&&num(a.ink)&&num(a.echo)&&num(a.solved)&&arr(a.studies,3,n=>num(n,20))&&(a.engravings===undefined||arr(a.engravings,3,n=>num(n,10)))&&arr(a.runes,4,n=>num(n,3))&&(a.grid===undefined||[16,25,36].some(size=>arr(a.grid,size,n=>num(n,15)&&n>0)))
}
const api={works,facility,runeCost,runeTrade,runeValue,runeReady,width,echoes,arc,lit,lattice,rotate,studyCost,has,canConvert,runeNames,effects,valid,names,resources,wards,special,ornaments,init,capacity,free,rank,output,rates,tick,price,expansion,cargo,can,action,board,dig}
if(typeof module!=='undefined')module.exports=api;else root.Dominion=api
})(globalThis)
