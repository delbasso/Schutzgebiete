'use strict';
(()=>{
 const T=Transfer,C=RegionSearchCore,search=RegionSearch;
 // Fixed national reference, LBM 2021 incl. N214. Quartiles of valid values
 // using linear interpolation, rounded to the precision of the controls.
 const quartiles={
  arableShare:[15,27.6,42.7],wsgShare:[2.2,5.9,16],wheatArable:[7.5,16.2,23.9],
  rootsArable:[4.7,10.9,17.4],yield5:[67.8,74.1,79.3],eitherRisk:[2,32.4,62.8],
  risk:[1.4,25.5,54.2],clay:[0,0,2.4],disposable:[3065,4665,7142],
  eitherShare:[2.5,6.1,16.7],nitrate:[0,16.4,53.1]
 };
 const definitions=[
  ['arableShare','Ackerland im Kreis','min','Ackerfläche geteilt durch Kreisfläche.'],
  ['wsgShare','Acker im WSG','min','Anteil des gesamten Ackerlands im Kreis, der in Wasserschutzgebieten liegt.'],
  ['wheatArable','Winterweizen im WSG','min','Winterweizen an den kartierten Ackerkulturen im WSG (DLR 2025).'],
  ['rootsArable','Hackfrüchte + Raps im WSG','max','Kartoffeln, Zuckerrüben und Raps zusammen an den kartierten Ackerkulturen im WSG (DLR 2025).'],
  ['yield5','Winterweizenertrag · 5 Jahre','max','Winterweizen im Kreis, Mittel 2021–2025. Nur vollständige Reihen. Niedrige Erträge belegen keine extensive Bewirtschaftung.','dt/ha'],
  ['eitherRisk','Erosion oder Ton','max','Anteil am auswertbaren Acker im WSG. Hohes Erosionsrisiko ab 15 t/ha im Jahr oder tonreicher Oberboden als Näherung für schwere Böden. Überschneidungen zählen einmal.'],
  ['disposable','Gesamteinkommen','min','Jahresbevölkerung × verfügbares Einkommen je Kopf im Kreis (2024).','Mio. €'],
  ['eitherShare','Acker in NSG oder WSG','min','Anteil des Ackerlands im Kreis in Natur- oder Wasserschutzgebieten. Überschneidungen zählen einmal.'],
  ['nitrate','Nitrat im Grundwasser','max','Anteil der kartierten Grundwasserfläche im Kreis, die wegen Nitrat in schlechtem Zustand ist. Keine Konzentration am Brunnen.']
 ];
 const soils={eitherRisk:'Erosion oder Ton',risk:'Hohe Erosion',clay:'Schwere Böden'};
 const card=document.createElement('details');card.className='map-topic';card.id='nocsPanel';
 card.innerHTML=`<summary><span>NOcsPS-Eignung</span><small></small></summary>
  <div class="card-content">
   <div class="no-result"><strong id="noCount" role="status"></strong><button type="button" class="text-btn" id="noTable">Kreise ansehen ↗</button></div>
   <div id="noScope"></div>
   <div class="no-options"><select id="noPreset" aria-label="Vorgaben für die Grenzwerte">
    <option value="1">Mitte · Median</option><option value="0">Weit · Quartile</option><option value="2">Eng · Quartile</option><option value="custom" disabled>Individuell</option>
   </select><button type="button" id="noAll">Alle 9</button><button type="button" id="noClear">Abwählen</button></div>
   <div id="noRules"></div><div id="noExtras" hidden></div>
   <small id="noHint">WSG = Wasserschutzgebiet · NSG = Naturschutzgebiet</small>
   <details class="no-info"><summary>Grenzen und Bezugsflächen</summary>
   <p>Alle Häkchen gelten gleichzeitig. ≥ setzt ein Minimum, ≤ ein Maximum. „Ohne Haken“ gibt an, wie viele Kreise dazukämen, wenn du nur dieses Kriterium abwählst.</p>
   <p>Vorschläge aus den bundesweiten Kreiswerten, gerundet. „Weit“ lässt je Kriterium ungefähr drei Viertel zu, „Mitte“ die Hälfte und „Eng“ ein Viertel. Jeder Wert ist änderbar.</p>
   <p>Die Auswahl ist eine Vorstudie auf Kreisebene. Die Merkmale können unterschiedliche Flächen betreffen.</p>
   <dl></dl></details></div>`;
 $('topicCards').prepend(card);
 const keyBox=document.createElement('div');keyBox.className='no-map-key';keyBox.hidden=true;
 document.querySelector('.map-wrap').append(keyBox);
 const preset=$('noPreset'),list=$('noRules');
 let source=[],level=1;
 const decimal=v=>String(v).replace('.',',');
 const suggest=(key,side)=>decimal(quartiles[key][side==='min'?level:2-level]);
 function chip(el,txt){if(el.textContent!==txt)el.textContent=txt}
 const fields=definitions.map(([key,name,side,description,unit='%'])=>{
  const row=document.createElement('div');row.className='no-rule';
  const label=key==='eitherRisk'?'<select aria-label="Bodenrisiko im WSG" class="no-soil">'+Object.entries(soils).map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select>':'<label for="no-'+key+'">'+name+'</label>';
  row.innerHTML=`<input type="checkbox" id="no-${key}" aria-label="${name}"><div class="no-name">${label}<small hidden></small></div>
   <select class="no-dir" aria-label="Grenzrichtung für ${name}"><option value="min">≥</option><option value="max">≤</option></select>
   <input type="text" inputmode="decimal" autocomplete="off" maxlength="24" aria-label="Grenzwert für ${name} in ${unit}"><span>${unit}</span>`;
  row.title=description;
  if(key==='eitherRisk')row.querySelector('.no-soil').insertAdjacentHTML('beforebegin','<span class="no-site-label">Risiko im WSG</span>');
  list.append(row);
  card.querySelector('dl').insertAdjacentHTML('beforeend','<dt>'+name+'</dt><dd>'+description+'</dd>');
  const check=row.querySelector('input'),dir=row.querySelector('.no-dir'),val=row.querySelector('input[type=text]'),soil=row.querySelector('.no-soil'),note=row.querySelector('small');
  const f={row,check,dir,val,note,soil,key,side,name};
  dir.value=side;val.value=suggest(key,side);
  function edit(){
   preset.value='custom';
   if(check.checked)search.setRules([rule(f)]);
  }
  note.onclick=()=>{if(val.disabled)TopicCards.reveal(f.key)};
  dir.onchange=edit;
  val.oninput=edit;
  check.onchange=()=>search.setRules([rule(f)]);
  if(soil)soil.onchange=()=>{
   const old=f.key;f.key=soil.value;
   val.value=suggest(f.key,dir.value);check.setAttribute('aria-label',soils[f.key]);
   if(check.checked)search.setRules([{key:old,remove:true},rule(f)]);
   else sync(source,lastReport);
  };
  return f;
 });
 function rule(f){
  return f.check.checked?{key:f.key,[f.dir.value]:f.val.value}:{key:f.key,remove:true};
 }
 function apply(all,remember=true){
  const changes=[];
  for(const f of fields){
   if(all)f.check.checked=true;
   if(f.check.checked)changes.push(rule(f));
  }
  if(changes.length)search.setRules(changes,remember);
 }
 preset.onchange=()=>{
  level=Number(preset.value);
  for(const f of fields){f.dir.value=f.side;f.val.value=suggest(f.key,f.side)}
  apply(false);
 };
 $('noAll').onclick=()=>apply(true);
 $('noClear').onclick=()=>search.setRules(fields.map(f=>({key:f.key,remove:true})));
 $('noTable').onclick=()=>search.showMatches();
 $('noExtras').onclick=e=>{if(e.target.dataset.extra)TopicCards.reveal(e.target.dataset.extra)};
 // A county becomes a match after removing one rule only if that rule
 // was the sole reason for rejection or missing data.
 function gain(report){
  const result=new Map();
  if(report.valid)for(const {c,status} of report.all){
   if(status==='match')continue;
   let miss=null;
   for(const r of report.rules){
    if(C.status([r],k=>T.value(c,k))==='match')continue;
    if(miss){miss=null;break}
    miss=r.key;
   }
   if(miss)result.set(miss,(result.get(miss)||0)+1);
  }
  return result;
 }
 let lastReport;
 function sync(rows,report){
  source=rows;lastReport=report;
  const byKey=new Map(rows.map((r,i)=>[r.key,{r,error:report.errors[i]}]));
  const total=report.all.length,n=report.matching.length,unknown=report.unknown.length;
  const gains=gain(report),active=rows.length&&report.valid;
  const missing=unknown?' · '+unknown+' offen':'';
  const status=!rows.length?total+' Kreise':!report.valid?'Grenzen prüfen':n+' von '+total+' Kreisen';
  chip($('noCount'),status);$('noTable').disabled=!report.valid;
  chip($('noScope'),GeoScope.name()+' · '+(rows.length?rows.length+' Filter'+missing:'Kriterien einzeln auswählen'));
  const badge=card.querySelector('summary small');
  chip(badge,rows.length?(report.valid?n+' Treffer':'Grenzen prüfen'):'');
  card.classList.toggle('has-choice',!!rows.length);
  for(const f of fields){
   if(f.soil&&!byKey.has(f.key)){
    const k=Object.keys(soils).find(x=>byKey.has(x));
    if(k){f.key=k;f.soil.value=k;f.check.setAttribute('aria-label',soils[k])}
   }
   const item=byKey.get(f.key);f.check.checked=!!item;
   f.dir.disabled=f.val.disabled=!!item&&item.r.min!==''&&item.r.max!=='';
   f.row.title=f.val.disabled?'Zweiseitigen Bereich im zugehörigen Thema bearbeiten.':definitions.find(d=>d[0]===(f.soil?'eitherRisk':f.key))[3];
   f.row.classList.toggle('is-chosen',!!item);
   f.val.setAttribute('aria-invalid',String(!!item?.error));
   let hint='';
   if(item){
    const r=item.r;
    const two=r.min!==''&&r.max!=='';
    if(r.min!==''||r.max!==''){
     f.dir.value=r.min!==''?'min':'max';
     if(document.activeElement!==f.val)f.val.value=r[f.dir.value];
    }else if(document.activeElement!==f.val)f.val.value='';
    if(f.dir.value!==f.side||C.number(f.val.value)!==C.number(suggest(f.key,f.side))||two)preset.value='custom';
    if(item.error)hint=item.error;
    else if(two)hint='bis '+decimal(r.max)+' · Im Thema ändern ↗';
    else if(gains.get(f.key))hint='Ohne Haken +'+gains.get(f.key);
   }
   f.note.hidden=!hint;chip(f.note,hint);
  }
  const others=rows.filter(r=>!fields.some(f=>f.key===r.key));
  $('noExtras').hidden=!others.length;
  $('noExtras').innerHTML=others.length?'Weitere Filter: '+others.map(r=>'<button class="text-btn" type="button" data-extra="'+esc(r.key)+'">'+esc(T.specs[r.key].title)+' ↗</button>').join(''):'';
  $('noClear').disabled=!fields.some(f=>f.check.checked);
  $('noAll').disabled=fields.every(f=>f.check.checked);
  $('noHint').textContent=active&&!n?'Kein Treffer. Grenze lockern, Kriterium abwählen oder „Weit“ wählen.':'WSG = Wasserschutzgebiet · NSG = Naturschutzgebiet';
  keyBox.hidden=!active;
  keyBox.innerHTML=active?'<i></i>'+n+' Treffer'+(unknown?'<i class="unknown"></i>'+unknown+' offen':''):'';
 }
 window.NocsPanel={sync,reset:()=>{
  level=1;preset.value='1';
  for(const f of fields){
   if(f.soil){f.key=f.soil.value='eitherRisk';f.check.setAttribute('aria-label',f.name)}
   f.dir.value=f.side;f.val.value=suggest(f.key,f.side);
  }
 }};
 // An explicitly opened demonstration must not overwrite previously saved filters.
 if(location.hash==='#nocsps-weit'){
  card.open=true;level=0;preset.value='0';
  for(const f of fields)f.val.value=suggest(f.key,f.side);
  apply(true,false);
 }else{
  if(location.hash==='#nocsps')card.open=true;
  search.update();
 }
})();
