(function(root){
'use strict'
const trades=typeof module!=='undefined'?require('./trades.js'):root.Trades
const fuel=[12,8,30,0,5],requirements=[0,1,2,4,7],bars=[0,1,3,7,14]
const threshold=n=>100*(n-1)+70*Math.max(0,n-20)**2
function level(f){
 let n=Math.min(20,1+Math.floor(f.xp/100))
 while(n<50&&f.xp>=threshold(n+1))n++
 return n
}
const heatSteps=f=>level(f)>=35?5:level(f)>=20?4:3
const cost=f=>fuel.map(n=>n*(1+Math.max(0,Math.floor((level(f)-20)/10))))
const exactXP=f=>[10,25,55][heatSteps(f)-3]

function init(s){return s.forge??={xp:0,bars:0,perfect:0}}
function valid(f){
 const n=(v,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=0&&v<=max
 return f===undefined||!!f&&n(f.bars)&&n(f.xp,threshold(50))&&n(f.perfect)&&(!f.batch||
 (n(f.batch.heat,12)&&n(f.batch.goal,12)&&n(f.batch.steps,5)&&n(f.batch.hits,4)&&n(f.batch.exact,f.batch.hits)))
}
function goal(heat,steps){
 let all=[heat],next=[heat]
 for(let n=0;n<steps;n++){
  next=next.flatMap(x=>[x+3,x-2]).filter(x=>x>=0&&x<=12)
  all.push(...next)
 }
 const options=[...new Set(all)].filter(x=>x!==heat)
 return options[Math.floor(Math.random()*options.length)]
}
const ready=s=>cost(init(s)).every((v,i)=>s.dominion.stock[i]>=v)
function finish(f,exact,d){
 const gain=1+trades.milestone(d,2)+Math.floor(level(f)/5)+Math.floor(exact/2)+(exact===5?1:0),xp=25+exact*exactXP(f)
 f.bars+=gain;if(exact===5)f.perfect++
 const prev=f.xp;f.xp=Math.min(threshold(50),f.xp+xp);delete f.batch
 return '+'+gain+' ingots · +'+(f.xp-prev)+' smithing XP'+(exact===5?' · Perfect temper!':'')
}
function smith(s,action){
 const f=init(s),b=f.batch
 if(!b){
  if(!['quick','start'].includes(action)||!ready(s))return false
  cost(f).forEach((v,i)=>s.dominion.stock[i]-=v)
  if(action==='quick')return finish(f,0,s.dominion)
  f.batch={heat:6,goal:goal(6,heatSteps(f)),steps:heatSteps(f),hits:0,exact:0}
  return 'Match the target and strike.'
 }
 if(action==='strike'){
  const success=b.heat===b.goal
  if(success)b.exact++
  if(++b.hits===5)return finish(f,b.exact,s.dominion)
  b.heat=Math.max(0,b.heat-1);b.steps=heatSteps(f);b.goal=goal(b.heat,b.steps)
  return success?'Clean strike!':'Off target · Base yield secured'
 }
 const delta=action==='heat'?3:action==='cool'?-2:0
 if(!delta||!b.steps||b.heat+delta<0||b.heat+delta>12)return false
 b.steps--;b.heat+=delta
 return b.heat===b.goal?'Ready to strike':'Adjust the heat'
}
function game(){return typeof module!=='undefined'?require('./engine.js'):root.EmberEngine}
function plan(s,h,tier){
 const E=game(),f=init(s),lv=h.level,n=bars[tier]&&Math.max(1,bars[tier]-Math.max(0,Math.floor((level(f)-15)/10))),rank=requirements[tier],rare=Math.max(0,tier-2),gold=lv*n*5
 if(!n)return null
 return {gold,n,rank,rare,lv,ok:s.bag.length<E.BAG_CAPACITY&&s.gold>=gold&&f.bars>=n&&level(f)>=rank&&s.dominion.trades[2].goods>=rare}
}
function make(s,id,slot,tier){
 const E=game(),h=s.heroes.find(x=>x.id===id)
 if(!h||!E.EQUIPMENT_SLOTS.some(x=>x.id===slot)||!Number.isInteger(tier))return false
 const p=plan(s,h,tier);if(!p?.ok)return false
 const g=E.generateGear(s.nextId++,id,slot,p.lv,E.RARITIES[tier].id,E.def(h).id,Math.random,E.dungeonAt(s.zone).terrain)
 s.gold-=p.gold;s.forge.bars-=p.n;s.dominion.trades[2].goods-=p.rare
 g.kept=true;g.forged=true;s.bag.push(g);s.lootCount++
 E.log(s,E.def(h).name+' forged '+g.name+'.','rare')
 return g
}
function quote(g,index,key){
 const E=game(),old=g?.affixes?.[index],a=E.AFFIXES.find(x=>x.id===key)
 if(!a||!old||old.tier===0||!Number.isInteger(index)||g.affixes.some((v,j)=>j!==index&&v.id===key))return
 const upgrade=key===old.id,tier=upgrade?old.tier+1:old.tier
 if(tier>3)return
 const value=key==='regen'?1:Math.max(1,Math.round((a.base+g.level*a.scale)*(.65+tier*.23)))
 if(upgrade&&value<=old.value)return
 return {old,affix:{id:key,tier,value},cost:upgrade?2:3,glass:upgrade?0:1,gold:g.level*10}
}
function rework(s,hero,item,index,key){
 const E=game(),h=s.heroes.find(x=>x.id===hero)
 if(!h)return false
 const g=[...Object.values(h.gear),...E.inventory(s)].find(x=>x&&x.id===item)
 const q=quote(g,index,key),f=init(s)
 if(!q||s.gold<q.gold||f.bars<q.cost||s.dominion.trades[4].goods<q.glass)return false
 f.bars-=q.cost;s.gold-=q.gold;s.dominion.trades[4].goods-=q.glass
 g[q.old.id]-=q.old.value;g[key]=(g[key]||0)+q.affix.value
 g.affixes=g.affixes.map((x,j)=>j===index?q.affix:x)
 if(h.gear[g.slot]!==g)g.kept=true
 h.hp=Math.min(h.hp,E.stats(s,h).maxHP);h.mp=Math.min(h.mp,E.maxMP(h))
 return true
}
const api={cost,exactXP,threshold,heatSteps,fuel,requirements,bars,level,init,valid,ready,smith,plan,make,quote,rework}
if(typeof module!=='undefined')module.exports=api;else root.RoyalSmith=api
})(globalThis)
