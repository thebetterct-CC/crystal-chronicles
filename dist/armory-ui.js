'use strict';
const AC=window.ArmoryCore;
let arm={};
function resetArmory(){arm={hero:null,item:null,filters:AC.defaults(),page:0,grid:false,multi:false,selected:new Set(),order:[],lastFocus:null};$('armSearch').value='';$('armSort').value='new';$('armLayout').textContent='Grid view';$('armLayout').setAttribute('aria-pressed','false');$('armMulti').setAttribute('aria-pressed','false');$('armMulti').textContent='Select items';$('armPolicy').hidden=true;$('armPolicyToggle').setAttribute('aria-expanded','false');$('armFilterWrap').open=false;$('armSlotDetails').open=innerWidth>=960;renderArmFilters()}
function armHero(){return state.heroes.find(h=>h.id===arm.hero)||state.heroes[0]}
function armItem(){return [...AC.entries(E,state,'all'),...AC.entries(E,state,'equipped')].find(x=>x.g.id===arm.item)}
function openArmory(hero,slot=''){arm.hero=hero;arm.filters.slot=slot;arm.filters.view='all';arm.page=0;arm.item=null;arm.order=[];renderArmFilters();showTab('armory')}
function renderArmFilters(){
 const f=arm.filters,sel=(key,label,options)=>'<label>'+label+'<select data-arm-filter="'+key+'"><option value="">Any</option>'+options.map(([v,n])=>'<option value="'+esc(v)+'" '+(String(v)===f[key]?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>';
 $('armFilters').innerHTML=sel('slot','Slot',E.EQUIPMENT_SLOTS.map(x=>[x.id,x.name]))+sel('rarity','Rarity',E.RARITIES.map(x=>[x.id,x.name]))+sel('set','Set',E.SETS.map(x=>[x.id,x.name]))+sel('affix','Affix',E.AFFIXES.map(x=>[x.id,x.label]))+sel('tier','Affix tier',[0,1,2,3].map(x=>[x,'T'+x]))+sel('protection','Protection',[['kept','Protected'],['unprotected','Unprotected']])+['min','max'].map(k=>'<label>'+ (k==='min'?'Min level':'Max level')+'<input type="number" min="1" step="1" data-arm-filter="'+k+'" value="'+esc(f[k])+'" placeholder="Any"></label>').join('')
}
function armUpdate(id,markup){const el=$(id);if(el.dataset.markup===markup)return;const focused=el.contains(document.activeElement)?document.activeElement:null;const key=focused?.getAttribute('data-arm-key');el.innerHTML=markup;el.dataset.markup=markup;if(key)Array.from(el.querySelectorAll('[data-arm-key]')).find(x=>x.dataset.armKey===key)?.focus({preventScroll:true})}
function armBtn(key,value,label,extra=''){return '<button class="secondary compact" data-arm-'+key+'="'+esc(value)+'" data-arm-key="'+esc(key+':'+value)+'" '+extra+'>'+label+'</button>'}
function renderLootPolicy(){
 $('storageCount').textContent=storageLabel();$('autoEquipBtn').textContent=state.autoEquip?'ON':'OFF';$('autoEquipBtn').setAttribute('aria-pressed',state.autoEquip);$('autoSellBtn').textContent=E.autoSellEnabled(state)?'ON':'OFF';$('autoSellBtn').setAttribute('aria-pressed',E.autoSellEnabled(state));
 updateMarkup('rarityFilters',E.RARITIES.map(r=>{const on=E.autoSellRarity(state,r.id);return '<button class="rarity-filter '+r.id+'-item '+(on?'selling':'keeping')+'" data-sell-rarity="'+r.id+'" aria-pressed="'+on+'"><strong>'+r.name+'</strong><span>'+r.min+(r.max>r.min?'–'+r.max:'')+' affixes</span><b>'+(on?'✓ Sell obsolete':'Keep all')+'</b></button>'}).join(''));
 $('storageWarning').hidden=state.bag.length<E.BAG_CAPACITY&&!state.storageMissed;$('storageWarning').textContent=state.bag.length>=E.BAG_CAPACITY?'Storage full. Loot that cannot fit is not silently sold outside your filter.':' '+fmt(state.storageMissed)+' drops previously could not fit.';$('soldRecord').textContent=fmt(state.autoSellCount)+' gear sold automatically';$('saleGoldRecord').textContent='+'+fmt(state.autoSellGold)+' gold';
}
function armDetail(h,entry){if(!entry)return '<div class="arm-empty"><span>◇</span><h3>Inspect equipment</h3><p>Select an item to see its affixes, set bonuses and comparison.</p></div>';
 const {g,owner}=entry,cur=h.gear[g.slot],t0=E.t0Count(g),same=owner===h,{before,after}=AC.compare(E,state,h,g),stats=[['ATK','atk'],['DEF','def'],['Max HP','maxHP'],...(E.resourceName(h)==='Heat'?[['Max Heat','heatMax'],['Heat generation bonus','heatEfficiency',true],['Dormant max MP','maxMP']]:E.usesMana(h)?[['Max MP','maxMP']]:[['Max Blood','bloodMax'],['Blood / basic','bloodBasic'],['Dormant max MP','maxMP']]),['Critical chance','crit',true],['Critical damage','critPower',true],['Healing','heal',true],['Penetration','pierce',true],['Damage reduction','resist',true],...(E.resourceName(h)==='MP'?[['Bonus MP / basic','regen']]:[])];
 const diff=stats.map(([n,k,p])=>{const d=after[k]-before[k];return '<div class="arm-stat"><span>'+n+'</span><span>'+fmt(before[k])+(p?'%':'')+' → '+fmt(after[k])+(p?'%':'')+'</span><b class="'+(d>0?'gain':d<0?'loss':'')+'">'+(d>0?'+':'')+fmt(d)+(p?'pp':'')+'</b></div>'}).join('');
 return '<div class="arm-detail-title">'+itemIcon(g,g.slot)+'<div><h3 class="'+gearRarity(g)+'-item">'+esc(g.name)+crest30(g)+'</h3><p class="subtle">'+rarityName(g)+' · '+slotTitle(g.slot)+' · Lv. '+g.level+'</p></div></div><p class="subtle">'+(owner?'Equipped by '+esc(E.def(owner).name):'Stored')+(g.kept||t0?' · Protected from auto-sale':'')+'</p>'+affixList(g)+'<h3>Compare for '+esc(E.def(h).name)+'</h3><p class="subtle">Current: '+esc(cur?.name||'Empty / starter slot')+'</p><div class="arm-stats">'+diff+'</div>'+setPreview(h,g)+'<p class="subtle">Gear score '+fmt(E.gearScore(g,h))+' ('+(E.gearScore(g,h)>=E.gearScore(cur,h)?'+':'')+fmt(E.gearScore(g,h)-E.gearScore(cur,h))+'). Score is a heuristic, not a build recommendation.</p><div class="arm-actions">'+(same?armBtn('unequip',g.id,'Unequip',E.full(state,g)?'disabled title="Free storage first"':''):owner?armBtn('exchange',g.id,'Exchange with '+esc(E.def(owner).name)):armBtn('equip',g.id,'Equip to '+esc(E.def(h).name)))+(!owner&&!t0?armBtn('keep',g.id,g.kept?'Remove protection':'Protect from auto-sale'):'')+(!owner?armBtn('sell-one',g.id,'Sell · '+fmt(E.value(g))+' gold'):'')+(!t0&&g.affixes?.length&&(!owner||same)?armBtn('forge',g.id,'Inspect at Forge'):'')+'</div>'+(!owner&&g.kept&&!t0?'<p class="subtle">Removing protection can immediately auto-sell obsolete gear. Equipping clears ordinary protection.</p>':'')+(t0?'<p class="t0mark">Drop-only T0 · separate vault · forge locked · single sale requires confirmation</p>':'');
}
function renderArmory(){
 if(!arm.filters)resetArmory();
 const h=armHero();arm.hero=h.id;const f=arm.filters;
 $('armStorage').textContent=storageLabel()+(state.storageMissed?' · '+fmt(state.storageMissed)+' missed drops':'');renderLootPolicy();
 armUpdate('armHeroes',state.heroes.map(x=>armBtn('hero',x.id,portrait(x,36)+'<span>'+esc(E.def(x).name)+'<small>'+esc(E.jobOf(x).name)+'</small></span>','aria-pressed="'+(h===x)+'"')).join(''));
 armUpdate('armSlots',E.EQUIPMENT_SLOTS.map(x=>{const g=h.gear[x.id];return '<div class="arm-slot">'+armBtn('slot',x.id,itemIcon(g,x.id)+'<span><small>'+x.name+'</small><strong class="'+gearRarity(g)+'-item">'+esc(g?.name||'Empty')+'</strong></span>','aria-pressed="'+(f.slot===x.id)+'"')+(g?armBtn('inspect',g.id,'Inspect','aria-label="Inspect '+esc(g.name)+'"'):'')+'</div>'}).join(''));
 const st=E.stats(state,h);armUpdate('armSetContent','<p>'+fmt(st.atk)+' ATK · '+fmt(st.def)+' DEF · '+fmt(st.maxHP)+' HP · '+fmt(E.resourceMax(h))+' '+E.resourceName(h)+'</p>'+wornSets(h)+'<div class="arm-actions">'+armBtn('personal',h.id,'Auto-equip '+(E.autoEquipEnabled(state,h)?'ON':'OFF'),'aria-pressed="'+E.autoEquipEnabled(state,h)+'"')+(typeof h.autoEquip==='boolean'?armBtn('default',h.id,'Use party default'):'')+'</div>');
 armUpdate('armViews',[['all','All gear'],['upgrades','Upgrades'],['sets','Sets'],['vault','T0 Vault'],['protected','Protected'],['equipped','Equipped']].map(([v,n])=>armBtn('view',v,n,'aria-pressed="'+(v===f.view)+'"')).join(''));
 $('armSetIndex').hidden=f.view!=='sets';
 if(f.view==='sets'){const counts=new Map();for(const g of E.inventory(state))counts.set(g.setId,(counts.get(g.setId)||0)+1);armUpdate('armSetIndex',E.SETS.map(set=>armBtn('set',set.id,esc(set.name)+'<small>'+ (counts.get(set.id)||0)+' stored · '+E.setCount(h,set.id)+' worn</small>','aria-pressed="'+(f.set===String(set.id))+'"')).join(''))}
 const filterCount=['slot','rarity','set','affix','tier','protection','min','max'].filter(k=>f[k]!=='').length;$('armFilterCount').textContent=filterCount?'('+filterCount+')':'';
 let rows=AC.query(E,state,h,f);if((arm.multi||arm.item||$('armItems').contains(document.activeElement))&&arm.order.length){const old=new Map(arm.order.map((id,i)=>[id,i]));rows.sort((a,b)=>(old.get(a.g.id)??Infinity)-(old.get(b.g.id)??Infinity))}
 arm.order=rows.map(x=>x.g.id);
 const total=rows.length,per=24,pages=Math.max(1,Math.ceil(total/per));arm.page=Math.min(arm.page,pages-1);
 $('armCount').textContent=fmt(total)+' matching item'+(total===1?'':'s')+(f.view==='upgrades'?' · higher heuristic score':'');
 $('armItems').classList.toggle('arm-grid',arm.grid);$('armItems').classList.toggle('arm-selecting',arm.multi);
 armUpdate('armItems',rows.slice(arm.page*per,(arm.page+1)*per).map(({g,owner})=>{
  const can=!owner&&!g.kept&&!E.t0Count(g),checked=arm.selected.has(g.id),val=E.gearScore(g,h)-E.gearScore(h.gear[g.slot],h);
  return '<div class="arm-row '+(g.id===arm.item?'arm-chosen':'')+' '+(E.t0Count(g)?'arm-relic':'')+'">'+(arm.multi?'<label class="arm-check"><input type="checkbox" data-arm-select="'+g.id+'" data-arm-key="check:'+g.id+'" '+(checked?'checked':'')+' '+(can?'':'disabled')+' aria-label="Select '+esc(g.name)+'"></label>':'')+armBtn('inspect',g.id,itemIcon(g,g.slot)+'<span class="arm-item-info"><strong class="'+gearRarity(g)+'-item">'+esc(g.name)+crest30(g)+'</strong><small>'+rarityName(g)+' · '+slotTitle(g.slot)+' · Lv. '+g.level+(owner?' · '+esc(E.def(owner).name):g.kept?' · Protected':'')+'</small><small>'+esc(gearDesc(g))+(E.SETS[g.setId]?' · '+esc(E.SETS[g.setId].name):'')+'</small></span><span class="arm-score '+(val>0?'gain':'')+'">'+(val>0?'+':'')+fmt(val)+'<small>score Δ</small></span>','aria-pressed="'+(g.id===arm.item)+'"')+'</div>'
 }).join('')||'<div class="arm-empty"><h3>No matching gear</h3><p>Try a different view or clear filters.</p></div>');
 armUpdate('armPager',pages>1?armBtn('page',-1,'Previous',arm.page?'':'disabled')+'<span>Page '+(arm.page+1)+' / '+pages+'</span>'+armBtn('page',1,'Next',arm.page+1<pages?'':'disabled'):'');
 const q=AC.quote(E,state,[...arm.selected]);arm.selected=new Set(q.ids);$('armBulk').hidden=!arm.multi;$('armBulkCount').textContent=q.count+' selected · '+fmt(q.gold)+' gold';$('armSell').disabled=!q.count;$('armProtect').disabled=!q.count;
 const entry=armItem();if(!entry&&arm.item!==null){arm.item=null;if($('armDialog').open){$('armDialog').close();notify('That item is no longer available.')}}
 const markup=armDetail(h,entry);armUpdate('armInspectBody',markup);if($('armDialog').open){armUpdate('armDialogBody',markup);$('armDialogBody').querySelectorAll('[data-gear-icon]').forEach(drawGearIcon)}
}
const armRefresh=(message)=>{if(message)refresh(message);else{renderArmory();paintIcons();if($('armDialog').open)$('armDialogBody').querySelectorAll('[data-gear-icon]').forEach(drawGearIcon)}};
function armResetOrder(){arm.page=0;arm.order=[]}
$('armSearch').addEventListener('input',e=>{arm.filters.search=e.target.value;armResetOrder();armRefresh()});
$('armSort').addEventListener('change',e=>{arm.filters.sort=e.target.value;armResetOrder();armRefresh()});
$('armFilters').addEventListener('input',e=>{if(e.target.dataset.armFilter){arm.filters[e.target.dataset.armFilter]=e.target.value;armResetOrder();armRefresh()}});
$('armClear').onclick=()=>{arm.filters={...AC.defaults(),view:arm.filters.view,sort:arm.filters.sort};$('armSearch').value='';renderArmFilters();armResetOrder();armRefresh()};
$('armLayout').onclick=()=>{arm.grid=!arm.grid;$('armLayout').textContent=arm.grid?'List view':'Grid view';$('armLayout').setAttribute('aria-pressed',arm.grid);armRefresh()};
$('armMulti').onclick=()=>{arm.multi=!arm.multi;arm.selected.clear();$('armMulti').setAttribute('aria-pressed',arm.multi);$('armMulti').textContent=arm.multi?'Done selecting':'Select items';armRefresh()};
$('armUnselect').onclick=()=>{arm.selected.clear();armRefresh()};
$('armProtect').onclick=()=>{const items=AC.eligible(E,state,[...arm.selected]);for(const g of items)E.setGearKept(state,g.id,true);arm.selected.clear();armRefresh(items.length+' item(s) protected.')};
$('armSell').onclick=()=>{const q=AC.quote(E,state,[...arm.selected]);if(q.count&&confirm('Permanently sell '+q.count+' selected item(s) for '+fmt(q.gold)+' gold? Protected, equipped and T0 items are excluded.')){const r=AC.sell(E,state,q);if(!r.ok){notify('Inventory changed. Review your selection again.');armRefresh();return}arm.selected.clear();armRefresh('Sold '+r.count+' items · +'+fmt(r.gold)+' gold.')}};
$('armPolicyToggle').onclick=()=>{$('armPolicy').hidden=!$('armPolicy').hidden;$('armPolicyToggle').setAttribute('aria-expanded',!$('armPolicy').hidden)};
$('armItems').addEventListener('change',e=>{if(e.target.dataset.armSelect){const id=Number(e.target.dataset.armSelect);if(e.target.checked)arm.selected.add(id);else arm.selected.delete(id);armRefresh()}});
$('armDialogClose').onclick=()=>$('armDialog').close();
$('armDialog').addEventListener('close',()=>{if(arm.lastFocus?.isConnected)arm.lastFocus.focus({preventScroll:true});else $('armSearch').focus({preventScroll:true})});
function armClick(e){const b=e.target.closest('button');if(!b||b.disabled||!state)return;const d=b.dataset,h=armHero(),entry=armItem(),g=entry?.g;
 if(d.armHero){arm.hero=d.armHero;armResetOrder();armRefresh();return}
 if(d.armView){arm.filters.view=d.armView;arm.item=null;armResetOrder();armRefresh();return}
 if(d.armSet!==undefined){arm.filters.set=arm.filters.set===d.armSet?'':d.armSet;renderArmFilters();armResetOrder();armRefresh();return}
 if(d.armSlot){arm.filters.view='all';arm.filters.slot=arm.filters.slot===d.armSlot?'':d.armSlot;renderArmFilters();armResetOrder();armRefresh();return}
 if(d.armPage){arm.page+=Number(d.armPage);armRefresh();$('armItems').scrollIntoView({block:'nearest'});return}
 if(d.armInspect){arm.item=Number(d.armInspect);arm.lastFocus=b;if(innerWidth<1280){armRefresh();$('armDialog').showModal();armRefresh()}else armRefresh();return}
 if(d.armPersonal){E.setHeroAutoEquip(state,h.id,!E.autoEquipEnabled(state,h));armRefresh('Auto-equip updated.');return}
 if(d.armDefault){E.setHeroAutoEquip(state,h.id,null);armRefresh('Using party default.');return}
 if(!g)return;
 let changed=false,requested=Number(d.armEquip||d.armExchange||d.armUnequip||d.armKeep||d.armSellOne||d.armForge);if(requested!==g.id)return;
 if(d.armEquip&&!entry.owner){changed=E.equip(state,g.id,h.id);if(!changed)notify('Free space for outgoing equipment first.')}
 if(d.armExchange&&entry.owner&&entry.owner!==h){if(confirm('Exchange '+g.name+' with '+E.def(entry.owner).name+'?'))changed=E.exchange(state,h.id,entry.owner.id,g.slot,g.id)}
 if(d.armUnequip&&entry.owner===h){changed=E.unequip(state,h.id,g.slot);if(!changed)notify('Free storage space first.')}
 if(d.armKeep&&!entry.owner&&!E.t0Count(g)){if(!g.kept||confirm('Remove protection? Obsolete equipment can be sold immediately.'))changed=E.setGearKept(state,g.id,!g.kept)}
 if(d.armSellOne&&!entry.owner){if(confirm('Permanently sell '+g.name+(E.t0Count(g)?' with '+E.t0Count(g)+' drop-only T0 affixes':'')+' for '+fmt(E.value(g))+' gold?'))changed=E.sell(state,g.id,true)}
 if(d.armForge&&!E.t0Count(g)&&(!entry.owner||entry.owner===h)){if($('armDialog').open)$('armDialog').close();showTab('camp');view23='forge';smithUI.hero=h.id;smithUI.slot=g.slot;smithUI.item=g.id;smithUI.index=0;smithUI.key='';render();return}
 if(changed)armRefresh('Equipment updated.');else armRefresh()
}
$('armory').addEventListener('click',armClick);
$('armDialog').addEventListener('click',armClick);
$('moreNav').onclick=()=>$('moreDialog').showModal();$('moreClose').onclick=()=>$('moreDialog').close();$('moreSettings').onclick=()=>{$('moreDialog').close();$('settingsDialog').showModal()};
$('moreDialog').addEventListener('click',e=>{if(e.target.closest('[data-tab]'))$('moreDialog').close()});
resetArmory();
