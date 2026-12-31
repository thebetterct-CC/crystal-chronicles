/* TAL-004: presentation only. All mutations remain in the existing game dispatcher. */
(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CrystalConstellation=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const W=900,H=790,CX=450,CY=400;
  const SECTORS=[{angle:-90,color:'#e6bc71',symbol:'⬡',label:[335,195]},{angle:150,color:'#84c9e9',symbol:'✧',label:[315,600]},{angle:30,color:'#ee9691',symbol:'✦',label:[744,429]}];
  const SPECIALIZATIONS={sword:['VANGUARD','vgBranch','vanguard'],mage:['ARCANIST','arcBranch','arcanist'],ranger:['WAYFARER','wfBranch','wayfarer'],healer:['LUMINARY','luBranch','healer'],grove:['GROVEKEEPER','grBranch','grove'],moon:['MOONSTALKER','moBranch','moon'],grave:['GRAVE_KNIGHT','gkBranch','grave'],ash:['PYROMANCER','pyrBranch','pyromancer']};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pending=h=>['vanguard','arcanist','wayfarer','healer','grove','moon','grave','pyromancer'].some(k=>h[k+'Reset']);
  const action=(attr,label,can)=>({attr,label,can});
  const region=(m,id)=>m.branches.find(b=>b.id===id);
  const colorOf=(m,id)=>region(m,id)?.color||'#c5aaf6';
  function buildModel(E,s,h){
    const job=E.jobOf(h),config=SPECIALIZATIONS[job.id],exclusive=!!config,rank=E.jobRank(h),selected=exclusive?E[config[1]](h)||null:null,queued=pending(h),points=h.points,nodes=[],edges=[],branches=[];
    const arts=E.activeAbilities(h),artById=new Map(arts.map(a=>[a.id,a])),skillByArt=new Map(E.skillBranches(h).map(b=>[b.ability.id,b.passive]));
    const definitions=exclusive?Object.entries(E[config[0]]):arts.map(a=>[a.id,{name:a.name,art:a.id}]);
    const add=n=>{n.kind=n.kind||'talent';n.status=n.max!==null&&n.rank===n.max?'mastered':n.rank>0?'invested':n.can?'available':n.lock?'locked':'unfunded';nodes.push(n);return n};
    // Signature arts are shared, not duplicated for specializations which use the same art.
    // Assign each actual art to one inner sector. Any leftover art stays available independently.
    const assigned=new Set(),slots=definitions.map(([key,b])=>{if(assigned.has(b.art))return null;assigned.add(b.art);return b.art});
    const leftovers=arts.filter(a=>!assigned.has(a.id)).map(a=>a.id);
    definitions.forEach(([key,b],i)=>{
      const art=artById.get(b.art),spec=exclusive?E.specializationNodes(h,key):E.pathNodes(h,b.art);
      branches.push({id:key,name:b.name,art:art.name,artId:art.id,...SECTORS[i],selected:selected===key,other:!!selected&&selected!==key,focus:exclusive?key+':0':'art:'+art.id,spent:spec.reduce((sum,n)=>sum+n.rank*n.cost,0),total:spec.reduce((sum,n)=>sum+n.max*n.cost,0),count:spec.length});
      const slot=slots[i]||leftovers.shift(),a=artById.get(slot),passive=skillByArt.get(a.id),sk=E.def(h).skills[passive],r=h.abilityRanks[a.id]||0,gate=E.requiredRank(h,a.id),cost=E.abilityCost(h,a.id),can=E.canBuyAbility(h,a.id);
      const desc=selected==='retaliator'&&a.id==='crescent_slash'?'Strike nearby foes (115% ATK against a single foe, 41% ATK per foe against multiple targets), gain Guard, and trigger learned Retaliator talents.':a.description;
      const trigger=selected==='retaliator'&&a.id==='crescent_slash'?'When at least one foe is within 20 units; maintain Guard and prioritize missing taunt.':selected==='bastion'&&a.id==='iron_aegis'?'Protect wounded or unwarded allies; can open proactively.':job.id==='sword'&&selected&&a.id==='guard_break'?'Maintain Guard and own taunt; Commander also prioritizes Expose and useful orders.':a.trigger;
      const aid='art:'+a.id,pid='passive:'+passive,resource=E.resourceName(h),resourceCost=E.resourceCost(h,a.id,s.combat.party.find(u=>u.id===h.id),s.round);
      const resourceLabel=job.id==='ash'&&selected==='phoenix'&&a.id!=='phoenix_lance'?'+'+(a.id==='inferno'?E.PYR_RULES.infernoHeat:E.PYR_RULES.sealHeat)+' Heat (base)':resourceCost+' '+resource;
      add({id:aid,branch:key,kind:'art',name:a.name,desc,trigger,rank:r,max:2,gate,cost,can,lock:r===2?'Mastered':queued?'Reset queued':rank<gate?'Job rank '+gate:'',symbol:job.id==='sword'?SECTORS[i].symbol:a.icon||SECTORS[i].symbol,auto:E.abilityEnabled(h,a.id),artId:a.id,type:a.type,resource,resourceCost,resourceLabel,cooldown:E.abilityRoundCooldown(h,a.id),action:action({'data-buy-ability':a.id},(r?'Master art':'Learn art')+' · '+cost+' SP',can)});
      const pr=h.skills[passive],pc=E.canBuyPassive(h,passive);
      add({id:pid,branch:key,kind:'passive',name:sk[0],desc:sk[1],rank:pr,max:null,cost:1,gate:null,can:pc,lock:r?'':'Learn '+a.name+' first',symbol:'+',requires:a.name,action:action({'data-skill':h.id+':'+passive},'Upgrade · 1 SP',pc)});
      edges.push({from:aid,to:pid});
      spec.forEach((n,i)=>{
        const id=key+':'+i,blockedFight=exclusive&&s.phase==='fight'&&(!selected||['grove','moon','grave'].includes(job.id));
        const available=!!(n.available&&(!exclusive||!queued&&!blockedFight&&(selected||i===0)));
        const lock=n.rank===n.max?'Mastered':n.lock||(exclusive&&queued?'Reset queued':blockedFight?'Invest outside combat':exclusive&&!selected&&i!==0?'Choose the root first':'');
        const kind=exclusive?(i===0?'root':i===spec.length-1?'capstone':'talent'):(i===spec.length-1?'finisher':'path');
        const requires=i?spec[i-1].name+' · rank '+(exclusive&&spec.length===7?1:2):art.name+' · learned';
        add({...n,id,branch:key,kind,index:i,symbol:i===spec.length-1?'✹':i===0&&exclusive?SECTORS[branches.length-1].symbol:'◇',can:available,lock,requires,desc:n.desc,action:action(exclusive?{'data-vanguard-branch':key,'data-vanguard-node':i}:{'data-invest':art.id,'data-node':i},(exclusive&&!selected&&i===0?'Choose branch':'Invest')+' · '+n.cost+' SP',available)});
        edges.push({from:i===0?'art:'+art.id:key+':'+(i-1),to:id});
      });
    });
    const i=E.instinct(h);
    add({...i,id:'instinct',kind:'instinct',branch:'shared',max:4,symbol:'✶',can:i.available,lock:i.rank===4?'Mastered':rank<i.gate?'Job rank '+i.gate:'',action:action({'data-instinct':h.id},'Invest · '+i.cost+' SP',i.available)});
    const learned=arts.filter(a=>E.abilityUnlocked(h,a.id)),unknown=arts.filter(a=>!E.abilityUnlocked(h,a.id));
    return {jobId:job.id,jobName:job.name,exclusive,nodes,edges,branches,rank,points,selected,queued,phase:s.phase==='fight'?'fight':'outside',restRequested:s.restRequested===true,warning:exclusive&&!!h[config[2]+'MigrationWarning'],exchanges:selected?learned.flatMap(a=>unknown.map(b=>({value:a.id+':'+b.id,label:a.name+' → '+b.name}))):[]};
  }
  function layout(model){
    const positions={instinct:{x:CX,y:CY,size:74}};
    const polar=(a,r,t=0)=>({x:Math.round(CX+Math.cos(a)*r-Math.sin(a)*t),y:Math.round(CY+Math.sin(a)*r+Math.cos(a)*t)});
    for(const n of model.nodes){
      if(n.id==='instinct')continue;
      const b=region(model,n.branch),a=b.angle*Math.PI/180;
      if(n.kind==='art')positions[n.id]={...polar(a,100),size:76};
      else if(n.kind==='passive')positions[n.id]={...polar(a,111,-92),size:54};
      else {const r=(b.count===7?[173,215,255,295,334,367,352]:[185,258,328])[n.index],t=(b.count===7?[0,48,12,48,12,60,145]:[0,35,65])[n.index];positions[n.id]={...polar(a,r,t),size:n.kind==='root'?58:['capstone','finisher'].includes(n.kind)?82:49}}
    }
    return positions;
  }
  // Route a cross-sector signature edge around unrelated nodes, not through the shared hub.
  function edgePath(m,positions,e){
    const a=positions[e.from],b=positions[e.to],na=m.nodes.find(n=>n.id===e.from),nb=m.nodes.find(n=>n.id===e.to);
    if(na.branch===nb.branch)return 'M '+a.x+' '+a.y+' L '+b.x+' '+b.y;
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
    let best=null,bestClear=-Infinity;
    for(const offset of [0,65,-65,105,-105,145,-145,190,-190,235,-235,280,-280]){
      const c={x:mx-dy/d*offset,y:my+dx/d*offset};
      if(c.x<12||c.x>W-12||c.y<12||c.y>H-12)continue;
      let clear=Infinity;
      for(let k=1;k<40;k++){const t=k/40,x=(1-t)**2*a.x+2*t*(1-t)*c.x+t*t*b.x,y=(1-t)**2*a.y+2*t*(1-t)*c.y+t*t*b.y;
        for(const [id,p] of Object.entries(positions))if(id!==e.from&&id!==e.to)clear=Math.min(clear,Math.hypot(x-p.x,y-p.y)-p.size/2);
      }
      if(clear>bestClear){best=c;bestClear=clear}if(clear>=10)break;
    }
    return best?'M '+a.x+' '+a.y+' Q '+best.x+' '+best.y+' '+b.x+' '+b.y:'M '+a.x+' '+a.y+' L '+b.x+' '+b.y;
  }
  function attrs(a){return Object.entries(a).map(([k,v])=>' '+k+'="'+esc(v)+'"').join('')}
  function nodeState(n,points){
    if(n.max!==null&&n.rank===n.max)return 'Mastered';
    if(n.lock)return n.lock;
    if(!n.can)return 'Need '+Math.max(0,n.cost-points)+' more SP';
    return n.rank?'Next rank available':'Available';
  }
  function graphMarkup(m,positions,selection){
    const lines=m.edges.map(e=>{const n=m.nodes.find(n=>n.id===e.to),lit=n.rank>0;
      return '<path d="'+edgePath(m,positions,e)+'" fill="none" stroke="'+colorOf(m,n.branch)+'" stroke-opacity="'+(lit?.94:n.can?.55:.23)+'" stroke-width="'+(lit?4:2)+'" '+(lit?'':'stroke-dasharray="5 6"')+'/>'}).join('');
    const rings=[83,150,235,325].map(r=>'<circle cx="'+CX+'" cy="'+CY+'" r="'+r+'" fill="none" stroke="#9c9b90" stroke-opacity=".10" stroke-dasharray="2 7"/>').join('');
    const labels=m.branches.map(b=>{const [x,y]=b.label,len=b.name.length;return '<text x="'+x+'" y="'+y+'" fill="'+b.color+'" text-anchor="middle" class="cc-sector-label"'+(len>13?' textLength="'+Math.min(210,len*11)+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+esc(b.name)+'</text>'}).join('');
    const nodes=m.nodes.map(n=>{const p=positions[n.id],color=colorOf(m,n.branch),label=n.name+', '+(n.max===null?'rank '+n.rank:n.rank+' of '+n.max)+', '+nodeState(n,m.points);
      return '<button type="button" class="cc-node cc-'+n.kind+' cc-'+n.status+(n.can?' cc-actionable':'')+'" style="--node-color:'+color+';left:'+p.x+'px;top:'+p.y+'px;--node-size:'+p.size+'px" data-cc-node="'+n.id+'" aria-label="'+esc(label)+'" aria-pressed="'+(selection===n.id)+'" title="'+esc(label)+'"><span class="cc-node-symbol" aria-hidden="true">'+esc(n.symbol)+'</span><span class="cc-node-rank" aria-hidden="true">'+(n.max===null?n.rank:n.rank+'/'+n.max)+'</span></button>'}).join('');
    return '<svg class="cc-links" viewBox="0 0 '+W+' '+H+'" aria-hidden="true">'+rings+labels+lines+'</svg>'+nodes;
  }
  function listMarkup(m,selection){
    const row=n=>'<button type="button" class="cc-list-node" data-cc-node="'+n.id+'" aria-pressed="'+(selection===n.id)+'"><span style="color:'+colorOf(m,n.branch)+'">'+esc(n.symbol)+'</span><span><strong>'+esc(n.name)+'</strong><small>'+esc(nodeState(n,m.points))+'</small></span><b>'+n.rank+(n.max===null?'':'/'+n.max)+'</b></button>';
    const shared=m.nodes.filter(n=>n.kind==='instinct'||m.exclusive&&['art','passive'].includes(n.kind));
    return '<div class="cc-list-group" data-cc-group="shared"><h4>'+(m.exclusive?'Shared arts, passives &amp; instinct':'Shared instinct')+'</h4>'+shared.map(row).join('')+'</div>'+m.branches.map(b=>'<div class="cc-list-group" data-cc-group="'+b.id+'"><h4 style="color:'+b.color+'">'+esc(b.name)+'</h4>'+m.nodes.filter(n=>n.branch===b.id&&(!m.exclusive||!['art','passive'].includes(n.kind))).map(row).join('')+'</div>').join('');
  }
  function restMarkup(m){
    const resting=m.restRequested&&m.phase!=='fight',pending=m.restRequested&&m.phase==='fight';
    const label=resting?'Resume expedition':pending?'Cancel rest':m.phase==='fight'?'Rest after battle':'Rest now';
    const status=resting?'Resting · Make your changes, then resume.':pending?'Rest queued · Finishing this battle.':'';
    return '<div class="expedition-rest-control"><span role="status">'+status+'</span><button type="button" class="secondary compact" data-expedition-rest="1">'+label+'</button></div>';
  }
  function inspector(m,id){
    const n=m.nodes.find(n=>n.id===id);
    if(!n)return '<div class="cc-empty"><span>✧</span><h3>Explore the constellation</h3><p>Select a talent to inspect its effects, requirements and next upgrade.</p></div>';
    const type={art:'Shared art',passive:'Shared passive',instinct:'Job instinct',root:'Specialization root',talent:'Specialization talent',capstone:'Capstone',path:'On cast',finisher:'Finisher'}[n.kind];
    const status=nodeState(n,m.points),mastered=n.max!==null&&n.rank===n.max,color=colorOf(m,n.branch);
    return '<header class="cc-detail-header"><span class="cc-inspector-symbol" style="--node-color:'+color+'">'+esc(n.symbol)+'</span><div class="cc-detail-heading"><div class="cc-eyebrow">'+type+(n.branch==='shared'||n.kind==='art'||n.kind==='passive'?'':' · '+esc(region(m,n.branch)?.name))+'</div><h3 id="cc-detail-title">'+esc(n.name)+'</h3></div><button type="button" class="secondary compact cc-dismiss" data-cc-close="1" aria-label="Close talent details">×</button></header>'+
      '<div class="cc-detail-scroll" tabindex="0" aria-label="Talent effects and requirements"><div class="cc-rankline"><span>Rank '+n.rank+(n.max===null?'':' / '+n.max)+'</span><span class="'+(n.can?'cc-green':'')+'">'+esc(status)+'</span></div><p class="cc-effect">'+esc(n.desc)+(n.kind==='path'?' Per rank.':'')+'</p>'+
      (n.kind==='art'?'<p class="cc-art-meta">'+esc(n.type)+' · <span data-ability-cost="'+n.artId+'">'+esc(n.resourceLabel)+'</span> · '+n.cooldown+' round cooldown</p><p class="cc-trigger"><strong>Auto-use:</strong> '+esc(n.trigger)+'</p>'+(n.rank<2?'<p class="cc-trigger">Mastery at job rank 4: reduce cooldown by 1 round.</p>':'')+(n.rank?'<div class="cc-live"><button class="secondary compact ability-toggle" data-ability-auto="'+n.artId+'" aria-label="Auto-use '+esc(n.name)+'" aria-pressed="'+n.auto+'">Auto '+(n.auto?'on':'off')+'</button><div class="tree-live"><span data-ability-status="'+n.artId+'" class="ability-status"></span><small data-ability-used="'+n.artId+'"></small></div></div><div class="ability-cooldown"><i data-ability-meter="'+n.artId+'"></i></div>':''):'')+
      (n.kind==='instinct'?'<p class="cc-trigger">Every fifth round · No MP</p>':'')+
      (n.kind==='root'?'<p class="cc-trigger">Choosing this root locks the other specializations until a free reset. Shared talents remain available.</p>':'')+
      (n.kind==='path'||n.kind==='finisher'?'<p class="cc-trigger">Triggers after casting '+esc(region(m,n.branch).art)+'. This art path is independent of the others.</p>':'')+
      (n.requires?'<div class="cc-next"><span>Requires</span><strong>'+esc(n.requires)+'</strong></div>':'')+
      (!mastered?'<div class="cc-next"><span>Next rank</span><strong>'+n.rank+' → '+(n.rank+1)+'</strong></div>'+(n.gate?'<div class="cc-next"><span>Required job rank</span><strong>'+n.gate+'</strong></div>':''):'')+'</div>'+
      '<footer class="cc-detail-actions">'+(mastered?'<div class="cc-mastered-note">✦ Fully mastered</div>':'<div class="cc-detail-balance"><span>Available SP</span><strong>'+m.points+'</strong></div><button type="button" class="primary wide cc-purchase"'+attrs(n.action.attr)+(n.can?'':' disabled')+'>'+esc(n.action.label)+'</button>')+((m.restRequested||n.lock==='Invest outside combat')?restMarkup(m):'')+'</footer>';
  }
  function manageMarkup(m){
    if(!m.selected)return '';
    return '<details class="cc-manage"><summary>Manage specialization'+(m.queued?' · reset queued':'')+'</summary><div><button class="secondary compact" data-vanguard-reset="1" '+(m.queued?'disabled':'')+'>'+(m.queued?'Reset queued':m.phase==='fight'?'Queue free reset':'Reset specialization (free)')+'</button>'+(m.exchanges.length?'<p>Optional art exchange during reset:</p>'+m.exchanges.map(x=>'<button class="secondary compact" data-vanguard-swap="'+esc(x.value)+'" '+(m.queued?'disabled':'')+'>'+esc(x.label)+'</button>').join(''):'')+'</div></details>';
  }
  function resourceMarkup(m){
    if(!m.selected)return '';
    const rules={
      sword:['Resolve 0 / 100','Resets each encounter · Up to 20 earned per round'],
      mage:['Resonance 20 / 100','Starts at 20 · Up to 30 earned per round','arc',100,20,'Arcane Resonance'],
      ranger:['Focus 25 / 100','Starts at 25 · Up to 25 earned per round · Empower at 45, spend 40'],
      healer:['Radiance 25 / 100','Starts at 25 · Up to 25 earned per round','lu',100,25,'Radiance'],
      grove:['Flourish 0 / 10','Gain at most one per round from effective own Regrowth or productive branch actions (Verdant Circle, bonded Lifebloom, or Living Thorns retaliation) · Capstones spend 6','gr',10,0,'Flourish'],
      moon:['Lunar Focus 0 / 100','Basic hits +10 · Pre-marked foe +5 once per action (+10 for Moonfang Moonpiercer) · Capstone 50 Focus, 10 rounds','mo',100,0,'Lunar Focus'],
      grave:['','Blood replaces MP for Bloodreaver; Soulreaper retains MP and spends Souls on Sweep.'],
      ash:['Specialization','Wildfire builds Burn intensity; Hellforger maintains one seal; Phoenix uses encounter Heat instead of MP.']
    };
    const [label,desc,meter,max,start,aria]=rules[m.jobId];
    return '<div class="cc-resolve"><span '+(m.jobId==='grave'?'data-grave-status':'data-vanguard-resolve')+'>'+esc(label)+'</span><span>'+esc(desc)+'</span>'+(meter?'<meter class="arc-meter" data-'+meter+'-meter min="0" max="'+max+'" value="'+start+'" aria-label="'+aria+'"></meter><span class="minor arc-hint" data-'+meter+'-hint></span>':'')+'</div>';
  }
  // Camera/gesture math is pure so responsive interactions can be tested without a browser.
  const MIN_TAP_SCALE=44/49,MAX_ZOOM=6,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const fitScale=(w,h)=>.94*Math.min(w/W,h/H)||.55;
  const cameraScale=(cam,w,h)=>fitScale(w,h)*cam.zoom;
  function clampCamera(cam,w,h){
    const zoom=clamp(cam.zoom,1,MAX_ZOOM),scale=fitScale(w,h)*zoom,halfW=w/(2*scale),halfH=h/(2*scale);
    return {zoom,x:clamp(cam.x,Math.min(halfW,W/2),Math.max(W-halfW,W/2)),y:clamp(cam.y,Math.min(halfH,H/2),Math.max(H-halfH,H/2))};
  }
  function gestureCamera(cam,w,h,before,after,zoom){
    const old=cameraScale(cam,w,h),nextZoom=clamp(zoom,1,MAX_ZOOM),next=fitScale(w,h)*nextZoom;
    // Keep the same world point under the moving pinch centroid in a single update.
    return clampCamera({zoom:nextZoom,x:cam.x+(before.x-w/2)/old-(after.x-w/2)/next,y:cam.y+(before.y-h/2)/old-(after.y-h/2)/next},w,h);
  }
  const compactScale=(w,h)=>clamp(Math.max(1,MIN_TAP_SCALE/fitScale(w,h),1/fitScale(w,h)),1,MAX_ZOOM);
  const isOverview=(cam,w,h,compact)=>compact&&cameraScale(cam,w,h)<MIN_TAP_SCALE-1e-6;
  function directionalNode(positions,id,key){
    const from=positions[id];if(!from)return null;
    const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[key];if(!dir)return null;
    let best=null,score=Infinity;
    for(const [other,p] of Object.entries(positions)){
      if(other===id)continue;
      const dx=p.x-from.x,dy=p.y-from.y,forward=dx*dir[0]+dy*dir[1],side=Math.abs(dx*dir[1]-dy*dir[0]);
      if(forward<=0)continue;
      const value=Math.hypot(dx,dy)*(1+2.5*side/forward);
      if(value<score){best=other;score=value}
    }
    return best;
  }
  const views=new Map();let activeState;
  function mountUI(mount,view){
    mount.innerHTML='<div class="cc-top"><div><h2 data-cc-title></h2><p data-cc-summary></p></div><div class="cc-points"><strong data-cc-sp></strong><span>Available SP</span></div></div><div data-cc-progress></div><div data-cc-rest></div><div class="cc-toolbar"><div class="cc-sectors" data-cc-sectors aria-label="Focus constellation region"></div><div class="cc-viewcontrols"><button type="button" class="secondary compact" data-cc-zoom="out" aria-label="Zoom out">−</button><button type="button" class="secondary compact" data-cc-zoom="in" aria-label="Zoom in">+</button><button type="button" class="secondary compact" data-cc-fit="1" aria-label="Fit entire constellation">Overview</button><button type="button" class="secondary compact" data-cc-list="1" aria-pressed="false">List</button></div></div><div class="cc-workspace"><div class="cc-map"><div class="cc-viewport" role="group" aria-label="Talent constellation" aria-describedby="cc-map-hint" tabindex="0"><div class="cc-stage"></div></div><p class="cc-map-hint" id="cc-map-hint"></p><div class="cc-legend"><span><i class="cc-dot unlocked"></i> Invested</span><span><i class="cc-dot ready"></i> Available</span><span><i class="cc-dot locked"></i> Locked</span></div><div class="cc-list" hidden></div></div><div class="cc-inspector-dock"><aside class="cc-inspector" aria-label="Selected talent"></aside></div></div><dialog class="cc-sheet" aria-labelledby="cc-detail-title"></dialog><div data-cc-manage></div>';
    const viewport=mount.querySelector('.cc-viewport'),stage=mount.querySelector('.cc-stage'),map=mount.querySelector('.cc-map'),aside=mount.querySelector('.cc-inspector'),dock=mount.querySelector('.cc-inspector-dock'),dialog=mount.querySelector('.cc-sheet'),list=mount.querySelector('.cc-list'),hint=mount.querySelector('.cc-map-hint'),fitButton=mount.querySelector('[data-cc-fit]');
    mount._cc={view,viewport,stage,model:null,signature:'',positions:null,compact:false,overview:false,inspectorHTML:null};
    const ui=mount._cc;
    const width=()=>viewport.clientWidth,height=()=>viewport.clientHeight;
    const nodeButton=id=>[...stage.querySelectorAll('[data-cc-node]')].find(b=>b.dataset.ccNode===id);
    const listButton=id=>[...list.querySelectorAll('[data-cc-node]')].find(b=>b.dataset.ccNode===id);
    const sectorButton=id=>[...mount.querySelectorAll('[data-cc-branch]')].find(b=>b.dataset.ccBranch===id);
    function syncSectors(){mount.querySelectorAll('[data-cc-branch]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ccBranch===view.sector)))}
    function syncRoving(){
      if(!ui.positions)return;
      if(!ui.positions[view.roving])view.roving='instinct';
      stage.querySelectorAll('[data-cc-node]').forEach(b=>b.tabIndex=!ui.overview&&b.dataset.ccNode===view.roving?0:-1);
    }
    function syncInspector(){
      if(ui.compact){
        if(aside.parentElement!==dialog)dialog.append(aside);
        if(view.selected&&view.sheetOpen&&aside.querySelector('#cc-detail-title')&&mount.isConnected&&!dialog.open){dialog.showModal();aside.querySelector('[data-cc-close]')?.focus({preventScroll:true});const body=aside.querySelector('.cc-detail-scroll');if(body)body.scrollTop=view.detailScroll||0}
        else if((!view.selected||!view.sheetOpen)&&dialog.open)dialog.close();
      }else{
        if(dialog.open)dialog.close();
        if(aside.parentElement!==dock)dock.append(aside);
      }
    }
    function updateCompact(){
      const compact=matchMedia('(max-width: 760px), (max-height: 500px) and (max-width: 1024px)').matches||(mount.clientWidth>0&&mount.clientWidth<690);
      if(ui.compact!==compact){ui.compact=compact;mount.classList.toggle('cc-compact',compact);syncInspector()}
    }
    function draw(){
      updateCompact();
      if(!width()||!height())return;
      Object.assign(view,clampCamera(view,width(),height()));
      const scale=cameraScale(view,width(),height()),overview=isOverview(view,width(),height(),ui.compact);
      ui.overview=overview;mount.classList.toggle('cc-overview',overview);
      if(overview&&stage.contains(document.activeElement))viewport.focus({preventScroll:true});
      stage.inert=overview;stage.setAttribute('aria-hidden',String(overview));
      stage.style.transform='translate('+ (width()/2-view.x*scale)+'px,'+(height()/2-view.y*scale)+'px) scale('+scale+')';
      const t=overview?'Choose a branch or zoom in to inspect talents.':ui.compact?'Drag to explore · pinch or use +/− · tap a talent':'Drag to pan · scroll or pinch to zoom · select a talent';
      if(hint.textContent!==t)hint.textContent=t;
      mount.querySelector('[data-cc-zoom=out]').disabled=view.zoom<=1.0001;
      mount.querySelector('[data-cc-zoom=in]').disabled=view.zoom>=MAX_ZOOM-.001;
      syncRoving();syncSectors();
    }
    function zoomTo(z,px=width()/2,py=height()/2,step=false){
      if(!width()||!height())return;
      if(step&&ui.compact){
        if(z>view.zoom&&ui.overview)z=compactScale(width(),height());
        else if(z<view.zoom&&isOverview({zoom:z},width(),height(),true))z=1;
      }
      view.sector=null;Object.assign(view,gestureCamera(view,width(),height(),{x:px,y:py},{x:px,y:py},z));draw();
    }
    function fit(){view.zoom=1;view.x=W/2;view.y=H/2;view.sector=null;draw()}
    function focusNode(id,zoom=false){
      const p=ui.positions?.[id];if(!p||view.list||!width())return;
      if(zoom||ui.overview)view.zoom=ui.compact?compactScale(width(),height()):clamp(.78/fitScale(width(),height()),1,MAX_ZOOM);
      const scale=cameraScale(view,width(),height()),pad=p.size*scale/2+10;
      if(zoom||Math.abs(p.x-view.x)*scale>width()/2-pad||Math.abs(p.y-view.y)*scale>height()/2-pad){view.x=p.x;view.y=p.y}
      view.roving=id;draw();
    }
    function paintSelection(reset=false){
      if(!ui.model)return;
      mount.querySelectorAll('[data-cc-node]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ccNode===view.selected)));
      const html=inspector(ui.model,view.selected);
      if(ui.inspectorHTML!==html){
        const old=aside.querySelector('.cc-detail-scroll'),scroll=reset?0:old?.scrollTop??view.detailScroll??0;
        const focused=document.activeElement,focusedAttrs=aside.contains(focused)?[...focused.attributes].filter(a=>a.name.startsWith('data-')).map(a=>[a.name,a.value]):[];
        aside.innerHTML=html;ui.inspectorHTML=html;
        const body=aside.querySelector('.cc-detail-scroll');if(body)body.scrollTop=scroll;view.detailScroll=scroll;
        const target=focusedAttrs.length?[...aside.querySelectorAll('button')].find(b=>!b.disabled&&focusedAttrs.every(([k,v])=>b.getAttribute(k)===v)):null;
        if(target)target.focus({preventScroll:true});else if(focusedAttrs.length&&dialog.open)aside.querySelector('[data-cc-close]')?.focus({preventScroll:true});
      }else if(reset){const body=aside.querySelector('.cc-detail-scroll');if(body)body.scrollTop=0;view.detailScroll=0}
      syncInspector();
    }
    aside.addEventListener('scroll',e=>{if(e.target.classList?.contains('cc-detail-scroll'))view.detailScroll=e.target.scrollTop},true);
    function select(id){view.selected=id;view.sheetOpen=true;view.detailScroll=0;view.roving=id;paintSelection(true);syncRoving()}
    function closeDetails(){
      const id=view.selected;view.sheetOpen=false;view.selected=null;view.detailScroll=0;paintSelection(true);
      if(view.list)listButton(id)?.focus({preventScroll:true});
      else if(!ui.overview&&id){focusNode(id);nodeButton(id)?.focus({preventScroll:true})}
      else (sectorButton(view.sector)||fitButton).focus({preventScroll:true});
    }
    dialog.addEventListener('cancel',e=>{e.preventDefault();closeDetails()});
    dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDetails()});
    function syncList(){
      map.classList.toggle('cc-list-mode',view.list);mount.classList.toggle('cc-is-list',view.list);list.hidden=!view.list;mount.querySelector('[data-cc-list]').setAttribute('aria-pressed',String(view.list));
      if(!view.list)draw();else {updateCompact();syncSectors()}
    }
    function focusRegion(id){
      view.sector=id;
      const n=id==='shared'?ui.model.nodes.find(n=>n.id==='instinct'):ui.model.nodes.find(n=>n.id===region(ui.model,id)?.focus);
      if(!n)return;
      if(view.list){const group=[...list.querySelectorAll('[data-cc-group]')].find(g=>g.dataset.ccGroup===id);if(group){list.scrollTop+=group.getBoundingClientRect().top-list.getBoundingClientRect().top-8}syncSectors();return}
      focusNode(n.id,true);syncSectors();
      if(ui.compact){viewport.scrollIntoView({block:'nearest',behavior:'instant'})}
      else select(n.id);
    }
    let pointers=new Map(),gesture=null,suppressUntil=0;
    const local=e=>{const r=viewport.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
    const center=()=>{const a=[...pointers.values()].slice(0,2);return {x:a.reduce((s,p)=>s+p.x,0)/a.length,y:a.reduce((s,p)=>s+p.y,0)/a.length,d:a.length===2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0}};
    viewport.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse'&&e.button!==0||pointers.size>=2)return;
      if(!pointers.size)suppressUntil=0;
      pointers.set(e.pointerId,local(e));gesture={...center(),moved:pointers.size>1};
      if(pointers.size>1)suppressUntil=performance.now()+400;
      // Preserve the original button click target for a tap, while dragging remains captured.
      const target=e.target.closest('button')||viewport;try{target.setPointerCapture(e.pointerId)}catch{}
    });
    viewport.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId)||!gesture)return;
      pointers.set(e.pointerId,local(e));const now=center();
      if(!gesture.moved&&Math.hypot(now.x-gesture.x,now.y-gesture.y)<7)return;
      gesture.moved=true;suppressUntil=performance.now()+400;view.sector=null;
      const z=now.d&&gesture.d?view.zoom*now.d/gesture.d:view.zoom;
      Object.assign(view,gestureCamera(view,width(),height(),gesture,now,z));gesture={...now,moved:true};draw();
    });
    function release(e){
      if(!pointers.delete(e.pointerId))return;
      if(gesture?.moved||e.type==='pointercancel')suppressUntil=performance.now()+400;
      if(pointers.size)gesture={...center(),moved:true};else gesture=null;
    }
    viewport.addEventListener('pointerup',release);viewport.addEventListener('pointercancel',release);viewport.addEventListener('lostpointercapture',release);
    viewport.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
    viewport.addEventListener('wheel',e=>{if(ui.compact&&!e.ctrlKey&&document.activeElement!==viewport&&!stage.contains(document.activeElement))return;e.preventDefault();const p=local(e);zoomTo(view.zoom*Math.exp(-e.deltaY*.0015),p.x,p.y,false)},{passive:false});
    viewport.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))return;
      e.preventDefault();const id=e.target.dataset.ccNode;
      if(e.key==='Home'){fit();viewport.focus({preventScroll:true})}
      else if(e.key==='+'||e.key==='=')zoomTo(view.zoom*1.35,width()/2,height()/2,true);
      else if(e.key==='-')zoomTo(view.zoom/1.35,width()/2,height()/2,true);
      else if(id){const next=directionalNode(ui.positions,id,e.key);if(next){focusNode(next);nodeButton(next)?.focus({preventScroll:true})}}
      else{const delta=65/cameraScale(view,width(),height());view.x+=e.key==='ArrowRight'?delta:e.key==='ArrowLeft'?-delta:0;view.y+=e.key==='ArrowDown'?delta:e.key==='ArrowUp'?-delta:0;view.sector=null;draw()}
    });
    viewport.addEventListener('focusin',e=>{if(e.target.dataset.ccNode&&!pointers.size&&!ui.overview){view.roving=e.target.dataset.ccNode;focusNode(view.roving)}});
    mount.addEventListener('click',e=>{
      const btn=e.target.closest('button');if(!btn||!mount.contains(btn)||!ui.model)return;
      if(btn.dataset.ccNode)select(btn.dataset.ccNode);
      else if(btn.dataset.ccClose)closeDetails();
      else if(btn.dataset.ccFit)fit();
      else if(btn.dataset.ccZoom)zoomTo(view.zoom*(btn.dataset.ccZoom==='in'?1.35:1/1.35),width()/2,height()/2,true);
      else if(btn.dataset.ccList){view.list=!view.list;syncList();if(view.list&&view.selected)listButton(view.selected)?.scrollIntoView({block:'nearest',behavior:'instant'})}
      else if(btn.dataset.ccBranch)focusRegion(btn.dataset.ccBranch);
    });
    ui.draw=draw;ui.paintSelection=paintSelection;ui.syncList=syncList;ui.focusNode=focusNode;ui.syncSectors=syncSectors;
    const resize=new ResizeObserver(()=>{if(!mount.isConnected){resize.disconnect();return}draw()});resize.observe(viewport);resize.observe(mount);
    updateCompact();syncList();
  }
  function update(mount,E,s,h,progressHTML=''){
    if(activeState!==s){views.clear();activeState=s}
    const key=h.id+':'+E.jobOf(h).id;let view=views.get(key);
    if(!view){view={selected:null,x:W/2,y:H/2,zoom:1,list:false,sector:null,roving:'instinct',sheetOpen:false,detailScroll:0};views.set(key,view)}
    if(!mount._cc||mount._cc.view!==view)mountUI(mount,view);
    const ui=mount._cc,m=buildModel(E,s,h);
    if(!m)return;
    // Combat MP and cooldown readouts are updated by the regular game loop.
    // Do not rebuild nodes or lose focus for changes unrelated to talents.
    const signature=JSON.stringify(m,(k,v)=>k==='resourceCost'||k==='resourceLabel'?undefined:v);
    const progress=mount.querySelector('[data-cc-progress]');if(progress._html!==progressHTML){progress.innerHTML=progressHTML;progress._html=progressHTML}
    if(ui.signature===signature){ui.model=m;return;}
    const focused=document.activeElement,focusAttrs=mount.contains(focused)?[...focused.attributes].filter(a=>a.name.startsWith('data-')).map(a=>[a.name,a.value]):[];
    const manageOpen=mount.querySelector('.cc-manage')?.open;
    ui.model=m;ui.signature=signature;ui.positions=layout(m);const rest=mount.querySelector('[data-cc-rest]');const restHTML=restMarkup(m);if(rest._html!==restHTML){rest.innerHTML=restHTML;rest._html=restHTML}
    mount.querySelector('[data-cc-sp]').textContent=m.points;
    mount.querySelector('[data-cc-title]').textContent=m.jobName+' talents';
    mount.querySelector('[data-cc-summary]').textContent=m.exclusive?(m.selected?region(m,m.selected).name+' specialization':'No specialization chosen'):'Independent art paths';
    const sectors=m.branches.map(b=>'<button type="button" class="secondary compact cc-sector'+(b.selected?' chosen':'')+'" style="--branch-color:'+b.color+'" data-cc-branch="'+b.id+'" aria-pressed="'+(view.sector===b.id)+'"><span>'+esc(b.name)+'</span>'+(b.selected?'<small>'+b.spent+'/'+b.total+' SP</small>':'')+'</button>').join('')+'<button type="button" class="secondary compact cc-sector" style="--branch-color:#c5aaf6" data-cc-branch="shared" aria-pressed="'+(view.sector==='shared')+'">'+(m.exclusive?'Shared':'Instinct')+'</button>';
    const sectorEl=mount.querySelector('[data-cc-sectors]');if(sectorEl._markup!==sectors){sectorEl.innerHTML=sectors;sectorEl._markup=sectors}
    if(m.warning)mount.querySelector('[data-cc-summary]').textContent+=' · Legacy SP review required';
    const graph=graphMarkup(m,ui.positions,view.selected);if(ui.stage._markup!==graph){ui.stage.innerHTML=graph;ui.stage._markup=graph}
    const listEl=mount.querySelector('.cc-list'),listHTML=listMarkup(m,view.selected);if(listEl._markup!==listHTML){const scroll=listEl.scrollTop;listEl.innerHTML=listHTML;listEl._markup=listHTML;listEl.scrollTop=scroll}
    ui.paintSelection();
    mount.querySelector('[data-cc-manage]').innerHTML=resourceMarkup(m)+manageMarkup(m);
    if(manageOpen&&mount.querySelector('.cc-manage'))mount.querySelector('.cc-manage').open=true;
    ui.syncList();
    if(focusAttrs.length){const target=[...mount.querySelectorAll('button,summary')].find(el=>el.getClientRects().length&&!el.closest('[inert]')&&focusAttrs.every(([k,v])=>el.getAttribute(k)===v));if(target&&!target.disabled&&target!==document.activeElement)target.focus({preventScroll:true});else if(!target&&mount.querySelector('.cc-sheet').open)mount.querySelector('[data-cc-close]')?.focus({preventScroll:true})}
  }
  return {buildModel,restMarkup,layout,edgePath,resourceMarkup,graphMarkup,listMarkup,inspector,manageMarkup,nodeState,update,W,H,MIN_TAP_SCALE,MAX_ZOOM,fitScale,cameraScale,clampCamera,gestureCamera,compactScale,isOverview,directionalNode};
});
