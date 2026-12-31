/* COS-002AB: campaign-local shop controls, pending assets never purchasable. */
'use strict';
const EM=window.CrystalEmporium,emCompact=matchMedia('(max-width:1050px)');
let emOpen=false,emView='collections',emSelected=null,emTarget=null,emPending=null;
const emItem=id=>E.COSMETIC_CATALOG.find(i=>i.id===id);
const emNum=n=>Number(n).toLocaleString();
function closeEmporiumDialogs(){
 emPending=null;
 for(const id of ['emConfirm','emPreview'])if($(id).open)$(id).close();
}
function resetEmporium(){
 closeEmporiumDialogs();emOpen=false;emView='collections';emSelected=null;emTarget=null;
 $('emSearch').value='';$('emFilter').value='all';$('emStatus').textContent='';$('emPreviewStatus').textContent='';
}
function emMessage(message){$('emStatus').textContent=message;$('emPreviewStatus').textContent=message;notify(message)}
function emError(result){
 return ({'unavailable':'This asset is not ready. No shards spent.','owned':'Already owned.','insufficient-shards':'Not enough World-Shards.','unsaved-trial':'Trials are read-only.','incompatible':'This cosmetic is not compatible with that target.','stale-save':'Save changed elsewhere. Reload your adventure before trying again.','save-failed':'Could not save. No cosmetic changes were committed.','missing-save':'Save not found. No changes committed.'})[result.reason]||'Could not complete the transaction. No changes committed.';
}
function emDetails(item){
 if(!item)return '<h3>Cosmetic preview</h3><p class="subtle">Select an item to inspect its requirements.</p>';
 const v=EM.itemView(state,item,activeSlot===null),opts=EM.equipOptions(state,item,activeSlot===null);
 const target=opts.find(t=>t.key===emTarget)||opts[0];emTarget=target?.key||null;
 const visual=item.slot==='palette'&&CrystalSolarPalettes.IDS[item.job]===item.id;
 const loaded=visual&&!!ART.solar?.[heroIndex[item.job]];
 const category=item.slot+(item.job?' · '+(E.JOBS.find(j=>j.id===item.job)?.name||item.job):'');
 return (visual?'<div class="em-compare" aria-label="Original and Solar palette comparison"><div><canvas width="112" height="128" data-em-art="'+item.job+':base" role="img" aria-label="Original '+esc(item.job)+' sprite"></canvas><small>Original</small></div><div><canvas width="112" height="128" data-em-art="'+item.job+':solar" role="img" aria-label="'+esc(item.name)+' preview"></canvas><small>Solar Ascension</small></div></div><p class="subtle">'+(loaded?'Preview shows the base job sprite. Rainbow Crystal Knight overrides job palettes when enabled.':'Loading palette preview…')+'</p>':'<div class="em-placeholder">'+(v.ready?'Cosmetic details':'Visual asset in development')+'</div>')+'<span class="em-category">'+esc(category)+'</span><h3>'+esc(item.name)+'</h3><p>'+esc(v.status)+'</p>'+
 '<p class="em-price">'+(v.reward?'Collection completion reward':emNum(item.price)+' World-Shard'+(item.price===1?'':'s'))+'</p>'+
 (v.ready?'':'<p class="subtle">Preview of the catalog entry only. This cosmetic cannot be purchased or applied until its visual asset is ready.</p>')+
 (v.owned?'<p>Owned permanently in this campaign.</p>':'')+
 (v.equipped&&!v.ready?'<p>Previous selection retained; base appearance is used.</p>':'')+
 (v.reward?'<p>Complete all 12 Solar Ascension purchases to unlock.</p>':'')+
 (!v.owned&&!v.reward?'<button class="primary wide" data-em-action="buy" '+(v.canBuy&&(!visual||loaded)?'':'disabled')+'>Review purchase</button>':'')+
 (v.owned&&opts.length?'<label class="em-target">Apply to<select data-em-target>'+opts.map(t=>'<option value="'+esc(t.key)+'" '+(t===target?'selected':'')+'>'+esc(t.label)+(t.equipped?' (selected)':'')+'</option>').join('')+'</select></label><div class="em-actions"><button class="primary" data-em-action="equip" '+(target?.canEquip&&(!visual||loaded)?'':'disabled')+'>Equip free</button><button class="secondary" data-em-action="remove" '+(target?.canRemove?'':'disabled')+'>Unequip</button></div>':'')+
 (v.owned&&!opts.length?'<p>Unlock the associated job to select a compatible hero.</p>':'')+
 '<p class="subtle">Cosmetic only. No combat or progression bonuses.</p>';
}
const emPainted=new WeakMap();
function paintEmporiumArt(){
 document.querySelectorAll('canvas[data-em-art]').forEach(cv=>{
  const [job,type]=cv.dataset.emArt.split(':'),f=(type==='solar'?ART.solar:ART.heroes)?.[heroIndex[job]];
  if(!f||emPainted.get(cv)===f)return;
  const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);
  frame(c,f,cv.width/2,cv.height-5,cv.height-10,cv.width-8);emPainted.set(cv,f);
 })
}
function renderEmporium(){
 if(!state)return false;
 $('emOpen').hidden=emOpen;$('customBody').hidden=emOpen;$('emporium').hidden=!emOpen;
 const stats=E.cosmeticStats(state);$('emEntryBalance').textContent=emNum(stats.available)+' shards';
 if(!emOpen)return false;
 const trial=activeSlot===null;
 updateMarkup('emBalance',[['Available',stats.available],['Lifetime earned',stats.earned],['Spent',stats.spent]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+emNum(v)+'</strong></div>').join(''));
 $('emNotice').textContent=trial?'Unsaved trial · Browse only. Purchases and equipment changes are disabled.':'Private development catalog · Unfinished assets are preview-only. Your shards are safe.';
 document.querySelectorAll('[data-em-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.emView===emView)));
 $('emWorkspace').hidden=emView==='milestones';$('emCollection').hidden=emView!=='collections';$('emMilestones').hidden=emView!=='milestones';
 if(emView==='milestones'){
  updateMarkup('emMilestones','<h3>Restoration milestones</h3><dl><dt>Worlds restored</dt><dd>'+emNum(stats.lifetime)+'</dd><dt>Cosmetics owned</dt><dd>'+emNum(stats.owned)+'</dd></dl><p>Each verified first world restoration earns one World-Shard. Future milestone rewards are not active.</p>');return true;
 }
 const set=E.COSMETIC_COLLECTIONS[0],c=EM.collection(state,set);
 updateMarkup('emCollection','<div class="panel em-collection"><div><h3>Solar Ascension</h3><p>'+c.progress+' / '+c.total+' collected</p><progress value="'+c.progress+'" max="'+c.total+'" aria-label="Solar Ascension collection progress"></progress><p class="subtle">39 shards for all 12 pilot items · Provisional pricing</p></div><div class="em-reward"><small class="em-category">Completion reward</small><h3>'+esc(c.reward.name)+'</h3><p>'+ (c.claimed?'Owned':'Collect all 12 items')+' · '+(c.reward.ready?'Ready':'Asset in development')+'</p><button class="secondary" data-em-item="'+c.reward.id+'">Preview reward</button></div></div>');
 const items=EM.catalog(state,{view:emView,query:$('emSearch').value,filter:$('emFilter').value,trial});
 $('emCount').textContent=items.length+' catalog '+(items.length===1?'entry':'entries')+(emView==='wardrobe'?' · '+stats.owned+' owned in total':'');
 updateMarkup('emItems',items.length?items.map(i=>'<button class="em-card" data-em-item="'+i.id+'" aria-pressed="'+(emSelected===i.id)+'"><span class="em-category">'+esc(i.slot)+'</span><strong>'+esc(i.name)+'</strong><span class="em-price">'+(i.reward?'Reward':i.price+' shard'+(i.price===1?'':'s'))+'</span><small class="em-state">'+esc(i.status)+'</small></button>').join(''):'<p class="em-empty">'+(emView==='wardrobe'&&stats.owned===0?'No cosmetics owned yet.':'No matching cosmetics.')+'</p>');
 const selected=emItem(emSelected),details=emDetails(selected);
 updateMarkup('emInspector',details);
 if($('emPreview').open)updateMarkup('emPreviewBody',details);
 paintEmporiumArt();
 if(emPending&&$('emConfirm').open){
  const q=EM.quote(state,emPending.id,trial),valid=q&&q.price===emPending.price&&state===emPending.state&&activeSlot===emPending.slot;
  updateMarkup('emConfirmBody','<p>'+esc(emItem(emPending.id).name)+'</p><p>Cost: '+emPending.price+' World-Shards</p><p>'+(valid?'Balance after purchase: '+emNum(q.remaining):'Purchase no longer available.')+'</p><p>Ownership only; nothing is automatically equipped.</p>');
  $('emConfirmBuy').disabled=!valid;
 }
 return true;
}
$('emOpen').onclick=()=>{emOpen=true;renderCustomize();$('emBack').focus();window.scrollTo(0,0)};
$('emBack').onclick=()=>{closeEmporiumDialogs();emOpen=false;renderCustomize();$('emOpen').focus();window.scrollTo(0,0)};
$('emSearch').addEventListener('input',renderEmporium);
$('emFilter').addEventListener('change',renderEmporium);
$('emClose').onclick=()=>$('emPreview').close();
$('emCancel').onclick=()=>{emPending=null;$('emConfirm').close()};
$('emConfirm').addEventListener('cancel',()=>{emPending=null});
$('emConfirmBuy').onclick=()=>{
 const p=emPending;emPending=null;$('emConfirm').close();
 if(!p||!state||activeTab!=='customize'||!emOpen||p.state!==state||p.slot!==activeSlot)return;
 const q=EM.quote(state,p.id,activeSlot===null);
 if(!q||q.price!==p.price){emMessage('Purchase no longer available. No shards spent.');renderEmporium();return}
 const r=S.purchaseCosmetic(storage,activeSlot,state,p.id);
 if(r.ok){lastSave=Date.now();emMessage('Purchased '+emItem(p.id).name+'.'+(r.granted.length?' Collection reward unlocked!':''))}
 else emMessage(emError(r));renderEmporium()
};
function emClick(ev){
 const b=ev.target.closest('button');if(!b||b.disabled||!state||!emOpen||activeTab!=='customize')return;
 if(b.dataset.emView){closeEmporiumDialogs();emView=b.dataset.emView;emSelected=null;emTarget=null;$('emFilter').value='all';$('emSearch').value='';renderEmporium();return}
 if(b.dataset.emItem&&emItem(b.dataset.emItem)){
  emSelected=b.dataset.emItem;emTarget=null;$('emPreviewStatus').textContent='';renderEmporium();
  if(emCompact.matches){updateMarkup('emPreviewBody',emDetails(emItem(emSelected)));if(!$('emPreview').open)$('emPreview').showModal();paintEmporiumArt()}
  return
 }
 const action=b.dataset.emAction,item=emItem(emSelected);if(!action||!item)return;
 if(action==='buy'){
  if(item.slot==='palette'&&!ART.solar?.[heroIndex[item.job]])return;
  const q=EM.quote(state,item.id,activeSlot===null);if(!q)return;
  emPending={...q,state,slot:activeSlot};$('emConfirm').showModal();renderEmporium();$('emCancel').focus();return
 }
 const t=EM.equipOptions(state,item,activeSlot===null).find(t=>t.key===emTarget);
 if(action==='equip'&&item.slot==='palette'&&!ART.solar?.[heroIndex[item.job]])return;
 if(!t||(action==='equip'?!t.canEquip:action==='remove'?!t.canRemove:true))return;
 const r=S.equipCosmetic(storage,activeSlot,state,t.target,item.slot,action==='remove'?null:item.id);
 if(r.ok){lastSave=Date.now();emMessage(action==='remove'?'Cosmetic unequipped.':'Cosmetic equipped.')}
 else emMessage(emError(r));renderEmporium()
}
for(const id of ['emporium','emPreview']){
 $(id).addEventListener('click',emClick);
 $(id).addEventListener('change',ev=>{if(ev.target.matches('[data-em-target]')){emTarget=ev.target.value;renderEmporium()}})
}
emCompact.addEventListener('change',()=>{if(!emCompact.matches&&$('emPreview').open){closeEmporiumDialogs()}});
