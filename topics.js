'use strict';
(()=>{
 const T=window.Transfer,scope=document.querySelector('.controls'),tone=$('transferMetric'),layer=$('standortTheme');
 const deck=document.createElement('div'), cards=[], metrics=new Map(), maps=new Map();
 deck.id='topicCards';
 const reset=$('resetTools'),exportsMenu=scope.querySelector('.export-menu');
 scope.prepend(deck);
 function card(title,...parts){
  const block=document.createElement('details'),head=document.createElement('summary'),body=document.createElement('div');
  block.className='map-topic';
  head.innerHTML='<span>'+esc(title)+'</span><small></small>';
  body.className='card-content';body.append(...parts);
  block.append(head,body);deck.append(block);cards.push(block);
  return body;
 }
 function subsection(parent,title,...parts){
  const body=card(title,...parts),block=body.parentElement;
  block.className='subtopic';parent.append(block);return body;
 }
 function shortcut(parent,title,action){
  const button=document.createElement('button');
  button.type='button';button.className='text-btn shortcut';button.textContent=title+' ↗';
  button.onclick=action;parent.append(button);
 }
 function tableLink(parent,label,panel,tab){
  shortcut(parent,label,()=>{
   document.querySelector('.table-nav [aria-controls="'+panel+'"]').click();
   if(tab)document.querySelector('[data-fund="'+tab+'"]').click();
  });
 }
 function focusSection(el){
  for(let n=el;n&&n!==deck;n=n.parentElement)if(n.matches('details'))n.open=true;
  const target=el.classList.contains('card-content')?el.parentElement.querySelector('summary'):el;
  target.scrollIntoView({block:'nearest'});
  if(target.matches('summary'))target.focus({preventScroll:true});
 }
 // When a layer belongs to two topics, keep a single source of truth.
 const mirrors=[];
 function mirror(parent,input){
  const label=input.closest('label').cloneNode(true),copy=label.querySelector('input');
  copy.removeAttribute('id');copy.removeAttribute('data-partner-group');
  copy.onchange=()=>{if(input.checked!==copy.checked)input.click()};
  parent.append(label);mirrors.push({copy,input});
 }
 const orientation=card('Orientierung',scope.querySelector('.region-pickers'),$('mapActions'),$('county').closest('fieldset'));
 const protection=card('Schutzgebiete',$('nsg').closest('fieldset'),$('extraProtectionControls'),scope.querySelector('label[for="opacity"]'),$('opacity'));
 const agriculture=card('Landwirtschaft'), water=card('Wasser'),climate=card('Klima & Boden'),other=card('Weitere Kriterien');
 const catchment=$('catchmentLayer').closest('label');
 mirror(water,$('wsg'));
 water.append(catchment,$('catchmentCoverage'));
 mirror(water,scope.querySelector('[data-partner-group="water"]'));
 const partners=subsection(other,'Partner & Nachhaltigkeit',$('partnerControls'));
 const baker=partners.querySelector('[data-partner-group="bakery"]');
 $('landBasis').classList.remove('map-topic');
 $('landBasis').querySelector('summary').firstChild.textContent='Datengrundlage · ';
 agriculture.append($('arable').closest('fieldset'),$('landBasis'));
 const legend=$('transferControls');
 tone.hidden=layer.hidden=true;
 scope.querySelector('label[for="standortTheme"]').hidden=true;
 legend.hidden=true;
 function mapRow(body,id,item,caption){
  const button=document.createElement('button');
  button.type='button';button.className='area-choice';button.dataset.mapChoice=id;
  button.innerHTML='<span>'+esc(item.title)+'<small>'+esc(caption)+'</small></span><span class="choice-action">Karte</span>';
  maps.set(id,button);body.append(button);
 }
 function metricRow(body,key){
  const el=document.createElement('div'),s=T.specs[key];
  el.className='metric-choice';el.id='filter-'+key;
  el.innerHTML=`<div class="metric-title">${esc(s.title)}</div><small>${esc(s.unit)} · ${esc(T.metricYear(key))}</small>
   <div class="metric-actions"><button type="button" data-paint="${key}" aria-label="Kreisfarbe für ${esc(s.title)}">Kreise färben</button><button type="button" data-limit="${key}" aria-label="Filter für ${esc(s.title)}">+ Filter</button></div>`;
  metrics.set(key,{el,paint:el.querySelector('[data-paint]'),limit:el.querySelector('[data-limit]')});
  body.append(el);
 }
 const catalogue=Regional.catalogue(T.specs);
 function group(parent,caption,title,keys=catalogue.get(title)){
  const body=subsection(parent,caption);
  const farm=title===Farm.group,fus=title===Fusarium.group;
  if(farm||fus)for(const [id,item] of Object.entries(farm?Farm.layers:Fusarium.layers)){
   mapRow(body,id,item,farm?'Berichtskarte · ungefähre Lage 1973–2021':'JKI 1999 · vier Stufen');
  }
  for(const key of keys)metricRow(body,key);
  return body;
 }
 function siteMaps(parent,ids){
  for(const id of ids){const item=STANDORT_DATA[id];mapRow(parent,id,item,item.stamp)}
 }
 const area=group(agriculture,'Ackerland & Schutzgebiete','Ackerland & Schutzgebiete');
 group(agriculture,'Kulturen & Betriebe im Kreis','Landwirtschaft im Kreis');
 const crops=group(agriculture,'Kulturen im Wasserschutzgebiet','Kulturen im Wasserschutzgebiet');
 group(agriculture,'Krankheitsdruck · Ährenfusariose im Winterweizen',Fusarium.group);
 group(agriculture,'Erträge im Kreis','Erträge im Kreis');
 const mix=subsection(climate,'Bodenmerkmale kombinieren');
 mapRow(mix,'soilMix',SoilMix.info,'Bodenart · Humus · Erosion');
 SoilMix.mount(mix);
 siteMaps(climate,['soil','humus','erosion']);
 const soil=group(climate,'Boden & Erosion im Wasserschutzgebiet','Boden & Erosion im Wasserschutzgebiet');
 const rain=subsection(climate,'Niederschlag');
 siteMaps(rain,['rain-year','rain-summer','rain-winter']);
 shortcut(agriculture,'Boden & Erosion im Wasserschutzgebiet',()=>focusSection(soil));
 tableLink(agriculture,'Agrarförderung','foerderung','programs');
 const extra=group(protection,'Flächenanteile weiterer Schutzgebiete','Weitere Schutzgebiete');
 shortcut(protection,'Ackerland in Schutzgebieten',()=>focusSection(area));
 shortcut(agriculture,'Ackerland in FFH- und weiteren Gebieten',()=>focusSection(extra));
 const groundwater=subsection(water,'Grundwasser · Neubildung und Zustand');
 siteMaps(groundwater,['recharge']);
 for(const k of catalogue.get('Grundwasser'))metricRow(groundwater,k);
 group(water,Farm.group,Farm.group);
 shortcut(water,'Niederschlag',()=>focusSection(rain));
 const related=subsection(water,'Landwirtschaft im Wasserschutzgebiet');
 for(const [target,label] of [[area,'Ackeranteile'],[crops,'Kulturen'],[soil,'Boden & Erosion']])shortcut(related,label,()=>focusSection(target));
 tableLink(water,'PSM-Messstellen als Tabelle','farmTable');
 tableLink(water,'Förderung durch Wasserversorger','foerderung','water');
 tableLink(water,'Wasserentnahmeentgelte','wasserentnahme');
 group(other,'Bevölkerung & Einkommen','Bevölkerung & Einkommen');
 tableLink(other,'Nachhaltigkeit der Bäckereien','foerderung','bakery');
 exportsMenu.classList.add('map-topic');deck.append(exportsMenu);scope.append(reset);
 function change(el,value){
  el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));
 }
 function pressed(button,on,label){
  button.setAttribute('aria-pressed',String(on));
  const target=button.querySelector('.choice-action')||button;
  if(target.textContent!==label)target.textContent=label;
 }
 function sync(){
  const chosen=new Set(RegionSearch.chosen()),metric=T.selectedMetric(),image=layer.value;
  for(const [key,{paint,limit,el}] of metrics){
   pressed(paint,key===metric,key===metric?'Farbe entfernen':'Kreise färben');
   pressed(limit,chosen.has(key),chosen.has(key)?'Filter entfernen':'+ Filter');
   const label=T.specs[key].unit+' · '+T.metricYear(key);
   if(el.children[1].textContent!==label)el.children[1].textContent=label;
  }
  for(const [key,button] of maps)pressed(button,key===image,key===image?'Aus':'Karte');
  const target=maps.get(image)||metrics.get(metric)?.el;
  legend.hidden=!target;
  if(target&&target.nextElementSibling!==legend)target.after(legend);
  $('transferMetricNote').hidden=!T.specs[metric]?.hint;
  $('bakeryTopic').parentElement.hidden=!baker.checked;
  $('bakeryTowns').closest('label').hidden=!baker.checked;
  const anyPartner=scope.querySelector('[data-partner-group]:checked');
  $('partnerSearch').hidden=!anyPartner;$('partnerList').disabled=!anyPartner;
  for(const {input,copy} of mirrors)copy.checked=input.checked;
  let any=false;
  for(const block of cards){
   const count=block.querySelectorAll('input[type=checkbox]:checked:not(:disabled),button[aria-pressed=true]:is([data-paint],[data-map-choice]),.search-rule').length;
   const region=block.contains(orientation)&&state.region!==D.root?regionName().split(' (')[0]:'';
   const badge=block.querySelector('summary small'),label=region|| (count?count+' aktiv':'');
   if(badge.textContent!==label)badge.textContent=label;
   badge.title=label;block.classList.toggle('has-choice',!!label);
   if(label)any=true;
  }
  reset.hidden=!any&&D.root==='DE'&&state.definition===D.defaultDefinition&&$('opacity').value==='80'&&!$('partnerSearch').value;
 }
 function reveal(key){
  const el=metrics.get(key)?.el;if(!el)return;
  focusSection(el);
 }
 window.TopicCards={sync,reveal};
 deck.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const {paint,limit,mapChoice}=b.dataset;
  if(paint)change(tone,tone.value===paint?'none':paint);
  if(mapChoice){
   $('standortLegend').open=true;change(layer,layer.value===mapChoice?'none':mapChoice);
  }
  if(limit){
   const remove=metrics.get(limit).el.querySelector('[data-remove-rule]');
   if(remove)remove.click();else RegionSearch.add(limit);
  }
 });

 let restored=null;
 function isolate(){
  const nodes=[...scope.querySelectorAll('#nsg,#wsg,#overlap,#agriculture,#arable,[data-partner-group],[data-protection],#transferCentres,#catchmentLayer')];
  const reset=!!restored;
  const before=restored||{checks:nodes.map(n=>n.checked),tone:tone.value,layer:$('standortTheme').value};
  const picks=reset?before.checks:nodes.map(n=>n.id==='overlap');
  restored=reset?null:before;
  for(const [i,n] of nodes.entries()){
   if(n.checked===picks[i])continue;
   if(layerIds.includes(n.id))n.checked=picks[i];else n.click();
  }
  if(tone.value!==(reset?before.tone:'none'))change(tone,reset?before.tone:'none');
  if($('standortTheme').value!==(reset?before.layer:'none'))change($('standortTheme'),reset?before.layer:'none');
  $('onlyBoth').textContent=reset?'Nur Schnittmenge anzeigen':'Vorherige Ebenen wiederherstellen';
  $('overlap').dispatchEvent(new Event('change',{bubbles:true}));
 }
 $('onlyBoth').onclick=isolate;
 $('defaults').addEventListener('click',async()=>{
  restored=null;$('onlyBoth').textContent='Nur Schnittmenge anzeigen';
  for(const el of deck.querySelectorAll('[data-partner-group]:checked,#transferCentres:checked,#catchmentLayer:checked,#bakeryTowns:checked'))el.click();
  $('showSaved').checked=false;
  $('partnerSearch').value='';$('partnerSearch').dispatchEvent(new Event('input'));
  change($('bakeryTopic'),'');
  if(tone.value!=='none')change(tone,'none');
  if(layer.value!=='none')change(layer,'none');
  window.NocsPanel?.reset();SoilMix.reset();RegionSearch.clear();
  for(const details of deck.querySelectorAll('details[open]'))details.open=false;
  if(D.root!=='DE'){$('scope').value='DE';await switchScope('DE')}
  if(state.definition!==D.defaultDefinition)change($('definition'),D.defaultDefinition);
  chooseRegion(D.root,true,false);sync();scope.scrollTop=0;
 });
 const refresh=T.refresh;
 T.refresh=()=>{refresh();sync()};
 scope.addEventListener('change',sync);
 $('opacity').addEventListener('input',sync);
 window.addEventListener('atlascontext',sync);
 sync();
})();
