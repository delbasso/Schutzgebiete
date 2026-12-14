'use strict';
(()=>{
 const T=Transfer,C=RegionSearchCore,search=RegionSearch;
 // Fixed national reference, LBM 2021 incl. N214. Each row holds low, medium and high
 // requirements in that order. National percentiles 25/30/42 for minima,
 // 75/70/58 for maxima, interpolated and rounded to the control precision.
 const thresholds={
  arableShare:[15,17.5,23.9],wsgShare:[2.2,3,4.6],wheatArable:[7.5,9.4,13.5],
  rootsArable:[17.4,16.2,13.1],yield5:[79.3,78.5,75.7],eitherRisk:[62.8,55.6,39.8],
  risk:[54.2,49.2,35.2],clay:[2.4,0.7,0],disposable:[3065,3390,4182],
  eitherShare:[2.5,3.3,5],nitrate:[53.1,46.4,27.7]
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
 const presetNames=['Niedrige Anforderungen','Mittlere Anforderungen','Hohe Anforderungen'];
 const card=document.createElement('details');card.className='map-topic';card.id='nocsPanel';
 card.innerHTML=`<summary><span>NOcsPS-Eignung</span><small></small></summary>
  <div class="card-content">
   <div class="no-result"><strong id="noCount" role="status"></strong><button type="button" class="text-btn" id="noTable">Kreise ansehen ↗</button></div>
   <div id="noScope"></div>
   <div class="no-options"><div id="noPresetBox"><select id="noPreset" aria-label="Vorgaben für die Grenzwerte" aria-describedby="noPresetTip">
    ${presetNames.map((name,i)=>'<option value="'+i+'"'+(i===1?' selected':'')+'>'+name+'</option>').join('')}<option value="custom">Eigene Grenzwerte</option>
   </select><button type="button" id="noPresetInfo" aria-label="Grenzwerte erklärt" aria-describedby="noPresetTip" aria-controls="noPresetTip" aria-expanded="false">i</button></div><div class="no-actions"><button type="button" id="noAll">Alle 9</button><button type="button" id="noClear">Abwählen</button></div></div>
   <div id="noManual"><span>≤ 0 erlaubt nur den Wert 0.</span><button type="button" class="text-btn" id="noZero">Alle Werte auf 0</button></div>
   <div id="noRules"></div><div id="noExtras" hidden></div>
   <small id="noHint">WSG = Wasserschutzgebiet · NSG = Naturschutzgebiet</small>
   <details class="no-info"><summary>Grenzen und Bezugsflächen</summary>
   <ul class="no-summary">
    <li>Treffer nur bei Erfüllung aller angehakten Kriterien</li>
    <li>≥ Mindestwert · ≤ Höchstwert</li>
    <li>Pfeiltasten ↑ und ↓ · 0,5 Prozentpunkte, 0,5 dt/ha oder 100 Mio. € je Schritt</li>
    <li>Bundesweite Vergleichswerte, auch bei Auswahl eines Bundeslands</li>
    <li>Vorstudie auf Kreisebene · keine Bewertung einzelner Schläge</li>
   </ul>
   <dl></dl></details></div>`;
 $('topicCards').prepend(card);
 const keyBox=document.createElement('details');keyBox.className='no-map-key';keyBox.hidden=true;
 keyBox.innerHTML='<summary></summary><div class="key-body"></div>';
 keyBox.addEventListener('keydown',e=>{if(e.key==='Escape'){keyBox.open=false;keyBox.firstElementChild.focus()}});
 document.querySelector('.map-wrap').append(keyBox);
 const preset=$('noPreset'),list=$('noRules');
 let source=[],level=1;
 const decimal=v=>String(v).replace('.',',');
 function initPresetInfo(){
  const box=$('noPresetBox'),button=$('noPresetInfo');
  const tip=document.createElement('div');
  tip.id='noPresetTip';tip.hidden=true;tip.setAttribute('role','tooltip');
  const examples=presetNames.map((name,i)=>
   `<tr data-level="${i}"><th scope="row">${name}</th><td>${[75,70,58][i]} %</td><td>≥ ${decimal(thresholds.arableShare[i])} %</td><td>≤ ${decimal(thresholds.yield5[i])}</td></tr>`).join('');
  tip.innerHTML=`<strong>Wie streng ist die Auswahl?</strong>
   <table aria-label="Vorgaben mit zwei Beispielen">
   <thead><tr><th scope="col">Auswahl</th><th scope="col">Je Kriterium<br>passend*</th><th scope="col">Ackeranteil<br>im Kreis</th><th scope="col">Winterweizen<br>Ertrag in dt/ha</th></tr></thead>
   <tbody>${examples}<tr data-level="custom"><th scope="row">Eigene Grenzwerte</th><td colspan="3">Bei Auswahl starten alle Werte bei 0. Einzelne Änderungen lassen die übrigen Werte bestehen.</td></tr></tbody></table>
   <div class="no-scale">≥ mindestens &nbsp; · &nbsp; ≤ höchstens</div>
   <div>Mit jeder Stufe steigen die Mindestwerte und sinken die Höchstwerte.</div>
   <small>* Ungefährer Anteil der Kreise mit gültigem Wert in Deutschland</small>
   <small>Treffer = alle angehakten Kriterien erfüllt</small>`;
  document.body.append(tip);
  let pinned=false,timer;
  function place(){
   if(tip.hidden)return;
   const r=box.getBoundingClientRect(),side=card.getBoundingClientRect();
   if(!box.getClientRects().length||r.bottom<0||r.top>innerHeight){hide();return}
   const right=side.right+14,w=tip.offsetWidth,h=tip.offsetHeight;
   const beside=right+w<=innerWidth-8;
   const left=beside?right:Math.max(8,Math.min(r.left,innerWidth-w-8));
   const top=beside?r.top-12:r.bottom+h+12<=innerHeight?r.bottom+6:r.top-h-6;
   tip.style.left=left+'px';
   tip.style.top=Math.max(8,Math.min(top,innerHeight-h-8))+'px';
  }
  function show(){
   clearTimeout(timer);
   tip.hidden=false;
   for(const tr of tip.querySelectorAll('tr[data-level]'))tr.classList.toggle('current',tr.dataset.level===preset.value);
   button.setAttribute('aria-expanded','true');
   place();
  }
  function hide(){
   clearTimeout(timer);pinned=false;tip.hidden=true;button.setAttribute('aria-expanded','false');
  }
  function leave(){
   clearTimeout(timer);
   timer=setTimeout(()=>{if(!pinned&&!box.matches(':focus-visible, :has(:focus-visible)'))hide()},240);
  }
  for(const el of [box,tip]){
   el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show()});
   el.addEventListener('pointerleave',leave);
  }
  box.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))show()});
  box.addEventListener('focusout',e=>{if(!box.contains(e.relatedTarget))leave()});
  button.onclick=()=>{if(pinned)hide();else{pinned=true;show()}};
  preset.addEventListener('change',()=>{if(!tip.hidden)show()});
  document.addEventListener('pointerdown',e=>{if(!tip.hidden&&!box.contains(e.target)&&!tip.contains(e.target))hide()},true);
  document.addEventListener('keydown',e=>{if(!tip.hidden&&(e.key==='Escape'||(pinned&&e.key==='Tab')))hide()});
  window.addEventListener('resize',place);
  window.addEventListener('scroll',e=>{if(!tip.hidden&&e.target!==tip)hide()},true);
  card.addEventListener('toggle',()=>{if(!card.open)hide()});
 }
 initPresetInfo();
 const suggest=key=>level===null?'0':decimal(thresholds[key][level]);
 function chip(el,txt){if(el.textContent!==txt)el.textContent=txt}
 const fields=definitions.map(([key,name,side,description,unit='%'])=>{
  const row=document.createElement('div');row.className='no-rule';
  const label=key==='eitherRisk'?'<select aria-label="Bodenrisiko im WSG" class="no-soil">'+Object.entries(soils).map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select>':'<label for="no-'+key+'">'+name+'</label>';
  row.innerHTML=`<input type="checkbox" id="no-${key}" aria-label="${name}"><div class="no-name">${label}<small hidden></small></div>
   <select class="no-dir" aria-label="Grenzrichtung für ${name}"><option value="min">≥</option><option value="max">≤</option></select>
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
  dir.value=side;val.value=suggest(key);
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
   preset.value='custom';
   if(check.checked)search.setRules([rule(f)]);
  }
  note.onclick=()=>{if(val.disabled)TopicCards.reveal(f.key)};
  dir.onchange=edit;
  val.oninput=edit;
  check.onchange=()=>search.setRules([rule(f)]);
  if(soil)soil.onchange=()=>{
   const old=f.key;f.key=soil.value;
   if(preset.value!=='custom')val.value=suggest(f.key);
   check.setAttribute('aria-label',soils[f.key]);
   f.updateStepper();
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
 function choosePreset(){
  level=preset.value==='custom'?null:Number(preset.value);
  for(const f of fields){
   if(level!==null)f.dir.value=f.side;
   f.val.value=suggest(f.key);
   f.updateStepper();
  }
  apply(false);
 }
 preset.onchange=choosePreset;
 $('noZero').onclick=choosePreset;
 $('noAll').onclick=()=>apply(true);
 $('noClear').onclick=()=>search.setRules(fields.map(f=>({key:f.key,remove:true})));
 $('noTable').onclick=()=>search.showMatches();
 $('noExtras').onclick=e=>{if(e.target.dataset.extra)TopicCards.reveal(e.target.dataset.extra)};
 let lastReport;
 function sync(rows,report){
  source=rows;lastReport=report;
  const byKey=new Map(rows.map((r,i)=>[r.key,{r,error:report.errors[i]}]));
  const total=report.all.length,n=report.matching.length,unknown=report.unknown.length;
  const active=rows.length&&report.valid;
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
    if(f.dir.value!==f.side||C.number(f.val.value)!==C.number(suggest(f.key))||two)preset.value='custom';
    if(item.error)hint=item.error;
    else if(two)hint='bis '+decimal(r.max)+' · Im Thema ändern ↗';
   }
   f.updateStepper();
   f.note.hidden=!hint;chip(f.note,hint);
  }
  const others=rows.filter(r=>!fields.some(f=>f.key===r.key));
  $('noExtras').hidden=!others.length;
  $('noExtras').innerHTML=others.length?'Weitere Filter: '+others.map(r=>'<button class="text-btn" type="button" data-extra="'+esc(r.key)+'">'+esc(T.specs[r.key].title)+' ↗</button>').join(''):'';
  $('noClear').disabled=!fields.some(f=>f.check.checked);
  $('noAll').disabled=fields.every(f=>f.check.checked);
  $('noHint').textContent=active&&!n?'Kein Treffer. Grenze lockern oder ein Kriterium abwählen.':'WSG = Wasserschutzgebiet · NSG = Naturschutzgebiet';
  keyBox.hidden=!active;
  if(active){
   const key=criteriaKey(report.rules);
   keyBox.firstElementChild.innerHTML='<i></i>'+n+(n===1?' Kreis':' Kreise')+' · '+key.title+(unknown?'<i class="unknown"></i>'+unknown+' offen':'');
   keyBox.lastElementChild.innerHTML='<table aria-label="Aktive Kreiskriterien"><tbody>'+key.entries.map(r=>'<tr><th scope="row">'+esc(r.label)+'</th><td>'+esc(r.value)+'</td></tr>').join('')+'</tbody></table>'+
    key.notes.map(note=>'<small>'+esc(note)+'</small>').join('');
  }else keyBox.open=false;
 }
 window.NocsPanel={sync,reset:()=>{
  level=1;preset.value='1';
  for(const f of fields){
   if(f.soil){f.key=f.soil.value='eitherRisk';f.check.setAttribute('aria-label',f.name)}
   f.dir.value=f.side;f.val.value=suggest(f.key);f.updateStepper();
  }
 }};
 // An explicitly opened demonstration must not overwrite previously saved filters.
 if(location.hash==='#nocsps-weit'||location.hash==='#nocsps-hoch'){
  card.open=true;level=location.hash==='#nocsps-hoch'?2:0;preset.value=String(level);
  for(const f of fields)f.val.value=suggest(f.key);
  apply(true,false);
 }else{
  if(location.hash==='#nocsps')card.open=true;
  search.update();
 }
})();
