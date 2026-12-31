'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),path=require('node:path');
const E=require('./dist/engine'),B=(()=>{const f=path.join(__dirname,'dist/engine.js'),m=new Module(f,module);m.filename=f;m.paths=module.paths;m._compile(fs.readFileSync(process.argv[2],'utf8'),f);return m.exports})();
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const copy=x=>JSON.parse(JSON.stringify(x));
function run(api,seed,profile,seconds,zone=0){
 const r=rng(seed);Math.random=r;const s=api.initial();const milestones={},mode={},rankAt={},samples=[];let lastSpend=0,maxSpendGap=0,afford=0,spends=0,oldRank=1,oldClear=0;const mark=(k,t)=>{milestones[k]??=t};
 if(zone){s.unlocked=zone;for(let i=0;i<zone;i++)s.clears[i]=1;s.heroes.forEach(h=>{h.level=api.dungeonAt(zone).lvl;h.jobWins=api.rankCost(32);h.points=35});s.phase='rest';s.phaseLeft=1;s.phaseTotal=1;s.gold=1e5}
 const interval=profile==='casual'?Infinity:profile==='new'?300:10;
 function policy(t){let spent=false;for(const h of s.heroes){for(const art of api.activeAbilities(h)){if(api.canBuyAbility(h,art.id)&&api.buyAbility(s,h.id,art.id))spent=true;if(profile==='new')break}for(const k of [0,1,2])if(api.canBuyPassive(h,k)&&api.buySkill(s,h.id,k))spent=true;
 for(const id of ['power','guard','vitality','focus'])if(api.trainingRank(h,id)<(id==='focus'?3:Math.min(26,Math.ceil(h.level/2)))&&api.train(s,h.id,id))spent=true}
 for(const id of ['might','life','wealth'])if(s.bless[id]<10&&api.buyBless(s,id))spent=true;
 if(profile==='managed'){api.setAutoSellRarity(s,'rare',true);if(s.stall&&s.expeditionMode==='recovery'&&s.phase==='rest')api.resumeProgression(s)}
 if(spent){spends++;maxSpendGap=Math.max(maxSpendGap,t-lastSpend);lastSpend=t}}
 for(let t=0;t<seconds;t++){if(t===0||t%interval===0)policy(t);if(t%10===0&&s.heroes.some(h=>['power','guard','vitality'].some(id=>api.trainCost(h,id)<=s.gold)))afford+=10;mode[s.expeditionMode]=(mode[s.expeditionMode]||0)+1;const o=api.tick(s,r);if(o.defeated)mark('victory',t+1);if(s.totalClears>oldClear){mark('dungeon',t+1);oldClear=s.totalClears}
 if(Object.keys(s.liberated).length)mark('biome',t+1);if(api.worldCompleted(s,0))mark('world1',t+1);if(s.stall)mark('stall',t+1);const rank=api.jobRank(s.heroes[0]);if(rank!==oldRank){rankAt[rank]=t+1;oldRank=rank}if(t%3600===3599)samples.push({t:t+1,rank,zone:s.unlocked,level:s.heroes[0].level,gold:s.totalGold,clears:s.totalClears});
 if(t%600===0)A(api.valid(s));if(process.env.LONG&&rank===99&&milestones.world1)break;
 }A(api.valid(s));return {seed,profile,seconds,elapsed:s.seconds,zone,milestones,rankAt,mode,afford,spends,maxSpendGap:Math.max(maxSpendGap,seconds-lastSpend),samples,end:{rank:api.jobRank(s.heroes[0]),wins:s.heroes[0].jobWins,level:s.heroes[0].level,unlocked:s.unlocked,clears:s.totalClears,gold:s.totalGold,xp:s.totalXP,crystals:s.crystals,loot:s.lootCount,kills:s.totalKills,retreats:s.retreats}}
}
if(process.env.LONG){const result=run(E,19239,'managed',540000);fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2));console.log(JSON.stringify({milestones:result.milestones,rank99:result.rankAt[99],end:result.end}));process.exit(0)}
const previous=process.env.D_RESULTS?JSON.parse(fs.readFileSync(process.env.D_RESULTS)):null;const results=[];for(const [profile,seconds,zone,seeds] of [['new',28800,0,[19239,827]],['casual',28800,0,[19239,827]],['managed',57600,0,[19239,827]],['managed',14400,13,[41,82]]])for(const seed of seeds){if(process.env.ONLY_D){const d=run(B,seed,profile,seconds,zone);results.push({d});console.log('D',profile,seed,zone,JSON.stringify({m:d.milestones,r32:d.rankAt[32],r12:d.rankAt[12],end:d.end}));}else{const d=previous?previous[results.length].d:run(B,seed,profile,seconds,zone),e=run(E,seed,profile,seconds,zone);results.push({d,e});console.log('PAIR',profile,seed,zone,JSON.stringify({d:d.end,e:e.end,dr32:d.rankAt[32],er32:e.rankAt[32],em:e.milestones}));}}
fs.writeFileSync(process.argv[3],JSON.stringify(results,null,2));
