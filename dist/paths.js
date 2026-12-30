(function(root){
'use strict'
// Each entry follows the order of that job's three arts. Effects resolve after the original cast.
const paths={
 sword:[
 'Castle Rations|self|Oathkeeper|ward|Last Rampart|guard pulse',
 'Crushing Rim|expose|Battle Cry|rally|Kingslayer|exposed',
 'Steel Tide|slash|Ring of Iron|guard|Sweeping Standard|taunt wave'],
 mage:[
 'Fireseed|burn|Nova Dust|expose|Supernova|burning',
 'Cold Snap|root|Winter Mist|chill|Glacial Collapse|frozen',
 'Ley Tap|refund|Fracture|decay|Arcane Breach|silence piercing'],
 ranger:[
 'Barbed String|mark|Quick Nock|tempo|Third Arrow|marked',
 'Falcon Eye|expose|Trail Rations|refund|Open Season|brands',
 'Bramble Flight|root|Feather Cloud|blind|Arrowstorm|wave poison'],
 healer:[
 'Quiet Prayer|refund|Bell Choir|choir|Sacred Ground|shelter',
 'Morning Dew|mend|Second Sunrise|tempo|Angelic Grace|rescue',
 'Lampbearer|rally|Chapel Light|mend|Hallowed Mirror|choir pulse'],
 grove:[
 'Seed Bank|choir|Canopy|ward|Ancient Forest|roots pulse',
 'Orchid Sap|refund|Fresh Shoots|rally|Springtide|rescue choir',
 'Briar Thorn|poison|Hedge Wall|guard|Wild Reprisal|rooted'],
 moon:[
 'Silver Tip|slash|Nightfall|blind|Lunar Hunt|marked refund',
 'New Moon|refund|Crater|expose|Blood Moon|blinded',
 'Dusk Arrows|mark|Pale Shroud|ward|Total Eclipse|veil marked'],
 grave:[
 'Bone Plate|guard|Corpse Candle|decay|Deathless|self shelter',
 'Soul Feast|self|Hollow Blade|expose|Reaping Hour|dying',
 'Crypt Chill|chill|Still Heart|refund|Funeral March|muted pulse'],
 ash:[
 'Scorch|expose|Feeding Flame|refund|Firestorm|burning wave',
 'Coal Dust|blind|Kindling|burn|Flashover|wildfire',
 'Rebirth|self|Blazing Wings|rally|From Ashes|burning rescue'],
 star:[
 'Celestial Map|mark|Guiding Orbit|ward|Zodiac|haste',
 'Stardust|choir|Soft Landing|mend|Meteor Shower|wave pulse',
 'Wish|refund|Lucky Star|tempo|Milky Way|inspire choir'],
 shade:[
 'Black Fang|poison|Cutpurse|refund|Merciless|dying tempo',
 'Smoke Bomb|guard|Backstab|expose|No Witnesses|blinded veil',
 'Phantom Knife|slash|Night Terrors|silence|Dance of Knives|shadow'],
 marsh:[
 'Murk|chill|Leech Pool|self|Toxic Flood|venom',
 'Sinking Soil|expose|Willow Wisp|refund|Sinkhole|rooted roots',
 'Croaking Curse|poison|Swamp Haze|blind|Plague Chorus|muted venom'],
 sand:[
 'Dune Shelter|ward|Oasis|mend|Desert Citadel|taunt shelter',
 'Flint Edge|slash|Quicksand|root|Fault Line|rooted piercing',
 'Sun Glare|expose|Hot Winds|burn|Mirage|blinded guard'],
 ice:[
 'Sleet|blind|Rime Shell|guard|Avalanche|frozen wave',
 'Ice Needle|expose|Thermal Theft|refund|Shatter|frozen piercing',
 'Snowdrift|chill|Blue Ice|ward|Long Winter|freeze rooted'],
 tide:[
 'Salt Spray|refund|Sea Glass|ward|Safe Harbor|pulse shelter',
 'Freshwater|mend|Deep Current|choir|Moon Tide|rescue haste',
 'Rip Current|root|Undercurrent|expose|Maelstrom|frozen roots'],
 spore:[
 'Stinging Tips|expose|Hyphae|mark|Venom Bloom|poisoned',
 'Creeping Mold|poison|Fruit Body|self|Understory|rooted venom',
 'Puffball|blind|Symbiosis|choir|Colony|poisoned brands'],
 prism:[
 'Clear Heart|guard|Gleam|rally|Sevenfold Wall|shelter inspire',
 'Split Ray|mark|Dazzle|blind|Sun Prism|marked piercing',
 'Warm Spectrum|mend|Crystal Song|choir|Aurora|haste pulse'],
 void:[
 'White Noise|expose|Dead Air|decay|Still Universe|muted',
 'Fading Ink|silence|Forbidden Index|refund|Final Chapter|decayed',
 'Gravity Well|root|Starless Sky|blind|Oblivion|decayed wave']
}
const text={
 self:'Recover 4% max HP',mend:'Heal the weakest ally for 5% max HP',pulse:'Heal the party for 8% max HP',rescue:'Heal the weakest ally for 25% max HP',
 ward:'Ward the weakest ally for 2 rounds',guard:'Gain Guard for 2 rounds',refund:'Recover 2 MP',choir:'Party recovers 1 MP',rally:'Inspire the strongest attacker for 2 rounds',tempo:'Reduce another art’s longest cooldown by 1',
 haste:'Reduce all other party cooldowns by 1',shelter:'Ward the party for 3 rounds',inspire:'Inspire the party for 3 rounds',
 slash:'Strike the closest foe for 25% ATK',piercing:'Pierce the toughest foe for 90% ATK',wave:'Hit all foes for 40% ATK',dying:'Strike the weakest foe for 180% ATK below half HP or 80% otherwise',shadow:'Hit up to three weakest foes for 75% ATK',taunt:'Taunt all foes for 3 rounds',
 wildfire:'Burn all foes',venom:'Poison all foes',brands:'Mark all foes',veil:'Blind all foes',roots:'Root all foes',freeze:'Chill all foes'
}
const hunts={marked:'mark',exposed:'expose',burning:'burn',poisoned:'poison',frozen:'chill',blinded:'blind',muted:'silence',rooted:'root',decayed:'decay'}
for(const key in hunts)text[key]='Strike each '+key+' foe for 75% ATK'
for(const k of ['blind','mark','expose','silence','chill','root','decay','burn','poison'])text[k]=k[0].toUpperCase()+k.slice(1)+' the closest foe for 2 rounds'
const gates=[2,14,42],max=[3,3,1],cost=[1,2,4]
for(const j in paths)paths[j]=paths[j].map(raw=>{
 const a=raw.split('|')
 return gates.map((gate,i)=>{
  const fx=a[2*i+1].split(' ')
  return {name:a[2*i],fx,gate,max:max[i],cost:cost[i],desc:fx.map(k=>text[k]).join('. ')+'.'}
 })
})
function apply(nodes,ranks,x){
 const {a,h,unit,hit,heal,ward,status,dot,restoreMP,stats,s,liveEnemies,dist,id}=x
 const weak=s.heroes.slice().sort((u,v)=>u.hp/stats(s,u).maxHP-v.hp/stats(s,v).maxHP)[0]
 for(let i=0;i<3;i++){
  const r=ranks[i];if(!r)continue
  const name=nodes[i].name
  for(const k of nodes[i].fx){
   const foes=liveEnemies().sort((u,v)=>dist(a,u)-dist(a,v)),target=foes[0]
   const strike=(e,m,p=0)=>hit(a,h,e,m,name,{pierce:p})
   const cure=(z,n)=>heal(a,h,z,0,stats(s,z).maxHP*n,name)
   const buff=(z,n)=>{unit(z).inspired=Math.max(unit(z).inspired||0,n)}
   if(k==='self')cure(h,.04*r)
   else if(k==='mend'||k==='rescue')cure(weak,k==='mend'?.05*r:.25)
   else if(k==='pulse')s.heroes.forEach(z=>cure(z,.08))
   else if(k==='guard')a.guard=Math.max(a.guard,2*r)
   else if(k==='ward')ward(a,unit(weak),2*r,name)
   else if(k==='shelter')s.heroes.forEach(z=>ward(a,unit(z),3,name))
   else if(k==='refund')restoreMP(h,2*r)
   else if(k==='choir')s.heroes.forEach(z=>restoreMP(z,r))
   else if(k==='rally')buff(s.heroes.slice().sort((u,v)=>stats(s,v).atk-stats(s,u).atk)[0],2*r)
   else if(k==='inspire')s.heroes.forEach(z=>buff(z,3))
   else if(k==='tempo'||k==='haste'){
    for(const z of k==='tempo'?[h]:s.heroes){
     const cds=unit(z).cooldowns,keys=Object.keys(cds).filter(b=>z!==h||b!==id).sort((u,v)=>cds[v]-cds[u])
     for(const b of k==='tempo'?keys.slice(0,1):keys)cds[b]=Math.max(0,cds[b]-r)
    }
   }else if(!target)continue
   else if(k==='slash')strike(target,.25*r)
   else if(k==='piercing')strike(foes.sort((u,v)=>v.hp-u.hp)[0],.9,1)
   else if(k==='wave')foes.forEach(e=>strike(e,.4))
   else if(k==='dying'||k==='shadow'){
    foes.sort((u,v)=>u.hp/u.maxHP-v.hp/v.maxHP)
    if(k==='dying')strike(foes[0],foes[0].hp<foes[0].maxHP*.5?1.8:.8)
    else foes.slice(0,3).forEach(e=>strike(e,.75))
   }else if(hunts[k])foes.filter(e=>e[hunts[k]]>0).forEach(e=>strike(e,.75))
   else if(k==='taunt')foes.forEach(e=>{e.taunt=3;e.tauntedBy=a.id})
   else{
    const area={brands:'mark',veil:'blind',roots:'root',freeze:'chill',wildfire:'burn',venom:'poison'}[k],key=area||k
    for(const e of area?foes:[target]){
     const duration=(area?3:2*r)+((key==='blind'&&x.setCount(h,5)>=4||key==='root'&&x.setCount(h,6)>=4)?2:0)
     if(['burn','decay','poison'].includes(key))dot(a,h,e,key,.16,duration,name)
     else status(e,key,duration)
    }
   }
  }
 }
}
// Instincts check the battlefield independently of casting and MP.
const instincts={
 sword:['Hold the Gate','While guarding, strike each taunted foe for 30% ATK per rank.'],
 mage:['Polar Star','Strike the healthiest enemy for 45% ATK per rank. Double against chilled or burning foes.'],
 ranger:['Trailblazer','Mark the healthiest enemy for 4 rounds. If already marked, strike it for 55% ATK per rank.'],
 healer:['Life Bell','Heal the most injured ally for 4% max HP per rank. Double while stunned.'],
 grove:['Living Roots','Every fifth round, living allies with your Regrowth recover 2/3/4/5% max HP and 1/1/1/2 MP. Does not grant Flourish.'],
 moon:['Midnight Pact','Blind marked foes for 3 rounds. Each returns 1 MP per rank to you.'],
 grave:['Last Toll','Strike the weakest foe for 45% ATK per rank and recover half the damage as HP.'],
 ash:['Firebird','Each burning foe takes an extra 30% ATK per rank. Each defeated by this pulse restores 5 MP.'],
 star:['Wishing Well','The ally with the lowest MP percentage gains 3 MP per rank and 3 rounds of Inspiration.'],
 shade:['Vanishing Act','Pierce the weakest blinded enemy for 65% ATK per rank, then gain Guard for 3 rounds.'],
 marsh:['Blackwater','Poison rooted enemies for 3 rounds at 14% ATK per rank each round.'],
 sand:['Glass Rampart','Strike each taunted foe for 25% ATK per rank. Each restores 2% of your max HP per rank.'],
 ice:['Whiteout','Root chilled foes for 2 rounds. Strike those already rooted for 45% ATK per rank instead.'],
 tide:['Ebb and Flow','Warded allies gain 2 MP per rank. Unwarded allies below half HP gain a 3-round ward.'],
 spore:['Cross Pollination','Each poisoned foe spreads Mark to the nearest other foe and takes 30% ATK per rank.'],
 prism:['Hall of Mirrors','Fire a 25% ATK ray per rank at the healthiest foe for each warded ally.'],
 void:['Missing Verse','Apply Decay to silenced foes for 3 rounds at 15% ATK per rank. Recover 1 MP per affected foe.']
}
function pulse(j,r,x){
 const {a,h,s,unit,liveEnemies,hit,ward,heal,stats,status,dot,restoreMP,maxMP,dist}=x
 const name=instincts[j][0],pool=liveEnemies().sort((u,v)=>v.hp-u.hp),top=pool[0],bottom=pool.at(-1)
 if(!top)return
 const strike=(e,m,p=0)=>hit(a,h,e,m*r,name,{pierce:p})
 const cure=(z,pct)=>heal(a,h,z,0,stats(s,z).maxHP*pct*r,name)
 const allies=s.heroes.slice()
 switch(j){
 case 'sword':if(a.guard)for(const e of pool)if(e.taunt)strike(e,.3);break
 case 'mage':strike(top,(top.chill||top.burn)?.9:.45);break
 case 'ranger':if(top.mark)strike(top,.55);else status(top,'mark',4);break
 case 'healer':{
  const ratio=z=>z.hp/stats(s,z).maxHP,z=allies.sort((u,v)=>ratio(u)-ratio(v))[0]
  cure(z,unit(z).stun?.08:.04);break
 }
 case 'grove':for(const z of allies)if(unit(z).regenRounds){cure(z,.03);restoreMP(z,r)}break
 case 'moon':for(const e of pool)if(e.mark){status(e,'blind',3+(x.setCount(h,5)>=4?2:0));restoreMP(h,r)}break
 case 'grave':{const amount=strike(bottom,.45);h.hp=Math.min(stats(s,h).maxHP,h.hp+Math.round(amount/2));break}
 case 'ash':for(const e of pool)if(e.burn){strike(e,.3);if(!e.hp)restoreMP(h,5)}break
 case 'star':{
  const z=allies.filter(x.usesMana||(()=>true)).sort((u,v)=>(x.resourceRatio?x.resourceRatio(u):u.mp/maxMP(u))-(x.resourceRatio?x.resourceRatio(v):v.mp/maxMP(v)))[0];if(z){restoreMP(z,3*r);unit(z).inspired=Math.max(3,unit(z).inspired||0);}break
 }
 case 'shade':{const e=pool.reverse().find(e=>e.blind);if(e){strike(e,.65,1);a.guard=Math.max(a.guard,3)}break}
 case 'marsh':for(const e of pool)if(e.root)dot(a,h,e,'poison',.14*r,3,name);break
 case 'sand':for(const e of pool)if(e.taunt){strike(e,.25);cure(h,.02)}break
 case 'ice':for(const e of pool)if(e.chill){if(e.root)strike(e,.45);else status(e,'root',2+(x.setCount(h,6)>=4?2:0))}break
 case 'tide':for(const z of allies){if(unit(z).ward)restoreMP(z,2*r);else if(z.hp<stats(s,z).maxHP*.5)ward(a,unit(z),3,name)}break
 case 'spore':for(const e of pool)if(e.poison){const next=pool.filter(y=>y!==e&&y.hp>0).sort((u,v)=>dist(e,u)-dist(e,v))[0];if(next)status(next,'mark',3);strike(e,.3)}break
 case 'prism':for(const z of allies)if(unit(z).ward)strike(top,.25);break
 case 'void':for(const e of pool)if(e.silence){dot(a,h,e,'decay',.15*r,3,name);restoreMP(h,1)}break
 }
}
const api={paths,apply,instincts,pulse}
if(typeof module!=='undefined')module.exports=api;else root.JobPaths=api
})(globalThis)
