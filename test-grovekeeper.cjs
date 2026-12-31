'use strict';
const {roundTick}=require('./test-round-helper.cjs');
const E=require('./dist/engine'),A=require('node:assert/strict'),clone=x=>JSON.parse(JSON.stringify(x)),arts=Object.values(E.GROVEKEEPER).map(b=>b.art);
function setup(branch,rank=99,max=true){const s=E.initial(),h=s.heroes[3];s.jobCrystals.grove=1;A(E.changeJob(s,h.id,'grove'));h.jobWins=E.rankCost(rank);h.points=50;h.level=30;for(const id of arts)h.abilityRanks[id]=2;if(branch){A(E.investSpecialization(s,h.id,branch,0));if(max)for(let i=0;i<3;i++)for(let j=i===0?1:0;j<E.GR_MAX[i];j++)A(E.investSpecialization(s,h.id,branch,i))}return s}
function fight(s,n=1,boss=false){s.phase='fight';s.round=0;const base=s.combat.enemies[0];s.combat.guardian=-1;s.combat.enemies=Array.from({length:n},(_,i)=>({...base,id:'test'+i,hp:1e7,maxHP:1e7,atk:1,def:0,x:35,y:30+i,range:9,cd:99,attackCount:0,boss:boss&&i===0,role:null,taunt:0,root:0,rewarded:false}));for(const [i,h] of s.heroes.entries()){h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);Object.assign(s.combat.party[i],{x:31,y:30+i,guard:0,ward:0,stun:0});for(const a of E.activeAbilities(h)){h.abilityAuto[a.id]=false;s.combat.party[i].cooldowns[a.id]=0}}s.enemy.hp=s.enemy.maxHP=n*1e7;return s}
const h=s=>s.heroes[3],u=s=>s.combat.party[3],v=s=>u(s).grovekeeper??={flourish:0,gainRound:-1,capReady:0,bond:null,focus:null,focusRounds:0,thornRound:-1,thornHits:[],rootRound:-1,forestUntil:0},hurt=(s,i,p)=>s.heroes[i].hp=Math.floor(E.stats(s,s.heroes[i]).maxHP*p),only=(s,id)=>{for(const a of arts)h(s).abilityAuto[a]=a===id},tick=s=>roundTick(s,()=>.5);
for(const b of Object.keys(E.GROVEKEEPER)){
 const s=setup(b);A.equal(h(s).points,37);A(E.valid(s));A.deepEqual(h(s).specializations.grove.ranks,[3,3,1]);
 for(const other of Object.keys(E.GROVEKEEPER).filter(x=>x!==b))A(!E.investSpecialization(s,h(s).id,other,0));
 A(E.changeJob(s,h(s).id,'healer'));A(E.changeJob(s,h(s).id,'grove'));A.equal(E.grBranch(h(s)),b);A.equal(h(s).points,37);
 s.phase='fight';A(!E.changeJob(s,h(s).id,'healer'));A(E.resetSpecialization(s,h(s).id));A(h(s).groveReset);s.phase='travel';E.migrate(s);A.equal(h(s).points,50);A(!E.grBranch(h(s)));A(E.valid(s));
 const early=setup(b,2,false);A(!E.investSpecialization(early,h(early).id,b,1));h(early).jobWins=E.rankCost(14);A(!E.investSpecialization(early,h(early).id,b,1));A(E.investSpecialization(early,h(early).id,b,0));A(E.investSpecialization(early,h(early).id,b,1));A(!E.investSpecialization(early,h(early).id,b,2));
}
{
 const s=setup(null);delete s.groveVersion;h(s).artPaths=Object.fromEntries(arts.map(a=>[a,[3,3,1]]));A(E.valid(s));E.migrate(s);A.equal(h(s).points,89);A.deepEqual(h(s).artPaths,{});E.migrate(s);A.equal(h(s).points,89);
 const q=setup(null);A(E.changeJob(q,h(q).id,'healer'));delete q.groveVersion;h(q).artPaths={lifebloom:[3,3,1]};E.migrate(q);A.equal(h(q).jobBook.grove.points,63);
 const bad=setup(null);delete bad.groveVersion;h(bad).jobWins=0;h(bad).artPaths={lifebloom:[3,3,1]};E.migrate(bad);A(h(bad).groveMigrationWarning);A.equal(h(bad).points,50);A.deepEqual(h(bad).artPaths.lifebloom,[3,3,1]);
}
{
 const s=fight(setup('wildbloom'));only(s,'verdant_circle');hurt(s,0,.7);hurt(s,1,.7);v(s).flourish=6;const mp=h(s).mp,o=tick(s);A(o.used.includes('Verdant Circle'));A.equal(h(s).mp,mp-19);A.equal(v(s).flourish,1);A.equal(v(s).capReady,11);A.equal(v(s).forestUntil,6);A(s.combat.party.every(u=>u.regenRounds>=5));only(s,'');hurt(s,0,.5);hurt(s,1,.5);tick(s);A.equal(v(s).flourish,2);A(E.valid(s));
 v(s).flourish=10;hurt(s,0,.5);tick(s);A.equal(v(s).flourish,10);const q=E.migrate(clone(s));A(E.valid(q));tick(s);tick(q);A.deepEqual(clone(s),clone(q));
}
{
 const s=fight(setup('wildbloom'));for(const x of s.combat.party)Object.assign(x,{regenRounds:3,regenPct:2,regenBy:h(s).id});tick(s);A.equal(v(s).flourish,0);hurt(s,0,.5);hurt(s,1,.5);tick(s);A.equal(v(s).flourish,1);
}
{
 const s=fight(setup('lifebinder'));only(s,'lifebloom');hurt(s,0,.5);v(s).flourish=6;const out=tick(s);A(out.used.includes('Lifebloom'));A.equal(v(s).bond,s.heroes[0].id);A.equal(v(s).flourish,1);A.equal(s.combat.party[0].springtide.until,5);A.equal(s.combat.party[0].regenRounds,3);A.equal(v(s).capReady,11);
 only(s,'');hurt(s,0,.3);tick(s);A.equal(v(s).flourish,2);A(s.combat.events.some(e=>e.skill==='Springtide'));A(E.valid(s));const q=clone(s);q.combat.party[3].grovekeeper.flourish=11;A(!E.valid(q));
}
{
 const s=fight(setup('thornwarden'),4,true);only(s,'briar_covenant');hurt(s,0,.5);v(s).flourish=6;for(const e of s.combat.enemies){e.cd=0;e.taunt=3;e.tauntedBy=s.heroes[0].id;e.atk=20}
 const out=tick(s);A(out.used.includes('Briar Covenant'));A.equal(v(s).flourish,1);A.equal(v(s).capReady,11);A.equal(s.combat.party[0].livingThorns.empoweredUntil,4);A.equal(s.combat.party[0].hedgeWall.until,6);A(v(s).thornHits.length<=3);A(s.combat.enemies[0].root<=1);A.equal(s.combat.enemies[0].groveRootReady,7);A(out.events.some(e=>e.skill==='Wild Reprisal'&&e.type==='attack'));A(E.valid(s));
 const locks=s.combat.enemies.map(e=>e.groveRootReady);u(s).cooldowns.briar_covenant=0;hurt(s,0,.4);tick(s);A.equal(s.combat.enemies[0].groveRootReady,locks[0]);A(E.valid(s));
}
// Healthy ally under melee threat can receive useful proactive protection.
{
 const s=fight(setup('thornwarden'),1,true);only(s,'briar_covenant');v(s).flourish=6;const e=s.combat.enemies[0];e.cd=0;e.atk=20;e.taunt=3;e.tauntedBy=s.heroes[0].id;const o=tick(s);A(o.events.some(e=>e.skill==='Wild Reprisal'&&e.type==='attack'));A.equal(s.combat.party[0].livingThorns.empoweredUntil,4);A.equal(v(s).capReady,11);A(E.valid(s));
}
// Conditional MP, independent bond ownership, non-stacking Regrowth, gear and ranged exclusion.
{
 const s=fight(setup('lifebinder'));only(s,'lifebloom');v(s).bond=s.heroes[0].id;Object.assign(s.combat.party[0],{regenRounds:3,regenPct:2,regenBy:h(s).id});hurt(s,0,.5);const mp=h(s).mp;tick(s);A.equal(h(s).mp,mp-12);
}
{
 const s=setup('wildbloom'),second=s.heroes[2];A(E.changeJob(s,second.id,'grove'));second.jobWins=E.rankCost(98);second.points=50;for(const id of arts)second.abilityRanks[id]=2;for(let i=0;i<3;i++)for(let j=0;j<E.GR_MAX[i];j++)A(E.investSpecialization(s,second.id,'wildbloom',i));
 fight(s);only(s,'verdant_circle');second.abilityAuto.verdant_circle=true;for(const [i,x] of s.heroes.entries())hurt(s,i,.35);tick(s);A(s.combat.party.every(x=>x.regenBy===second.id));hurt(s,0,.5);hurt(s,1,.5);second.abilityAuto.verdant_circle=false;only(s,'');tick(s);A.equal(u(s).grovekeeper.flourish,1);A.equal(s.combat.party[2].grovekeeper.flourish,2);A(E.valid(s));
}
{
 const s=fight(setup('thornwarden'),4);only(s,'briar_covenant');hurt(s,0,.5);for(const e of s.combat.enemies){e.cd=0;e.range=30;e.atk=20;e.taunt=3;e.tauntedBy=s.heroes[0].id}v(s).flourish=6;const o=tick(s);A(!o.events.some(e=>['Living Thorns','Wild Reprisal'].includes(e.skill)&&e.type==='attack'));A.equal(v(s).flourish,6);
}
{
 const s=fight(setup('wildbloom'));only(s,'');h(s).instincts={grove:4};s.round=4;v(s).flourish=3;Object.assign(s.combat.party[0],{regenRounds:3,regenPct:2,regenBy:h(s).id});hurt(s,0,.5);tick(s);A.equal(v(s).flourish,4);A(s.combat.events.some(e=>e.skill==='Living Roots'));A(E.valid(s));
}
console.log('Grovekeeper: all three trees, gates, exclusivity, switching, queued reset, active/archive legacy refunds, capstone triggers, Flourish caps, overheal, save parity, melee reaction cap and root resistance passed.');
