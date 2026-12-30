/* Unsaved v0.46 playtest fixture. Clones the existing founding trial, never a player's save. */
(function(root){
'use strict';
const E=typeof module!=='undefined'?require('./engine'):root.EmberEngine;
const keys=['grave','ash','moon','grove'];
const kits=[E.GRAVE_KNIGHT,E.PYROMANCER,E.MOONSTALKER,E.GROVEKEEPER];
const names=['Grave Knight','Pyromancer','Moonstalker','Grovekeeper'];
function create(base,branches,jobs=keys){
 if(!Array.isArray(jobs)||jobs.length!==4||!Array.isArray(branches)||branches.length!==4)throw Error('Invalid trial choices');
 const s=JSON.parse(JSON.stringify(base));E.migrate(s);
 if(!E.valid(s)||s.phase==='fight')throw Error('Invalid starting fixture');
 for(const [i,h] of s.heroes.entries()){
  const key=jobs[i],kit=kits[keys.indexOf(key)],branch=branches[i];if(!kit||!Object.hasOwn(kit,branch))throw Error('Invalid branch');
  s.jobCrystals[key]=1;if(E.jobOf(h).id!==key&&!E.changeJob(s,h.id,key))throw Error('Could not switch trial job');
  h.jobWins=E.rankCost(99);h.points=13;
  for(const a of E.activeAbilities(h)){h.abilityRanks[a.id]=2;h.abilityAuto[a.id]=true}
  h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);
  for(let j=0;j<3;j++)for(let k=0;k<[3,3,1][j];k++)if(!E.investSpecialization(s,h.id,branch,j))throw Error('Could not select trial branch');
 }
 if(!E.valid(s))throw Error('Invalid trial result');return s;
}
const api={keys,kits,names,create};if(typeof module!=='undefined')module.exports=api;else root.CrystalBiomeTrial=api;
})(globalThis);
