// Run from the project root with node balance-dominion.cjs.
// Isolate the city economy from combat. Grant gold and a starting reserve,
// check in hourly at first and every eight hours thereafter. No active games.
// Each pass upgrades tools before projects, then buildings in plot order.
// Distribute workers evenly, prioritizing the production plots.
const E=require(__dirname+'/dist/engine'),T=require(__dirname+'/dist/trades'),D=require(__dirname+'/dist/dominion')
const s=E.initial(),d=s.dominion
s.gold=1e12;d.stock.fill(1e4);D.action(s,'expand',2);[2,5,8].forEach((i,k)=>D.action(s,'build',i,6+k))
function build(){
 for(let k=0;k<30;k++){
 for(let i=0;i<5;i++)for(const key of ['tool','project'])T.craft(d,i,key)
 for(let i=0;i<9;i++)D.action(s,'up',i)
 }
 d.plots.forEach(p=>p.w=0)
 for(let j=0;j<32;j++)for(let i of [0,1,4,6,7,2,5,8])D.action(s,'work',i,1)
}
console.log("hours | building levels | guild levels | tools | projects")
for(let h=0;h<=240;h++){
 if(h<6||h%8===0)build()
 if([0,1,2,4,8,16,32,48,64,80,96,120,160,200,240,320,400].includes(h))console.log(h,d.plots.map(p=>p.lv).join(','),d.trades.map(t=>T.level(t)).join(','),d.trades.map(t=>t.tool).join(','),d.trades.map(t=>t.project).join(','))
 for(let i=0;i<3600;i++)D.tick(s)
}
