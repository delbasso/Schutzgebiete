'use strict';
(()=>{
const P=window.PROTECTION_DATA,selected=new Set();
const field=document.createElement('fieldset');field.id='extraProtectionControls';
const label=k=>`<label class="layer"><span><i style="--swatch:${P[k].color}"></i>${esc(P[k].title)}</span><input type="checkbox" data-protection="${k}"></label>`;
field.innerHTML=`<legend>Weitere Schutzgebiete · separat wählbar</legend>${label('ffh')}${label('spa')}<details><summary>Weitere Gebietstypen (5)</summary>${['lsg','nlp','nup','bio','nnm'].map(label).join('')}</details><p id="extraProtectionStatus" class="hint" role="status" hidden></p>`;
$('nsg').closest('fieldset').after(field);
const areaPanel=document.createElement('details');areaPanel.id='extraProtectionAreas';areaPanel.innerHTML='<summary>FFH und weitere Gebiete · Flächenanteile</summary><button id="extraCSV" class="text-btn">Weitere Schutzgebiete CSV ↓</button><div id="extraProtectionAreaBody"></div>';
document.querySelector('.results').after(areaPanel);
function areaTable(){
 const municipality=D.byId?.get(state.region);
 const records=Object.entries(P).map(([k,p])=>({k,p,r:window.ProtectionStats.row(definition(),municipality?.parent.id||state.region,k)}));
 $('extraProtectionAreaBody').innerHTML=`<p class="hint">${esc(municipality?'Kreiswerte · '+regionName(municipality.parent.id):regionName())} · ${esc(municipality?ATLAS_DE.definitions[state.definition].title:definition().title)}. Anteil jeweils an der genannten Fläche. Gebietstypen überlappen; Werte nicht addieren.</p><div class="protection-table-scroll"><table><thead><tr><th>Gebietstyp</th><th>Gesamtfläche</th><th>Landwirtschaft</th><th>Ackerland</th><th>Ackerland · ha</th></tr></thead><tbody>${records.map(({p,r})=>`<tr><th scope="row">${esc(p.title)}<small>Schutzdaten ${p.year}</small></th>${[0,1,2].map(i=>`<td>${r&&r.pct[i]!=null?format(r.pct[i],2)+' %':'Keine Daten'}</td>`).join('')}<td>${r?format(r.ha[2],2):'Keine Daten'}</td></tr>`).join('')}</tbody></table></div>`;
}
const pending=new Map();
function load(k){
 if(window.PROTECTION_PATHS?.[k])return Promise.resolve();
 if(!pending.has(k))pending.set(k,(async()=>{
  await loadDataScript(P[k].file+'?v=20261210-protection1');
  const packed=window.PROTECTION_PACKED?.[k];if(!packed)throw Error(P[k].title+' nicht verfügbar.');
  const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
  const path=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  window.PROTECTION_PATHS=window.PROTECTION_PATHS||{};window.PROTECTION_PATHS[k]=path.startsWith('[')?JSON.parse(path):[path];
 })().catch(e=>{pending.delete(k);throw e;}));
 return pending.get(k);
}
function draw(){
 const svg=$('map');svg.querySelector('#extraProtection')?.remove();svg.querySelector('#extraProtectionDefs')?.remove();
 const keys=[...selected].filter(k=>window.PROTECTION_PATHS?.[k]);if(!keys.length)return;
 const defs=svgEl('defs',{id:'extraProtectionDefs'}),clip=svgEl('clipPath',{id:'extraProtectionClip',clipPathUnits:'userSpaceOnUse'});
 clip.append(svgEl('path',{d:D.layers[D.root],'fill-rule':'evenodd','clip-rule':'evenodd'}));defs.append(clip);svg.append(defs);
 const layer=svgEl('g',{id:'extraProtection','clip-path':'url(#extraProtectionClip)','pointer-events':'none'});
 const origin=D.root==='DE'?[4031.3,3551.5]:[4134.15,2964.4];
 const group=svgEl('g',{transform:`matrix(1 0 0 -1 ${-origin[0]} ${origin[1]})`});layer.append(group);
 for(const k of keys){const p=P[k];for(const d of window.PROTECTION_PATHS[k])group.append(svgEl('path',{d,fill:p.color,'fill-opacity':.175,opacity:Number($('opacity').value)/100,stroke:p.color,'stroke-width':.85,'stroke-dasharray':k==='spa'?'4 2':k==='nup'?'2 2':'none','vector-effect':'non-scaling-stroke','fill-rule':'evenodd','data-protection-layer':k}));}
 svg.insertBefore(layer,svg.querySelector('.county-hit')||svg.querySelector('#transferPoints')||null);
}
function status(message){const s=$('extraProtectionStatus');s.textContent=message||'';s.hidden=!s.textContent;}
async function update(){
 const missing=[...selected].filter(k=>!window.PROTECTION_PATHS?.[k]);status(missing.length?'Gebietsgrenzen werden geladen …':'');
 const results=await Promise.allSettled(missing.map(load));
 results.forEach((r,i)=>{if(r.status==='rejected'){const k=missing[i];selected.delete(k);field.querySelector(`[data-protection="${k}"]`).checked=false;toast(P[k].title+': Laden fehlgeschlagen. Bitte erneut auswählen.');}});
 draw();window.LayerOpacity?.sync();status();$('exportQuality').dispatchEvent(new Event('change'));
}
field.querySelectorAll('[data-protection]').forEach(e=>e.addEventListener('change',()=>{e.checked?selected.add(e.dataset.protection):selected.delete(e.dataset.protection);update();}));
$('defaults').addEventListener('click',()=>{selected.clear();field.querySelectorAll('input').forEach(e=>e.checked=false);draw();status();$('exportQuality').dispatchEvent(new Event('change'));});
function methods(){return `<h3>Flächenberechnung der zusätzlichen Gebietstypen · 11.12.2026</h3><p>Berechnet aus den unvereinfachten Originalgeometrien in EPSG:3035. Überlagerungen innerhalb eines Gebietstyps werden vor der Flächenberechnung vereinigt. Die LBM-Flächen sind nach den geprüften bisherigen Kreisanalysen überschneidungsfrei; bei FIONA werden Überlagerungen je Nutzungskategorie durch Vereinigung entfernt. Ungültige Geometrien werden repariert und protokolliert. Die Nutzungsdefinitionen und Bezugsflächen stimmen mit der gewählten Datengrundlage überein. Landes- und Bundeswerte ergeben sich aus den disjunkten Kreisflächen. Keine Rasterzählung, keine Flächenberechnung aus den vereinfachten Anzeigegrenzen.</p><p>Prozentwerte beziehen sich auf die gesamte entsprechende Nutzungsfläche des ausgewählten Kreises beziehungsweise Landes, nicht auf den Anteil der Nutzung innerhalb des Schutzgebiets. Die Suchkriterien gelten für ganze Kreise. Unterschiedliche Schutzgebietstypen dürfen wegen Überlagerungen nicht addiert werden. Die Kombination mehrerer Suchkriterien auf Kreisebene bedeutet nicht, dass die betreffenden Eigenschaften auf denselben Schlägen zusammenfallen. Eigene importierte Flächendefinitionen erhalten keine geschätzten Werte.</p><h3>FFH und weitere Schutzgebietskulissen</h3><p>Quelle: Bundesamt für Naturschutz (BfN), nach Daten der Länder und des Bundes; Abruf 10.12.2026. Gespeicherte WFS-Daten, keine automatische Aktualisierung. © BfN 2026, Nutzung gemäß GeoNutzV. Die Bundesdaten werden auch in der Baden-Württemberg-Detailansicht verwendet.</p><ul>${Object.values(P).map(p=>`<li>${esc(p.title)}: Datenstand ${p.year}${p.excluded?`; ${p.excluded} Datensätze mit STATUS ungleich 1 ausgeschlossen`:''}.</li>`).join('')}</ul><p>FFH- und Europäische Vogelschutzgebiete bilden gemeinsam Natura 2000. Die Typen können sich untereinander und mit Wasser- oder Naturschutzgebieten überschneiden. Naturparke und Biosphärenreservate zeigen hier die Gesamtgebiete, nicht ihre Schutzzonen. Die jeweilige Gebietskategorie allein belegt keine einheitlichen Bewirtschaftungsauflagen oder Eignung.</p><p>Die neuen Ebenen sind einzeln zuschaltbare Umrisse mit transparenter Füllung. Vogelschutzgebiete und Naturparke haben gestrichelte Umrisse. Die Natur-/Wasserschutz-Flächenbilanz bleibt separat. Für jeden weiteren Gebietstyp sind jetzt Landwirtschafts- und Ackerflächenanteile sowie Ackerfläche in Hektar berechnet. Diese Kennwerte stehen unter „+ Kriterium“, „Kreisfarbe“ und im Regionenvergleich zur Verfügung. Ebenen ein-/auszuschalten verändert die Suchgrenzen nicht.</p><p>Originale in EPSG:25832 wurden nach EPSG:3035 umgerechnet, für die Anzeige mit 50 m Toleranz vereinfacht und an der BKG-Landesfläche (VG250 GF4) abgeschnitten. Meeresgebiete und Bodensee sind damit nicht dargestellt. Innenringe bleiben erhalten. Die BfN-Bestände werden einschließlich unterschiedlicher Statusangaben übernommen; insbesondere ist STATUS=0 kein Nachweis fehlenden Schutzes. Bei Landschaftsschutzgebieten werden die Statusgruppen getrennt vereinigt und gemeinsam dargestellt. Nicht schlaggenau und laut BfN nicht für Planungszwecke geeignet. Für verbindliche Grenzen sind die Landesdaten und Gebietsverordnungen maßgeblich.</p><p><a href="https://geodienste.bfn.de/ogc/wfs/schutzgebiet?service=WFS&amp;request=GetCapabilities" target="_blank" rel="noopener">BfN · amtlicher Geodatenzugang ↗</a> · <a href="https://geodienste.bfn.de/ogc/wms/schutzgebiet?service=WMS&amp;request=GetCapabilities" target="_blank" rel="noopener">Datenstände und Nutzungsbedingungen ↗</a></p>`;}
const refresh=window.Transfer.refresh,oldMethods=window.Transfer.methodsHTML,info=window.Transfer.exportInfo;
window.Transfer.refresh=()=>{refresh();draw();areaTable();};
window.Transfer.methodsHTML=()=>`<h3>Schutzgebiete und Flächenbasis</h3><p>Die violette Schnittmenge enthält Flächen, die zugleich Wasser- und Naturschutzgebiet sind. Sie lässt sich allein einblenden. Bei ausgeschalteten Einzelgebieten verbessert ein violetter Umriss die Sichtbarkeit kleiner Flächen. Alle Flächenwerte stammen aus der ursprünglichen Geometrie. Bei beiden aktiven Einzeltypen zeigt die Flächenbilanz ihre Vereinigung. Der violette Layer hebt darin die Überschneidung hervor. FFH, Vogelschutz und die übrigen Kategorien werden unabhängig zugeschaltet.</p><p>Die Gebietsnamen stammen aus den jeweiligen Originalbeständen von BfN, WasserBLIcK und LUBW. Die Zuordnung beim Zeigen mit der Maus beruht auf vereinfachten Gebietsgrenzen. An Rändern kann die Zuordnung abweichen. Die Auswahl der Landwirtschaftsfläche unter Flächennutzung betrifft LBM bzw. die gesondert verfügbaren Landesdaten für Baden-Württemberg. Die anderen Kriterien behalten ihre eigene Quelle.</p>`+methods()+oldMethods();
window.Transfer.exportInfo=()=>({...info(),additionalProtection:[...selected].map(k=>({...P[k],key:k})),additionalProtectionCredit:'© BfN 2026 nach Angaben der Länder und des Bundes · GeoNutzV · Anzeige vereinfacht'});
window.ExtraProtection={ready:async()=>{await Promise.all([...selected].map(load));draw();},selected:()=>[...selected],exportExtraHeight:()=>selected.size?100+Math.ceil(selected.size/2)*26:0};
areaTable();
})();
