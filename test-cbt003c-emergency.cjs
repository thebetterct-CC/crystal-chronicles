'use strict';
const {roundTick}=require('./test-round-helper.cjs');
const assert=require('node:assert/strict'),E=require('./dist/engine'),Saves=require('./dist/saves');
const clone=x=>JSON.parse(JSON.stringify(x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const arts=['grave_oath','soul_reaver','sepulchral_sweep'];
function setup(branch,rank=99,max=true){const s=E.initial(),h=s.heroes[0];h.jobWins=0;s.jobCrystals.grave=1;assert(E.changeJob(s,h.id,'grave'));h.jobWins=E.rankCost(rank);h.points=60;h.level=30;h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const id of arts)h.abilityRanks[id]=2;if(branch){assert(E.investSpecialization(s,h.id,branch,0));if(max)for(let i=0;i<3;i++)if(rank>=E.GK_GATES[i])for(let j=i===0?1:0;j<E.GK_MAX[i];j++)assert(E.investSpecialization(s,h.id,branch,i));}return s}
function fight(s,n=1,{boss=false,atk=40,enemyHP=1e7,activeAllies=false}={}){s.phase='fight';s.round=0;s.combat.guardian=-1;const seed=s.combat.enemies[0];s.combat.enemies=Array.from({length:n},(_,i)=>({...seed,id:'e'+i,boss:boss&&i===0,elite:false,hp:enemyHP,maxHP:enemyHP,atk,def:5,x:37+i*2,y:34+i*2,px:37+i*2,py:34+i*2,range:9,cd:0,attackCount:0,taunt:0,tauntedBy:null,weight:1/n,role:null,rewarded:false}));for(const [i,h] of s.heroes.entries()){const u=s.combat.party[i];Object.assign(u,{x:29-i*2,y:34+i*2,px:29-i*2,py:34+i*2,guard:0,ward:0,stun:i&&!activeAllies?999:0});h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const a of E.activeAbilities(h))u.cooldowns[a.id]=0;delete u.grave;}s.enemy.hp=s.enemy.maxHP=enemyHP*n;s.enemy.boss=boss;s.enemy.atk=atk;return s}
const v=(s,i=0)=>s.combat.party[i].grave??={blood:30,souls:2,gainRound:-1,gained:0,hitRound:-1,capReady:0},only=(h,id)=>{for(const a of E.activeAbilities(h))h.abilityAuto[a.id]=a.id===id},tick=s=>roundTick(s,()=>.5);

for(const branch of ['bloodreaver','dreadwarden'])for(const ratio of [.30,.38,.48,.60]){const s=fight(setup(branch),2,{atk:1,activeAllies:true});const h=s.heroes[0];only(h,'grave_oath');v(s).blood=55;const target=branch==='bloodreaver'?h:s.heroes[1];target.hp=Math.floor(E.stats(s,target).maxHP*ratio);const out=tick(s);const skill=branch==='bloodreaver'?'Crimson Rebirth':'Eternal Vigil';assert.equal(out.events.some(e=>e.skill===skill),ratio<(branch==='bloodreaver'?.35:.55));assert(E.valid(s));}console.log('Emergency threshold fixtures passed');
for(const [capReady,boss,expected] of [[0,true,false],[20,true,true],[0,false,true]]){
 const s=fight(setup('bloodreaver'),1,{atk:1,boss,enemyHP:boss?1e7:100});const h=s.heroes[0],u=s.combat.party[0];h.hp=Math.floor(E.stats(s,h).maxHP*.42);v(s).blood=55;v(s).capReady=capReady;u.guard=4;u.cooldowns.grave_oath=1;h.abilityAuto.sepulchral_sweep=false;
 const out=tick(s);assert.equal(out.used.includes('Soul Reaver'),expected);assert(E.valid(s));
}
console.log('Contextual Blood reservation fixtures passed');
