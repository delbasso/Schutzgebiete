'use strict';
(() => {
const S={...Farm.layers,...Fusarium.layers,...window.STANDORT_DATA,soilMix:SoilMix.info}, cache=new Map();let selected='none',catchment=false;
const box=document.createElement('section');box.id='standortControls';
box.innerHTML=`<label class="field" for="standortTheme">Standort & Wasser · Flächenebene</label><select id="standortTheme"><option value="none">Keine zusätzliche Standortebene</option>${Object.entries(S).filter(([k])=>k!=='catchment').map(([k,s])=>`<option value="${k}">${esc(s.title)}</option>`).join('')}</select><p id="standortStatus" role="status" hidden></p><details id="standortLegend" hidden><summary>Legende</summary><div class="transfer-legend"></div></details><label class="layer"><span><i class="catchment-key"></i>Trinkwassereinzugsgebiete · Bayern</span><input id="catchmentLayer" type="checkbox"></label><small id="catchmentCoverage" hidden></small>`;
$('transferControls').append(box);
function load(key){
 if(key==='soilMix')return SoilMix.render(load);
 if(window.STANDORT_IMAGES?.[key])return Promise.resolve();
 if(cache.has(key))return cache.get(key);
 const promise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=S[key].file+(S[key].farmKey?'?v=20261214-farm1':S[key].fusKey?'?v=20261214-fus1':'?v=20261210-standort1');script.onload=()=>window.STANDORT_IMAGES?.[key]?resolve():reject(Error('Ebene enthält kein Kartenbild.'));script.onerror=()=>{script.remove();cache.delete(key);reject(Error('Ebene konnte nicht geladen werden.'))};document.head.append(script)});
 cache.set(key,promise);return promise;
}
let ticket=0;
async function update(){
 const turn=++ticket;
 const wanted=[...(selected==='none'?[]:[selected]),...(catchment?['catchment']:[])];
 $('standortStatus').hidden=!wanted.length;$('standortStatus').textContent=wanted.length?'Lade Kartenebene …':'';render();
 try{await Promise.all(wanted.map(load));if(turn!==ticket)return;$('standortStatus').hidden=true;render()}catch(e){if(turn!==ticket)return;$('standortStatus').hidden=false;$('standortStatus').textContent=e.message+' Auswahl erneut wählen, um es nochmals zu versuchen.'}
}
function image(key,clip){
 const uri=window.STANDORT_IMAGES?.[key];if(!uri)return null;
 const [x0,y0,x1,y1]=S[key].bbox,[ox,oy]=D.root==='DE'?[4031.3,3551.5]:[4134.15,2964.4];
 return svgEl('image',{href:uri,x:x0/1000-ox,y:oy-y1/1000,width:(x1-x0)/1000,height:(y1-y0)/1000,'preserveAspectRatio':'none','clip-path':`url(#${clip})`,'data-standort':key});
}
function draw(){
 const svg=$('map');svg.querySelectorAll('#standortRaster,#standortCatchment,#standortDefs').forEach(x=>x.remove());
 const details=$('standortLegend');details.hidden=selected==='none';
 if(selected!=='none'){
  const s=S[selected];details.querySelector('summary').textContent=s.farmKey?s.title:s.fusKey?'Winterweizen · '+s.stamp:'Legende · '+s.unit+' · '+s.stamp;
  details.querySelector('div').innerHTML=`${s.fusKey?'':'<small>'+esc(s.stamp)+'</small>'}${s.legend.map(b=>`<span><i style="--swatch:${b.color}"></i>${esc(b.label)}</span>`).join('')}${s.farmKey?'':selected==='soilMix'?'<small>Weiß bedeutet keine Übereinstimmung oder fehlende Daten.</small>':'<small>Ungefärbt: keine Daten / nicht abgedeckt</small>'}`;
  details.title=s.note;
  if(s.fusKey)details.querySelector('div').insertAdjacentHTML('beforeend','<small>Historische Gefährdung bei Winterweizen. Keine aktuelle Prognose.</small><small>'+esc(s.credit)+'</small>');
  if(s.farmKey)details.querySelector('div').insertAdjacentHTML('beforeend','<small>'+esc(s.note)+'</small><small>'+esc(s.credit)+'</small><small class="farm-map-actions"><button type="button" class="text-btn" data-farm-table title="PSM-Messstellen als Tabelle öffnen">Tabelle ↗</button><button type="button" class="text-btn" data-hide-partners></button></small>');
  if(s.farmKey)syncFarmButtons();
 }
 $('catchmentCoverage').hidden=!catchment;$('catchmentCoverage').textContent=D.root==='BW'?'Nur Bayern verfügbar – in der BW-Detailansicht keine Darstellung.':'Nur Bayern · laufende Erfassung; fehlende Schraffur ist kein Negativnachweis.';
 if(selected==='none'&&!catchment)return;
 const defs=svgEl('defs',{id:'standortDefs'}),clip=svgEl('clipPath',{id:'standortClip',clipPathUnits:'userSpaceOnUse'});
 clip.append(svgEl('path',{d:D.layers[D.root],'fill-rule':'evenodd','clip-rule':'evenodd'}));defs.append(clip);svg.append(defs);
 if(selected!=='none'){
  const img=image(selected,'standortClip');if(img){img.id='standortRaster';img.setAttribute('pointer-events','none');svg.insertBefore(img,(S[selected].farmKey?svg.querySelector('.county-hit'):svg.children[1])||null)}
 }
 if(catchment&&D.root==='DE'){
  const img=image('catchment','standortClip');if(img){img.id='standortCatchment';img.setAttribute('pointer-events','none');svg.insertBefore(img,svg.querySelector('.county-hit')||null)}
 }
}
function methods(){return `<h3>Standort, Wasser und Pflanzengesundheit</h3><p>Diese Ebenen dienen der regionalen Vorstudie. Sie verändern weder die bestehenden Schutzgebietsflächen noch deren Prozentwerte. Kreisvergleich und Standortfärbung werden alternativ angezeigt. Die Landwirtschaftsdarstellung wird darüber abgeschwächt; Schutzgebiete und Partner bleiben kombinierbar.</p>${Object.entries(S).filter(([k])=>k!=='soilMix').map(([k,s])=>`<article class="source"><h3>${esc(s.title)}</h3><p>${esc(s.stamp)} · ${esc(s.unit)}</p><p>${esc(s.note)}</p><p>${esc(s.credit)}</p><a href="${esc(s.source)}" target="_blank" rel="noopener">Amtliche Quelle ↗</a></article>`).join('')}<h3>Interpretation der Boden- und Wasserinformationen</h3><p>Die BGR-Bodenarten- und Humuskarten beruhen auf historischen Profilen und der Bodenübersichtskarte 1:1 Million. Die Darstellung als 500-m-Bild macht sie nicht schlaggenau. Schwere Böden lassen sich anhand tonreicher Bodenartengruppen zunächst eingrenzen; eine pauschale Ausschlussgrenze für NOcsPS wurde nicht festgelegt. Humus ist nicht gleich organischer Kohlenstoff. Die Erosionskarte beschreibt potenzielle Wassererosion mit älteren Klima- und Nutzungsgrundlagen, nicht die tatsächliche Erosion bei aktueller Bewirtschaftung.</p><p>Niederschlagsraster: DWD HYRAS-DE-PR v6-1, Mittel der Summen 1991–2020. Hydrologisches Jahr November–Oktober, Sommer Mai–Oktober, Winter November–April. Klassierung für diese Karte; keine Regenprognose. Das Modell der Grundwasserneubildung bezieht sich auf 1961–1990 und ist ausdrücklich eine historische Vergleichsebene. Aktuelle regionale Modelle müssen für ausgewählte Suchräume ergänzt werden.</p><p>Die JKI-Karten werden separat für die Kreissuche ausgewertet. Alle Bilder sind nach EPSG:3035 umgerechnet und an der angezeigten Landesgrenze abgeschnitten. Kategorien wurden mit nächstem Nachbarn übertragen. Die DWD-Raster bleiben bei 1 km; BGR- und LfU-Kartenbilder werden mit 500 m dargestellt. Kleine Einzugsgebiete können in dieser Übersicht verschwinden. Transparenz bedeutet fehlende Abdeckung oder fehlende Werte, nicht null.</p><h3>Trinkwassereinzugsgebiete sind keine Wasserschutzgebiete</h3><p>Die zusätzliche Ebene zeigt derzeit ausschließlich den öffentlichen bayerischen Dienst (laufende Erfassung). Bearbeitungsstände und Abgrenzungsmethoden können von Schutzgebieten abweichen; ein Einzugsgebiet kann deshalb in dieser Übersicht auch kleiner als ein zugeordnetes Schutzgebiet erscheinen. Keine Aussage über die Vollständigkeit außerhalb oder innerhalb Bayerns. Für belastbare Flächenanalysen werden Originalgeometrien und die Zuordnung zu Fassungen und Versorgern benötigt. Die abgeleitete bayerische Bildebene steht unter <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</p><h3>Was weiterhin fehlt</h3><ul><li>pH: Der identifizierte Thünen-Dienst ist derzeit wegen Wartung nicht verfügbar; deshalb keine pH-Ebene. <a href="https://atlas.thuenen.de/datasets/pH_map_0_30:geonode:pH_map_0_30/metadata_detail" target="_blank" rel="noopener">Thünen-Datenzugang ↗</a></li><li>Wasserherkunft, Mischungsanteile, Fassungszuordnung und aktuelle Neubildung: regional mit Behörden und Versorgern klären. Ein Unternehmensstandort ist kein Einzugs- oder Versorgungsgebiet.</li><li>Wirkstoffe, Aufwandmengen und Anwendungstermine: keine flächendeckenden öffentlichen Schlagdaten eingebunden. Die <a href="https://papa.julius-kuehn.de/allgemein/bereiche/methodik" target="_blank" rel="noopener">JKI-PAPA-Erhebung</a> darf nicht als lokaler Anwendungsnachweis interpretiert werden.</li><li>NOcsPS-Eignung: Keine gewichtete Gesamtbewertung, kein pauschaler Ausschluss schwerer oder erosionsgefährdeter Standorte. Kriterien sind fachlich abzustimmen.</li></ul><h3>Aufbereitungskosten und TFA</h3><p>Aus den Ebenen allein lassen sich weder PSM-Auswaschung noch Euro-Einsparungen ableiten. Dafür fehlen Stoff-/Metabolitendaten, Konzentrationen, Transportzeiten, Wasserherkunft, Aufbereitungsverfahren und betriebliche Kosten. TFA stammt aus mehreren historischen und laufenden Quellen; eine Umstellung führt deshalb nicht automatisch kurzfristig zu niedrigeren Belastungen. Aktivkohle ist für TFA keine wirksame Standardlösung. <a href="https://www.umweltbundesamt.de/faq-ewigkeitschemikalie-trifluoressigsaeure-tfa" target="_blank" rel="noopener">UBA: TFA, Quellen und Aufbereitung ↗</a></p>`}
const refresh=window.Transfer.refresh,active=window.Transfer.activeTheme,methodsHTML=window.Transfer.methodsHTML,exportInfo=window.Transfer.exportInfo;
window.Transfer.refresh=()=>{refresh();draw()};window.Transfer.activeTheme=()=>active()||selected!=='none';
window.Transfer.methodsHTML=()=>methods()+methodsHTML();
window.Transfer.exportInfo=()=>({...exportInfo(),environment:selected==='none'?null:S[selected],catchment:catchment&&D.root==='DE'?S.catchment:null});
window.Standort={clear:()=>{selected='none';$('standortTheme').value='none';$('standortStatus').hidden=true},ready:()=>Promise.all([...(selected==='none'?[]:[selected]),...(catchment?['catchment']:[])].map(load)).then(draw)};
$('standortTheme').onchange=e=>{const next=e.target.value;if(next!=='none'){$('transferMetric').value='none';$('transferMetric').dispatchEvent(new Event('change'))}selected=next;if(S[next]?.fusKey||S[next]?.farmKey)$('standortLegend').open=true;$('standortTheme').value=next;update()};
$('catchmentLayer').onchange=e=>{catchment=e.target.checked;update()};
let previousGroups=[];
const partnerBoxes=()=>[...document.querySelectorAll('input[data-partner-group]')];
function syncFarmButtons(){
 const button=box.querySelector('[data-hide-partners]');
 if(button)button.textContent=partnerBoxes().some(el=>el.checked)?'Partner ausblenden':'Partner einblenden';
}
box.addEventListener('click',e=>{
 if(e.target.closest('[data-farm-table]'))document.querySelector('.table-nav [aria-controls="farmTable"]').click();
 if(!e.target.closest('[data-hide-partners]'))return;
 const all=partnerBoxes(),on=all.filter(el=>el.checked);
 if(on.length)previousGroups=on;
 for(const el of on.length?on:previousGroups.length?previousGroups:all)el.click();
 syncFarmButtons();
});
partnerBoxes().forEach(el=>el.addEventListener('change',syncFarmButtons));
render();
})();
