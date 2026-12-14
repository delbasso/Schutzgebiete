'use strict';
(() => {
const T=window.Transfer,C=window.RegionSearchCore,specs=T.specs,keys=Object.keys(specs).filter(k=>k!=='none');
const storageKey='schutzgebiete-region-search-v1';let rows=[],saved=new Set(),storageOK=true,report=null,dialogMode='results',resultMode='match',sortKey='name',descending=false,bootContext=null,bootPending=true,restoring=false;
try{const old=JSON.parse(localStorage.getItem(storageKey)||'{}');bootContext=old.context;rows=Array.isArray(old.rows)?old.rows.slice(0,keys.length).map(r=>({key:keys.includes(r.key)?r.key:'',min:String(r.min??'').slice(0,30),max:String(r.max??'').slice(0,30)})):[];saved=new Set(Array.isArray(old.saved)?old.saved.filter(x=>/^county:\d{5}$/.test(x)):[])}catch{storageOK=false}
const ui=document.createElement('section');ui.id='regionSearch';
ui.innerHTML=`<div class="section-title">Regionen finden <button class="text-btn" id="searchHelp" aria-label="Hilfe zur Regionssuche">So geht’s ↗</button></div><details id="searchEditor" open><summary id="searchEditorLabel">Kriterien bearbeiten</summary><div id="searchRows"></div></details><div class="search-edit"><button id="addRule">+ Kriterium</button><button id="clearRules" class="text-btn" hidden>Filter leeren</button></div><p id="searchCount" role="status" aria-live="polite"></p><div class="search-actions"><button id="searchResults">Kreise ansehen</button><button id="savedRegions">Merkliste (0)</button></div><small id="searchMapKey" hidden></small>`;
$('transferControls').before(ui);
document.querySelector('label[for="transferMetric"]').textContent='Kreisfarbe · ein Kennwert';
document.querySelector('label[for="standortTheme"]').textContent='Standortkarte · visuell prüfen';
const dlg=document.createElement('dialog');dlg.id='searchDialog';dlg.innerHTML='<div class="dialog-head"><h2 id="helpTitle"></h2><button id="searchClose" aria-label="Schließen">✕</button></div><div id="helpBody"></div>';document.body.append(dlg);$('searchClose').onclick=()=>dlg.close();
function persist(){if(restoring)return;try{localStorage.setItem(storageKey,JSON.stringify({rows,saved:[...saved],context:{scope:D.root,definition:state.definition}}))}catch{storageOK=false}}
const fmt=(n,d=2)=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:d}).format(n);
function name(c){return c.name+' · '+c.kind}
function val(c,k){const v=T.value(c,k);return v==null||!Number.isFinite(v)?null:v}
function valueHTML(c,k){const v=val(c,k);return v===null?'<span class="search-missing">Keine Daten</span>':`<span title="Wert: ${esc(fmt(v,9))}">${fmt(v,['income','farms','middle','upper'].includes(k)?0:2)}</span>`}
function bounds(r){return (r.min!==null&&r.max!==null?fmt(r.min,9)+' bis '+fmt(r.max,9):r.min!==null?'mindestens '+fmt(r.min,9):'höchstens '+fmt(r.max,9))+' '+specs[r.key].unit}
function ruleText(r){return specs[r.key].title+': '+bounds(r)+' · '+T.metricYear(r.key)}
function context(){return D.rootName+' · '+definition().title}
function compute(){const v=C.validate(rows,specs);const all=D.counties.map(c=>({c,status:v.valid?C.status(v.rules,k=>val(c,k)):'draft'}));return {...v,all,matching:all.filter(x=>x.status==='match'),unknown:all.filter(x=>x.status==='unknown')}}
function drawRows(){
 $('searchEditor').hidden=!rows.length;$('searchEditorLabel').textContent=`${rows.length} ${rows.length===1?'Kriterium':'Kriterien'} bearbeiten`; 
 $('searchRows').innerHTML=rows.map((r,i)=>`<div class="search-rule" data-rule="${i}"><label class="sr-only" for="ruleKey${i}">Kriterium ${i+1}</label><select id="ruleKey${i}" data-rule-key="${i}"><option value="">Kriterium wählen …</option>${Regional.options(specs,k=>`<option value="${k}" ${r.key===k?'selected':''} ${rows.some((o,j)=>j!==i&&o.key===k)?'disabled':''}>${esc(specs[k].title)}</option>`)}</select><button data-remove-rule="${i}" class="rule-remove" aria-label="Kriterium ${i+1} entfernen">×</button><label>Mindestens<input id="ruleMin${i}" data-rule-min="${i}" type="text" inputmode="decimal" maxlength="30" placeholder="offen" value="${esc(r.min)}" aria-describedby="ruleError${i}"></label><label>Höchstens<input id="ruleMax${i}" data-rule-max="${i}" type="text" inputmode="decimal" maxlength="30" placeholder="offen" value="${esc(r.max)}" aria-describedby="ruleError${i}"></label><small class="rule-unit" id="ruleUnit${i}">${r.key?esc(specs[r.key].unit+' · '+T.metricYear(r.key)):''}</small><small class="rule-error" id="ruleError${i}"></small></div>`).join('');
 $('addRule').disabled=rows.length>=keys.length;$('clearRules').hidden=!rows.length;
}
function mapOutlines(){
 const svg=$('map');svg.querySelector('#searchOutlines')?.remove();const g=svgEl('g',{id:'searchOutlines','pointer-events':'none'});
 const active=report.valid&&report.rules.length>0;
 for(const x of report.all){const marked=saved.has(T.cid(x.c.id)),match=active&&x.status==='match';
  if(!marked&&!match)continue;
  if(match)g.append(svgEl('path',{d:x.c.path,fill:'none',stroke:'#214f60','stroke-width':1.8,'vector-effect':'non-scaling-stroke','data-search-match':x.c.id}));
  if(marked)g.append(svgEl('path',{d:x.c.path,fill:'none',stroke:'#9a6018','stroke-width':2.8,'stroke-dasharray':'5 3','vector-effect':'non-scaling-stroke','data-search-saved':x.c.id}));
 }
 svg.insertBefore(g,svg.querySelector('#transferPoints')||null);
 $('searchMapKey').hidden=!active&&!saved.size;
 $('searchMapKey').innerHTML=(active?'<span class="search-line"></span>Grenzen erfüllt':'')+(active&&saved.size?' · ':'')+(saved.size?'<span class="search-line saved"></span>Gemerkt':'');
}
function refresh(){
 report=compute();
 rows.forEach((r,i)=>{const err=report.errors[i]||'';$('ruleError'+i).textContent=err;$('ruleError'+i).hidden=!err;$('ruleKey'+i).title=r.key?specs[r.key].title:'';$('ruleUnit'+i).textContent=r.key?(specs[r.key].title.length>35?specs[r.key].title+' · ':'')+specs[r.key].unit+' · '+T.metricYear(r.key):'';for(const id of ['ruleKey','ruleMin','ruleMax'])$(id+i).setAttribute('aria-invalid',err?'true':'false')});
 $('searchCount').textContent=!report.valid?'Auswahl vervollständigen.':!report.rules.length?`${D.counties.length} Kreise · keine Grenzen gesetzt`:`${report.matching.length} von ${D.counties.length} Kreisen ${report.matching.length===1?'erfüllt':'erfüllen'} alle Grenzen`+(report.unknown.length?` · ${report.unknown.length} mit offenen Daten`:'');
 $('searchResults').disabled=!report.valid;$('searchResults').textContent=report.valid&&report.rules.length?`Treffer (${report.matching.length})`:'Kreise ansehen';
 $('savedRegions').textContent=`Merkliste (${saved.size})`;
 const county=D.counties.find(c=>c.id===state.region);$('regionSave')?.remove();
 if(county){const b=document.createElement('button');b.id='regionSave';b.className='text-btn';b.textContent=saved.has(T.cid(county.id))?'★ Gemerkt':'☆ Region merken';b.setAttribute('aria-pressed',String(saved.has(T.cid(county.id))));b.onclick=()=>toggle(county.id);$('transferSummary').querySelector('.section-title').append(b)}
 if($('transferCompare')){$('transferCompare').textContent='Kreise vergleichen ↗';$('transferCompare').onclick=()=>open('results')}
 mapOutlines();window.AtlasViews?.refresh();
 $('exportQuality').onchange?.();
}
function toggle(id){const k=T.cid(id);saved.has(k)?saved.delete(k):saved.add(k);persist();refresh()}
function sorted(list){return [...list].sort((a,b)=>{if(sortKey==='name')return (descending?-1:1)*name(a.c).localeCompare(name(b.c),'de');const av=val(a.c,sortKey),bv=val(b.c,sortKey);if(av===null||bv===null)return av===bv?name(a.c).localeCompare(name(b.c),'de'):av===null?1:-1;return (descending?-1:1)*(av-bv)||name(a.c).localeCompare(name(b.c),'de')})}
function statusLabel(s){return {match:report.rules.length?'Alle Grenzen erfüllt':'Keine Grenzen gesetzt',unknown:'Offene Daten',outside:'Außerhalb der Grenzen',draft:'Filter unvollständig'}[s]}
function conditions(){return report.valid&&report.rules.length?`<details class="search-conditions"><summary>${report.rules.length} Bedingungen · alle gleichzeitig · Grenzen einschließlich</summary><ul>${report.rules.map(r=>`<li>${esc(ruleText(r))}</li>`).join('')}</ul></details>`:!report.valid?'<p>Die Filter sind noch unvollständig; es wird kein Suchergebnis bewertet.</p>':''}
function results(){
 const cols=[...new Set([...report.rules.map(r=>r.key),...(sortKey!=='name'?[sortKey]:[]),...(T.selectedMetric()!=='none'?[T.selectedMetric()]:[])])];if(!cols.length)cols.push('overlapHa','grainMaize','density');
 const list=sorted(report.all.filter(x=>resultMode==='all'||x.status===(resultMode==='unknown'?'unknown':'match')));
 return `<div class="search-toolbar"><label>Anzeige<select id="searchResultMode"><option value="match" ${resultMode==='match'?'selected':''}>${report.rules.length?'Treffer':'Alle Kreise'} (${report.matching.length})</option><option value="unknown" ${resultMode==='unknown'?'selected':''}>Offene Daten (${report.unknown.length})</option><option value="all" ${resultMode==='all'?'selected':''}>Alle Kreise (${report.all.length})</option></select></label><label>Sortieren nach<select id="searchSort"><option value="name">Kreisname</option>${Regional.options(specs,k=>`<option value="${k}" ${sortKey===k?'selected':''}>${esc(specs[k].title)}</option>`)}</select></label><button id="searchDirection" aria-label="Sortierrichtung ändern">${descending?'Absteigend ↓':'Aufsteigend ↑'}</button><button id="selectionCSV">Indikatoren CSV ↓</button><button id="searchCSV">Alle Kennwerte CSV ↓</button><button data-dialog-mode="saved">Merkliste (${saved.size}) ↗</button></div>${conditions()}${resultMode==='unknown'?'<p>Kein bekannter Wert widerspricht den Grenzen; mindestens ein benötigter Wert fehlt.</p>':''}<div class="search-table-wrap"><table class="search-results"><thead><tr><th scope="col">Kreis</th><th scope="col">Merken</th>${cols.map(k=>`<th scope="col">${esc(specs[k].title)}<small>${esc(specs[k].unit)} · ${T.metricYear(k)}</small></th>`).join('')}<th scope="col">Auswahlstatus</th></tr></thead><tbody>${list.map(({c,status})=>`<tr><th scope="row"><button data-show-region="${esc(c.id)}">${esc(name(c))}</button></th><td><button data-save-region="${esc(c.id)}" aria-pressed="${saved.has(T.cid(c.id))}" aria-label="${esc(c.name)} ${saved.has(T.cid(c.id))?'nicht mehr merken':'merken'}">${saved.has(T.cid(c.id))?'★':'☆'}</button></td>${cols.map(k=>`<td>${valueHTML(c,k)}</td>`).join('')}<td>${statusLabel(status)}</td></tr>`).join('')}</tbody></table></div>${list.length?'':`<p class="search-empty">${resultMode==='unknown'?'Keine Kreise mit offenen Daten in dieser Auswahl.':'Keine Kreise erfüllen diese Kombination. Grenzen anpassen oder einzelne Kriterien entfernen.'}</p>`}`;
}
function comparison(){
 const list=report.all.filter(x=>saved.has(T.cid(x.c.id))).sort((a,b)=>name(a.c).localeCompare(name(b.c),'de')),outside=saved.size-list.length;
 const cols=[...new Set([...report.rules.map(r=>r.key),...keys])];
 return `<div class="search-toolbar"><button data-dialog-mode="results">Zur Kreisliste ↗</button><button id="selectionCSV" ${list.length&&report.valid?'':'disabled'}>Indikatoren CSV ↓</button><button id="searchCSV" ${list.length?'':'disabled'}>Vergleich CSV ↓</button></div><p>${list.length} ${list.length===1?'gemerkter Kreis':'gemerkte Kreise'} in ${esc(D.rootName)}.${outside?` ${outside} weitere liegen außerhalb dieser Ansicht. <button id="savedGermany" class="text-btn">Deutschlandansicht öffnen ↗</button>`:''} ${storageOK?'Merkliste und Filter bleiben in diesem Browser gespeichert.':'Speichern im Browser nicht möglich; die Auswahl bleibt in dieser Sitzung erhalten.'}</p>${conditions()}${list.length?`<div class="search-table-wrap"><table class="search-comparison"><thead><tr><th scope="col">Kennwert</th>${list.map(({c})=>`<th scope="col"><button data-show-region="${esc(c.id)}">${esc(name(c))}</button><button class="text-btn" data-save-region="${esc(c.id)}" aria-label="${esc(c.name)} aus Merkliste entfernen">Entfernen ×</button></th>`).join('')}</tr></thead><tbody><tr><th scope="row">Gesetzte Grenzen</th>${list.map(x=>`<td>${statusLabel(x.status)}</td>`).join('')}</tr>${cols.map(k=>`<tr><th scope="row">${esc(specs[k].title)}<small>${esc(specs[k].unit)} · ${T.metricYear(k)}</small></th>${list.map(({c})=>`<td>${valueHTML(c,k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p class="search-empty">Kreise über ☆ in der Trefferliste oder über „Region merken“ im Regionsprofil hinzufügen.</p>'}`;
}
function renderDialog(){
 $('searchTitle').textContent=dialogMode==='saved'?'Gemerkte Regionen vergleichen':'Regionen nach eigenen Kriterien';
 if(!report.valid&&dialogMode==='results'){$('searchBody').innerHTML='<p>Bitte die offenen Grenzwerte auf der Karte ergänzen oder die betreffenden Filter entfernen.</p>';return}
 $('searchBody').innerHTML=`<p class="search-context">${esc(context())}</p>`+(dialogMode==='saved'?comparison():results())+'<p class="search-footnote">WSG bezeichnet Wasserschutzgebiete. Bei Boden und Erosion auch die Abdeckung vergleichen. Fehlende Werte werden nicht geschätzt. Dezimalwerte sind gerundet; geprüft werden die ungerundeten Werte.</p>';
}
function open(mode){dialogMode=mode;report=compute();if(mode==='results'&&!report.valid){toast('Bitte zuerst die Filter vervollständigen.');return}window.AtlasViews.compare()}
function dialogList(){return dialogMode==='saved'?report.all.filter(x=>saved.has(T.cid(x.c.id))):sorted(report.all.filter(x=>resultMode==='all'||x.status===(resultMode==='unknown'?'unknown':'match')));}
function csv(){
 const list=dialogList();
 const matrix=[['Kreis','Kreisschlüssel','Ansicht','Datengrundlage','Auswahlstatus','Grenzwerte (UND)','Quellen der neuen Kreisindikatoren',...keys.map(k=>specs[k].title+' ['+specs[k].unit+'; '+T.metricYear(k)+']')],...list.map(({c,status})=>[name(c),T.cid(c.id).slice(7),D.rootName,definition().title,statusLabel(status),report.rules.map(ruleText).join(' UND '),Regional.credits(keys).join(' · '),...keys.map(k=>val(c,k)??'Keine Daten')])];
 const quote=v=>'"'+String(typeof v==='number'?String(v).replace('.',','):v).replaceAll('"','""')+'"';
 download(new Blob(['\ufeff'+matrix.map(r=>r.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),`Regionen_${dialogMode}_${D.root}_${state.definition}.csv`);
}
ui.addEventListener('change',e=>{if(e.target.dataset.ruleKey!==undefined){const i=+e.target.dataset.ruleKey;rows[i]={key:e.target.value,min:'',max:''};persist();drawRows();refresh();$('ruleMin'+i).focus()}});
ui.addEventListener('input',e=>{for(const field of ['min','max']){const i=e.target.dataset[field==='min'?'ruleMin':'ruleMax'];if(i!==undefined){rows[+i][field]=e.target.value;persist();refresh();break}}});
ui.addEventListener('click',e=>{const b=e.target.closest('[data-remove-rule]');if(b){rows.splice(+b.dataset.removeRule,1);persist();drawRows();refresh()}});
$('addRule').onclick=()=>{rows.push({key:'',min:'',max:''});$('searchEditor').open=true;drawRows();refresh();$('ruleKey'+(rows.length-1)).focus()};
$('clearRules').onclick=()=>{rows=[];persist();drawRows();refresh()};$('searchResults').onclick=()=>{resultMode='match';open('results')};$('savedRegions').onclick=()=>open('saved');
$('searchHelp').onclick=()=>{$('helpTitle').textContent='Kriterien → Regionen → Partner';$('helpBody').innerHTML='<ol><li><b>Kriterien wählen:</b> In „Themen durchsuchen“ einen Begriff eingeben oder eine Gruppe öffnen. Der Name färbt die Kreise. Mit „+ Filter“ eine Grenze setzen. Alternativ „+ Kriterium“ verwenden. Unter- und/oder Obergrenze selbst eintragen. Alle Grenzen gelten gleichzeitig und einschließlich.</li><li><b>Treffer ansehen:</b> Umrandete Kreise erfüllen die gesetzten Grenzen. Die Liste zeigt Werte und offene Daten. Über den Kreisnamen zur Karte wechseln.</li><li><b>Regionen merken:</b> ☆ in der Liste oder „Region merken“ im Regionsprofil. In der Merkliste stehen alle Kennzahlen nebeneinander.</li><li><b>Standorte und Partner erkunden:</b> Boden-, Erosions- und Wasserebenen sowie Partnerpunkte zuschalten. Diese Kartenebenen verändern die Kreisfilter nicht.</li></ol><p>„Kreisfarbe“ zeigt einen einzelnen Kennwert. Die Suche mit Grenzwerten bleibt davon unabhängig. Die Auswahl der Datengrundlage gilt für Suche und Vergleich; ein Wechsel berechnet die Ergebnisse neu. Kreise werden nach Namen oder einem selbst gewählten Kennwert sortiert.</p>';dlg.showModal()};
$('searchBody').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.saveRegion){toggle(b.dataset.saveRegion);return}
 if(b.dataset.showRegion){chooseRegion(b.dataset.showRegion);return}
 if(b.dataset.dialogMode){open(b.dataset.dialogMode);return}
 if(b.id==='searchDirection'){descending=!descending;renderDialog()}
 if(b.id==='searchCSV')csv();
 if(b.id==='selectionCSV')window.IndicatorCSV.save('regions',dialogMode,dialogList().map(x=>x.c.id),dialogMode==='results'?(sortKey!=='name'?[sortKey]:!report.rules.length&&T.selectedMetric()==='none'?['overlapHa','grainMaize','density']:[]):[]);
 if(b.id==='savedGermany'){$('scope').value='DE';await switchScope('DE');open('saved')}
});
$('searchBody').addEventListener('change',e=>{if(e.target.id==='searchResultMode'){resultMode=e.target.value;renderDialog()}if(e.target.id==='searchSort'){sortKey=e.target.value;renderDialog()}});
function exportData(){report=compute();return {scope:D.rootName,definition:definition().title,valid:report.valid,rules:report.valid?report.rules.map(r=>({...r,title:specs[r.key].title,unit:specs[r.key].unit,year:T.metricYear(r.key),label:ruleText(r)})):[],matches:report.valid&&report.rules.length?report.matching.length:null,unknown:report.unknown.length,saved:report.all.filter(x=>saved.has(T.cid(x.c.id))).map(x=>({id:x.c.id,name:name(x.c)}))}}
function exportLines(){const d=exportData();if(!d.rules.length&&!d.saved.length)return [];return [d.rules.length?`Umrandung: ${d.matches} Kreise erfüllen alle ${d.rules.length} Grenzen · ${d.unknown} mit offenen Daten.`:d.valid?'Keine Suchgrenzen gesetzt.':'Filter unvollständig – keine Treffer markiert.',...(d.saved.length?[`Gestrichelt: ${d.saved.length} gemerkte Kreise in dieser Ansicht.`]:[]),...d.rules.map(r=>r.label)]}
const oldRefresh=T.refresh,oldMethods=T.methodsHTML,oldExport=T.exportInfo;
T.refresh=()=>{oldRefresh();refresh()};T.methodsHTML=()=>`<h3>Eigene Kriterien und Regionenvergleich</h3><p>Unter- und Obergrenzen gelten einschließlich und werden mit UND verknüpft. Es gibt keine Gewichtung und keinen Gesamtscore. Ein Kreis mit mindestens einer nachweislich verletzten Grenze liegt außerhalb der Auswahl. Wenn keine bekannte Grenze verletzt wird, aber ein benötigter Wert fehlt, steht er unter „Offene Daten“. Sortierung und Farbgebung verändern die Filter nicht. Verglichen wird innerhalb der aktuellen Ansicht und Datengrundlage; ein Wechsel berechnet die Ergebnisse neu. Merkliste und Grenzwerte werden lokal im Browser gespeichert. Die Standortkarten dienen der Orientierung. Für die Ährenfusariose gibt es zusätzlich filterbare Flächenanteile im Kreis und auf Winterweizen im Wasserschutzgebiet.</p>`+oldMethods();T.exportInfo=()=>({...oldExport(),search:exportData()});
window.RegionSearch={renderTable:()=>{report=compute();renderDialog()},exportLines,exportHeight:()=>Math.max(1600,1570+exportLines().length*22+40)};
async function syncContext(){
 if(restoring)return;
 if(bootPending){bootPending=false;const c=bootContext;
  if(c&&['DE','BW'].includes(c.scope)){
   restoring=true;
   try{if(D.root!==c.scope){$('scope').value=c.scope;await switchScope(c.scope)}
    if(D.definitions[c.definition]&&state.definition!==c.definition){await ensureRasters(D,c.definition);state.definition=c.definition;$('definition').value=c.definition;render()}
   }catch{toast('Gespeicherte Datengrundlage nicht verfügbar. Aktuelle Auswahl prüfen.')}finally{restoring=false}
  }
 }
 persist();refresh();
}
window.addEventListener('atlascontext',syncContext);
drawRows();refresh();
if(!document.body.classList.contains('initial-loading')&&!$('scope').disabled)syncContext();
})();
