const ROOT=__dirname,E=require('./dist/engine'),B=require(require('path').resolve(process.argv[2], 'dist/engine')),{setup,fight,rng}=require('./test-pyromancer.cjs');
const assert=require('node:assert/strict');
const clone=x=>JSON.parse(JSON.stringify(x)); const rows=[];
for(const [branch,art,n,def,hp,rounds] of [
 ['wildfire','inferno',4,20,1e7,60],['wildfire','inferno',4,20,450,60],['wildfire','inferno',4,20,900,60],['wildfire','inferno',6,30,1500,60],
 ['hellforger','cinder_seal',1,100,1e7,60],['hellforger','cinder_seal',1,160,1e7,60],['hellforger','cinder_seal',1,60,1e7,60],
 ['phoenix','phoenix_lance',1,20,1e7,60],['phoenix','phoenix_lance',1,20,2400,60],['phoenix','phoenix_lance',4,20,900,60]]) {
 const result={branch,n,def,hp,rounds,legacy:{damage:0,ally:0,turns:0,clears:0,cap:0},candidate:{damage:0,ally:0,turns:0,clears:0,cap:0}};
 for(let seed=1;seed<=8;seed++){
 const savedRandom=Math.random;Math.random=rng(seed+600);const a=fight(setup(branch),n,{boss:n===1,def,hp}),b=clone(a);Math.random=savedRandom;delete b.heroes[0].specializations.ash;b.heroes[0].artPaths={[art]:[3,3,1]};
 if(branch==='hellforger')for(const s of [a,b]){const h=s.heroes[2];h.level=30;h.hp=E.stats(s,h).maxHP;s.combat.party[2].stun=0;}
 for(const [s,api,type] of [[a,E,'candidate'],[b,B,'legacy']]){const q=result[type],r=rng(seed);let i=0;for(;i<rounds&&s.phase==='fight';i++){const o=api.tick(s,r);for(const x of o.events||[]){if(x.type==='attack'&&x.from===s.heroes[0].id)q.damage+=x.amount;if(x.type==='attack'&&x.from===s.heroes[2].id)q.ally+=x.amount}}q.turns+=i;q.clears+=+(s.combat.enemies.every(e=>e.hp<=0));q.cap+=s.combat.pyromancerMetrics?.[s.heroes[0].id]?.capstones||0}
 }
 const z=result;z.damagePct=+(100*(z.candidate.damage/z.legacy.damage-1)).toFixed(2);z.allyPct=z.legacy.ally?+(100*(z.candidate.ally/z.legacy.ally-1)).toFixed(2):null;z.clearSpeedPct=+(100*(z.legacy.turns/z.candidate.turns-1)).toFixed(2);rows.push(z);
}
console.table(rows.map(({branch,n,def,hp,damagePct,allyPct,clearSpeedPct,candidate,legacy})=>({branch,n,def,hp,damagePct,allyPct,clearSpeedPct,cap:candidate.cap,clears:candidate.clears,legacyClears:legacy.clears})));

const peers=[];
for(const n of [1,4])for(const branch of ['wildfire','hellforger','phoenix','astralist','spellweaver']){
 let damage=0;
 for(let seed=1;seed<=8;seed++){
  const savedRandom=Math.random;Math.random=rng(seed+600);
  let s=setup(E.PYROMANCER[branch]?branch:undefined),h=s.heroes[0];
  if(!E.PYROMANCER[branch]){
    s.jobCrystals.mage=1;assert(E.changeJob(s,h.id,'mage'));h.jobWins=E.MAX_JOB_WINS;h.points=75;for(const a of E.activeAbilities(h))h.abilityRanks[a.id]=2;
    for(const [i,r] of [1,3,3,2,2].entries())for(let j=0;j<r;j++)assert(E.investSpecialization(s,h.id,branch,i));assert.equal(h.points,62);
  }
  fight(s,n,{boss:n===1,def:20});Math.random=savedRandom;
  const r=rng(seed);for(let i=0;i<60;i++)for(const ev of E.tick(s,r).events||[])if(ev.type==='attack'&&ev.from===h.id)damage+=ev.amount;
 }
 peers.push({branch,n,damage,meanDamagePerRound:+(damage/480).toFixed(2)});
}
console.table(peers);
if(process.argv[3])require('fs').writeFileSync(process.argv[3],JSON.stringify({seeds:8,baseline:'810b81233e00bfbd863ab80b56ec8db7e5fed0c7',rows,peers},null,2)+'\n');
