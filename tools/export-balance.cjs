// Regenerate canonical machine-readable balance tables from runtime data.
// Run from any directory: node tools/export-balance.cjs
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');
const E=require('../dist/engine'),T=require('../dist/trades'),D=require('../dist/dominion'),S=require('../dist/smith');
const levels=[1,4,6,14,25,50,69,85,100,138,207,250];
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const tables={};
tables.jobs=[];tables.arts=[];tables.art_paths=[];tables.instinct_ranks=[];
for(const j of E.JOBS){
 const h={...E.initial().heroes[0],jobId:j.id,classId:j.base};
 const d=E.def(h),m=E.reward(j),i=E.instinct(h);
 tables.jobs.push({...j,biome_name:j.biome<0?'Founding':E.biomeName(j.biome),base_hp:d.hp,base_atk:d.atk,base_def:d.def,base_mp:E.maxMP(h),range:E.AI[j.base].range,move:E.AI[j.base].move,mastery_stat:m.stat,mastery_pct:m.pct,instinct:i.name,instinct_effect:i.desc,source:'dist/engine.js; dist/paths.js'});
 E.skillBranches(h).forEach(({ability:a,passive:k},order)=>{
  const [passive,passive_description,passive_stat,passive_value]=d.skills[k];
  tables.arts.push({job_id:j.id,art_id:a.id,kit_order:order+1,name:a.name,type:a.type,mp:a.mp,cooldown:a.cooldown,description:a.description,trigger:a.trigger,passive,passive_description,passive_stat,passive_value,passive_art_effect:a.effect,source:j.biome<0?'dist/engine.js':'dist/jobs.js'});
  E.pathNodes(h,a.id).forEach((n,k)=>tables.art_paths.push({job_id:j.id,art_id:a.id,node_order:k+1,name:n.name,gate:n.gate,max_rank:n.max,sp_per_rank:n.cost,previous_rank_required:k?2:0,effects:n.fx,description:n.desc,source:'dist/paths.js; dist/engine.js'}));
 });
 [8,22,52,75].forEach((gate,k)=>tables.instinct_ranks.push({job_id:j.id,rank:k+1,gate,sp:k+2,check_interval_rounds:5,source:'dist/engine.js; dist/paths.js'}));
}
tables.grovekeeper_rules=Object.entries(E.GR_RULES).map(([rule,value])=>({rule,value,source:'dist/engine.js'}));
tables.luminary_rules=Object.entries(E.LU_RULES).map(([rule,value])=>({rule,value,source:'dist/engine.js'}));
tables.wayfarer_rules=Object.entries(E.WF_RULES).map(([rule,value])=>({rule,value,source:'dist/engine.js'}));
tables.moonstalker_rules=Object.entries(E.MO_RULES).map(([rule,value])=>({rule,value,source:'dist/engine.js'}));
tables.specializations=[...Object.entries(E.VANGUARD).map(([id,b])=>['sword',id,b]),...Object.entries(E.ARCANIST).map(([id,b])=>['mage',id,b]),...Object.entries(E.WAYFARER).map(([id,b])=>['ranger',id,b]),...Object.entries(E.LUMINARY).map(([id,b])=>['healer',id,b]),...Object.entries(E.GROVEKEEPER).map(([id,b])=>['grove',id,b]),...Object.entries(E.MOONSTALKER).map(([id,b])=>['moon',id,b]),...Object.entries(E.GRAVE_KNIGHT).map(([id,b])=>['grave',id,b]),...Object.entries(E.PYROMANCER).map(([id,b])=>['ash',id,b])].map(([job,id,b])=>({job_id:job,branch_id:id,name:b.name,signature_art:b.art,sp_total:(job==='ash'?E.PYR_MAX:job==='grave'?E.GK_MAX:job==='moon'?E.MO_MAX:job==='grove'?E.GR_MAX:E.VG_MAX).reduce((n,r,i)=>n+r*(job==='ash'?E.PYR_COST:job==='grave'?E.GK_COST:job==='moon'?E.MO_COST:job==='grove'?E.GR_COST:E.VG_COST)[i],0),exclusive:true,source:'dist/engine.js'}));
tables.specialization_nodes=[...Object.entries(E.VANGUARD).map(([id,b])=>['sword',id,b]),...Object.entries(E.ARCANIST).map(([id,b])=>['mage',id,b]),...Object.entries(E.WAYFARER).map(([id,b])=>['ranger',id,b]),...Object.entries(E.LUMINARY).map(([id,b])=>['healer',id,b]),...Object.entries(E.GROVEKEEPER).map(([id,b])=>['grove',id,b]),...Object.entries(E.MOONSTALKER).map(([id,b])=>['moon',id,b]),...Object.entries(E.GRAVE_KNIGHT).map(([id,b])=>['grave',id,b]),...Object.entries(E.PYROMANCER).map(([id,b])=>['ash',id,b])].flatMap(([job,id,b])=>b.nodes.map(([name,description],i)=>({job_id:job,branch_id:id,node_order:i+1,name,description,gate:(job==='ash'?E.PYR_GATES:job==='grave'?E.GK_GATES:job==='moon'?E.MO_GATES:job==='grove'?E.GR_GATES:E.VG_GATES)[i],max_rank:(job==='ash'?E.PYR_MAX:job==='grave'?E.GK_MAX:job==='moon'?E.MO_MAX:job==='grove'?E.GR_MAX:E.VG_MAX)[i],sp_per_rank:(job==='ash'?E.PYR_COST:job==='grave'?E.GK_COST:job==='moon'?E.MO_COST:job==='grove'?E.GR_COST:E.VG_COST)[i],previous_rank_required:i?(['grove','moon','grave','ash'].includes(job)?2:1):0,source:'dist/engine.js'})));
tables.grave_knight_rules=Object.entries(E.GK_RULES).map(([rule,value])=>({rule,value,source:'dist/engine.js'}));
tables.pyromancer_rules=Object.entries(E.PYR_RULES).map(([rule,value])=>({rule,value,source:'dist/engine.js'}));
tables.vanguard_rules=Object.entries(E.VG_RULES).map(([id,value])=>({id,value,source:'dist/engine.js'}));
tables.arcanist_rules=Object.entries(E.ARC_RULES).map(([id,value])=>({id,value,source:'dist/engine.js'}));
tables.job_ranks=seq(99,i=>{const rank=i+1,threshold=E.rankCost(rank);return {rank,internal_threshold:threshold,battle_credits_required:Math.min(threshold,186),mastery_credits_required:Math.max(0,threshold-186),sp_granted:rank===1?1:rank===12?3:rank===32?5:rank<=60||rank%4===0?1:0,source:'dist/engine.js'}});
tables.chronicle_deeds=E.CHRONICLE_DEEDS.map(d=>({...d,feature:d.feature||'',source:'dist/engine.js'}));
tables.progression_rules=Object.entries(E.PROGRESSION_RULES).map(([rule,value])=>({rule,value,source:'dist/engine.js'}));
tables.biomes=E.BIOMES.map((terrain,id)=>({id,terrain,region:E.biomeName(id),dungeons:E.BIOME_COUNTS[id],job_id:E.JOBS.find(j=>j.biome===id).id,set_id:id,crystal_name:E.SHARDS[id].name,...E.liberationReward(id),source:'dist/engine.js'}));
tables.dungeons=E.DUNGEONS.map(x=>({...x,classification:E.dungeonClass(x.id),source:'dist/engine.js'}));
tables.species=E.fieldGuide.flat().map(x=>({...x,boss_pattern:x.boss?E.bossPatterns[E.pattern(x)].name:null,discovery_crystals:E.discoveryValue(x),source:'dist/engine.js'}));
tables.hunt_rewards=[false,true].flatMap(boss=>E.huntTrack({boss}).map(([kills,crystals])=>({boss,kills,crystals,source:'dist/engine.js'})));
tables.discovery_rewards=E.discoverySteps.map(([species,crystals])=>({species,crystals,source:'dist/engine.js'}));
tables.enemy_roles=E.ROLES.map((name,i)=>({name,description:E.ROLE_INFO[i],source:'dist/engine.js'}));
tables.boss_patterns=E.bossPatterns;
tables.expedition_rules=Object.entries(E.EXPEDITION_RULES).map(([id,value])=>({id,value,source:'dist/engine.js'}));
tables.gear_slots=E.EQUIPMENT_SLOTS;
tables.gear_rarities=E.RARITIES;
tables.gear_affixes=E.AFFIXES;
tables.gear_sets=E.SETS;
tables.rarity_rolls=[1,6,14].flatMap(level=>[false,true].flatMap(boss=>{
 const counts=Object.fromEntries(E.RARITIES.map(r=>[r.id,0]));
 // Uniform midpoint grid exactly captures the coded thresholds (multiples of .001).
 for(let i=0;i<1000;i++)counts[E.lootRarity(()=> (i+.5)/1000,boss,level)]++;
 return Object.entries(counts).map(([rarity,n])=>({min_level:level,boss,rarity,probability:n/1000,source:'dist/engine.js'}));
}));
tables.t0_odds=seq(6,i=>({min_t0_affixes:i+1,conditional_on_enough_affixes:true,probability:.02*.5**i,source:'dist/engine.js fieldGear'}));
tables.level_curve=levels.map(level=>({level,xp_to_next:E.xpNeed({level}),stat_growth:E.statGrowth(level),farm_xp_budget:E.farmBudget(level),health_pacing:E.healthPacing(level),reward_pacing:E.rewardPacing(level),source:'dist/engine.js'}));
tables.training=E.TRAININGS;
tables.training_samples=levels.flatMap(level=>E.TRAININGS.flatMap(t=>[0,5,10,20,29].filter(rank=>rank<E.trainingCap({level},t.id)).map(rank=>({id:t.id,level,current_rank:rank,cap:E.trainingCap({level},t.id),per_rank_value:E.trainingValue({level},t.id),next_cost:E.trainCost({level,trainingRanks:{[t.id]:rank}},t.id),source:'dist/engine.js'}))));
tables.blessings=E.BLESSINGS;
tables.blessing_costs=E.BLESSINGS.flatMap(b=>seq(b.max,n=>({id:b.id,next_rank:n+1,crystals:E.blessingCost({version:1,bless:{[b.id]:n}},b.id),source:'dist/engine.js'})));
tables.castle_tiers=E.CASTLE_TIERS;
tables.world_rewards=seq(10,w=>({world:w+1,...E.worldShardReward(w),source:'dist/engine.js'}));
tables.guilds=T.names.map((name,i)=>({id:i,name,tool:T.tools[i],material:T.goods[i],project:T.projects[i],project_effect:T.effects[i],milestone_perk:T.perks[i],source:'dist/trades.js'}));
tables.guild_levels=seq(99,i=>({level:i+1,total_xp:T.need(i+1),stage:T.gates.filter(n=>i+1>=n).length-1,source:'dist/trades.js'}));
tables.guild_recipes=T.names.flatMap((name,i)=>['tool','project'].flatMap(type=>seq(15,n=>{
 const d=E.initial().dominion;d.trades[i][type]=n;const o=T.order(d,i,type);
 return {guild_id:i,type,rank:o.n,required_level:o.req,...Object.fromEntries(D.resources.map((r,k)=>['raw_'+r.toLowerCase(),o.raw[k]])),...Object.fromEntries(T.goods.map((r,k)=>['specialty_'+r.toLowerCase(),o.rare[k]])),source:'dist/trades.js'};
})));
tables.buildings=D.names.map((name,id)=>({id,name,max_level:30,source:'dist/dominion.js'}));
tables.building_costs=D.names.flatMap((name,k)=>seq(30,n=>{
 const d=E.initial().dominion;d.plots[0]=n?{k,lv:n,w:0}:null;
 const cost=D.price(d,0),w=D.works(d,0);
 return {building_id:k,next_level:n+1,gold:cost[0],...Object.fromEntries(D.resources.map((r,i)=>[r.toLowerCase(),cost[i+1]])),tool_guild:w?.trade??null,tool_rank:w?.tool??null,material_guild:w?.material??null,material_count:w?.goods??null,source:'dist/dominion.js'};
}));
tables.smithing_levels=seq(50,i=>{const level=i+1,f={xp:S.threshold(level)};return {level,total_xp:f.xp,heat_steps:S.heatSteps(f),exact_xp:S.exactXP(f),batch_fuel:S.cost(f),source:'dist/smith.js'}});
tables.smithing_tiers=E.RARITIES.map((r,i)=>({id:r.id,required_smithing:S.requirements[i],base_ingots:S.bars[i],craftable:i>0,source:'dist/smith.js'}));
tables.research=D.effects.flatMap((effect,i)=>seq(20,n=>({id:i,effect,next_rank:n+1,...D.studyCost(n),source:'dist/dominion.js'})));
tables.runes=D.runeNames.slice(1).flatMap((name,i)=>seq(10,n=>({id:i+1,name,next_engraving:n+1,...D.runeCost(n),material:T.goods[D.runeTrade[i]],value_after:D.runeValue({engravings:seq(3,k=>k===i?n+1:0)},i),source:'dist/dominion.js'})));
tables.constants=[
 ['party_size',4,'heroes','dist/engine.js'],['speed',1,'ticks per second','dist/engine.js'],['combat_round_seconds',E.COMBAT_ROUND_SECONDS,'seconds per combat round','dist/engine.js'],['offline_cap',28800,'seconds','dist/engine.js'],['job_rank_cap',E.MAX_JOB_RANK,'rank','dist/engine.js'],['job_mastered_marker',E.MAX_JOB_WINS,'stored jobWins','dist/engine.js'],['world_size',E.WORLD_SIZE,'dungeons','dist/engine.js'],['world_levels',E.WORLD_LEVELS,'levels','dist/engine.js'],['bag_capacity',E.BAG_CAPACITY,'ordinary items; T0 separate','dist/engine.js'],['retreat_limit',130,'rounds','dist/engine.js'],['rally_extension',40,'rounds','dist/engine.js'],['rally_available',60,'rounds','dist/engine.js'],['guild_cap',99,'rank','dist/trades.js'],['tool_project_cap',15,'rank','dist/trades.js'],['smith_cap',50,'rank','dist/smith.js'],['passive_goods_xp',80,'crew XP','dist/trades.js'],['production_interval',15,'seconds','dist/dominion.js'],['citizen_interval',60,'seconds','dist/dominion.js'],['critical_chance_cap',55,'percent','dist/engine.js'],['critical_power_cap',150,'percent','dist/engine.js'],['heal_bonus_cap',100,'percent','dist/engine.js'],['pierce_cap',75,'percent','dist/engine.js'],['resistance_cap',45,'percent','dist/engine.js'],['regen_cap',4,'MP per basic attack bonus','dist/engine.js']
].map(([id,value,unit,source])=>({id,value,unit,source}));
assert.equal(tables.jobs.length,17);assert.equal(tables.arts.length,51);assert.equal(tables.art_paths.length,81);assert.equal(tables.specializations.length,24);assert.equal(tables.specialization_nodes.length,120);assert.equal(tables.species.length,91);assert.equal(tables.dungeons.length,232);assert.equal(tables.guild_recipes.length,150);assert.equal(tables.building_costs.length,270);
for(const rows of Object.values(tables))assert(rows.length>0&&rows.every(row=>row&&typeof row==='object'));
const source_hashes=Object.fromEntries(['engine.js','jobs.js','paths.js','dominion.js','trades.js','smith.js'].map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'dist',f))).digest('hex')]));
const db={schema_version:1,game_version:fs.readFileSync(path.join(root,'VERSION'),'utf8').trim(),purpose:'Private TRN-013ABC candidate: v0.50 native reference tables; legacy blessings/costs/castle tiers are historical v1 references (not v2 live purchases). Private Ascension economy and implemented Gift combat curves are separate and provisional; no published balance change. Code is authoritative; tables are generated, not tuning inputs.',source_hashes,tables};
fs.writeFileSync(path.join(root,'docs/BALANCE.json'),JSON.stringify(db,null,2)+'\n');
console.log(Object.entries(tables).map(([k,v])=>k+': '+v.length).join('\n'));
