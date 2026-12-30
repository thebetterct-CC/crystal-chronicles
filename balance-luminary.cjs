'use strict';
const E=require('./dist/engine'),old=process.env.LUMINARY_BASELINE?require(process.env.LUMINARY_BASELINE):null;
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function run(E,branch,n,atk,seed,legacy=false){
 const s=E.initial(),h=s.heroes[3];s.phase='travel';for(const x of s.heroes){x.level=30;x.jobWins=E.rankCost(99);x.skills=[3,3,1];for(const a of E.activeAbilities(x))x.abilityRanks[a.id]=2;x.instincts={ [E.jobOf(x).id]:4};}
 h.points=75;h.skills=branch&&!legacy?[9,6,4]:[3,3,1];
 if(legacy)h.artPaths=Object.fromEntries(E.activeAbilities(h).map(a=>[a.id,[3,3,1]]));
 if(branch){for(let i=0;i<7;i++)for(let j=0;j<E.VG_MAX[i];j++)if(!E.investSpecialization(s,h.id,branch,i))throw Error('talent')}
 s.phase='fight';s.round=0;s.combat.guardian=-1;const f=s.combat.enemies[0];s.combat.enemies=Array.from({length:n},(_,i)=>({...f,id:'lum'+i,hp:1e7,maxHP:1e7,boss:i===0&&n===1,atk,def:20,cd:0,attackCount:0,x:35+i*3,y:32+i*3,range:12,role:null,rewarded:false,taunt:0,tauntedBy:null}));
 for(let i=0;i<4;i++){const x=s.heroes[i],u=s.combat.party[i];x.hp=E.stats(s,x).maxHP;x.mp=E.maxMP(x);Object.assign(u,{x:27-i*3,y:32+i*3,stun:0,guard:0,ward:0});for(const a of E.activeAbilities(x))u.cooldowns[a.id]=0}
 const random=rng(seed);let personal=0;for(let t=0;t<60&&s.phase==='fight';t++){const a=E.tick(s,random);for(const e of a.events||[])if(e.type==='attack'&&e.from===h.id)personal+=e.amount}
 const m=s.combat.metrics,q=s.combat.luminaryMetrics?.[h.id]||{};return {personal,taken:m.taken,healed:m.healed,stuns:m.stuns,absorbed:q.absorbed||0,caps:q.capstones||0,emp:q.empowered||0,mp:h.mp,retreat:Number(s.phase!=='fight')}}
const out=[];for(const [scenario,n,atk] of [['boss',1,120],['pack',4,75],['safe',4,10]])for(const b of ['legacy','pathless','seraph','aegis','inquisitor']){if(b==='legacy'&&!old)continue;const rows=Array.from({length:12},(_,i)=>run(b==='legacy'?old:E,['legacy','pathless'].includes(b)?null:b,n,atk,i+1,b==='legacy'));const mean=Object.fromEntries(Object.keys(rows[0]).map(k=>[k,Math.round(rows.reduce((s,r)=>s+r[k],0)/rows.length*100)/100]));out.push({scenario,build:b,...mean})}console.log(JSON.stringify(out,null,2));
