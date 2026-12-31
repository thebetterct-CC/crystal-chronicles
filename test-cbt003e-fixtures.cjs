'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),path=require('node:path');
const E=(()=>{const f=path.join(__dirname,'dist/engine.js'),m=new Module(f,module);m.filename=f;m.paths=module.paths;m._compile(fs.readFileSync(f,'utf8').replace('const API={','const API={jobVictory,victory,'),f);return m.exports})();
const D=(()=>{const f=path.join(__dirname,'dist/engine.js'),m=new Module(f,module);m.filename=f;m.paths=module.paths;m._compile(fs.readFileSync(process.argv[2],'utf8').replace('const API={','const API={jobVictory,victory,'),f);return m.exports})();
const copy=s=>JSON.parse(JSON.stringify(s)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const fresh=(api=E)=>{Math.random=rng(18);let s=api.initial();s.savedAt=0;return s};let results=[];const pass=(name,details)=>{results.push({name,details});console.log('PASS',name)};
for(const j of E.JOBS){
 const s=fresh(),h=s.heroes[0];if(j.id!==E.jobOf(h).id){s.jobCrystals[j.id]=1;A(E.changeJob(s,h.id,j.id))}
 h.jobWins=5;const p=h.points;E.jobVictory(s,h);A.equal(h.jobWins,5);A.equal(h.jobHalf,1);A.equal(E.jobProgress(h).done,5.5);A.equal(h.points,p);
 const save=copy(s);E.migrate(save);const x=save.heroes[0];A.equal(x.jobHalf,1);E.jobVictory(save,x);A.equal(E.jobRank(x),2);A.equal(x.jobHalf,0);A.equal(x.points,p+1);
 const other=j.id==='mage'?'sword':'mage';E.jobVictory(save,x);A(E.changeJob(save,x.id,other));A.equal(x.jobHalf,undefined);A(E.changeJob(save,x.id,j.id));A.equal(x.jobHalf,1);A.equal(x.jobWins,6);A(E.valid(save));pass('credit bank and job switch '+j.id);
}
for(const rank of [12,32,42,60,64,75,99]){
 const s=fresh(),h=s.heroes[0];h.jobWins=E.rankCost(rank)-1;const p=h.points;s.enemy.boss=true;
 if(rank<=32){E.jobVictory(s,h);A.equal(h.points,p);E.jobVictory(s,h);A.equal(h.jobWins,E.rankCost(rank));}
 else {s.expeditionMode='progression';E.jobVictory(s,h);A(h.jobWins>=E.rankCost(rank));}
 A(E.jobRank(h)>=rank);if(rank===99){A.equal(h.jobWins,E.MAX_JOB_WINS);A.equal(E.mastered(h).length,1);const p2=h.points;E.jobVictory(s,h);A.equal(h.points,p2);A.equal(h.jobWins,E.MAX_JOB_WINS)}
 else {const expected=Array.from({length:E.jobRank(h)-rank+1},(_,i)=>rank+i).reduce((n,r)=>n+(r===12?3:r===32?5:r<=60||r%4===0?1:0),0);A.equal(h.points,p+expected)}
 pass('threshold and SP '+rank);
}
for(const [mode,cleared,boss,n] of [['progression',false,true,3],['progression',true,true,1],['farm',true,true,2],['recovery',true,true,1],['recovery',false,true,0],['progression',false,false,0]]){
 const s=fresh(),h=s.heroes[0];h.jobWins=186;s.expeditionMode=mode;s.enemy.boss=boss;if(cleared)s.clears[s.zone]=1;E.jobVictory(s,h);A.equal(h.jobWins,186+n);pass('route credit '+mode+'/'+cleared+'/'+boss,{n});
}
// Exact single first-clear reward at a controlled native boss victory; repeat and practice do not grant extra.
for(const [mode,cleared] of [['progression',false],['progression',true],['recovery',false],['farm',true]]){
 const a=fresh(D),b=fresh(E);for(const s of [a,b]){s.expeditionMode=mode;s.enemy.boss=true;if(cleared)s.clears[s.zone]=1}
 D.victory(a,rng(4));E.victory(b,rng(4));const expected=mode==='progression'&&!cleared?E.firstClearDevelopmentGold(E.dungeonAt(b.zone).lvl):0;
 A.equal(b.gold-a.gold,expected);A.equal(b.totalGold-a.totalGold,expected);A.equal(b.totalXP,a.totalXP);A.equal(b.crystals,a.crystals);A.deepEqual(b.clears,a.clears);A.equal(b.totalClears,a.totalClears);pass('first-clear gold '+mode+'/'+cleared,{expected});
}
const legacy=fresh(D);legacy.heroes[0].jobWins=185;legacy.heroes[0].points=17;legacy.heroes[0].jobBook={mage:{jobWins:858,points:23}};const before=copy(legacy.heroes);E.migrate(legacy);A.deepEqual(legacy.heroes,before);E.migrate(legacy);A.deepEqual(legacy.heroes,before);A(!E.valid({...legacy,heroes:legacy.heroes.map((h,i)=>i? h:{...h,jobHalf:2})}));pass('legacy ranks and SP unchanged, invalid half rejected');
const online=fresh();const offline=copy(online);const a=rng(102),b=rng(102);for(let i=0;i<28800;i++)E.tick(online,a);E.simulate(offline,28800,b);A.deepEqual(online,offline);A(E.valid(online));pass('8h parity incl new economy and job credits',{gold:online.totalGold,rank:E.jobRank(online.heroes[0])});
fs.writeFileSync(process.argv[3],JSON.stringify(results,null,2));
