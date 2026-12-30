'use strict';
const E=require('./dist/engine'),B=require(process.argv[2]+'/dist/engine'),{setup,fight,rng}=require('./test-pyromancer.cjs');
const rows=[];
for(const [branch,art,n,def] of [['wildfire','inferno',4,20],['hellforger','cinder_seal',1,160],['phoenix','phoenix_lance',1,20]]){
 let legacy=0,candidate=0,legacyAllied=0,candidateAllied=0,capstones=0;
 for(let seed=1;seed<=8;seed++){
  const a=fight(setup(branch),n,{boss:n===1,def}),b=JSON.parse(JSON.stringify(a));delete b.heroes[0].specializations.ash;b.heroes[0].artPaths={[art]:[3,3,1]};
  if(branch==='hellforger')for(const s of [a,b]){const h=s.heroes[2];h.level=30;h.hp=E.stats(s,h).maxHP;s.combat.party[2].stun=0;}
  for(const [s,api,type] of [[a,E,'candidate'],[b,B,'legacy']]){
   let damage=0,allied=0;const r=rng(seed);
   for(let i=0;i<60;i++){const o=api.tick(s,r);for(const x of o.events||[]){if(x.type==='attack'&&x.from===s.heroes[0].id)damage+=x.amount;if(x.type==='attack'&&x.from===s.heroes[2].id)allied+=x.amount}}
   if(type==='candidate'){candidate+=damage;candidateAllied+=allied;capstones+=s.combat.pyromancerMetrics?.[s.heroes[0].id]?.capstones||0}else{legacy+=damage;legacyAllied+=allied}
  }
 }
 rows.push({branch,legacy,candidate,damage_change_pct:+(100*(candidate/legacy-1)).toFixed(2),legacyAllied,candidateAllied,allied_change_pct:legacyAllied?+(100*(candidateAllied/legacyAllied-1)).toFixed(2):null,capstones});
}
require('fs').writeFileSync('docs/PYROMANCER-BALANCE-v0.46-dev.json',JSON.stringify({rounds:60,seeds:8,baseline:'810b81233e00bfbd863ab80b56ec8db7e5fed0c7',rows},null,2)+'\n');console.log(rows);
