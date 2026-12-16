'use strict';
(()=>{
 const T=Transfer,C=RegionSearchCore,search=RegionSearch;
 const reference=new Map();
 const bases=Regional.bases;
 const demo=['#nocsps-weit','#nocsps-median','#nocsps-hoch'].indexOf(location.hash);
 const presetNames=['Je Filter ca. 75 %','Je Filter ca. 50 % · Median','Je Filter ca. 25 %'];
 let basis=bases[0],definitions=[],fields=[],extras={},started=false;
 function define(){
  const k=basis.keys;
  const local=basis.id!=='COUNTY';
  const united=basis.id==='EITHER';
  extras={[k.fusDensityWheat]:0,farmAPct:25};
  const rows=[];
  const add=(slot,key,name,side,description,unit='%',group='area')=>rows.push([key,name,side,description,unit,slot,group]);
  if(local)add('hectares',basis.id==='EITHER'?'eitherHa':basis.id==='NSG'?'nsgHa':'wsgHa','Acker im '+basis.short,'min','Absolute Ackerfläche in der ausgewählten Schutzkulisse. Überlappungen zählen einmal.','ha');
  add('land',k.land,local?(united?'Ackeranteil an der Schutzfläche':'Ackeranteil an der '+basis.short+'-Fläche'):'Ackeranteil im Kreis','min','Ackerfläche geteilt durch die gesamte gewählte Bezugsfläche im Kreis. Grundlage gemäß Auswahl unter Landwirtschaft.');
  add('bread',k.breadArable,'Weizen + Winterroggen','min','Winterweizen, Sommerweizen und Winterroggen zusammen am kartierten Acker. Die Mischklasse für Dinkel und Triticale bleibt außen vor.');
  add('wheat',k.wheatArable,'Winterweizen','min','Anteil von Winterweizen an den kartierten Ackerkulturen in der Bezugsfläche (DLR 2025).');
  add('rye',k.ryeArable,'Winterroggen','min','Anteil von Winterroggen an den kartierten Ackerkulturen der Bezugsfläche (DLR 2025).');
  add('speltMix',k.speltMixArable,'Winterdinkel + Triticale','min','Gemeinsame DLR-Klasse 14. Dinkel allein lässt sich daraus nicht bestimmen. Reine Winterdinkelflächen für zehn bayerische Landkreise unter Landwirtschaft → Kulturen & Betriebe im Kreis.');
  add('fus',k.fusDensityWheat,'Fusarien stark / sehr stark','max','Anteil am bewerteten Winterweizen in der Bezugsfläche. 0 % lässt auf der bewerteten Fläche nur die Klassen gering und mittel zu. Die Abdeckung steht im Regionenvergleich. JKI-Atlas 1999, Klima und damalige Anbaudichte, Winterweizen laut DLR 2025. Keine aktuelle Prognose.');
  const fixed=(key,name,side,desc,unit='%')=>add(key,key,name,side,desc,unit,'county');
  if(local)fixed('arableShare','Ackerland im Kreis','min','Gesamte Ackerfläche des Kreises geteilt durch die Kreisfläche.');
  if(local&&!united)add('share',k.share,'Anteil der Ackerfläche im '+basis.short,'min','Wie viel Prozent der gesamten Ackerfläche im Kreis liegen im '+basis.short+'?','%','county');
  fixed('eitherShare','Anteil der Ackerfläche in NSG oder WSG','min','Wie viel Prozent der gesamten Ackerfläche im Kreis liegen in einem Natur- oder Wasserschutzgebiet? Überlappungen zählen einmal.');
  fixed('perHead','Einkommen pro Kopf','min','Durchschnittliches verfügbares Jahreseinkommen je Einwohner im Kreis (2024).','€/Jahr');
  fixed('density','Bevölkerungsdichte','min',D.municipal?'Einwohner je Quadratkilometer in der Gemeinde (2025).':'Einwohner je Quadratkilometer im Kreis (2023).','EW/km²');
  fixed('nitrate','Nitrat im Grundwasser','max','Anteil der kartierten Grundwasserfläche im Kreis in schlechtem Zustand wegen Nitrat. Keine Konzentration am Brunnen.');
  fixed('farmAPct','PSM-Messstellen','gt','Anteil der auswertbaren Messstellen im Kreis mit mindestens einer Überschreitung von 0,1 µg/l durch einen Wirkstoff oder einen relevanten (rM) bzw. potenziell relevanten Metaboliten (xM). FARM 1973–2021. Genau 25 % zählen bei > 25 % nicht mit. Kleine Messnetze beachten.');
  if(D.municipal){
   for(const r of rows){
    if(MunicipalData.countyValue(r[0])){r[1]+=' · Kreiswert';continue}
    const adapt=t=>t.replaceAll('im Kreis','in der Gemeinde').replaceAll('des Kreises','der Gemeinde').replaceAll('die Kreisfläche','die Gemeindefläche');
    r[1]=adapt(r[1]);r[3]=adapt(r[3]);
   }
  }
  definitions=rows;
 }
 function initReference(){
  const atlas=D.municipal?D:window.ATLAS_DE;
  if(!atlas)return false;
  const def=atlas.definitions.lbm;
  const table=card.querySelector('#noQuartiles tbody');
  table.replaceChildren();
  card.querySelector('#noQuartiles caption').textContent='Deutschland · '+(basis.id==='COUNTY'&&D.municipal?'Gesamte Gemeinde':basis.name)+(D.municipal?' · Gemeinden':' und Kreiswerte');
  for(const [key,name,side,,unit] of definitions){
   if(key in extras)continue;
   if(!reference.has(key)){
    const sourceAtlas=D.municipal&&MunicipalData.countyValue(key)?window.ATLAS_DE:atlas;
    const values=sourceAtlas.counties.map(c=>T.value(c,key,sourceAtlas.root,def));
    reference.set(key,C.quartilePair(values,key==='perHead'?0:1));
   }
   const ref=reference.get(key);
   if(!ref)continue;
   const order=side==='min'?[ref.q25,ref.median,ref.q75]:[ref.q75,ref.median,ref.q25];
   table.insertAdjacentHTML('beforeend','<tr><th scope="row">'+name+' ('+unit+')</th>'+order.map(x=>'<td>'+(side==='min'?'≥ ':'≤ ')+decimal(x)+'</td>').join('')+'</tr>');
  }
  return true;
 }
 const card=document.createElement('details');card.className='map-topic';card.id='nocsPanel';card.open=true;
 card.innerHTML=`<summary><span>NOcsPS-Eignung</span><small></small></summary>
  <div class="card-content">
   <div class="no-result"><strong id="noCount" role="status"></strong></div>
   <div id="noScope"></div>
   <div class="rank-filter">
    <div><label><input id="rankOn" type="checkbox"> Gesamtplatz</label>
     <input id="rankFrom" type="number" min="1" max="176" step="1" value="1" aria-label="Gesamtplatz von">
     <span>bis</span><input id="rankTo" type="number" min="1" max="176" step="1" value="176" aria-label="Gesamtplatz bis">
    </div>
    <div id="rankActions">
     <button type="button" class="text-btn" id="rankTop20" disabled title="Gesamtplatz 1 bis 20 in Deutschland anzeigen. Ersetzt Gebietsauswahl und weitere Filter.">Top 20 bundesweit</button>
     <button type="button" class="text-btn" id="rankFull" hidden>Alle Plätze</button>
     <button type="button" class="text-btn" id="rankTable" hidden>Rangliste ↗</button>
    </div>
    <small id="rankHelp" hidden></small>
    <div id="filter-overallRank" hidden></div>
   </div>
   <div class="no-options"><select id="noPreset" aria-label="Grenzwerte für die Suche">
    ${presetNames.map((name,i)=>'<option value="'+i+'"'+(i===0?' selected':'')+'>'+name+'</option>').join('')}<option value="custom">Eigene Grenzwerte</option>
   </select><div class="no-actions"><button type="button" id="noAll">Alle ${definitions.length}</button><button type="button" id="noClear">Abwählen</button></div></div>
   <div id="noBasis"></div>
   <div class="no-area"><label for="noArea">Bezugsfläche für den Anbau</label>
    <select id="noArea">${bases.map(b=>'<option value="'+b.id+'">'+b.name+'</option>').join('')}</select>
   </div>
   <div id="noRules"></div><div id="noExtras" hidden></div>
   <div id="noManual"><span>≤ 0 erlaubt nur den Wert 0.</span><button type="button" class="text-btn" id="noZero">Alle Werte auf 0</button></div>
   <small id="noHint">WSG = Wasserschutzgebiet · NSG = Naturschutzgebiet</small>
   <details class="no-info"><summary>Grenzen und Bezugsflächen</summary>
   <ul class="no-summary">
    <li>Gesamtplatz · feste Rangfolge von 176 Kreisen. Fünf gleich gewichtete Ränge für Acker im WSG (ha), Weizen und Winterroggen am WSG-Acker, PSM-Messstellenanteil, Einkommen pro Kopf und Bevölkerungsdichte. Fehlende PSM-Anteile zählen als 0. Nur vollständig bewerteter Winterweizen im WSG mit JKI-Klasse 1 oder 2. Die übrigen Filter schränken die Liste weiter ein.</li>
    <li>Bezugsfläche je Kreis. Wasser- oder Naturschutzgebiete umfasst beide Gebietstypen, Überschneidungen nur einmal.</li>
    <li>Beispiel für das WSG · 200 ha Acker in 500 ha Wasserschutzgebiet ergeben 40 % Ackeranteil an der WSG-Fläche. Bei insgesamt 1.000 ha Ackerland im Kreis liegen 20 % der Ackerfläche im WSG.</li>
    <li>Kulturen beziehen sich auf kartierte Ackerkulturen, Fusarien auf bewerteten Winterweizen. Ohne Bezugsfläche kein Wert.</li>
    <li>Die Gebietswahl ändert die Quartile der Anbaukriterien. Eigene Grenzwerte bleiben erhalten.</li>
    <li>Weizen + Winterroggen umfasst Winterweizen, Sommerweizen und Winterroggen. Bei zusätzlicher Einzelwahl gelten beide Mindestanteile.</li>
    <li>Winterdinkel und Triticale sind in der DLR-Karte nur gemeinsam erfasst. Keine Aussage über die Backqualität.</li>
    <li>Treffer nur bei Erfüllung aller angehakten Kriterien</li>
    <li>≥ mindestens · ≤ höchstens · &gt; mehr als</li>
    <li>Je Filter zählt der Anteil der Kreise, die diese einzelne Grenze erfüllen. Bei mehreren Filtern bleiben nur die gemeinsamen Treffer.</li>
    <li>Q25, Median und Q75 teilen die sortierten Kreiswerte bei 25 %, 50 % und 75 %.</li>
    <li>Bundesweit, je Kriterium nur Kreise mit Wert. Die Länderauswahl ändert die Grenzen nicht.</li>
    <li>Beispiel Ackeranteil ≥ Mindestwert. Bei 75 % entfällt das untere Viertel, beim Median die untere Hälfte. Bei 25 % bleibt nur das obere Viertel.</li>
    <li>Gleichstände und Rundungen können die Anteile verschieben. Alle aktiven Filter zusammen können auch 0 Treffer ergeben.</li>
    <li>Pfeiltasten ↑ und ↓ · 0,5 Prozentpunkte, 10 ha, 100 € pro Kopf oder 1 EW/km² je Schritt</li>
    <li>Fusarien und PSM haben eigene, veränderbare Vorgaben außerhalb der Quartile.</li>
    <li>Vorstudie auf Kreisebene · keine Bewertung einzelner Schläge</li>
   </ul>
   <table id="noQuartiles"><caption>Grenzen für die jeweilige Auswahl · Deutschland</caption>
    <thead><tr><th scope="col">Kriterium</th><th scope="col">75 %</th><th scope="col">50 %</th><th scope="col">25 %</th></tr></thead><tbody></tbody></table>
   <dl></dl></details></div>`;
 const rankDownload=document.querySelector('.table-nav .ranking-download').cloneNode(true);
 rankDownload.textContent='Excel ↓';
 rankDownload.setAttribute('aria-label','Rangliste als Excel herunterladen · alle 176 Kreise');
 card.querySelector('.rank-filter > div').append(rankDownload);
 $('county').closest('.map-topic').after(card);
 const keyBox=document.createElement('details');keyBox.className='no-map-key';keyBox.hidden=true;
 keyBox.innerHTML='<summary></summary><div class="key-body"></div>';
 keyBox.addEventListener('keydown',e=>{if(e.key==='Escape'){keyBox.open=false;keyBox.firstElementChild.focus()}});
 document.querySelector('.map-wrap').append(keyBox);
 const preset=$('noPreset'),list=$('noRules');
 const rankOn=$('rankOn'),rankFrom=$('rankFrom'),rankTo=$('rankTo');
 function applyRank(){
  const min=rankFrom.valueAsNumber,max=rankTo.valueAsNumber;
  const bad=rankOn.checked&&(!Number.isInteger(min)||!Number.isInteger(max)||min<1||max>176||min>max);
  for(const el of [rankFrom,rankTo])el.setAttribute('aria-invalid',String(bad));
  if(bad){$('rankHelp').hidden=false;$('rankHelp').textContent='Ganze Plätze von 1 bis 176. Untergrenze zuerst. Die letzte gültige Auswahl bleibt sichtbar.';return}
  search.setRules([{key:'overallRank',min,max,remove:!rankOn.checked}]);
 }
 rankOn.onchange=applyRank;
 for(const el of [rankFrom,rankTo])el.oninput=()=>{rankOn.checked=true;applyRank()};
 $('rankFull').onclick=()=>{rankFrom.value=1;rankTo.value=176;rankOn.checked=true;applyRank()};
 $('rankTable').onclick=()=>search.showRanking();
 const top20Rule={key:'overallRank',min:1,max:20};
 async function showTop20(){
  if(D.municipal)await Municipal.switchLevel(false);
  if(D.municipal)return;
  if(D.root!=='DE'){$('scope').value='DE';await switchScope('DE')}
  if(D.root!=='DE')return;
  chooseRegion('DE');
  if(basis.id!=='WSG')selectArea('WSG');
  $('showSaved').checked=false;
  search.setRules([...search.chosen().map(key=>({key,remove:true})),top20Rule]);
 }
 $('rankTop20').onclick=showTop20;
 window.addEventListener('hashchange',()=>{if(started&&location.hash==='#top20')showTop20()});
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
 function makeField([key,name,side,description,unit,slot,group],index){
  if(group==='county'&&definitions[index-1][6]!=='county')list.insertAdjacentHTML('beforeend','<div class="no-extra-title">'+(D.municipal?'Gesamte Gemeinde und Kreiswerte':'Gesamter Kreis')+'</div>');
  const row=document.createElement('div');row.className='no-rule';
  const label='<label for="no-'+key+'">'+name+'</label>';
  row.innerHTML=`<input type="checkbox" id="no-${key}" aria-label="${name}"><div class="no-name">${label}${slot==='speltMix'?'<span>Nur gemeinsam erfasst</span>':slot==='fus'?'<span>0 % = höchstens mittel · JKI 1999</span>':key==='farmAPct'?'<span>Wirkstoffe + rM/xM &gt; 0,1 µg/l</span>':''}<small hidden></small></div>
   <select class="no-dir" aria-label="Grenzrichtung für ${name}">${side==='gt'?'<option value="gt">&gt;</option>':''}<option value="min">≥</option><option value="max">≤</option></select>
   <div class="no-stepper">
    <input type="text" role="spinbutton" aria-valuemin="0" inputmode="decimal" autocomplete="off" maxlength="24">
    <div class="no-arrows"><button type="button" tabindex="-1" data-step="1">▲</button><button type="button" tabindex="-1" data-step="-1">▼</button></div>
   </div><span>${unit}</span>`;
  row.title=description;
  list.append(row);
  card.querySelector('dl').insertAdjacentHTML('beforeend','<dt>'+name+'</dt><dd>'+description+'</dd>');
  const check=row.querySelector('input'),dir=row.querySelector('.no-dir'),val=row.querySelector('input[type=text]'),note=row.querySelector('small');
  const f={row,check,dir,val,note,key,side,name,description,slot,group};
  dir.value=side;val.value=suggest(key,side);
  const step=key==='perHead'?100:key==='density'?1:unit==='ha'?10:0.5, max=unit==='%'?100:Infinity;
  const stepLabel=decimal(step)+' '+(unit==='%'?'Prozentpunkte':unit);
  const control=row.querySelector('.no-stepper'),buttons=control.querySelectorAll('button');
  if(Number.isFinite(max))val.setAttribute('aria-valuemax',String(max));
  f.updateStepper=()=>{
   const title=name,number=C.number(val.value);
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
  return f;
 }
 function mount(){
  define();
  list.replaceChildren();
  card.querySelector('dl').replaceChildren();
  $('noAll').textContent='Alle '+definitions.length;
  initReference();
  fields=definitions.map(makeField);
 }
 function selectArea(id){
  basis=bases.find(b=>b.id===id)||bases[0];
  $('noArea').value=basis.id;
  mount();
 }
 function changeArea(){
  const old=fields,oldBasis=basis,all=fields.every(f=>f.check.checked);
  selectArea($('noArea').value);
  const changes=[],occupied=new Set(source.map(r=>r.key));
  for(const f of old){
   const next=fields.find(n=>n.slot===f.slot)||fields.find(n=>n.key===f.key)||
    (f.slot==='share'&&basis.id==='EITHER'?fields.find(n=>n.key==='eitherShare'):null);
   const item=source.find(r=>r.key===f.key);
   if(item&&next?.key!==f.key)changes.push({key:f.key,remove:true});
   if(!next||occupied.has(next.key)&&next.key!==f.key||next.key===f.key&&!item&&changes.some(c=>c.key===f.key&&!c.remove))continue;
   const manual=level===null||f.dir.value!==f.side||C.number(f.val.value)!==C.number(suggest(f.key,f.side));
   if(manual||f.key===next.key){
    next.val.value=f.val.value;next.dir.value=f.dir.value;next.updateStepper();
   }
   if(item&&next.key!==f.key){
    next.check.checked=true;
    changes.push(item.min!==''&&item.max!==''?{...item,key:next.key}:rule(next));
   }
  }
  for(const f of fields){
   if(!all)continue;
   if((!occupied.has(f.key)||changes.some(c=>c.key===f.key&&c.remove))&&!changes.some(c=>c.key===f.key&&!c.remove)){f.check.checked=true;changes.push(rule(f))}
  }
  // An active, explicitly selected county colour follows the same crop indicator.
  const key=T.selectedMetric(),slot=Object.keys(oldBasis.keys).find(k=>oldBasis.keys[k]===key);
  const dest=basis.keys[slot]||(slot==='share'?'none':null);
  const tone=$('transferMetric');
  if(slot&&dest&&key!==dest){tone.value=dest;tone.dispatchEvent(new Event('change',{bubbles:true}))}
  if(changes.length||source.length)search.setRules(changes);
  else search.update();
  window.TopicCards?.sync();
 }
 $('noArea').onchange=changeArea;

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
 $('noClear').onclick=()=>search.setRules([...fields.map(f=>({key:f.key,remove:true})),{key:'overallRank',remove:true}]);
 $('noExtras').onclick=e=>{if(e.target.dataset.extra)TopicCards.reveal(e.target.dataset.extra)};
 let lastReport;
 function sync(rows,report){
  source=rows;lastReport=report;
  if(!started&&window.ATLAS_DE){
   started=true;
   level=Math.max(0,demo);preset.value=String(level);
   mount();
   if(location.hash==='#top20'){search.setRules([top20Rule],false);return}
   if(location.hash==='#gesamtplatz'){search.setRules([{key:'overallRank',min:1,max:176}],false);return}
   if(demo!==-1){
    for(const f of fields)f.check.checked=['hectares','bread','fus','perHead','density','farmAPct'].includes(f.slot);
    apply(false,false);return;
   }
  }
  $('noArea').disabled=preset.disabled=!started;
  const byKey=new Map(rows.map((r,i)=>[r.key,{r,error:report.errors[i]}]));
  const total=report.all.length,n=report.matching.length,unknown=report.unknown.length;
  const active=rows.length&&report.valid;
  const missing=unknown?' · '+unknown+' offen':'';
  const status=!rows.length?total+(D.municipal?' Gemeinden':' Kreise'):!report.valid?'Grenzen prüfen':n+' von '+total+(D.municipal?' Gemeinden':' Kreisen');
  chip($('noCount'),status);
  chip($('noScope'),rows.length?GeoScope.name()+' · '+rows.length+' Filter'+missing:'');
  const badge=card.querySelector('summary small');
  chip(badge,rows.length?(report.valid?n+' Treffer':'Grenzen prüfen'):'');
  card.classList.toggle('has-choice',!!rows.length);
  for(const f of fields){
   const item=byKey.get(f.key);f.check.checked=!!item;
   f.dir.disabled=f.val.disabled=!reference.size||!!item&&item.r.min!==''&&item.r.max!=='';
   f.row.title=!reference.size?'Kreiswerte werden geladen.':f.val.disabled?'Zweiseitigen Bereich im zugehörigen Thema bearbeiten.':f.description;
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
   if(ref)f.row.title+=' Deutschland · '+(D.municipal&&!MunicipalData.countyValue(f.key)?'Gemeinden':'Kreise')+' (n = '+ref.n+') · Q25 = '+decimal(ref.q25)+' · Median = '+decimal(ref.median)+' · Q75 = '+decimal(ref.q75);
   if(f.key in extras&&!hint){
    const counted=report.all.reduce((n,x)=>n+Number(Number.isFinite(T.value(x.c,f.key))),0);
    if(!counted)hint=D.municipal?'Keine Gemeindewerte in dieser Auswahl':'Keine Kreiswerte in dieser Auswahl';
    else if(item&&counted<total)hint=counted+' von '+total+(D.municipal?' Gemeinden mit Daten':' Kreisen mit Daten');
   }
   f.check.disabled=!reference.size;
   f.updateStepper();
   f.note.hidden=!hint;chip(f.note,hint);
  }
  const ranked=rows.find(r=>r.key==='overallRank');
  rankOn.checked=!!ranked;
  $('rankTop20').disabled=!started;
  $('rankFull').hidden=$('rankTable').hidden=$('rankHelp').hidden=!ranked;
  const top20=ranked&&+ranked.min===1&&+ranked.max===20&&rows.length===1&&!D.municipal&&D.root==='DE'&&total===D.counties.length&&n===20;
  $('rankTop20').classList.toggle('is-current',!!top20);
  if(ranked){
   rankFrom.value=ranked.min;rankTo.value=ranked.max;
   $('rankHelp').textContent=top20?'Gesamtplatz 1–20 · fünf gleich gewichtete Kriterien · Fusarien höchstens mittel.':(D.municipal?'Platz des zugehörigen Kreises. ':'Bundesweit · Fusarien höchstens mittel. ')+(rows.length>1?'Weitere Filter aktiv.':'Gleichstände teilen sich einen Platz.');
  }
  const others=rows.filter(r=>r.key!=='overallRank'&&!fields.some(f=>f.key===r.key));
  $('noExtras').hidden=!others.length;
  $('noExtras').innerHTML=others.length?'Weitere Filter: '+others.map(r=>'<button class="text-btn" type="button" data-extra="'+esc(r.key)+'">'+esc(T.specs[r.key].title)+' ↗</button>').join(''):'';
  $('noClear').disabled=!ranked&&!fields.some(f=>f.check.checked);
  chip($('noBasis'),preset.value==='custom'?'':[
   '≥ obere 75 % · ≤ untere 75 %',
   '≥ obere Hälfte · ≤ untere Hälfte',
   '≥ obere 25 % · ≤ untere 25 %'
  ][level]);
  $('noAll').disabled=!reference.size||fields.every(f=>f.check.checked);
  $('noHint').textContent=active&&unknown===total?'Für alle Regionen fehlen benötigte Werte.':active&&!n?'Kein Treffer. Grenze lockern oder ein Kriterium abwählen.':'WSG = Wasserschutzgebiet · NSG = Naturschutzgebiet';
  keyBox.hidden=!active;
  if(active){
   const key=criteriaKey(report.rules);
   keyBox.firstElementChild.innerHTML='<i></i>'+n+(D.municipal?(n===1?' Gemeinde':' Gemeinden'):(n===1?' Kreis':' Kreise'))+' · '+key.title+(unknown?'<i class="unknown"></i>'+unknown+' mit Datenlücken':'');
   keyBox.lastElementChild.innerHTML='<table aria-label="Aktive Kriterien"><tbody>'+key.entries.map(r=>'<tr><th scope="row">'+esc(r.label)+'</th><td>'+esc(r.value)+'</td></tr>').join('')+'</tbody></table>'+
    key.notes.map(note=>'<small>'+esc(note)+'</small>').join('');
  }else keyBox.open=false;
  drawCities();
 }
 function changeLevel(){
  const old=fields,manual=new Set(old.filter(f=>level===null||f.dir.value!==f.side||C.number(f.val.value)!==C.number(suggest(f.key,f.side))).map(f=>f.key));
  $('noArea').querySelector('[value="COUNTY"]').textContent=D.municipal?'Gesamte Gemeinde':'Gesamter Kreis';
  const info=card.querySelector('.no-summary');
  if(!info.dataset.original)info.dataset.original=info.innerHTML;
  info.innerHTML=D.municipal?info.dataset.original.replaceAll('je Kreis.','je Gemeinde.').replaceAll('im Kreis','in der Gemeinde').replaceAll('der Kreise','der Gemeinden').replaceAll('Kreiswerte','Gemeindewerte').replaceAll('nur Kreise','nur Gemeinden').replaceAll('auf Kreisebene','auf Gemeindeebene')+'<li>Einkommen behält die bundesweiten Quartile der Kreise.</li>':info.dataset.original;
  reference.clear();mount();
  const updates=[];
  for(const f of fields){
   const prev=old.find(x=>x.key===f.key);
   if(!prev)continue;
   if(manual.has(f.key)){f.val.value=prev.val.value;f.dir.value=prev.dir.value;f.updateStepper();continue}
   const r=source.find(r=>r.key===f.key);
   if(r&&!r.q&&!(r.min!==''&&r.max!=='')){f.check.checked=true;updates.push(rule(f))}
  }
  if(updates.length)search.setRules(updates);
 }
 window.NocsPanel={sync,changeLevel,
  profileKeys:()=>[fields.find(f=>f.slot==='hectares')?.key,basis.land,basis.share,basis.keys.breadArable,basis.keys.wheatArable,basis.keys.ryeArable,basis.keys.speltMixArable].filter(Boolean),
  restoreArea:id=>{
   const b=bases.find(x=>x.id===id)||bases[0];
   selectArea(b.id);
  },
  reset:()=>{
  rankFrom.value=1;rankTo.value=176;level=0;preset.value='0';
  selectArea('WSG');
 }};
 search.update();
})();
