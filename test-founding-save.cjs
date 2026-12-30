'use strict';
const E=require('./dist/engine'),B=require(process.argv[2]),assert=require('node:assert/strict');
const s=B.initial();for(const h of s.heroes){h.jobWins=B.rankCost(99);h.points=0;h.artPaths={};for(const a of B.activeAbilities(h)){h.abilityRanks[a.id]=2;h.artPaths[a.id]=[3,3,1]}}
assert(B.valid(s));const old=JSON.stringify(s),a=E.migrate(JSON.parse(old));assert(E.valid(a));for(const h of a.heroes)assert.equal(h.points,39);const b=E.migrate(JSON.parse(JSON.stringify(a)));assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
global.window={};require('./dist/trial');const kits=[E.VANGUARD,E.ARCANIST,E.WAYFARER,E.LUMINARY];
for(let i=0;i<81;i++){const trial=structuredClone(window.foundingTrial);for(const [j,h] of trial.heroes.entries()){const key=Object.keys(kits[j])[Math.floor(i/3**j)%3];for(let k=0;k<7;k++)for(let l=0;l<E.VG_MAX[k];l++)assert(E.investSpecialization(trial,h.id,key,k));assert.equal(h.points,0)}E.migrate(trial);assert(E.valid(trial));for(let t=0;t<60;t++)E.tick(trial,()=>.51);assert(E.valid(trial))}
console.log('Combined v0.35 refund replay and 81 trial launches passed.')
