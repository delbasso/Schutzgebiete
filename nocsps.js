'use strict';
(()=>{
 const T=Transfer,C=RegionSearchCore,search=RegionSearch,R=KreisRang;
 const reference=new Map();
 const basis=Regional.bases.find(b=>b.id==='WSG');
 const demo=['#nocsps-weit','#nocsps-median','#nocsps-hoch'].indexOf(location.hash);
 const presetNames=['Je Filter ca. 75 %','Je Filter ca. 50 % · Median','Je Filter ca. 25 %'];
 let definitions=[],fields=[],extras={},started=false;
 function define(){
  const k=basis.keys;
  extras={farmAPct:25};
  const rows=[];
  const add=(slot,key,name,side,description,unit='%',group='area')=>rows.push([key,name,side,description,unit,slot,group]);
  add('hectares','wsgHa','Acker im WSG','min','Ackerfläche innerhalb der Wasserschutzgebiete im Kreis. Überlappungen zählen einmal.','ha');
  add('land',k.land,'Ackeranteil an der WSG-Fläche','min','Wie viel Prozent der Wasserschutzfläche im Kreis sind Ackerland?');
  add('bread',k.breadArable,'Weizen + Winterroggen','min','Winterweizen, Sommerweizen und Winterroggen zusammen am kartierten Acker. Die Mischklasse für Dinkel und Triticale bleibt außen vor.');
  add('wheat',k.wheatArable,'Winterweizen','min','Anteil von Winterweizen an den kartierten Ackerkulturen in der Bezugsfläche (DLR 2025).');
  add('rye',k.ryeArable,'Winterroggen','min','Anteil von Winterroggen an den kartierten Ackerkulturen der Bezugsfläche (DLR 2025).');
  add('speltMix',k.speltMixArable,'Winterdinkel + Triticale','min','Gemeinsame DLR-Klasse 14. Dinkel allein lässt sich daraus nicht bestimmen. Reine Winterdinkelflächen für zehn bayerische Landkreise unter Landwirtschaft → Kulturen & Betriebe im Kreis.');
  const fixed=(key,name,side,desc,unit='%')=>add(key,key,name,side,desc,unit,'county');
  fixed('arableShare','Ackerland im Kreis','min','Gesamte Ackerfläche des Kreises geteilt durch die Kreisfläche.');
  add('share',k.share,'Anteil der Ackerfläche im WSG','min','Wie viel Prozent der gesamten Ackerfläche im Kreis liegen im WSG?','%','county');
  fixed('eitherShare','Anteil der Ackerfläche in NSG oder WSG','min','Wie viel Prozent der gesamten Ackerfläche im Kreis liegen in einem Natur- oder Wasserschutzgebiet? Überlappungen zählen einmal.');
  fixed('perHead','Einkommen pro Kopf','min','Durchschnittliches verfügbares Jahreseinkommen je Einwohner im Kreis (2024).','€/Jahr');
  fixed('density','Bevölkerungsdichte','min',D.municipal?'Einwohner je Quadratkilometer in der Gemeinde (2025).':'Einwohner je Quadratkilometer im Kreis (2023).','EW/km²');
  fixed('nitrate','Nitrat im Grundwasser','max','Anteil der kartierten Grundwasserfläche im Kreis in schlechtem Zustand wegen Nitrat. Keine Konzentration am Brunnen.');
  fixed('farmAPct','Anteil der Messstellen','gt','Anteil der auswertbaren Messstellen im Kreis mit mindestens einer Überschreitung von 0,1 µg/l durch einen Wirkstoff oder einen relevanten (rM) bzw. potenziell relevanten Metaboliten (xM). FARM 1973–2021. Genau 25 % zählen bei > 25 % nicht mit. Kleine Messnetze beachten.');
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
  card.querySelector('#noQuartiles caption').textContent='Deutschland · '+(D.municipal?'Gemeinden und Kreiswerte':'Kreise')+' · Anbau im WSG';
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
 card.innerHTML=`<summary><span>NOcsPS-Eignung</span><small id="noCount" role="status"></small></summary>
  <div class="card-content">
   <div class="no-result" hidden><div id="noScope"></div><button class="text-btn" type="button" id="noClear" hidden>Alle Filter löschen</button></div>
   <div class="rank-section">
   <button type="button" id="rankMethod" title="Methodik der Rangliste öffnen" aria-label="Methodik der Rangliste öffnen">
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>
   </button>
   <details class="no-logic" id="rankLogic" open>
    <summary>Rangliste erstellen</summary>
    <div id="rankModes" role="group" aria-label="Rangliste erstellen">
     <button id="rankBasic" type="button" aria-pressed="true">5 Kriterien</button>
     <button id="rankExtended" type="button" aria-pressed="false">14 Kriterien</button>
    </div>
    <div class="rank-facts">
     <div class="rank-intro"><span id="rankBasis"></span><button type="button" class="rank-help" id="rankExplanation" aria-label="Vergleichsgruppe und Datengrundlage">?</button></div>
     <table class="rank-weights" aria-label="Kriterien für die Rangliste">
      <thead><tr><th scope="col"><label><input id="rankAll" type="checkbox" aria-label="Alle Kriterien auswählen oder abwählen">Kriterium</label><button class="rank-help" type="button" aria-label="Zielrichtung der Kriterien" data-tip="↑ Höhere Werte stehen vorn, ↓ niedrigere Werte. Der Haken oben wählt alle Kriterien aus oder ab.">?</button></th><th scope="col">Gewicht <button class="rank-help" type="button" aria-label="Gewichte und Anteile" data-tip="Gewicht 2 zählt doppelt so viel wie 1. Bei 3, 2 und 1 ergeben sich 50 %, 33,33 % und 16,67 %. Der niedrigste gewichtete Durchschnitt der Einzelränge steht vorn.">?</button></th><th scope="col">Anteil</th></tr></thead>
      <tbody>${R.allKeys.map((key,i)=>`<tr ${i>=5?'hidden':''}>
       <th scope="row"><label data-tip="${esc(T.specs[key].title)} · ${R.allCriteria[i][1]} · ${R.lower(i)?"niedrigere":"höhere"} Werte zuerst. ${esc(T.specs[key].hint||'')}"><input type="checkbox" checked data-rank-key="${key}"><span>${R.arrow(i)} ${R.allLabels[i]}${i===0?" (ha)":""}</span></label></th>
       <td><input data-rank-weight="${key}" aria-label="Gewicht für ${R.allLabels[i]}" aria-describedby="weightError" type="number" value="1" min="0.01" max="999" step="any" inputmode="decimal" title="Relatives Gewicht, z. B. 3, 2 und 1. Zum Ausschließen den Haken entfernen."></td>
       <td data-weight></td></tr>`).join('')}</tbody>
     </table>
     <button id="rankEqual" type="button" class="text-btn" hidden>Gleich gewichten</button>
     <p id="rankOverlap" hidden>Weizen + Winterroggen enthält die Einzelkulturen.</p>
    </div>
   <small id="weightError" role="alert" hidden>0,01 bis 999 mit höchstens zwei Nachkommastellen. Bis dahin gilt das letzte gültige Gewicht. Zum Ausschließen Haken entfernen.</small>
   <div class="rank-filter">
    <div id="rankRange">
     <label><input id="rankOn" type="checkbox"> Rangplätze</label>
     <button type="button" class="rank-help" id="rangeTip" aria-label="Rangplätze auf der Karte">?</button>
     <input id="rankFrom" type="number" min="1" max="176" step="1" value="1" aria-label="Von Platz">
     <span>bis</span><input id="rankTo" type="number" min="1" max="176" step="1" value="20" aria-label="Bis Platz">
    </div>
    <div id="rankActions">
     <button type="button" id="rankTable">Tabelle ↗</button>
     <button type="button" id="rankPDF" title="Rangliste mit Karte drucken oder als PDF speichern">PDF-Bericht</button>
    </div>
    <small id="rankInfo" role="status"></small>
    <small id="rankHelp" role="alert" hidden></small>
    <div id="filter-overallRank" hidden></div>
   </div>
   </details>
   </div>
   <details class="no-logic" id="filterLogic" hidden>
   <summary>Zusätzliche Filter <small id="filterCount"></small></summary>
   <p class="filter-note">Alle aktiven Filter gelten gemeinsam. Die Filter ändern die bundesweiten Plätze nicht.</p>
   <div class="no-options"><select id="noPreset" aria-label="Grenzwerte für die Suche">
    ${presetNames.map((name,i)=>'<option value="'+i+'"'+(i===0?' selected':'')+'>'+name+'</option>').join('')}<option value="custom">Eigene Grenzwerte</option>
   </select><div class="no-actions"><button type="button" id="noAll">Alle ${definitions.length+1}</button><button type="button" id="noClearOwn">Abwählen</button></div></div>
   <div id="noBasis"></div>
   <section id="fusScreen" aria-label="Fusariengefährdung">
    <div><label for="fusChoice">Fusarienrisiko · Winterweizen im WSG</label>
     <button id="fusMap" type="button" class="text-btn" aria-pressed="false">4 Klassen anzeigen</button>
    </div>
    <select id="fusChoice" aria-describedby="fusHelp">
     <option value="">Kein zusätzlicher Filter</option>
     <option value="low">Höchstens mittel · wie bei 5 Kriterien</option>
     <option value="high">Stark oder sehr stark vorhanden</option>
     <option value="manual" hidden disabled>Eigener Flächenanteil · Landwirtschaft</option>
    </select>
    <small id="fusHelp"></small>
    <button id="fusRelease" type="button" class="text-btn" hidden>Plätze abwählen</button>
    <button id="fusEdit" type="button" class="text-btn" hidden>Flächenanteil bearbeiten ↗</button>
    <div id="fusScale" hidden></div>
    <details class="no-explain"><summary>Wie werden die Flächen bewertet?</summary>
     <p>Maßgeblich ist die Gefährdung auf den 2025 kartierten Winterweizenflächen im Wasserschutzgebiet. Die Rangliste mit fünf Kriterien umfasst nur vollständig bewertete Flächen mit geringer oder mittlerer Gefährdung.</p>
     <p>Schon eine stark oder sehr stark gefährdete Teilfläche schließt die Region aus. Im Gegenfilter genügt eine solche Teilfläche, auch bei lückenhafter Bewertung.</p>
     <p>Die Karte zeigt alle vier Gefährdungsklassen des JKI-Atlas von 1999 flächendeckend, soweit bewertet. Grundlage sind Klima und damalige Anbaudichte. Kein gemessener Befall und keine aktuelle Prognose.</p>
    </details>
   </section>
   <div class="no-extra-title">Anbau in Wasserschutzgebieten (WSG)</div>
   <div id="noRules"></div><div id="noExtras" hidden></div>
   <div id="noManual"><span>≤ 0 erlaubt nur den Wert 0.</span><button type="button" class="text-btn" id="noZero">Alle Werte auf 0</button></div>
   <small id="noHint">WSG = Wasserschutzgebiet · NSG = Naturschutzgebiet</small>
   <details class="no-info"><summary>Grenzen und Bezugsflächen</summary>
   <ul class="no-summary">
    <li>Anbau und Fusarien beziehen sich auf Wasserschutzgebiete. Weitere Gebiete unter „Landwirtschaft → Anbau nach Bezugsfläche“.</li>
    <li>Beispiel für das WSG · 200 ha Acker in 500 ha Wasserschutzgebiet ergeben 40 % Ackeranteil an der WSG-Fläche. Bei insgesamt 1.000 ha Ackerland im Kreis liegen 20 % der Ackerfläche im WSG.</li>
    <li>Kulturen beziehen sich auf kartierte Ackerkulturen, Fusarien auf bewerteten Winterweizen. Ohne Bezugsfläche kein Wert.</li>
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
    <li>Die Vorgabe für PSM ist frei gewählt. Die Fusarienauswahl bleibt beim Wechsel der Quartile bestehen.</li>
    <li>Vorstudie auf Kreisebene · keine Bewertung einzelner Schläge</li>
   </ul>
   <table id="noQuartiles"><caption>Grenzen für die jeweilige Auswahl · Deutschland</caption>
    <thead><tr><th scope="col">Kriterium</th><th scope="col">75 %</th><th scope="col">50 %</th><th scope="col">25 %</th></tr></thead><tbody></tbody></table>
   <dl></dl></details></details></div>`;
 $('county').closest('.map-topic').after(card);
 $('rankMethod').onclick=()=>window.MethodTables.openRanking();
 const keyBox=document.createElement('details');keyBox.className='no-map-key';keyBox.hidden=true;
 keyBox.innerHTML='<summary></summary><div class="key-body"></div>';
 keyBox.addEventListener('keydown',e=>{if(e.key==='Escape'){keyBox.open=false;keyBox.firstElementChild.focus()}});
 document.querySelector('.map-wrap').append(keyBox);
 const preset=$('noPreset'),list=$('noRules');
 const fusKey=basis.keys.fusDensityWheat,choice=$('fusChoice'),layer=$('standortTheme');
 const fusRule=value=>value==='low'?{key:fusKey,classFilter:true,max:0}:value==='high'?{key:fusKey,classFilter:true,min:0,strictMin:true}:{key:fusKey,remove:true};
 choice.onchange=()=>search.setRules([fusRule(choice.value)]);
 $('fusEdit').onclick=()=>TopicCards.reveal(fusKey);
 $('fusRelease').onclick=()=>search.setRules([{key:'overallRank',remove:true}]);
 const mapButton=$('fusMap');
 const scale=$('fusScale');
 for(const item of Fusarium.layers.fusDensity.legend){
  const tag=document.createElement('span');
  tag.style.setProperty('--swatch',item.color);
  tag.textContent=item.label.replace(/^\d · /,'');
  scale.append(tag);
 }
 function syncMap(){
  const on=layer.value==='fusDensity';
  mapButton.setAttribute('aria-pressed',String(on));
  chip(mapButton,on?'Klassen ausblenden':'4 Klassen anzeigen');
  scale.hidden=!on;
 }
 mapButton.onclick=()=>{
  layer.value=layer.value==='fusDensity'?'none':'fusDensity';
  layer.dispatchEvent(new Event('change',{bubbles:true}));
 };
 layer.addEventListener('change',syncMap);
 function syncFus(item,ranked){
  const rule=item?.r;
  const mode=!rule?'':!rule.classFilter?'manual':rule.max!==''?'low':'high';
  choice.value=mode;
  choice.disabled=!started;
  const conflict=ranked&&!R.extended&&mode==='high'&&!D.municipal;
  $('fusRelease').hidden=!conflict;
  $('fusEdit').hidden=mode!=='manual';
  chip($('fusHelp'),conflict?'Stark gefährdete Flächen sind in der Vorauswahl ausgeschlossen.':mode==='manual'?'Eigene Prozentgrenze unter Landwirtschaft aktiv.':mode==='low'?'Alle Winterweizenflächen im Schutzgebiet bewertet und höchstens mittel gefährdet.':mode==='high'?'Mindestens eine Teilfläche stark oder sehr stark gefährdet.':'');
  syncMap();
 }
 const rankOn=$('rankOn'),rankFrom=$('rankFrom'),rankTo=$('rankTo');
 // One tooltip for pointer, keyboard focus and touch, outside the scrolling panel.
 const tip=document.createElement('div');
 tip.id='rankTip';tip.hidden=true;tip.setAttribute('role','tooltip');document.body.append(tip);
 let anchor;
 function hideTip(){
  if(anchor)anchor.removeAttribute('aria-describedby');
  anchor=null;tip.hidden=true;
 }
 function showTip(el){
  hideTip();
  if(!el?.dataset.tip)return;
  anchor=el;tip.textContent=el.dataset.tip;tip.hidden=false;
  el.setAttribute('aria-describedby',tip.id);
  const a=el.getBoundingClientRect();
  tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,a.left))+'px';
  tip.style.top=(a.bottom+tip.offsetHeight+10<innerHeight?a.bottom+5:Math.max(6,a.top-tip.offsetHeight-5))+'px';
 }
 card.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')showTip(e.target.closest('[data-tip]'))});
 card.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&!anchor?.contains(e.relatedTarget))hideTip()});
 card.addEventListener('focusin',e=>showTip(e.target.closest('[data-tip]')));
 card.addEventListener('focusout',hideTip);
 card.addEventListener('click',e=>{if(e.target.matches('.rank-help'))showTip(e.target);else hideTip()});
 document.addEventListener('pointerdown',e=>{if(!anchor?.contains(e.target))hideTip()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()});
 document.addEventListener('scroll',hideTip,true);
 window.addEventListener('resize',hideTip);
 const savedModes=new Map();
 function switchRanking(wide){
  if(wide===R.extended||!started)return;
  savedModes.set(R.extended,{keys:R.selected,ratios:R.weights});
  const next=savedModes.get(wide)||{keys:wide?R.allKeys:R.keys,ratios:[]};
  const on=rankOn.checked&&next.keys.length>0;
  const full=on&&+rankFrom.value===1&&+rankTo.value===+rankTo.max;
  R.select(next.keys,next.ratios,wide);
  const size=next.keys.length?R.data().size:0;
  if(!size||!rankFrom.validity.valid||!rankTo.validity.valid||+rankFrom.value>size||+rankFrom.value>+rankTo.value||+rankFrom.value<1){
   rankFrom.value=1;rankTo.value=20;
  }else if(full||+rankTo.value>size)rankTo.value=size;
  rankOn.checked=on;
  if(on||search.chosen().includes('overallRank'))applyRank();
  else search.update();
 }
 $('rankBasic').onclick=()=>switchRanking(false);
 $('rankExtended').onclick=()=>switchRanking(true);
 const rankInputs=[...card.querySelectorAll('[data-rank-key]')];
 const weightInputs=[...card.querySelectorAll('[data-rank-weight]')];
 const weightError=$('weightError');
 weightInputs.forEach((field,i)=>{
  field.oninput=()=>{
   const value=field.valueAsNumber, valid=R.validWeight(value);
   field.setAttribute('aria-invalid',String(!valid));
   weightError.hidden=valid;
   if(!valid)return;
   const ratios=R.weights;
   if(ratios[i]===value)return;
   ratios[i]=value;
   chooseRank(R.selected,ratios);
  };
  field.onblur=()=>{
   field.value=R.weights[i];
   field.removeAttribute('aria-invalid');
   weightError.hidden=true;
  };
  field.onkeydown=e=>{
   if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();field.blur()}
  };
 });
 $('rankEqual').onclick=()=>chooseRank(R.selected,[]);
 function syncRank(ranked){
  const indices=R.indices, count=indices.length;
  const disabled=!started||!count;
  const wide=R.extended,len=wide?R.allKeys.length:R.keys.length;
  $('rankBasic').setAttribute('aria-pressed',String(!wide));
  $('rankExtended').setAttribute('aria-pressed',String(wide));
  $('rankBasic').disabled=$('rankExtended').disabled=!started;
  const ratios=R.weights;
  $('rankAll').checked=count===len;
  $('rankAll').indeterminate=count>0&&count<len;
  $('rankAll').disabled=!started;
  $('rankEqual').hidden=!count||!started||R.uniform;
  rankInputs.forEach((input,i)=>{
   const row=input.closest('tr');
   row.hidden=i>=len;
   input.checked=indices.includes(i);
   if(row.hidden){weightInputs[i].disabled=input.disabled=true;return}
   input.disabled=!started;
   const field=weightInputs[i];
   field.disabled=!started||!input.checked;
   if(document.activeElement!==field)field.value=ratios[i];
   row.querySelector('[data-weight]').textContent=R.weight(i);
  });
  const size=started&&count?R.data().size:wide?ATLAS_DE.counties.length:176;
  $('rankBasis').textContent=(D.municipal?'Rang des Kreises · ':'')+(wide?
   (count?size+' von '+ATLAS_DE.counties.length+' Kreisen · vollständige Daten':'Nur Kreise mit vollständigen Daten'):
   size+' Kreise · Fusarienrisiko im WSG höchstens mittel');
  $('rankExplanation').dataset.tip=wide?
   'Keine feste Vorauswahl nach Fusarien. Bundesweit zählen nur Kreise mit Werten für alle gewählten Kriterien. Fehlende Daten sind keine Nullwerte. Bei Fusarien zählt der Anteil stark oder sehr stark gefährdeter Winterweizenflächen im WSG bei vollständiger Bewertung.':
   'Vorauswahl für die Rangliste mit fünf Kriterien. Alle kartierten Winterweizenflächen im Wasserschutzgebiet müssen bewertet und höchstens mittel gefährdet sein (JKI 1999).'+(indices.includes(2)?count===1?' Nur Kreise mit PSM-Daten.':' Fehlende PSM-Werte zählen im ursprünglichen Modell als 0 %.':'');
  $('rangeTip').dataset.tip='Plätze 1 bis '+size+' möglich. Der Haken zeigt die Auswahl auf der Karte. Gleiche Plätze bleiben zusammen. Gebietsfilter ändern die Bundesränge nicht.';
  $('rankOverlap').hidden=!(wide&&indices.includes(1)&&(indices.includes(6)||indices.includes(7)));
  for(const el of [rankFrom,rankTo]){el.max=size;el.disabled=disabled}
  rankOn.disabled=$('rankTable').disabled=disabled;
  $('rankPDF').hidden=!!D.municipal;
  $('rankPDF').disabled=disabled||!!(ranked&&(!lastReport.valid||!lastReport.matching.length));
  const hints=[];
  if(!count)hints.push('Mindestens ein Kriterium auswählen.');
  if(ranked){
   const cutoff=+ranked.max;
   const tied=R.data()?.all.filter(r=>r.place&&r.place<=cutoff).length;
   if(tied>cutoff)hints.push('Gleichstand · Platz '+cutoff+' schließt bundesweit die ersten '+tied+' Kreise ein.');
  }
  $('rankInfo').textContent=hints.join(' ');
  $('rankInfo').hidden=!hints.length;
 }
 function chooseRank(keys,ratios=R.weights){
  const full=rankOn.checked&&+rankTo.value===+rankTo.max&&+rankFrom.value===1;
  R.select(keys,ratios,R.extended);
  if(!keys.length){rankOn.checked=false;applyRank();return}
  const size=R.data().size;
  if(+rankFrom.value>size||rankFrom.getAttribute('aria-invalid')==='true'){
   rankFrom.value=1;rankTo.value=20;
  }else if(full||+rankTo.value>size)rankTo.value=size;
  rankOn.checked=true;
  applyRank();
 }
 for(const input of rankInputs)input.onchange=()=>chooseRank(rankInputs.filter(el=>el.checked&&!el.disabled).map(el=>el.dataset.rankKey));
 $('rankAll').onchange=()=>chooseRank($('rankAll').checked?(R.extended?R.allKeys:R.keys):[]);
 function applyRank(){
  const min=rankFrom.valueAsNumber,max=rankTo.valueAsNumber,limit=R.data()?.size||176;
  const bad=rankOn.checked&&(!Number.isInteger(min)||!Number.isInteger(max)||min<1||max>limit||min>max);
  for(const el of [rankFrom,rankTo])el.setAttribute('aria-invalid',String(bad));
  $('rankHelp').hidden=!bad;
  $('rankTable').disabled=bad;
  $('rankPDF').disabled=bad;
  if(bad){$('rankHelp').textContent='Ganze Plätze von 1 bis '+limit+', kleinster Platz zuerst.';return false}
  search.setRules([{key:'overallRank',min,max,remove:!rankOn.checked}]);
  return true;
 }
 rankOn.onchange=applyRank;
 for(const el of [rankFrom,rankTo])el.oninput=()=>{rankOn.checked=true;applyRank()};
 function withRanking(action){
  
  rankOn.checked=true;
  if(applyRank())action();
 }
 $('rankTable').onclick=()=>withRanking(search.showRanking);
 $('rankPDF').onclick=()=>withRanking(()=>window.RankReport.open());
 $('tableRankPDF').onclick=()=>window.RankReport.open();
 const top20Rule={key:'overallRank',min:1,max:20};
 // A link may specify the five factors in table order. Zero omits a criterion.
 function linkedRanking(){
  if(location.hash==='#top20-14')return {keys:R.allKeys,weights:[],wide:true};
  if(location.hash==='#top20')return {keys:R.keys,weights:[]};
  const match=location.hash.match(/^#top20=([\d.,]+)$/);
  if(!match)return null;
  const parts=match[1].split(',');
  if(parts.length!==R.keys.length||parts.some(v=>!/^\d{1,3}(?:\.\d{1,2})?$/.test(v)))return null;
  const weights=parts.map(Number),keys=R.keys.filter((_,i)=>weights[i]>0);
  return keys.length?{keys,weights}:null;
 }
 async function showTop20(link){
  if(D.municipal)await Municipal.switchLevel(false);
  if(D.municipal)return;
  if(D.root!=='DE'){$('scope').value='DE';await switchScope('DE')}
  if(D.root!=='DE')return;
  card.open=$('rankLogic').open=true;
  R.select(link.keys,link.weights,link.wide);
  chooseRegion('DE');
  $('showSaved').checked=false;
  search.setRules([...search.chosen().map(key=>({key,remove:true})),top20Rule]);
 }
 window.addEventListener('hashchange',()=>{const link=linkedRanking();if(started&&link)showTop20(link)});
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
  row.innerHTML=`<input type="checkbox" id="no-${key}" aria-label="${name}"><div class="no-name">${label}${slot==='speltMix'?'<span>Nur gemeinsam erfasst</span>':key==='farmAPct'?'<span>PSM &gt; 0,1 µg/l · 1973–2021</span>':''}<small hidden></small></div>
   <select class="no-dir" aria-label="Grenzrichtung für ${name}">${side==='gt'?'<option value="gt">&gt;</option>':''}<option value="min">≥</option><option value="max">≤</option></select>
   <div class="no-stepper">
    <input type="text" role="spinbutton" aria-valuemin="0" inputmode="decimal" autocomplete="off" maxlength="24">
    <div class="no-arrows"><button type="button" tabindex="-1" data-step="1">▲</button><button type="button" tabindex="-1" data-step="-1">▼</button></div>
   </div><span>${unit}</span>`;
  row.title=description;
  list.append(row);
  if(key==='farmAPct'){
   row.classList.add('psm-rule');
   row.querySelector('input').setAttribute('aria-describedby','psmHelp');
   row.insertAdjacentHTML('beforeend',`<small id="psmLocal" hidden></small><details class="no-explain" id="psmHelp">
    <summary>Wie zählt eine Messstelle?</summary>
    <p>Grundwasser · FARM 1973–2021 · ${D.municipal?'gesamte Gemeinde':'gesamter Kreis'}, auch außerhalb der Wasserschutzgebiete.</p>
    <p>Eine Messstelle zählt einmal, wenn dort mindestens ein Einzelwert über 0,1 µg/l lag. Berücksichtigt sind Pflanzenschutzmittel-Wirkstoffe sowie relevante (rM) und potenziell relevante (xM) Abbauprodukte.</p>
    <p>Bezugsgröße sind alle auswertbaren Messstellen. Bei &gt; 25 % reichen 5 von 20 nicht aus. 6 von 20 ergeben 30 % und erfüllen den Filter.</p>
    <p>„Daten für …“ zeigt die Zahl der Regionen mit Messwerten. Der Filter ist frei wählbar. In der Rangliste zählt der Anteil ohne Mindestgrenze.</p>
   </details>`);
  }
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
  $('noAll').textContent='Alle '+(definitions.length+1);
  initReference();
  fields=definitions.map(makeField);
 }
 function rule(f){
  if(!f.check.checked)return {key:f.key,remove:true};
  if(f.dir.value==='gt')return {key:f.key,min:f.val.value,strictMin:true};
  return {key:f.key,[f.dir.value]:f.val.value};
 }
 function apply(all,remember=true){
  const changes=[];
  if(all&&!choice.value)changes.push(fusRule('low'));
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
 $('noClear').onclick=()=>search.setRules(search.chosen().map(key=>({key,remove:true})));
 $('noClearOwn').onclick=()=>search.setRules([fusRule(''),...fields.map(f=>({key:f.key,remove:true}))]);
 $('noExtras').onclick=e=>{if(e.target.dataset.extra)TopicCards.reveal(e.target.dataset.extra)};
 let lastReport;
 function sync(rows,report){
  source=rows;lastReport=report;
  if(!started&&window.ATLAS_DE){
   started=true;
   level=Math.max(0,demo);preset.value=String(level);
   mount();
   const link=linkedRanking();
   if(link){R.select(link.keys,link.weights,link.wide);search.setRules([top20Rule],false);return}
   if(location.hash==='#gesamtplatz'){search.setRules([{key:'overallRank',min:1,max:176}],false);return}
   if(demo!==-1){
    $('filterLogic').open=true;
    for(const f of fields)f.check.checked=['hectares','bread','perHead','density','farmAPct'].includes(f.slot);
    search.setRules([fusRule('low'),...fields.filter(f=>f.check.checked).map(rule)],false);return;
   }
  }
  preset.disabled=!started;
  const byKey=new Map(rows.map((r,i)=>[r.key,{r,error:report.errors[i]}]));
  const total=report.all.length,n=report.matching.length,unknown=report.unknown.length;
  const active=rows.length&&report.valid;
  const missing=unknown?' · '+unknown+' offen':'';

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
    else if(item&&counted<total)hint='Daten für '+counted+' von '+total+(D.municipal?' Gemeinden':' Kreisen');
   }
   f.check.disabled=!reference.size;
   f.updateStepper();
   f.note.hidden=!hint;chip(f.note,hint);
  }
  const ranked=rows.find(r=>r.key==='overallRank');
  const extraCount=rows.length-Number(!!ranked);
  $('noScope').parentElement.hidden=!extraCount;
  $('filterLogic').hidden=!extraCount&&!D.municipal&&demo<0;
  $('filterCount').textContent=extraCount?extraCount+' aktiv':'';
  syncFus(byKey.get(fusKey),ranked);
  const local=$('psmLocal');
  if(local){
   const selected=D.counties.find(c=>c.id===state.region);
   local.hidden=!selected;
   if(selected){
    const hits=T.value(selected,'farmA'),base=T.value(selected,'farmABase');
    const result=base>0&&Number.isFinite(hits)?hits+' von '+base+' Messstellen ('+(100*hits/base).toLocaleString('de-DE',{maximumFractionDigits:2})+' %)':'Keine auswertbaren Messstellen zugeordnet';
    chip(local,selected.name+' · '+result);
   }
  }
  rankOn.checked=!!ranked;
  if(ranked){rankFrom.value=ranked.min;rankTo.value=ranked.max}
  $('rankHelp').hidden=true;
  for(const el of [rankFrom,rankTo])el.removeAttribute('aria-invalid');
  syncRank(ranked);
  if(!ranked&&+rankTo.value>+rankTo.max){rankFrom.value=1;rankTo.value=20}
  rankOn.title=D.municipal?'Plätze der zugehörigen Kreise':'Plätze der Rangliste anzeigen';
  const others=rows.filter(r=>r.key!=='overallRank'&&r.key!==fusKey&&!fields.some(f=>f.key===r.key));
  $('noExtras').hidden=!others.length;
  $('noExtras').innerHTML=others.length?'Weitere Filter: '+others.map(r=>'<button class="text-btn" type="button" data-extra="'+esc(r.key)+'">'+esc(T.specs[r.key].title)+' ↗</button>').join(''):'';
  $('noClear').hidden=!rows.length;
  $('noClearOwn').disabled=!choice.value&&!fields.some(f=>f.check.checked);
  chip($('noBasis'),preset.value==='custom'?'':[
   '≥ obere 75 % · ≤ untere 75 %',
   '≥ obere Hälfte · ≤ untere Hälfte',
   '≥ obere 25 % · ≤ untere 25 %'
  ][level]);
  $('noAll').disabled=!reference.size||(!!choice.value&&fields.every(f=>f.check.checked));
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
  reset:()=>{
  savedModes.clear();R.select();rankFrom.value=1;rankTo.value=20;level=0;preset.value='0';
  $('rankLogic').open=true;
  $('filterLogic').open=false;
  mount();syncRank(null);
 }};
 search.update();
})();
