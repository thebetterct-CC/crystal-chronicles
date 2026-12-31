'use strict';
const A=require('assert/strict'),fs=require('fs'),Module=require('module'),path=require('path'),E=require('./dist/engine');
const D=(()=>{const f=path.join(__dirname,'dist/engine.js'),m=new Module(f,module);m.filename=f;m.paths=module.paths;m._compile(fs.readFileSync(process.argv[2],'utf8'),f);return m.exports})();
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),copy=x=>JSON.parse(JSON.stringify(x));
function run(api,route,level,seed){
 Math.random=rng(seed);const s=api.initial();const z=api.biomeZones(0).at(-1)+1;for(let i=0;i<z;i++)s.clears[i]=1;s.unlocked=z;
 s.heroes.forEach(h=>{h.level=level;h.jobWins=api.rankCost(32);h.points=30;for(const a of api.activeAbilities(h)){h.abilityRanks[a.id]=2;h.abilityAuto[a.id]=true}for(let k=0;k<3;k++)h.skills[k]=5;h.hp=api.stats(s,h).maxHP;h.mp=api.maxMP(h)});
 s.gold=1e6;for(const h of s.heroes)for(const id of ['power','guard','vitality'])for(let i=0;i<4;i++)api.train(s,h.id,id);
 if(route==='Harvest')A(api.selectBiome(s,0));if(route==='Consolidate')A(api.setExpeditionOrder(s,'Consolidate'));s.phase='rest';s.phaseLeft=1;s.phaseTotal=1;
 const start=copy(s),r=rng(seed),b=rng(seed),mode={};for(let i=0;i<7200;i++){mode[s.expeditionMode]=(mode[s.expeditionMode]||0)+1;api.tick(s,r)}
 A(api.valid(s));if(api===E){api.simulate(start,7200,b);A.deepEqual(s,start)}
 return {route,level,seed,mode,clears:s.totalClears,kills:s.totalKills,gold:s.totalGold,xp:s.totalXP,rank:api.jobRank(s.heroes[0]),credits:s.heroes[0].jobWins-186,frontier:s.unlocked,retreats:s.retreats}
}
const out=[];for(const level of [20,70])for(const route of ['Advance','Harvest','Consolidate'])for(const seed of [41,82]){const d=run(D,route,level,seed),e=run(E,route,level,seed);out.push({d,e});console.log(route,level,seed,JSON.stringify({d,e}));}
fs.writeFileSync(process.argv[3],JSON.stringify(out,null,2));
