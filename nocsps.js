'use strict';
(()=>{
 const T=Transfer,C=RegionSearchCore,search=RegionSearch;
 const reference=new Map();
 const definitions=[
  ['arableShare','Ackerland im Kreis','min','Ackerfläche geteilt durch Kreisfläche.'],
  ['wsgShare','Acker im WSG','min','Anteil des gesamten Ackerlands im Kreis, der in Wasserschutzgebieten liegt.'],
  ['wheatArable','Winterweizen im WSG','min','Winterweizen an den kartierten Ackerkulturen im WSG (DLR 2025).'],
  ['rootsArable','Hackfrüchte + Raps im WSG','max','Kartoffeln, Zuckerrüben und Raps zusammen an den kartierten Ackerkulturen im WSG (DLR 2025).'],
  ['yield5','Winterweizenertrag · 5 Jahre','max','Winterweizen im Kreis, Mittel 2021–2025. Nur vollständige Reihen. Niedrige Erträge belegen keine extensive Bewirtschaftung.','dt/ha'],
  ['eitherRisk','Erosion oder Ton','max','Anteil am auswertbaren Acker im WSG. Hohes Erosionsrisiko ab 15 t/ha im Jahr oder tonreicher Oberboden als Näherung für schwere Böden. Überschneidungen zählen einmal.'],
  ['disposable','Gesamteinkommen','min','Jahresbevölkerung × verfügbares Einkommen je Kopf im Kreis (2024).','Mio. €'],
  ['eitherShare','Acker in NSG oder WSG','min','Anteil des Ackerlands im Kreis in Natur- oder Wasserschutzgebieten. Überschneidungen zählen einmal.'],
  ['nitrate','Nitrat im Grundwasser','max','Anteil der kartierten Grundwasserfläche im Kreis, die wegen Nitrat in schlechtem Zustand ist. Keine Konzentration am Brunnen.'],
  ['fusDensityWheat','Fusarien stark / sehr stark','max','Anteil mit starker oder sehr starker Gefährdung an der bewerteten Winterweizenfläche im WSG (DLR 2025). 0 % lässt nur gering und mittel zu. JKI-Atlas 1999, Klima und damalige Anbaudichte. Keine aktuelle Befallsprognose.'],
  ['farmAPct','PSM-Messstellen','gt','Anteil der auswertbaren Messstellen im Kreis mit mindestens einer Überschreitung von 0,1 µg/l durch einen Wirkstoff oder einen relevanten (rM) bzw. potenziell relevanten Metaboliten (xM). FARM 1973–2021. Genau 25 % zählen bei > 25 % nicht mit. Kleine Messnetze beachten.']
 ];
 const soils={eitherRisk:'Erosion oder Ton',risk:'Hohe Erosion',clay:'Schwere Böden'};
 const presetNames=['Je Filter ca. 75 %','Je Filter ca. 50 % · Median','Je Filter ca. 25 %'];
 const extras={fusDensityWheat:0,farmAPct:25};
 const demo=['#nocsps-weit','#nocsps-median','#nocsps-hoch'].indexOf(location.hash);
 function initReference(){
  const atlas=window.ATLAS_DE;
  if(reference.size||!atlas)return false;
  const def=atlas.definitions.lbm;
  for(const key of new Set([...definitions.map(d=>d[0]),...Object.keys(soils)])){
   if(key in extras)continue;
   const values=atlas.counties.map(c=>T.value(c,key,atlas.root,def));
   reference.set(key,C.quartilePair(values,key==='disposable'?0:1));
  }
  const table=card.querySelector('#noQuartiles tbody');
  for(const [key,name,side,,unit='%'] of [...definitions,['risk','Nur Erosion im WSG','max'],['clay','Nur schwere Böden im WSG','max']]){
   if(key in extras)continue;
   const ref=reference.get(key);
   if(!ref)continue;
   const order=side==='min'?[ref.q25,ref.median,ref.q75]:[ref.q75,ref.median,ref.q25];
   table.insertAdjacentHTML('beforeend','<tr><th scope="row">'+(key==='eitherRisk'?'Erosion oder Ton im WSG':name)+' ('+unit+')</th>'+order.map(x=>'<td>'+(side==='min'?'≥ ':'≤ ')+decimal(x)+'</td>').join('')+'</tr>');
  }
  return true;
 }
 const card=document.createElement('details');card.className='map-topic';card.id='nocsPanel';card.open=true;
 card.innerHTML=`<summary><span>NOcsPS-Eignung</span><small></small></summary>
  <div class="card-content">
   <div class="no-result"><strong id="noCount" role="status"></strong></div>
   <div id="noScope"></div>
   <div class="no-options"><select id="noPreset" aria-label="Grenzwerte für die Suche">
    ${presetNames.map((name,i)=>'<option value="'+i+'"'+(i===0?' selected':'')+'>'+name+'</option>').join('')}<option value="custom">Eigene Grenzwerte</option>
   </select><div class="no-actions"><button type="button" id="noAll">Alle ${definitions.length}</button><button type="button" id="noClear">Abwählen</button></div></div>
   <div id="noBasis"></div><div id="noRules"></div><div id="noExtras" hidden></div>
   <div id="noManual"><span>≤ 0 erlaubt nur den Wert 0.</span><button type="button" class="text-btn" id="noZero">Alle Werte auf 0</button></div>
   <small id="noHint">WSG = Wasserschutzgebiet · NSG = Naturschutzgebiet</small>
   <details class="no-info"><summary>Grenzen und Bezugsflächen</summary>
   <ul class="no-summary">
    <li>Treffer nur bei Erfüllung aller angehakten Kriterien</li>
    <li>≥ mindestens · ≤ höchstens · &gt; mehr als</li>
    <li>Je Filter zählt der Anteil der Kreise, die diese einzelne Grenze erfüllen. Bei mehreren Filtern bleiben nur die gemeinsamen Treffer.</li>
    <li>Q25, Median und Q75 teilen die sortierten Kreiswerte bei 25 %, 50 % und 75 %.</li>
    <li>Bundesweit, je Kriterium nur Kreise mit Wert. Die Länderauswahl ändert die Grenzen nicht.</li>
    <li>Beispiel Ackeranteil ≥ Mindestwert. Bei 75 % entfällt das untere Viertel, beim Median die untere Hälfte. Bei 25 % bleibt nur das obere Viertel.</li>
    <li>Gleichstände und Rundungen können die Anteile verschieben. Alle aktiven Filter zusammen können auch 0 Treffer ergeben.</li>
    <li>Pfeiltasten ↑ und ↓ · 0,5 Prozentpunkte, 0,5 dt/ha oder 100 Mio. € je Schritt</li>
    <li>Fusarien und PSM haben eigene, veränderbare Vorgaben außerhalb der Quartile.</li>
    <li>Vorstudie auf Kreisebene · keine Bewertung einzelner Schläge</li>
   </ul>
   <table id="noQuartiles"><caption>Grenzen für die jeweilige Auswahl · Deutschland</caption>
    <thead><tr><th scope="col">Kriterium</th><th scope="col">75 %</th><th scope="col">50 %</th><th scope="col">25 %</th></tr></thead><tbody></tbody></table>
   <dl></dl></details></div>`;
 $('county').closest('.map-topic').after(card);
 const keyBox=document.createElement('details');keyBox.className='no-map-key';keyBox.hidden=true;
 keyBox.innerHTML='<summary></summary><div class="key-body"></div>';
 keyBox.addEventListener('keydown',e=>{if(e.key==='Escape'){keyBox.open=false;keyBox.firstElementChild.focus()}});
 document.querySelector('.map-wrap').append(keyBox);
 const preset=$('noPreset'),list=$('noRules');
 let source=[],level=0;
 const decimal=v=>String(v).replace('.',',');
 const quartile=side=>level===1?'median':(side==='min')===(level===0)?'q25':'q75';
 function suggest(key,side){
  if(level===null)return '0';
  if(key in extras)return decimal(extras[key]);
  const ref=reference.get(key);
  return ref?decimal(ref[quartile(side)]):'';
 }
 function chip(el,txt){if(el.textContent!==txt)el.textContent=txt}
 const fields=definitions.map(([key,name,side,description,unit='%'])=>{
  if(key==='fusDensityWheat')list.insertAdjacentHTML('beforeend','<div class="no-extra-title">Zusatzkriterien · ohne Quartile</div>');
  const row=document.createElement('div');row.className='no-rule';
  const label=key==='eitherRisk'?'<select aria-label="Bodenrisiko im WSG" class="no-soil">'+Object.entries(soils).map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select>':'<label for="no-'+key+'">'+name+'</label>';
  row.innerHTML=`<input type="checkbox" id="no-${key}" aria-label="${name}"><div class="no-name">${label}${key==='fusDensityWheat'?'<span>WSG · 0 % = gering oder mittel</span>':key==='farmAPct'?'<span>Wirkstoffe + rM/xM &gt; 0,1 µg/l</span>':''}<small hidden></small></div>
   <select class="no-dir" aria-label="Grenzrichtung für ${name}">${side==='gt'?'<option value="gt">&gt;</option>':''}<option value="min">≥</option><option value="max">≤</option></select>
   <div class="no-stepper">
    <input type="text" role="spinbutton" aria-valuemin="0" inputmode="decimal" autocomplete="off" maxlength="24">
    <div class="no-arrows"><button type="button" tabindex="-1" data-step="1">▲</button><button type="button" tabindex="-1" data-step="-1">▼</button></div>
   </div><span>${unit}</span>`;
  row.title=description;
  if(key==='eitherRisk')row.querySelector('.no-soil').insertAdjacentHTML('beforebegin','<span class="no-site-label">Risiko im WSG</span>');
  list.append(row);
  card.querySelector('dl').insertAdjacentHTML('beforeend','<dt>'+name+'</dt><dd>'+description+'</dd>');
  const check=row.querySelector('input'),dir=row.querySelector('.no-dir'),val=row.querySelector('input[type=text]'),soil=row.querySelector('.no-soil'),note=row.querySelector('small');
  const f={row,check,dir,val,note,soil,key,side,name};
  dir.value=side;val.value=suggest(key,side);
  const step=key==='disposable'?100:0.5, max=unit==='%'?100:Infinity;
  const stepLabel=decimal(step)+' '+(unit==='%'?'Prozentpunkte':unit);
  const control=row.querySelector('.no-stepper'),buttons=control.querySelectorAll('button');
  if(Number.isFinite(max))val.setAttribute('aria-valuemax',String(max));
  f.updateStepper=()=>{
   const title=soil?soils[f.key]:name,number=C.number(val.value);
   val.setAttribute('aria-label','Grenzwert für '+title+' in '+unit);
   if(Number.isFinite(number))val.setAttribute('aria-valuenow',String(number));
   else val.removeAttribute('aria-valuenow');
   val.setAttribute('aria-valuetext',val.value?val.value+' '+unit:'Offen');
   for(const b of buttons){
    const up=b.dataset.step==='1';
    b.disabled=val.disabled;
    b.setAttribute('aria-label',title+' um '+stepLabel+(up?' erhöhen':' senken'));
    b.title=(up?'+':'−')+stepLabel;
    b.setAttribute('aria-disabled',String(val.disabled||(up?number>=max:number===0)));
   }
  };
  function adjust(direction){
   if(val.disabled)return;
   const current=C.number(val.value);
   if(Number.isNaN(current)){val.focus();val.select();return}
   // Increment relative to the entered value (2,2 -> 2,7), not a fixed grid.
   const next=Math.max(0,Math.min(max,Number(((current??0)+direction*step).toFixed(10))));
   if(next===current)return;
   val.value=decimal(next);
   val.dispatchEvent(new Event('input',{bubbles:true}));
  }
  for(const b of buttons)b.onclick=()=>adjust(Number(b.dataset.step));
  control.onkeydown=e=>{
   if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
   e.preventDefault();adjust(e.key==='ArrowUp'?1:-1);
  };
  f.updateStepper();
  function edit(){
   f.updateStepper();
   preset.value='custom';$('noBasis').textContent='';
   if(check.checked)search.setRules([rule(f)]);
  }
  note.onclick=()=>{if(val.disabled)TopicCards.reveal(f.key)};
  dir.onchange=edit;
  val.oninput=edit;
  check.onchange=()=>search.setRules([rule(f)]);
  if(soil)soil.onchange=()=>{
   const old=f.key;f.key=soil.value;
   if(preset.value!=='custom')val.value=suggest(f.key,f.side);
   check.setAttribute('aria-label',soils[f.key]);
   f.updateStepper();
   if(check.checked)search.setRules([{key:old,remove:true},rule(f)]);
   else sync(source,lastReport);
  };
  return f;
 });
 function rule(f){
  if(!f.check.checked)return {key:f.key,remove:true};
  if(f.dir.value==='gt')return {key:f.key,min:f.val.value,strictMin:true};
  return {key:f.key,[f.dir.value]:f.val.value};
 }
 function apply(all,remember=true){
  const changes=[];
  for(const f of fields){
   if(all)f.check.checked=true;
   if(f.check.checked)changes.push(rule(f));
  }
  if(changes.length)search.setRules(changes,remember);
  else search.update();
 }
 function choosePreset(){
  level=preset.value==='custom'?null:Number(preset.value);
  for(const f of fields){
   if(level!==null)f.dir.value=f.side;
   f.val.value=suggest(f.key,f.side);
   f.updateStepper();
  }
  apply(false);
 }
 preset.onchange=choosePreset;
 $('noZero').onclick=()=>{preset.value='custom';choosePreset()};
 $('noAll').onclick=()=>apply(true);
 $('noClear').onclick=()=>search.setRules(fields.map(f=>({key:f.key,remove:true})));
 $('noExtras').onclick=e=>{if(e.target.dataset.extra)TopicCards.reveal(e.target.dataset.extra)};
 let lastReport;
 function sync(rows,report){
  source=rows;lastReport=report;
  if(initReference()){
   level=Math.max(0,demo);preset.value=String(level);
   for(const f of fields)f.val.value=suggest(f.key,f.side);
   if(demo!==-1){apply(true,false);return}
  }
  preset.disabled=!reference.size;
  const byKey=new Map(rows.map((r,i)=>[r.key,{r,error:report.errors[i]}]));
  const total=report.all.length,n=report.matching.length,unknown=report.unknown.length;
  const active=rows.length&&report.valid;
  const missing=unknown?' · '+unknown+' offen':'';
  const status=!rows.length?total+' Kreise':!report.valid?'Grenzen prüfen':n+' von '+total+' Kreisen';
  chip($('noCount'),status);
  chip($('noScope'),rows.length?GeoScope.name()+' · '+rows.length+' Filter'+missing:'');
  const badge=card.querySelector('summary small');
  chip(badge,rows.length?(report.valid?n+' Treffer':'Grenzen prüfen'):'');
  card.classList.toggle('has-choice',!!rows.length);
  for(const f of fields){
   if(f.soil&&!byKey.has(f.key)){
    const k=Object.keys(soils).find(x=>byKey.has(x));
    if(k){f.key=k;f.soil.value=k;f.check.setAttribute('aria-label',soils[k])}
   }
   const item=byKey.get(f.key);f.check.checked=!!item;
   f.dir.disabled=f.val.disabled=!reference.size||!!item&&item.r.min!==''&&item.r.max!=='';
   f.row.title=!reference.size?'Kreiswerte werden geladen.':f.val.disabled?'Zweiseitigen Bereich im zugehörigen Thema bearbeiten.':definitions.find(d=>d[0]===(f.soil?'eitherRisk':f.key))[3];
   f.row.classList.toggle('is-chosen',!!item);
   f.val.setAttribute('aria-invalid',String(!!item?.error));
   let hint='';
   if(item){
    const r=item.r;
    const two=r.min!==''&&r.max!=='';
    if(r.min!==''||r.max!==''){
     f.dir.value=r.min!==''?(r.strictMin?'gt':'min'):'max';
     if(document.activeElement!==f.val)f.val.value=r[f.dir.value==='gt'?'min':f.dir.value];
    }else if(document.activeElement!==f.val)f.val.value='';
    if(f.dir.value!==f.side||C.number(f.val.value)!==C.number(suggest(f.key,f.side))||two)preset.value='custom';
    if(item.error)hint=item.error;
    else if(two)hint='bis '+decimal(r.max)+' · Im Thema ändern ↗';
   }
   const ref=reference.get(f.key);
   if(ref)f.row.title+=' Deutschland (n = '+ref.n+') · Q25 = '+decimal(ref.q25)+' · Median = '+decimal(ref.median)+' · Q75 = '+decimal(ref.q75);
   if(f.key in extras&&!hint){
    const counted=report.all.reduce((n,x)=>n+Number(Number.isFinite(T.value(x.c,f.key))),0);
    if(!counted)hint='Keine Kreiswerte in dieser Auswahl';
    else if(item&&counted<total)hint=counted+' von '+total+' Kreisen mit Daten';
   }
   f.check.disabled=!reference.size;
   f.updateStepper();
   f.note.hidden=!hint;chip(f.note,hint);
  }
  const others=rows.filter(r=>!fields.some(f=>f.key===r.key));
  $('noExtras').hidden=!others.length;
  $('noExtras').innerHTML=others.length?'Weitere Filter: '+others.map(r=>'<button class="text-btn" type="button" data-extra="'+esc(r.key)+'">'+esc(T.specs[r.key].title)+' ↗</button>').join(''):'';
  $('noClear').disabled=!fields.some(f=>f.check.checked);
  chip($('noBasis'),preset.value==='custom'?'':[
   '≥ obere 75 % der Kreise · ≤ untere 75 %',
   '≥ obere Hälfte der Kreise · ≤ untere Hälfte',
   '≥ obere 25 % der Kreise · ≤ untere 25 %'
  ][level]);
  $('noAll').disabled=!reference.size||fields.every(f=>f.check.checked);
  $('noHint').textContent=active&&unknown===total?'Für alle Kreise fehlen benötigte Werte.':active&&!n?'Kein Treffer. Grenze lockern oder ein Kriterium abwählen.':'WSG = Wasserschutzgebiet · NSG = Naturschutzgebiet';
  keyBox.hidden=!active;
  if(active){
   const key=criteriaKey(report.rules);
   keyBox.firstElementChild.innerHTML='<i></i>'+n+(n===1?' Kreis':' Kreise')+' · '+key.title+(unknown?'<i class="unknown"></i>'+unknown+' mit Datenlücken':'');
   keyBox.lastElementChild.innerHTML='<table aria-label="Aktive Kreiskriterien"><tbody>'+key.entries.map(r=>'<tr><th scope="row">'+esc(r.label)+'</th><td>'+esc(r.value)+'</td></tr>').join('')+'</tbody></table>'+
    key.notes.map(note=>'<small>'+esc(note)+'</small>').join('');
  }else keyBox.open=false;
  if($('labels').checked||$('cities').checked)drawCities();
 }
 window.NocsPanel={sync,reset:()=>{
  level=0;preset.value='0';
  for(const f of fields){
   if(f.soil){f.key=f.soil.value='eitherRisk';f.check.setAttribute('aria-label',f.name)}
   f.dir.value=f.side;f.val.value=suggest(f.key,f.side);f.updateStepper();
  }
 }};
 search.update();
})();
