'use strict';
window.Municipal=(()=>{
 const picker=$('unitChoice'),land=$('landChoice'),district=$('districtChoice'),town=$('region'),status=$('unitStatus');
 const T=Transfer;
 let atlas,currentLand='',currentDistrict='',units=[],busy=false;
 const specs=new Map(Object.entries(T.specs).map(([k,s])=>[k,{...s}]));
 const wording=s=>s.replaceAll('im Kreis','in der Gemeinde').replaceAll('des Kreises','der Gemeinde').replaceAll('Kreisfläche','Gemeindefläche').replaceAll(' · Kreis',' · Gemeinde').replaceAll('Kreisgrenzen','Gemeindegrenzen');
 async function unpack(file){
  const response=await fetch('gemeinden-'+file+'.bin?v=20261215-gem1');
  if(!response.ok)throw Error('Gemeindedaten fehlen.');
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
 }
 async function load(){
  if(atlas)return atlas;
  const [shapes,values,baking]=await Promise.all([
    Promise.all(Array.from({length:8},(_,i)=>unpack(i))),
    Promise.all(Array.from({length:3},(_,i)=>unpack('werte'+i))),
    unpack('backgetreide')
  ]);
  const data=MunicipalData.build(window.ATLAS_DE,shapes.flat(),values.flat());
  for(const c of data.counties){
   c.baking=baking[c.ags];
   if(c.baking?.length!==4||c.baking.some(row=>row.length!==5))throw Error('Unvollständige Getreidedaten.');
  }
  atlas=data;
  return atlas;
 }
 const sort=(a,b)=>a.name.localeCompare(b.name,'de')||a.id.localeCompare(b.id);
 function options(control,first,label,items,text){
  const frag=document.createDocumentFragment();
  frag.append(new Option(label,first));
  for(const entry of items)frag.append(new Option(text(entry),entry.id));
  control.replaceChildren(frag);
 }
 function align(id){
  const selected=D.byId.get(id);
  const direct=D.districts.get(id);
  const stateCode=direct?.state_id||selected?.state_id;
  const st=stateCode?'state:'+stateCode:id.startsWith('state:')?id:'DE';
  const county=direct||selected?.parent;
  const target=county?.id||st;
  if(currentLand!==st){
   const choices=[...D.districts.values()].filter(c=>st==='DE'||c.state_id===st.slice(6)).sort(sort);
   options(district,st,'Alle Kreise',choices,c=>c.name+' · '+c.kind);
  }
  if(currentDistrict!==target){
   units=D.counties.filter(c=>county?c.parent===county:st==='DE'||c.state_id===st.slice(6)).sort(sort);
   options(town,target,'Alle Gemeinden',units,c=>c.name+(county?'':' · '+c.parent.name)+' · '+c.ags);
  }
  currentLand=land.value=st;currentDistrict=district.value=target;
  town.value=id;
  $('specialBasis').hidden=true;
  $('basisShort').textContent=state.definition==='lbm_intensive'?'LBM · intensiv':'LBM 2021';
 }
 function name(){return D.districts.get(currentDistrict)?.name||D.states.find(s=>s.id===currentLand)?.name||D.rootName}
 function labels(on){
  $('districtPicker').hidden=$('townBorder').hidden=!on;
  $('regionLabel').textContent=on?'Gemeinde oder Stadt':'Land- oder Stadtkreis';
  $('regionNames').textContent=on?'Gemeindenamen':'Kreisnamen';
  $('map').setAttribute('aria-label',on?'Gemeinden und Städte in Deutschland':'Wasser- und Naturschutzgebiete in Deutschland');
  $('csvRegions').textContent=on?'Gemeinden · CSV ↓':'Kreise · CSV ↓';
  $('csvScope').setAttribute('aria-label',on?'Gemeinden für CSV':'Kreise für CSV');
  $('csvScope').querySelector('[value="all"]').textContent=on?'Alle Gemeinden im Suchgebiet':'Alle Kreise im Suchgebiet';
  const help=$('csvRegions').closest('details').querySelectorAll('small');
  for(const node of help)if(node.textContent.startsWith('Eine Zeile je'))node.textContent=on?'Eine Zeile je Gemeinde oder Partnerstandort · unabhängig vom Zoom':'Eine Zeile je Kreis oder Partnerstandort · unabhängig vom Zoom';
  document.querySelector('[aria-controls="comparisonTable"]').textContent=on?'Gemeindevergleich':'Kreisvergleich';
  for(const [key,base] of specs){
   const spec=T.specs[key];
   Object.assign(spec,base);
   if(on){
    if(MunicipalData.countyValue(key)){
     spec.title=base.title+' · Kreiswert';
     spec.hint='Wert des zugehörigen Land- oder Stadtkreises. '+(base.hint||'');
    }else{
     spec.title=wording(base.title);
     if(base.brief)spec.brief=wording(base.brief);
     if(base.unit)spec.unit=wording(base.unit);
     if(base.hint)spec.hint=wording(base.hint);
    }
   }else if(!base.hint)delete spec.hint;
   const el=$('filter-'+key);
   if(el?.querySelector('.metric-title')){
    el.querySelector('.metric-title').textContent=spec.title;
    el.querySelector('[data-paint]').setAttribute('aria-label',(on?'Gemeindefarbe für ':'Kreisfarbe für ')+spec.title);
    el.querySelector('[data-limit]').setAttribute('aria-label','Filter für '+spec.title);
   }
  }
  for(const opt of $('transferMetric').options)if(opt.value!=='none'&&T.specs[opt.value])opt.textContent=T.specs[opt.value].title;
  for(const h of document.querySelectorAll('#topicCards .subtopic>summary>span')){
   if(!h.dataset.original)h.dataset.original=h.textContent;
   if(h.dataset.original==='Erträge im Kreis')h.textContent=on?'Erträge · Kreiswerte':h.dataset.original;
   if(h.dataset.original==='Kulturen & Betriebe im Kreis')h.textContent=on?'Kulturen & Betriebe · Kreiswerte':h.dataset.original;
  }
  document.body.classList.toggle('municipal-mode',on);
 }
 async function switchLevel(on){
  if(busy||!!D.municipal===on)return;
  busy=picker.disabled=true;status.hidden=false;
  status.textContent=on?'Gemeindedaten werden geladen …':'Kreise werden geladen …';
  const old=D,oldId=state.region,oldView=state.view.slice(),oldDef=state.definition;
  try{
   const next=on?await load():window.ATLAS_DE;
   const def=next.definitions[oldDef]&&!next.definitions[oldDef].custom?oldDef:next.defaultDefinition;
   await ensureRasters(next,def);
   let id=oldId;
   if(old.root==='BW')id=oldId==='BW'?'state:08':T.cid(oldId);
   if(!on)id=old.byId.get(oldId)?.parent.id||id;
   currentLand=currentDistrict='';
   D=next;state.region=id;state.definition=def;
   $('scope').value='DE';
   if(old.root==='BW'||(!on&&old.byId.has(oldId)))state.view=padded(regionObject(id).bounds,.12);
   else state.view=oldView;
   $('definition').replaceChildren(...Object.values(D.definitions).map(d=>new Option(d.title,d.id)));
   $('definition').value=def;
   $('removeCustom').hidden=!D.definitions.custom;
   $('stateLayer').hidden=false;
   $('townLines').checked=on;
   labels(on);
   if(!on&&id.startsWith('county:'))GeoScope.align('state:'+id.slice(7,9));
   GeoScope.align(id);
   RegionSearch.changeLevel();
   NocsPanel.changeLevel();
   render();
   status.textContent='Gemeindewerte · Bundesdaten. Ertrag und Einkommen als Kreiswerte.';
   status.hidden=!on;
   window.dispatchEvent(new Event('atlascontext'));
  }catch(e){
   console.error(e);
   if(D!==old){D=old;state.region=oldId;state.definition=oldDef;state.view=oldView;labels(!!D.municipal);GeoScope.align(oldId);render()}
   status.hidden=false;status.textContent='Wechsel fehlgeschlagen. '+e.message;
  }finally{busy=false;picker.value=D.municipal?'town':'county';picker.disabled=false}
 }
 picker.onchange=()=>switchLevel(picker.value==='town');
 district.onchange=()=>chooseRegion(district.value,true,false);
 $('townLines').onchange=render;
 let direct=location.hash==='#gemeinden';
 function ready(){
  picker.disabled=busy||!window.ATLAS_DE||document.body.classList.contains('initial-loading');
  if(direct&&!picker.disabled){direct=false;switchLevel(true)}
 }
 window.addEventListener('atlascontext',ready);ready();
 return {switchLevel,align,name,list:()=>units};
})();
