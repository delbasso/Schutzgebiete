'use strict';
(() => {
const T=window.Transfer,C=window.RegionSearchCore,specs=T.specs,keys=Object.keys(specs).filter(k=>k!=='none');
let page=0,storageKey='schutzgebiete-region-search-v1';let rows=[],saved=new Set(),storageOK=true,report=null,dialogMode='results',resultMode='match',sortKey='name',descending=false,previous=[];
let savedCriteria,savedWeights;
function readSelection(){
 previous=[];saved=new Set();savedCriteria=null;savedWeights=null;
 try{const old=JSON.parse(localStorage.getItem(storageKey)||'{}');savedWeights=old.weights;savedCriteria=Array.isArray(old.criteria)&&old.criteria.some(k=>KreisRang.keys.includes(k))?old.criteria:null;previous=Array.isArray(old.rows)?old.rows.slice(0,keys.length).map(r=>({classFilter:r.classFilter===true&&!r.q,strictMin:r.strictMin===true&&!r.q,q:['low','midlow','midhigh','high'].includes(r.q)?r.q:'',key:keys.includes(r.key)?r.key:'',min:String(r.min??'').slice(0,30),max:String(r.max??'').slice(0,30)})).filter(r=>r.key):[];saved=new Set(Array.isArray(old.saved)?old.saved.filter(x=>/^(?:county:\d{5}|gemeinde:\d{8})$/.test(x)):[])}catch{storageOK=false}
}
readSelection();
const ui=document.querySelector('.controls');
const restore=document.createElement('button');
restore.id='restoreFilters';restore.className='text-btn';restore.type='button';restore.hidden=!previous.length;
restore.textContent='Letzte Filter laden ('+previous.length+')';
$('showSavedRow').after(restore);
restore.onclick=()=>{
 if(previous.some(r=>r.key==='overallRank'))KreisRang.select(savedCriteria||KreisRang.keys,savedWeights);
 rows=previous.map(r=>({...r}));rows.forEach(preset);drawRows();refresh();
 window.TopicCards?.reveal(rows[0]?.key);
};

document.querySelector('label[for="transferMetric"]').hidden=true;$('transferMetric').hidden=true;
document.querySelector('label[for="standortTheme"]').textContent='Standortkarte · visuell prüfen';

function persist(filters=false){
 if(filters){savedCriteria=KreisRang.selected;savedWeights=KreisRang.weights;previous=rows.map(r=>({...r}))}
 try{localStorage.setItem(storageKey,JSON.stringify({rows:previous,criteria:savedCriteria,weights:savedWeights,saved:[...saved]}))}catch{storageOK=false}
}
const fmt=(n,d=2)=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:d}).format(n);
function name(c){return c.name+' · '+c.kind+(c.ags?' · '+c.parent.name+' · '+c.ags:'')}
function val(c,k){const v=T.value(c,k);return v==null||!Number.isFinite(v)?null:v}
function valueHTML(c,k){const v=val(c,k);return v===null?'<span class="search-missing" title="Keine Daten">–</span>':`<span title="Wert: ${esc(fmt(v,9))}">${fmt(v,['perHead','farms','middle','upper'].includes(k)?0:2)}</span>`}
function bounds(r){if(r.strictMin)return 'mehr als '+fmt(r.min,9)+(r.max===null?'':' bis einschließlich '+fmt(r.max,9))+' '+specs[r.key].unit;return (r.min!==null&&r.max!==null?fmt(r.min,9)+' bis '+fmt(r.max,9):r.min!==null?'mindestens '+fmt(r.min,9):'höchstens '+fmt(r.max,9))+' '+specs[r.key].unit}
function ruleText(r){
 if(r.key==='overallRank')return 'Bundesplatz '+bounds(r).replace(/ Platz$/,'')+' · '+KreisRang.description();
 if(r.classFilter)return 'Fusariengefährdung · Winterweizen im WSG (JKI 1999) · '+(r.max===0?'höchstens mittel, vollständig bewertet':'stark oder sehr stark auf mindestens einer Teilfläche');
 return specs[r.key].title+': '+bounds(r)+' · '+T.metricYear(r.key)}
function context(){return GeoScope.name()+' · '+definition().title}
let baseStamp='';
function stamp(){return D.root+'|'+state.definition+'|'+GeoScope.name()+'|'+(D.municipal?$('districtChoice').value:'')}
function limits(k){
 const stats=C.quartiles(GeoScope.counties().map(c=>val(c,k)));
 if(!stats)return [];
  const ids=['low','midlow','midhigh','high'];
  return stats.ranges.map(([lo,hi],i)=>[ids[i],'Q'+(i+1)+' · '+(i===0?'unten bis '+fmt(hi,4):i===3?'oben ab '+fmt(lo,4):fmt(lo,4)+' bis '+fmt(hi,4)),lo,hi]);
}
function preset(r){
 if(!r.q)return;
 r.strictMin=false;
 const q=limits(r.key).find(x=>x[0]===r.q);
  const num=x=>x===''?'':x.toLocaleString('de-DE',{maximumSignificantDigits:17,useGrouping:false});
 r.min=q?num(q[2]):'';r.max=q?num(q[3]):'';if(!q)r.q='';
}
// Both the topic controls and the compact selection edit these same rows.
function setRules(changes,remember=true){
 for(const change of changes){
  if(!keys.includes(change.key))continue;
  const i=rows.findIndex(r=>r.key===change.key);
  if(change.remove){if(i>=0)rows.splice(i,1);continue}
  const row={key:change.key,classFilter:change.classFilter===true,strictMin:change.strictMin===true,min:String(change.min??''),max:String(change.max??''),q:''};
  if(i<0)rows.push(row);else rows[i]=row;
 }
 if(remember)persist(true);drawRows();refresh();
}
function addCriterion(key){
 if(!keys.includes(key))return;
 let i=rows.findIndex(r=>r.key===key);
 if(i===-1){
  i=rows.length;rows.push({key,min:'',max:'',q:''});persist(true);drawRows();refresh();
 }
 window.TopicCards?.reveal(key);
 $('rulePreset'+i).focus();
}
function updateBase(){
 if(baseStamp===stamp())return;
 baseStamp=stamp();rows.forEach(preset);drawRows();
}

function compute(){const v=C.validate(rows,specs);const all=GeoScope.counties().map(c=>({c,status:v.valid?C.status(v.rules,k=>val(c,k)):'draft'}));return {...v,all,matching:all.filter(x=>x.status==='match'),unknown:all.filter(x=>x.status==='unknown')}}
function drawRows(){
 const ranked=rows.some(row=>row.key==='overallRank');
 if(ranked&&!drawRows.wasRanked){sortKey='overallRank';descending=false;resultMode='match';page=0}
 if(!ranked&&sortKey==='overallRank'){sortKey='name';descending=false}
 drawRows.wasRanked=ranked;
 ui.querySelectorAll('.search-rule').forEach(el=>el.remove());
 restore.hidden=!previous.length||!!rows.length;
 restore.textContent='Letzte Filter laden ('+previous.length+')';
 rows.forEach((r,i)=>$('filter-'+r.key)?.insertAdjacentHTML('beforeend',`<div class="search-rule ${r.q?'preset-rule':''}" data-rule="${i}"><div class="rule-name" id="ruleKey${i}">${r.classFilter?'Fusarienfilter · NOcsPS':'Grenzwerte'}</div><button data-remove-rule="${i}" class="rule-remove" aria-label="Filter für ${esc(specs[r.key].title)} entfernen">×</button><select id="rulePreset${i}" aria-label="Quartil für ${esc(specs[r.key].title)}" data-preset="${i}"><option value="">${limits(r.key).length?'Quartil wählen / freie Grenzen':'Unter 4 Werten · frei eingeben'}</option>${limits(r.key).map(([v,t])=>`<option value="${v}" ${r.q===v?'selected':''}>${esc(t)}</option>`).join('')}</select><label>${r.strictMin?'Mehr als':'Mindestens'}<input id="ruleMin${i}" data-rule-min="${i}" type="text" inputmode="decimal" maxlength="30" placeholder="offen" value="${esc(r.min)}" aria-describedby="ruleError${i}"></label><label>Höchstens<input id="ruleMax${i}" data-rule-max="${i}" type="text" inputmode="decimal" maxlength="30" placeholder="offen" value="${esc(r.max)}" aria-describedby="ruleError${i}"></label><small class="rule-unit" id="ruleUnit${i}">${r.key?esc(specs[r.key].unit+' · '+T.metricYear(r.key)):''}</small><small class="rule-error" id="ruleError${i}"></small><button class="text-btn rule-results" type="button" data-results id="ruleResults${i}"></button></div>`));
 window.TopicCards?.sync();
}
function mapOutlines(){
 const svg=$('map');svg.querySelector('#searchOutlines')?.remove();const g=svgEl('g',{id:'searchOutlines','pointer-events':'none'});
 const active=report.valid&&report.rules.length>0;
 if(active)g.setAttribute('data-active','true');
 const ranked=active&&report.rules.some(r=>r.key==='overallRank');
 if(active&&report.unknown.length){
  const defs=svgEl('defs'),pattern=svgEl('pattern',{id:'searchMissing',width:5,height:5,patternUnits:'userSpaceOnUse'});
  pattern.append(svgEl('rect',{width:5,height:5,fill:matchStyle.fill,'fill-opacity':matchStyle.opacity/100*matchStyle.openRatio}),
   svgEl('path',{d:'M0 5L5 0',stroke:matchStyle.openStroke,'stroke-opacity':.42,'stroke-width':.65}));
  defs.append(pattern);g.append(defs);
 }
 for(const x of report.all){const marked=$('showSaved').checked&&saved.has(T.cid(x.c.id)),match=active&&x.status==='match';
  if(active){
   const attrs={d:x.c.path,'fill-rule':'evenodd','vector-effect':'non-scaling-stroke'};
   if(match){
    g.append(svgEl('path',{...attrs,fill:'none',stroke:'#fff','stroke-width':4.5,'stroke-linejoin':'round'}),
     svgEl('path',{...attrs,fill:matchStyle.fill,'fill-opacity':matchStyle.opacity/100,stroke:matchStyle.stroke,'stroke-width':2.5,'stroke-linejoin':'round','data-search-match':x.c.id,...(ranked&&!D.municipal?{'data-place-rank':val(x.c,'overallRank'),'data-at':x.c.anchor.join(',')}:{})}));
   }else if(x.status==='unknown')g.append(svgEl('path',{...attrs,fill:'url(#searchMissing)',stroke:matchStyle.openStroke,'stroke-width':1.2,'stroke-dasharray':'4 2','data-search-unknown':x.c.id}));
  }
  if(marked)g.append(svgEl('path',{d:x.c.path,fill:'none',stroke:'#9a6018','stroke-width':2.8,'stroke-dasharray':'5 3','vector-effect':'non-scaling-stroke','data-search-saved':x.c.id}));
 }
 svg.insertBefore(g,svg.querySelector('[data-layer="countyNames"],[data-layer="cities"],#transferPoints,#stateFocus'));
 $('showSavedRow').hidden=!saved.size;
 if(!saved.size)$('showSaved').checked=false;
 $('showSavedRow').querySelector('span').textContent=(D.municipal?'Gemerkte Gemeinden anzeigen (':'Gemerkte Kreise anzeigen (')+saved.size+')';
}
function refresh(){
 updateBase();
 report=compute();
 rows.forEach((r,i)=>{const err=(!r.min&&!r.max)?'':report.errors[i]||'';$('ruleError'+i).textContent=err;$('ruleError'+i).hidden=!err;$('ruleKey'+i).title=r.key?specs[r.key].title:'';$('ruleUnit'+i).textContent=r.key?specs[r.key].unit+' · '+T.metricYear(r.key):'';for(const id of ['ruleKey','ruleMin','ruleMax'])$(id+i).setAttribute('aria-invalid',err?'true':'false')});
 for(let i=0;i<rows.length;i++){
  const b=$('ruleResults'+i);
  b.hidden=!report.valid;
  b.textContent=report.matching.length+' von '+report.all.length+(D.municipal?' Gemeinden · Tabelle ↗':' Kreisen · Tabelle ↗');
 }

 const county=D.counties.find(c=>c.id===state.region);$('regionSave')?.remove();
 if(county){const b=document.createElement('button');b.id='regionSave';b.className='text-btn';b.textContent=saved.has(T.cid(county.id))?'★ Gemerkt':'☆ Region merken';b.setAttribute('aria-pressed',String(saved.has(T.cid(county.id))));b.onclick=()=>toggle(county.id);$('transferSummary').querySelector('.section-title').append(b)}
 if($('transferCompare')){$('transferCompare').textContent='Tabelle ↗';$('transferCompare').title=D.municipal?'Gemeindevergleich':'Kreisvergleich';$('transferCompare').onclick=()=>open('results')}
 mapOutlines();window.LayerOpacity?.sync();window.NocsPanel?.sync(rows,report);window.AtlasViews?.refresh();
 $('exportQuality').onchange?.();
}
function toggle(id){const k=T.cid(id);saved.has(k)?saved.delete(k):saved.add(k);persist();refresh()}
function sorted(list){return [...list].sort((a,b)=>{if(sortKey==='name')return (descending?-1:1)*name(a.c).localeCompare(name(b.c),'de');const av=val(a.c,sortKey),bv=val(b.c,sortKey);if(av===null||bv===null)return av===bv?name(a.c).localeCompare(name(b.c),'de'):av===null?1:-1;return (descending?-1:1)*(av-bv)||name(a.c).localeCompare(name(b.c),'de')})}
function statusLabel(s){return {match:report.rules.length?'Alle Grenzen erfüllt':'Keine Grenzen gesetzt',unknown:'Offene Daten',outside:'Außerhalb der Grenzen',draft:'Filter unvollständig'}[s]}
function conditions(){return report.valid&&report.rules.length?`<details class="search-conditions"><summary>${report.rules.length} aktive Filter</summary><ul>${report.rules.map(r=>`<li>${esc(ruleText(r))}</li>`).join('')}</ul></details>`:!report.valid?'<p>Filter unvollständig.</p>':''}
// Compact headings are local to the comparison. Exports keep the source labels.
const shortTitles={
 overlapHa:'Ackerland in NSG und WSG',overlapShare:'Ackerland in NSG und WSG',
 grainMaize:'Getreide + Silomais',grain:'Getreide inkl. Körnermais + CCM',
 perHead:'Einkommen pro Kopf',popAvg:'Einwohner im Jahresmittel',
 farms:'Landw. Betriebe',farmSize:'Ø Betriebsgröße',
 rootsArable:'Hackfrüchte + Raps im WSG',breadArable:'Weizen + Winterroggen im WSG',
 yield5:'Winterweizenertrag (5 Jahre)'
};
function columnLabel(key,partial=false){
 const spec=specs[key];
 const full=spec.title.replace(/ · ha$/,'');
 const label=partial?'Platz der Auswahl':shortTitles[key]||full
  .replace('Natur- oder Wasserschutzgebieten','NSG oder WSG')
  .replace(/Wasserschutzgebiete[n]?/g,'WSG').replace(/Naturschutzgebiete[n]?/g,'NSG')
  .replace(' / Ackerkulturen im WSG',' im WSG');
 const unit=['grainMaize','grain'].includes(key)?'% des Ackerlands':spec.unit.replace('% der kartierten Ackerkulturen im WSG','% des WSG-Ackers')
  .replace('% des auswertbaren WSG-Ackers','% des bewerteten WSG-Ackers');
 const details=['overlapHa','overlapShare'].includes(key)?'Ackerland, das zugleich in einem Naturschutzgebiet und einem Wasserschutzgebiet liegt':partial?'Platz nach den ausgewählten Kriterien':full;
 const year=T.metricYear(key);
 const meta=key==='overallRank'?year:unit+' · '+year;
 return '<span title="'+esc(details+' ('+spec.unit+', '+year+')')+'">'+esc(label)+'</span><small>'+esc(meta)+'</small>';
}
function results(){
 const plural=D.municipal?'Gemeinden':'Kreise';
 const available=new Set(keys.filter(k=>report.all.some(x=>val(x.c,k)!==null)));
 if(sortKey!=='name'&&!available.has(sortKey))sortKey='name';
 const sortOptions=[...Regional.catalogue(specs)].map(([group,groupKeys])=>{
  const options=groupKeys.filter(k=>available.has(k)).map(k=>'<option value="'+k+'" '+(sortKey===k?'selected':'')+'>'+esc(k==='overallRank'&&KreisRang.indices.length<5?'Platz der Auswahl':specs[k].title)+'</option>').join('');
  return options?'<optgroup label="'+esc(group)+'">'+options+'</optgroup>':'';
 }).join('');
 const names=new Set(),duplicates=new Set();
 for(const c of D.counties){if(names.has(c.name))duplicates.add(c.name);names.add(c.name)}
 if(!report.rules.length||resultMode==='unknown'&&!report.unknown.length)resultMode='match';
 const cols=[...new Set([...report.rules.map(r=>r.key),...(sortKey!=='name'?[sortKey]:[]),...(T.selectedMetric()!=='none'?[T.selectedMetric()]:[])])];if(!cols.length)cols.push('overlapHa','grainMaize','density');
 const rankColumns=report.rules.some(r=>r.key==='overallRank')?KreisRang.indices:[];
 const rankHeaders=rankColumns.map(i=>'<th scope="col" title="'+esc(specs[KreisRang.keys[i]].title.replace(/ · ha$/,''))+'">'+esc(KreisRang.labels[i])+'<small>'+(D.municipal?'Kreis · ':'')+KreisRang.criteria[i][1]+' · Einzelrang</small></th>').join('');
 function rankCells(c){
  if(!rankColumns.length)return '';
  const row=KreisRang.lookup((c.parent||c).id.slice(-5));
  return rankColumns.map(i=>{
   const v=row?.values[i], rank=row?.ranks[i];
   const base=i===2&&row?.base?' ('+row.hits+'/'+row.base+')':'';
   const raw=v==null?'–':fmt(v)+base;
   return '<td>'+raw+(rank?'<small>Rang '+fmt(rank)+'</small>':'')+'</td>';
  }).join('');
 }
 const full=sorted(report.all.filter(x=>resultMode==='all'||x.status===(resultMode==='unknown'?'unknown':'match')));
 const size=D.municipal?150:Math.max(full.length,1);
 page=Math.max(0,Math.min(page,Math.ceil(full.length/size)-1));
 const list=full.slice(page*size,(page+1)*size);
 const pages=full.length>size?'<div class="mun-pages"><button data-turn="-1" '+(!page?'disabled':'')+'>‹ Zurück</button><span>'+(page*size+1)+'–'+(page*size+list.length)+' von '+full.length+' Gemeinden</span><button data-turn="1" '+((page+1)*size>=full.length?'disabled':'')+'>Weiter ›</button><small>CSV · gesamte Auswahl</small></div>':'';
 return `<div class="search-toolbar"><label ${report.rules.length?'':'hidden'}>Anzeige<select id="searchResultMode"><option value="match" ${resultMode==='match'?'selected':''}>${report.rules.length?'Treffer':'Alle '+plural} (${report.matching.length})</option>${report.unknown.length?'<option value="unknown" '+(resultMode==='unknown'?'selected':'')+'>Offene Daten ('+report.unknown.length+')</option>':''}${report.rules.length?'<option value="all" '+(resultMode==='all'?'selected':'')+'>Alle '+plural+' ('+report.all.length+')</option>':''}</select></label>${report.rules.length?'':'<span>'+report.all.length+' '+plural+'</span>'}<label>Sortierung<select id="searchSort"><option value="name">${D.municipal?'Gemeindename':'Kreisname'}</option>${sortOptions}</select></label><button id="searchDirection" aria-label="Sortierrichtung ändern">${descending?'Absteigend ↓':'Aufsteigend ↑'}</button><button id="selectionCSV">Auswahl CSV ↓</button><button id="searchCSV">Alle Werte CSV ↓</button><button data-dialog-mode="saved">Merkliste (${saved.size}) ↗</button></div>${pages}<div class="search-table-wrap"><table class="search-results"><thead><tr><th scope="col">${D.municipal?'Gemeinde · Kreis':'Kreis'}</th><th scope="col">Merken</th>${cols.map(k=>`<th scope="col">${columnLabel(k,k==='overallRank'&&rankColumns.length>0&&rankColumns.length<5)}</th>`).join('')}${rankHeaders}${report.rules.length&&resultMode==='all'?'<th scope="col">Status</th>':''}</tr></thead><tbody>${list.map(({c,status})=>`<tr><th scope="row"><button data-show-region="${esc(c.id)}">${esc(c.name)}${c.ags?'<small>'+esc(c.parent.name)+' · '+c.ags+'</small>':duplicates.has(c.name)?' · '+esc(c.kind):''}</button></th><td><button data-save-region="${esc(c.id)}" aria-pressed="${saved.has(T.cid(c.id))}" aria-label="${esc(c.name)} ${saved.has(T.cid(c.id))?'nicht mehr merken':'merken'}">${saved.has(T.cid(c.id))?'★':'☆'}</button></td>${cols.map(k=>`<td>${valueHTML(c,k)}</td>`).join('')}${rankCells(c)}${report.rules.length&&resultMode==='all'?'<td>'+statusLabel(status)+'</td>':''}</tr>`).join('')}</tbody></table></div>${list.length?'':`<p class="search-empty">${resultMode==='unknown'?'Keine '+plural+' mit offenen Daten in dieser Auswahl.':'Keine '+plural+' erfüllen diese Kombination. Grenzen anpassen oder einzelne Kriterien entfernen.'}</p>`}`;
}
function comparison(){
 const list=report.all.filter(x=>saved.has(T.cid(x.c.id))).sort((a,b)=>name(a.c).localeCompare(name(b.c),'de')),outside=saved.size-list.length;
 const cols=[...new Set([...report.rules.map(r=>r.key),...(T.selectedMetric()!=='none'?[T.selectedMetric()]:[]),...keys.filter(k=>list.some(x=>val(x.c,k)!==null))])];
 return `<div class="search-toolbar"><button data-dialog-mode="results">Zur Ergebnisliste ↗</button><button id="selectionCSV" ${list.length&&report.valid?'':'disabled'}>Indikatoren CSV ↓</button><button id="searchCSV" ${list.length?'':'disabled'}>Vergleich CSV ↓</button></div><p>${list.length} ${D.municipal?(list.length===1?'gemerkte Gemeinde':'gemerkte Gemeinden'):(list.length===1?'gemerkter Kreis':'gemerkte Kreise')} in ${esc(GeoScope.name())}.${outside?` ${outside} weitere liegen außerhalb dieser Ansicht. <button id="savedGermany" class="text-btn">Deutschlandansicht öffnen ↗</button>`:''} </p>${list.length?`<div class="search-table-wrap"><table class="search-comparison"><thead><tr><th scope="col">Kennwert</th>${list.map(({c})=>`<th scope="col"><button data-show-region="${esc(c.id)}">${esc(name(c))}</button><button class="text-btn" data-save-region="${esc(c.id)}" aria-label="${esc(c.name)} aus Merkliste entfernen">Entfernen ×</button></th>`).join('')}</tr></thead><tbody>${report.rules.length?'<tr><th scope="row">Filter</th>'+list.map(x=>'<td>'+statusLabel(x.status)+'</td>').join('')+'</tr>':''}${cols.map(k=>`<tr><th scope="row">${columnLabel(k)}</th>${list.map(({c})=>`<td>${valueHTML(c,k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p class="search-empty">Mit ☆ in der Ergebnisliste speichern.</p>'}`;
}
function renderDialog(){
 $('tableRankPDF').hidden=true;
 $('searchTitle').textContent=dialogMode==='saved'?'Gemerkte Regionen vergleichen':D.municipal?'Gemeindevergleich':'Kreisvergleich';
 if(!report.valid&&dialogMode==='results'){$('searchBody').innerHTML='<p>Unvollständige Filter auf der Karte ergänzen oder entfernen.</p>';return}
 const notes='<details class="table-notes"><summary>Hinweise zum Vergleich</summary><p>'+esc(context())+' · – = keine Daten</p><p>WSG steht für Wasserschutzgebiet. Bei Boden und Erosion auch die Datenabdeckung prüfen. Fehlende Werte bleiben offen. Für die Filter gelten ungerundete Werte.</p><p>Bei „Offene Daten“ fehlt mindestens ein benötigter Wert. Kein bekannter Wert widerspricht den Grenzen.</p><p>'+(storageOK?'Die Merkliste bleibt in diesem Browser gespeichert.':'Die Auswahl bleibt nur in dieser Sitzung erhalten.')+'</p></details>';
 const rankNote=report.rules.some(r=>r.key==='overallRank')?'<p style="font-size:12px;margin:3px 0 6px">Bundesrang · '+esc(KreisRang.description())+(KreisRang.indices.includes(0)?' · LBM 2021':'')+(KreisRang.indices.includes(2)?(KreisRang.indices.length===1?' · nur Kreise mit PSM-Daten':' · fehlende PSM-Werte zählen als 0 %'):'')+'</p>':'';
 $('tableRankPDF').hidden=!rankNote||D.municipal||dialogMode!=='results'||resultMode!=='match'||!report.matching.length;
 $('searchBody').innerHTML=rankNote+(dialogMode==='saved'?comparison():results())+conditions()+notes;
}
function open(mode){dialogMode=mode;report=compute();if(mode==='results'&&!report.valid){toast('Bitte zuerst die Filter vervollständigen.');return}window.AtlasViews.compare()}
function dialogList(){return dialogMode==='saved'?report.all.filter(x=>saved.has(T.cid(x.c.id))):sorted(report.all.filter(x=>resultMode==='all'||x.status===(resultMode==='unknown'?'unknown':'match')));}
function csv(){
 const list=dialogList();
 const matrix=[[D.municipal?'Gemeinde':'Kreis',D.municipal?'Gemeindeschlüssel':'Kreisschlüssel','Ansicht','Datengrundlage','Auswahlstatus','Grenzwerte (UND)','Quellen der neuen Kreisindikatoren',...keys.map(k=>specs[k].title+' ['+specs[k].unit+'; '+T.metricYear(k)+']')],...list.map(({c,status})=>[name(c),c.ags||T.cid(c.id).slice(7),GeoScope.name(),definition().title,statusLabel(status),report.rules.map(ruleText).join(' UND '),Regional.credits(keys).join(' · '),...keys.map(k=>val(c,k)??'Keine Daten')])];
 const quote=v=>'"'+String(typeof v==='number'?String(v).replace('.',','):v).replaceAll('"','""')+'"';
 download(new Blob(['\ufeff'+matrix.map(r=>r.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),`Regionen_${dialogMode}_${D.root}_${state.definition}.csv`);
}
ui.addEventListener('change',e=>{if(e.target.dataset.preset===undefined)return;const i=+e.target.dataset.preset,r=rows[i];r.q=e.target.value;r.classFilter=false;r.strictMin=false;if(r.q)preset(r);else{r.min='';r.max=''}persist(true);drawRows();refresh()});
ui.addEventListener('input',e=>{for(const field of ['min','max']){const i=e.target.dataset[field==='min'?'ruleMin':'ruleMax'];if(i!==undefined){rows[+i].q='';rows[+i].classFilter=false;$('ruleKey'+i).textContent='Grenzwerte';$('rulePreset'+i).value='';rows[+i][field]=e.target.value;persist(true);refresh();break}}});
ui.addEventListener('click',e=>{const b=e.target.closest('[data-remove-rule]');if(b){rows.splice(+b.dataset.removeRule,1);persist(true);drawRows();refresh()}});
ui.addEventListener('click',e=>{if(e.target.closest('[data-results]')){resultMode='match';open('results')}});
$('showSaved').onchange=refresh;
function clearFilters(){if(rows.length){rows=[];drawRows();refresh()}}

$('searchBody').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.turn){page+=Number(b.dataset.turn);renderDialog();return}
 if(b.dataset.saveRegion){toggle(b.dataset.saveRegion);return}
 if(b.dataset.showRegion){chooseRegion(b.dataset.showRegion);return}
 if(b.dataset.dialogMode){open(b.dataset.dialogMode);return}
 if(b.id==='searchDirection'){descending=!descending;renderDialog()}
 if(b.id==='searchCSV')csv();
 if(b.id==='selectionCSV')window.IndicatorCSV.save('regions',dialogMode,dialogList().map(x=>x.c.id),dialogMode==='results'?(sortKey!=='name'?[sortKey]:!report.rules.length&&T.selectedMetric()==='none'?['overlapHa','grainMaize','density']:[]):[]);
 if(b.id==='savedGermany'){if(D.municipal)chooseRegion('DE',true,false);else{$('scope').value='DE';await switchScope('DE')}open('saved')}
});
$('searchBody').addEventListener('change',e=>{if(e.target.id==='searchResultMode'){page=0;resultMode=e.target.value;renderDialog()}if(e.target.id==='searchSort'){page=0;sortKey=e.target.value;renderDialog()}});
function exportData(){report=compute();return {scope:GeoScope.name(),definition:definition().title,valid:report.valid,rules:report.valid?report.rules.map(r=>({...r,title:specs[r.key].title,unit:specs[r.key].unit,year:T.metricYear(r.key),label:ruleText(r)})):[],matches:report.valid&&report.rules.length?report.matching.length:null,unknown:report.unknown.length,saved:report.all.filter(x=>saved.has(T.cid(x.c.id))).map(x=>({id:x.c.id,name:name(x.c)}))}}
function exportLines(){const d=exportData();if(!$('showSaved').checked)d.saved=[];if(!d.rules.length&&!d.saved.length)return [];return [d.rules.length?`Umrandung: ${d.matches} ${D.municipal?'Gemeinden':'Kreise'} erfüllen alle ${d.rules.length} Grenzen · ${d.unknown} mit offenen Daten.`:d.valid?'Keine Suchgrenzen gesetzt.':'Filter unvollständig – keine Treffer markiert.',...(d.saved.length?[`Gestrichelt: ${d.saved.length} gemerkte ${D.municipal?'Gemeinden':'Kreise'} in dieser Ansicht.`]:[]),...d.rules.map(r=>r.label)]}
const oldRefresh=T.refresh,oldMethods=T.methodsHTML,oldExport=T.exportInfo;
T.refresh=()=>{oldRefresh();refresh()};T.methodsHTML=()=>`<h3>Eigene Kriterien und Regionenvergleich</h3><p>In den Themenfiltern werden Quartile je Kriterium aus allen vorhandenen Kreiswerten der gewählten Gebietskulisse ohne Vorfilter berechnet. Die sortierten Werte werden an den gerundeten Rangpositionen für 25, 50 und 75 Prozent geteilt. Unten und oben bleibt je eine Grenze offen. Unter vier gültigen Werten stehen nur freie Grenzen zur Verfügung. Bei Gebietswechsel werden Quartile neu bestimmt, freie Grenzen bleiben fest. Gleiche Werte an den Grenzen können mehreren Quartilen angehören. Alle Grenzen gelten gleichzeitig. ≥ und ≤ schließen den Grenzwert ein, > schließt ihn aus. Die bundesweiten NOcsPS-Quartile sind separat erläutert. Der Gesamtplatz ergibt sich aus den bundesweit verglichenen Einzelrängen und den gewählten Gewichten. Zusätzliche Filter verändern den Platz nicht. Ein Kreis mit mindestens einer nachweislich verletzten Grenze liegt außerhalb der Auswahl. Wenn keine bekannte Grenze verletzt wird, aber ein benötigter Wert fehlt, steht er unter „Offene Daten“. Sortierung und Farbgebung verändern die Filter nicht. Verglichen wird innerhalb der aktuellen Ansicht und Datengrundlage; ein Wechsel berechnet die Ergebnisse neu. Merkliste und letzte Grenzwerte bleiben im Browser gespeichert. Die Karte startet ohne aktive Filter. Über „Orientierung“ lassen sich die letzten Filter wieder laden. Die Standortkarten dienen der Orientierung. Für die Ährenfusariose gibt es zusätzlich filterbare Flächenanteile im Kreis und auf Winterweizen im Wasserschutzgebiet.</p>`+oldMethods();T.exportInfo=()=>({...oldExport(),search:exportData()});
function changeLevel(){
 storageKey=D.municipal?'schutzgebiete-municipal-search-v1':'schutzgebiete-region-search-v1';
 readSelection();page=0;baseStamp='';dialogMode='results';resultMode='match';
 $('showSaved').checked=false;
}
// Evaluate the current search against another set of national ranks without mutating the map.
function rankSnapshot(data){
 const v=C.validate(rows,specs);
 if(!v.valid||D.municipal||!v.rules.some(r=>r.key==='overallRank'))return [];
 return GeoScope.counties().filter(c=>C.status(v.rules,k=>k==='overallRank'?data.rows.get(c.id)?.place??null:val(c,k))==='match')
  .map(c=>data.rows.get(c.id)).filter(r=>r?.place).sort((a,b)=>a.place-b.place||a.c.name.localeCompare(b.c.name,'de'));
}
window.RegionSearch={rankSnapshot,showRanking:()=>{sortKey='overallRank';descending=false;resultMode='match';page=0;open('results')},changeLevel,setRules,showMatches:()=>{resultMode='match';open('results')},update:refresh,clear:clearFilters,add:addCriterion,chosen:()=>rows.map(r=>r.key),renderTable:()=>{report=compute();renderDialog()},exportLines,exportHeight:()=>Math.max(1600,1570+exportLines().length*22+40)};
window.addEventListener('atlascontext',refresh);
drawRows();refresh();

})();
