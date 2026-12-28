// Each seal doubles as the enamel motif in the window frames.
(()=>{
const designs={
 sword:['Lionguard','303f62','0d1428','ffd587','M16 2 28 7 26 20 16 30 6 20 4 7Z M16 7V24M10 12H22'],
 mage:['Amethyst Orrery','50276a','180d2d','edbaff','M16 2 28 23H4Z M16 30 28 9H4Z M16 12 20 16 16 20 12 16Z'],
 ranger:['Windfeather','174f49','061b21','a9ffd7','M3 29 27 5M10 22 9 13 18 4 29 3 27 14 22 18 16 18 18 20 10 22Z'],
 healer:['Sun Chapel','654022','29171e','ffe9a3','M16 2V30 M2 16H30 M16 6 26 16 16 26 6 16Z M6 6 9 9M23 23 26 26M6 26 9 23M23 9 26 6'],
 grove:['Wildwood','235934','091f1a','cffb85','M16 30V13M16 24Q2 26 3 9Q15 10 16 24Q30 26 29 9Q18 10 16 24M16 15Q7 10 16 2Q25 10 16 15'],
 moon:['Silver Eclipse','393971','090c27','d4d9ff','M22 3A14 14 0 1 0 29 21A13 13 0 0 1 22 3ZM24 6 26 11 30 13 26 15 24 20 22 15 18 13 22 11Z'],
 grave:['Sepulchre','493354','120e20','e1b4ff','M16 2 22 9 19 9 19 22 16 30 13 22 13 9 10 9Z M5 13H27 M9 26Q2 24 4 16M23 26Q30 24 28 16'],
 ash:['Cinderheart','702521','240e16','ffbc6a','M15 2Q30 12 26 22Q17 37 6 23Q2 16 9 10L11 16Q17 10 15 2ZM16 15Q7 26 16 29Q24 26 16 15Z'],
 star:['Celestial Court','303b79','100c2c','ffdd99','M16 1 19 12 31 16 19 20 16 31 13 20 1 16 13 12Z M5 5 10 10M27 5 22 10M5 27 10 22M27 27 22 22'],
 shade:['Nightfall','601d4c','1c0822','ff96ca','M3 4 14 10 16 28 8 20Z M29 4 18 10 16 28 24 20ZM8 11 12 15M24 11 20 15'],
 marsh:['Witchlight','125048','0a1420','94ffbd','M2 16Q16 0 30 16Q16 32 2 16ZM16 9 20 16 16 23 12 16Z M16 2V6M16 26V30'],
 sand:['Sunken Gold','744423','26171b','ffdc83','M5 4H27L8 28H24L5 4ZM10 9H22M12 24H20M3 28H29'],
 ice:['Rimeglass','19527a','07172d','b6f5ff','M16 1V31M3 8 29 24M3 24 29 8M10 4 16 9 22 4M10 28 16 23 22 28M4 13 10 12 8 6M28 19 22 20 24 26'],
 tide:['Pearl Current','135574','121736','ffcee0','M2 23Q8 11 15 19T30 19M3 16Q13 0 23 8Q27 13 21 14Q18 13 20 11M5 27Q9 23 15 26T27 26'],
 spore:['Fae Lantern','552c68','20112d','ffb6ee','M2 17Q16 -10 30 17Z M13 17 10 28H22L19 17M11 12H12M17 8H18M21 13H22'],
 prism:['Refraction','205469','141739','a8ffed','M2 12 9 4H23L30 12 16 29Z M2 12H30 M9 4 16 29 23 4M10 12 16 4 22 12'],
 void:['Event Horizon','3a2370','0c071c','c8a3ff','M16 16Q22 8 25 16Q27 29 11 26Q-2 18 9 6Q22 -3 30 13M16 16Q10 24 7 16Q5 4 21 6M15 30Q25 31 30 22']
}
const select=document.getElementById('theme28'),root=document.documentElement
for(const j of EmberEngine.JOBS)select.add(new Option(j.name+' · '+designs[j.id][0],j.id))
function apply(id){
 const d=Object.hasOwn(designs,id)?designs[id]:null
 select.value=d?id:'classic'
 root.classList.toggle('enamel',!!d)
 if(!d)return
 const [,bright,night,gold,path]=d
 const icon=(body,w=32)=>'url("data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${w}" width="${w}" height="${w}" fill="none" stroke="#${gold}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`)+'")'
 const seal=`<path d="${path}"/>`
 const lace=`<g opacity=".085"><path d="M48 0 96 48 48 96 0 48Z M48 15 81 48 48 81 15 48Z" stroke-width=".6"/><g transform="translate(32 32)">${seal}</g></g>`
 for(const [k,v] of Object.entries({bright:'#'+bright,night:'#'+night,accent:'#'+gold,seal:icon(seal),lace:icon(lace,96)}))root.style.setProperty('--'+k,v)
}
select.onchange=()=>{apply(select.value);try{localStorage.setItem('cc.interface',select.value)}catch{}}
try{apply(localStorage.getItem('cc.interface'))}catch{apply('classic')}
})()
