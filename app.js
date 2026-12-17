'use strict';
let D=window.ATLAS;
const BW_DATA=D;
D.root='BW';D.rootName='Baden-Württemberg';D.states=[];D.rasterSize=50;D.defaultDefinition='fiona';
D.boundary='VG250-2026-GF4-BW';D.protection='LUBW-2026-10-19-verordnet-festgesetzt';
const $=id=>document.getElementById(id), NS='http://www.w3.org/2000/svg';
const defaultVisibleLayers=new Set();
const layerIds=['stateLines','nsg','wsg','overlap','agriculture','arable','county','labels','cities'];
for(const id of layerIds)$(id).checked=defaultVisibleLayers.has(id);
const state={definition:'fiona',region:'BW',view:[...D.bounds],drag:null};
const matchStyle=Object.freeze({fill:'#00deef',stroke:'#005063',opacity:62,openRatio:.34,openStroke:'#197f91'});
const colors={NSG:'#d34b45',WSG:'#3684c4',BOTH:'#8051aa',AGRICULTURE:'#74a180',ARABLE:'#d8ad51'};
const titles={NSG:'Naturschutzgebiete',WSG:'Wasserschutzgebiete',BOTH:'Naturschutzgebiet ∩ Wasserschutzgebiet',EITHER:'Wasser- oder Naturschutzgebiet'};
const format=(v,d=0)=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:d,minimumFractionDigits:d}).format(v);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
let sources=[
 ['Naturschutzgebiete · LUBW','Verordnete NSG; vollständig abgerufen am 19.10.2026. Datenlizenz Deutschland Zero 2.0.','https://rips-metadaten.lubw.de/trefferanzeige?docuuid=1a6a350d-97b6-4c73-8558-704d9fe8a29e','Metadaten & amtlicher Zugang'],
 ['Wasserschutzgebiete · LUBW','Festgesetzte WSG; geplante und aufgehobene Gebiete ausgeschlossen. Grundlage: Daten aus dem Umweltinformationssystem (UIS) der LUBW Landesanstalt für Umwelt Baden-Württemberg.','https://rips-metadaten.lubw.de/trefferanzeige?docuuid=ec2d7bcc-1f56-4596-bbc0-459ddb6a1a82','Metadaten & amtlicher Zugang'],
 ['Antragsflächen 2022 · FIONA','Landwirtschaft = AL + GL + DK, Ackerland = AL. Datengrundlage: MLR (2026), dl-de/by-2-0. Nur veröffentlichte, räumlich auswertbare Antragsflächen.','https://owsproxy.lgl-bw.de/owsproxy/wfs/WFS_LW-BW_FIONA_Flaecheninformation?REQUEST=GetCapabilities&SERVICE=WFS','Amtlicher Geodatendienst'],
 ['Nutzcodeliste 2022 · MLR','Förderrechtliche Definitionen einschließlich zugeordneter Brachen und Landschaftselemente.','https://foerderung.landwirtschaft-bw.de/site/pbs-bw-rebrush2024/get/documents_E-178798993/MLR.LEL/PB5Documents/mlr/GA/GA_022_intern/fiona-archiv/2022/Merkblaetter/GA%20-%20Nutzcodeliste%202022.pdf','Nutzcodeliste (PDF)'],
 ['Landbedeckungsmodell 2021 · BKG','Landwirtschaft = N211 + N214; Ackerland = B211 innerhalb dieser Fläche. Geografische Flächenabgrenzung; abweichend von der amtlichen Agrarstatistik. © BKG (2026), CC BY 4.0.','https://sgx.geodatenzentrum.de/web_public/gdz/dokumentation/deu/lbm-de2021.pdf','Dokumentation (PDF)'],
 ['Verwaltungsgebiete VG250 · BKG','Land- und Stadtkreise sowie Landesfläche: Stand 01.01.2026, GF=4, ohne Bodensee. © BKG (2026), dl-de/by-2-0.','https://gdz.bkg.bund.de/index.php/default/verwaltungsgebiete-1-250-000-stand-01-01-vg250-01-01.html','Amtliche Verwaltungsgrenzen']
];
const BW_SOURCES=sources;
function definition(){return D.definitions[state.definition]}
function regionObject(id){return D.byId?.get(id)||D.districts?.get(id)||D.states?.find(s=>s.id===id)||D.counties.find(c=>c.id===id)}
function regionName(id=state.region){if(id===D.root)return D.rootName;const c=regionObject(id);if(c?.ags)return c.name+' · '+c.parent.name+' ('+c.ags+')';return c?`${c.name} (${c.kind})`:id}
function row(cat,p){return definition().records[state.region]?.find(r=>r.land_category===cat&&r.protection===p)}
function currentProtection(){return $('nsg').checked?($('wsg').checked?'EITHER':'NSG'):($('wsg').checked?'WSG':$('overlap').checked?'BOTH':null)}
function percentage(cat,p){const r=row(cat,p);return r&&r.denominator_ha>0?100*r.protected_ha/r.denominator_ha:null}
function pct(v){return v===null?'–':format(v,2)+' %'}
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('toast').hidden=true,4500)}
function svgEl(tag,attrs={}){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e}
function drawCities(){window.PlaceLabels.draw($('map'),{data:D.root==='DE'?window.ATLAS_PLACES_DE:window.ATLAS_PLACES_BW,transform:{origin:D.root==='DE'?[4031.3,3551.5]:[4134.15,2964.4]},view:state.view,enabled:$('cities').checked,counties:$('labels').checked?D.counties:[],selected:state.region})}
function setView(v){window.AreaNames?.hide();state.view=v;$('map').setAttribute('viewBox',v.join(' '));drawCities();window.Transfer?.drawPoints();if($('exportOrientation').closest('details').open)updateOrientation()}
function padded(b,p=.07){return [b[0]-b[2]*p,b[1]-b[3]*p,b[2]*(1+2*p),b[3]*(1+2*p)]}
// Dim the other states only. Keep the selected state, including its enclaves,
// fully legible and leave the area outside Germany untouched.
const otherStates=new WeakMap();
function drawStateFocus(svg){
 if(D.root!=='DE')return;
 const selected=D.states.find(s=>s.id===$('landChoice').value);
 if(!selected)return;
 if(!otherStates.has(selected))otherStates.set(selected,D.states.filter(s=>s!==selected).map(s=>s.path).join(' '));
 const focus=svgEl('g',{id:'stateFocus','pointer-events':'none','aria-hidden':'true'});
 focus.append(svgEl('path',{id:'stateShade',d:otherStates.get(selected),fill:'#fff','fill-rule':'evenodd',opacity:.74}),
  svgEl('path',{d:selected.path,fill:'none',stroke:'#132e24','stroke-width':2.8,'stroke-linejoin':'round','vector-effect':'non-scaling-stroke'}));
 svg.append(focus);
}
function drawMap(){
 const svg=$('map');svg.replaceChildren();
 svg.append(svgEl('path',{d:D.layers[D.root],fill:'#fff',stroke:'none','fill-rule':'evenodd'}));
 const rasters=definition().rasters;
 for(const [id,key] of [['agriculture','AGRICULTURE'],['arable','ARABLE']])if($(id).checked&&rasters?.[key])svg.append(svgEl('image',{href:rasters[key],x:0,y:0,width:D.bounds[2],height:D.bounds[3],opacity:window.Transfer?.activeTheme() ? .12 : .82,'data-layer':id}));
 const opacity=Number($('opacity').value)/100;
 for(const [id,key] of [['wsg','WSG'],['nsg','NSG'],['overlap','BOTH']])if($(id).checked)svg.append(svgEl('path',{d:D.layers[key],fill:colors[key],opacity,'fill-rule':'evenodd','data-layer':id,...(key==='BOTH'&&!$('wsg').checked&&!$('nsg').checked?{stroke:colors.BOTH,'stroke-width':1.25,'stroke-linejoin':'round','vector-effect':'non-scaling-stroke'}:{})}));
 const borders=$(D.municipal?'townLines':'county').checked;
 for(const c of D.counties){const selected=state.region===c.id;const path=svgEl('path',{d:c.path,...(selected?{'data-selected':'true'}:{}),fill:selected?'#fff1a323':'transparent',stroke:selected?'#203e32':(borders?'#465d50':'none'),'stroke-width':selected?.75:.2,'fill-rule':'evenodd','data-county':c.id,class:'county-hit','vector-effect':'non-scaling-stroke'});if(borders||selected)path.setAttribute('stroke-width',selected?'2.2':D.municipal?'0.42':'0.7');svg.append(path)}
 if(D.municipal)for(const district of D.districts.values()){
  const selected=state.region===district.id;
  if($('county').checked||selected)svg.append(svgEl('path',{d:district.path,fill:'none',stroke:'#203e32','stroke-width':selected?2.3:1.05,'pointer-events':'none','vector-effect':'non-scaling-stroke'}));
 }
 if($('stateLines').checked)for(const s of D.states||[])svg.append(svgEl('path',{d:s.path,fill:'none',stroke:'#213e32','stroke-width':1.5,'vector-effect':'non-scaling-stroke','pointer-events':'none'}));
 drawStateFocus(svg);
 setView(state.view);
}
function updateStats(){
 const def=definition(),p=currentProtection();$('regionTitle').textContent=regionName();
 $('agLabel').textContent=state.definition==='fiona'?'Beantragte Landwirtschaft':'Landwirtschaftsfläche';$('arableLabel').textContent=state.definition==='fiona'?'Beantragtes Ackerland':'Ackerland';
 for(const [cat,id] of [['TOTAL','total'],['AGRICULTURE','ag'],['ARABLE','arable']]){
  const r=row(cat,p||'EITHER');$(id+'Metric').textContent=r&&p?pct(percentage(cat,p)):'–';$(id+'Area').textContent=r&&p?`${format(r.protected_ha)} von ${format(r.denominator_ha)} ha`:!p?'Keine Grundkulisse gewählt':'Für dieses Gebiet keine Daten';
 }
 $('metricNote').textContent=(p?`Anteile in ${titles[p]} · `:'Keine Natur- oder Wasserschutzfläche gewählt · ')+def.title+(def.custom?' · Eigene Daten, nicht amtlich geprüft':'');
 $('resultsBody').replaceChildren();for(const p of ['NSG','WSG','BOTH','EITHER']){const tr=document.createElement('tr');for(const s of [titles[p],...['TOTAL','AGRICULTURE','ARABLE'].map(c=>pct(percentage(c,p)))]){const td=document.createElement('td');td.textContent=s;tr.append(td)}$('resultsBody').append(tr)}

 $('agriculture').disabled=$('arable').disabled=!def.rasters;
 $('opacityValue').textContent=$('opacity').value+' %';
 const legend=document.querySelector('.map-legend');legend.replaceChildren();for(const [id,key,label]of [['agriculture','AGRICULTURE','Landwirtschaft'],['arable','ARABLE','Ackerland'],['nsg','NSG','Naturschutzgebiete'],['wsg','WSG','Wasserschutzgebiete'],['overlap','BOTH','Naturschutzgebiet ∩ Wasserschutzgebiet']]){if(!$(id).checked||(['AGRICULTURE','ARABLE'].includes(key)&&!def.rasters))continue;const span=document.createElement('span'),i=document.createElement('i');i.style.setProperty('--swatch',colors[key]);span.append(i,document.createTextNode(label));legend.append(span)}
}
function render(){window.AreaNames?.hide();drawMap();updateStats();window.Transfer?.refresh();window.LayerOpacity?.sync();if(!window.NocsPanel)drawCities()}
function fillRegions(filter='all'){
 $('region').replaceChildren();const add=(id,name)=>{const o=document.createElement('option');o.value=id;o.textContent=name;$('region').append(o)};
  if(filter==='all')add(D.root,'Alle Kreise');else add(filter,'Alle Kreise im Land');
 for(const c of [...D.counties].filter(c=>filter==='all'||'state:'+c.state_id===filter).sort((a,b)=>a.name.localeCompare(b.name,'de')))add(c.id,c.name+' · '+c.kind);
}
function chooseRegion(id,zoom=true,goMap=true){
 if(goMap&&window.AtlasViews&&$('mapView').hidden)AtlasViews.map();
 state.region=id;window.GeoScope?.align(id);
 $('region').value=id;if(zoom)setView(padded(id===D.root?D.bounds:regionObject(id).bounds,.12));render()
}
function configureData(){

 $('definition').replaceChildren();for(const d of Object.values(D.definitions)){const o=document.createElement('option');o.value=d.id;o.textContent=d.title;if(d.custom)o.id='customOption';$('definition').append(o)}
 state.definition=D.defaultDefinition;$('definition').value=state.definition;state.region=D.root;state.view=padded(D.bounds);
 $('stateLayer').hidden=D.root!=='DE';
 fillRegions();$('region').value=D.root;$('removeCustom').hidden=!D.definitions.custom;$('importMessage').textContent='';


 document.querySelectorAll('a.method-link').forEach(a=>a.href=D.root==='DE'?'Methodik_de.txt':'Methodik_bw.txt');
 document.querySelector('.brand small').textContent=D.rootName;
 $('map').setAttribute('aria-label','Interaktive Karte der Schutzgebiete und Flächennutzung: '+D.rootName);
 $('footerText').textContent=D.root==='DE'?'WasserBLIcK/BfG und zuständige Behörden der Länder, 19.10.2026 · BfN nach Angaben der Länder · © BKG (2026) · Eigene Auswertung. Bezugsfläche: VG250 GF4 ohne Meer und Bodensee.':'Grundlage: UIS der LUBW · MLR · © BKG (2026) · Eigene Auswertung. Landesfläche ohne Bodensee.';
 window.GeoScope?.align(D.root);
 render();
}
const scriptLoads=new Map();
function loadDataScript(src){if(!scriptLoads.has(src))scriptLoads.set(src,new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>{s.remove();scriptLoads.delete(src);reject(Error('Kartendaten konnten nicht geladen werden.'))};document.head.append(s)}));return scriptLoads.get(src)}
async function ensureRasters(data,key){const def=data.definitions[key];if(!def.rasters&&def.rasterSource){if(!window.ATLAS_DE_RASTERS?.[key])await loadDataScript(def.rasterSource);def.rasters=window.ATLAS_DE_RASTERS?.[key];if(!def.rasters)throw Error('Landwirtschaftsdarstellung nicht verfügbar.')}}
async function ensureVectors(data){if(data.vectorSources&&!data.vectorsLoaded){await Promise.all(data.vectorSources.map(loadDataScript));data.vectorsLoaded=true}}
async function switchScope(scope){
 const select=$('scope');select.disabled=true;$('definition').disabled=true;$('loadStatus').hidden=false;$('loadStatus').textContent='Kartenansicht wird geladen …';
 try{if(scope==='DE'&&!window.ATLAS_DE)await loadDataScript('data-de.js');
 const target=scope==='DE'?window.ATLAS_DE:BW_DATA;await Promise.all([ensureRasters(target,target.defaultDefinition),ensureVectors(target),target.root==='DE'&&!window.ATLAS_PLACES_DE?loadDataScript('places-de.js'):Promise.resolve()]);
 D=target;sources=[...(D.sources||BW_SOURCES),['Städte und Orte · GeoNames','Ortspunkte aus cities500, Abruf 19.10.2026; CC BY 4.0. Einwohnerzahlen dienen nur der Beschriftungspriorität. Keine Stadtgrenzen oder vollständige Ortsliste.','https://www.geonames.org/export/','Quelle und Download']];configureData();$('loadStatus').hidden=true;
 }catch(e){select.value=D.root;$('loadStatus').textContent=e.message+' Die bisherige Ansicht bleibt verfügbar.';}finally{document.body.classList.remove('initial-loading');select.disabled=false;$('definition').disabled=false;window.dispatchEvent(new Event('atlascontext'))}
}
$('scope').onchange=e=>switchScope(e.target.value);
fillRegions();
$('definition').addEventListener('change',async e=>{const data=D,key=e.target.value;$('definition').disabled=true;try{await ensureRasters(data,key);if(data===D){state.definition=key;render()}}catch(err){$('definition').value=state.definition;toast(err.message)}finally{$('definition').disabled=false;window.dispatchEvent(new Event('atlascontext'))}});$('region').addEventListener('change',e=>chooseRegion(e.target.value,true,false));
for(const id of layerIds)$(id).addEventListener('change',render);$('opacity').addEventListener('input',render);
$('defaults').onclick=()=>{for(const id of layerIds)$(id).checked=defaultVisibleLayers.has(id);$('opacity').value=80;render()};
function zoom(factor,point){const [x,y,w,h]=state.view;const nw=Math.max(2,Math.min(D.bounds[2]*1.6,w*factor)),k=nw/w;const p=point||{x:x+w/2,y:y+h/2};setView([p.x+(x-p.x)*k,p.y+(y-p.y)*k,nw,h*k])}
$('zoomIn').onclick=()=>zoom(.75);$('zoomOut').onclick=()=>zoom(1.3);$('resetView').onclick=()=>chooseRegion(D.root);
function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform($('map').getScreenCTM().inverse())}
$('map').addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.12:.89,point(e))},{passive:false});
$('map').addEventListener('pointerdown',e=>{if(e.button!==0)return;state.drag={start:point(e),view:[...state.view],client:[e.clientX,e.clientY],county:e.target.dataset.county};$('map').setPointerCapture(e.pointerId)});
$('map').addEventListener('pointermove',e=>{if(state.drag){const p=point(e),d=state.drag;setView([state.view[0]+d.start.x-p.x,state.view[1]+d.start.y-p.y,state.view[2],state.view[3]])}else{const c=e.target.dataset.county?regionObject(e.target.dataset.county):null;window.AreaNames?.move(c,point(e))}});
$('map').addEventListener('pointerup',e=>{const d=state.drag;state.drag=null;if(d&&Math.hypot(e.clientX-d.client[0],e.clientY-d.client[1])<5&&d.county)chooseRegion(window.GeoScope?.clickTarget(d.county)||d.county);if($('map').hasPointerCapture(e.pointerId))$('map').releasePointerCapture(e.pointerId)});
$('map').addEventListener('pointercancel',()=>state.drag=null);$('map').addEventListener('pointerleave',()=>$('hoverLabel').hidden=true);
$('map').addEventListener('keydown',e=>{if(e.key==='+'||e.key==='='){e.preventDefault();zoom(.75)}if(e.key==='-'){e.preventDefault();zoom(1.3)}if(e.key==='Home'){e.preventDefault();chooseRegion(D.root)}});
function openSources(){window.MethodTables?.refresh()}
$('dataBtn').onclick=()=>{$('dataDialog').showModal()};document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
const exportLevels={small:{width:1200,label:'Kompakt'},medium:{width:2000,label:'Standard'},high:{width:3200,label:'Hoch'}};
const exportWidth=1600;
// SVG uses xMidYMid meet. Include the visible margins of a zoomed view,
// which can contain neighbouring districts outside the nominal viewBox.
function exportFrame(rect=$('map').getBoundingClientRect()){
 const [x,y,w,h]=state.view;
 const scale=Math.min(rect.width/w,rect.height/h)||1;
 const vw=rect.width/scale||w,vh=rect.height/scale||h;
 let frame=[x+(w-vw)/2,y+(h-vh)/2,vw,vh];
 const [bx,by,bw,bh]=D.bounds;
 const whole=frame[0]<=bx&&frame[1]<=by&&frame[0]+vw>=bx+bw&&frame[1]+vh>=by+bh;
 // Only remove empty space outside the full atlas. Keep its markers clear of the edge.
 if(whole)frame=padded(D.bounds,.045);
 const ratio=frame[3]/frame[2];
 const automatic=ratio>=1?'portrait':'landscape';
 const choice=$('exportOrientation').value;
 const orientation=choice==='auto'||choice==='slide'?automatic:choice;
 const height=Math.round(exportWidth*(orientation==='portrait'?Math.SQRT2:1/Math.SQRT2));
 return {frame,ratio,automatic,orientation,height,slide:choice==='slide'};
}
function updateOrientation(){
 const {automatic,height,slide}=exportFrame();
 const label='A4 automatisch · '+(automatic==='portrait'?'Hochformat':'Querformat');
 const option=$('exportOrientation').options[0];
 if(option.textContent!==label)option.textContent=label;
 const key=$('exportQuality').value,width=exportLevels[key].width;
 const hint='PNG '+width+(slide?' px breit':' × '+Math.round(width*height/exportWidth)+' px')+' · SVG '+(key==='high'?'mit Originalvektoren':'mit eingebettetem Kartenbild');
 if($('exportHint').textContent!==hint)$('exportHint').textContent=hint;
}
// Keep the interactive key and all export formats on the same filter snapshot.
function criteriaKey(rules){
 const compact={
  arableShare:D.municipal?'Ackeranteil in der Gemeinde':'Ackeranteil im Kreis',wsgShare:'Acker im WSG / Acker gesamt',nsgShare:'Acker im NSG / Acker gesamt',
  wheatArable:'Winterweizen am WSG-Acker',rootsArable:'Kartoffeln, Zuckerrüben und Raps am WSG-Acker',
  yield5:'Winterweizenertrag 2021–2025',eitherRisk:'WSG-Acker mit hoher Erosionsgefahr oder schwerem Boden',
  risk:'WSG-Acker mit hoher Erosionsgefahr',clay:'WSG-Acker mit schwerem Boden',
  disposable:'Verfügbares Gesamteinkommen 2024',perHead:'Verfügbares Einkommen pro Kopf 2024',density:'Bevölkerungsdichte '+(D.municipal?2025:2023),eitherShare:'Acker in NSG oder WSG / Acker gesamt',
  nitrate:'Grundwasserfläche mit schlechtem Zustand wegen Nitrat',
  farmAPct:'Messstellen mit Wirkstoffen oder rM/xM > 0,1 µg/l (1973–2021)',
  fusDensityWheat:'Starke bis sehr starke Fusariengefahr auf WSG-Winterweizen (JKI 1999)'
 };
 const number=v=>v.toLocaleString('de-DE',{maximumFractionDigits:9});
 const entries=rules.map(({key,min,max,strictMin,classFilter})=>{
  if(classFilter)return {label:'Fusarien · Winterweizen im WSG (JKI 1999)',value:max===0?'höchstens mittel':'stark / sehr stark vorhanden'};
  if(key==='overallRank')return {label:D.municipal?'Gesamtplatz des Kreises':'Gesamtplatz',value:min===max?String(min):min+'–'+max};
  const spec=window.Transfer.specs[key];
  const value=strictMin?'> '+number(min)+(max!=null?' bis ≤ '+number(max):''):min!=null&&max!=null?(min===max?'= '+number(min):number(min)+' bis '+number(max)):min!=null?'≥ '+number(min):'≤ '+number(max);
  const label=D.municipal&&MunicipalData.countyValue(key)?spec.title:spec.brief||compact[key]||spec.title;
  const shortUnit=spec.brief||compact[key];
  const unit=shortUnit&&spec.unit.startsWith('%')?'%':spec.unit;
  return {label,value:value+' '+unit};
 });
 const notes=[];
 if(rules.some(r=>r.key==='overallRank')){
  const stats=KreisRang.data();
  notes.push('Bundesweit · '+stats.size+' Kreise');
  if(KreisRang.gated)notes.push('Vorauswahl · '+KreisRang.gateLabel);
  notes.push(...KreisRang.indices.map(i=>KreisRang.arrow(i)+' '+KreisRang.labels[i]+(KreisRang.allKeys[i]===KreisRang.fusKey?' (JKI 1999)':'')+' · '+KreisRang.weight(i)));
  if(stats.psmMissing)notes.push('PSM · '+stats.psmMissing+' Kreise mit Ersatzwert 0 %');
 }
 if(rules.some(r=>r.classFilter&&r.max===0))notes.push('Gesamte Winterweizenfläche im WSG bewertet');
 if(rules.some(r=>r.key==='farmAPct'))notes.push('rM/xM = relevante bzw. potenziell relevante Metaboliten');
 if(entries.some(r=>/WSG/.test(r.label)))notes.push('WSG = Wasserschutzgebiet');
 if(entries.some(r=>/NSG/.test(r.label)))notes.push('NSG = Naturschutzgebiet');
 return {title:rules.length===1&&rules[0].key==='overallRank'?'Gesamtplatz '+entries[0].value:rules.length===1?'Kriterium erfüllt':'Alle '+rules.length+' Kriterien erfüllt',entries,notes};
}
function legendItems(map,tr){
 const items=[];
 const add=(label,color,kind='area',symbol='')=>items.push({label,color,kind,symbol});
 const visible=selector=>map.querySelector(selector+':not([opacity="0"])');
 const theme=tr.environment&&visible('#standortRaster')?tr.environment:null;
 if(theme||visible('#transferTheme')){
  add(theme?theme.title+' · '+theme.unit:tr.title,null,'heading');
  for(const b of theme?theme.legend:tr.bins)add(b.label,b.color);
  if(theme)add(theme===SoilMix.info?'Keine Übereinstimmung oder fehlende Daten':'Keine Daten / nicht abgedeckt','#fafbf7');
  else if(map.querySelector('[fill="url(#transfer-missing)"]'))add('Keine Daten','#adb4af','hatch');
 }
 for(const [id,key,label] of [['agriculture','AGRICULTURE','Landwirtschaftsfläche'],['arable','ARABLE','Ackerland'],['nsg','NSG','Naturschutzgebiete'],['wsg','WSG','Wasserschutzgebiete'],['overlap','BOTH','Natur- ∩ Wasserschutzgebiet']]){
  if(visible('[data-layer="'+id+'"]'))add(label,colors[key]);
 }
 for(const p of tr.additionalProtection||[]){
  const path=map.querySelector('[data-protection-layer="'+p.key+'"]');
  if(path&&path.getAttribute('opacity')!=='0')add(p.key==='ffh'?'FFH-Gebiete':p.title,p.color,'outline',path.getAttribute('stroke-dasharray'));
 }
 if(visible('#standortCatchment'))add('Trinkwassereinzugsgebiete · Bayern','#437cff','hatch');
 if($('stateLines').checked&&D.states?.length)add('Landesgrenzen','#213e32','line');
 if(D.municipal&&$('townLines').checked)add('Gemeindegrenzen','#465d50','thin');
 if($('county').checked)add('Kreisgrenzen','#465d50','thin');
 if(state.region!==D.root)add(regionName(),'#203e32','outline');
 if(map.querySelector('[data-search-saved]'))add('Gemerkt','#9a6018','line','6 4');
 if(map.querySelector('.county-label'))add(D.municipal?'Gemeindenamen':'Kreisnamen','#2e453a','type');
 if(map.querySelector('[data-place]'))add('Städte und Orte','#26372f','boldtype');
 // Use the rendered markers so zoom, clustering and the partner filter agree with the map.
 const markers=[...map.querySelectorAll('.transfer-point')].map(g=>({
  symbol:g.querySelector('text').textContent,color:g.firstElementChild.getAttribute('fill')
 }));
 for(const g of tr.groups.filter(g=>g.baker)){
  const color=g.color;
  if(markers.some(m=>m.symbol==='F'&&m.color===color))add('Filialorte · '+g.name,color,'point','F');
 }
 for(const g of tr.groups)if(markers.some(m=>m.symbol===g.symbol))add(g.name,g.color,'point',g.symbol);

 if(markers.some(m=>/^\d+$/.test(m.symbol)))add('Anzahl der Einträge','#243b43','point','2');
 return items;
}
function legendSymbol({kind,color,symbol}){
 const dash=symbol&&symbol!=='none'?' stroke-dasharray="'+symbol+'"':'';
 if(kind==='line'||kind==='thin')return '<path d="M0 0H26" stroke="'+color+'" stroke-width="'+(kind==='thin'?1.5:3.5)+'"'+dash+'/>';
 if(kind==='dot')return '<circle cx="12" r="5" fill="'+color+'"/>';
 if(kind==='type'||kind==='boldtype')return '<text x="0" y="6" font-size="17" font-weight="'+(kind==='type'?400:700)+'">Aa</text>';
 if(kind==='point'){
  return '<circle cx="12" r="12" fill="'+color+'"/><text x="12" y="5" text-anchor="middle" fill="white" font-size="14" font-weight="700">'+esc(symbol)+'</text>';
 }
 if(kind==='match')return '<rect x="1" y="-9" width="22" height="18" rx="2" fill="'+matchStyle.fill+'" fill-opacity="'+(window.LayerOpacity?.matchAlpha()??matchStyle.opacity/100)+'" stroke="'+matchStyle.stroke+'" stroke-width="3"/>';
 if(kind==='open')return '<rect x="1" y="-9" width="22" height="18" rx="2" fill="'+matchStyle.fill+'" fill-opacity="'+((window.LayerOpacity?.matchAlpha()??matchStyle.opacity/100)*matchStyle.openRatio)+'" stroke="'+matchStyle.openStroke+'" stroke-width="1.5"/><path d="M1 0l9 -9M1 8l17 -17M8 9L23 -6M16 9l7 -7" stroke="'+matchStyle.openStroke+'" stroke-opacity=".55" stroke-width="1.2"/>';
 if(kind==='hatch')return '<rect x="1" y="-9" width="22" height="18" fill="white" stroke="'+color+'"/><path d="M1 0l9 -9M1 8l17 -17M8 9L23 -6M16 9l7 -7" stroke="'+color+'" stroke-width="1.6"/>';
 if(kind==='outline')return '<rect x="1" y="-9" width="22" height="18" rx="2" fill="'+color+'" fill-opacity=".14" stroke="'+color+'" stroke-width="2.5"'+dash+'/>';
 return '<rect x="1" y="-9" width="22" height="18" rx="2" fill="'+color+'" stroke="#203e32" stroke-opacity=".22"/>';
}
const areaOptions=[['outTotal','TOTAL','Gesamtfläche'],['outAg','AGRICULTURE','Landwirtschaft'],['outArable','ARABLE','Ackerland']];
function outputEnabled(id){return $(id).checked&&!$(id).disabled}
function exportLayout(items,tr,{frame,ratio,height,slide},credits){
 const ctx=document.createElement('canvas').getContext('2d');
 function lines(value,limit,size,weight){
  ctx.font=weight+' '+size+'px Arial, sans-serif';
  const fits=s=>ctx.measureText(s).width<=limit;
  const rows=[];let line='';
  for(const word of String(value).trim().split(/\s+/)){
   const next=line?line+' '+word:word;
   if(fits(next)){line=next;continue}
   if(line)rows.push(line);
   line='';
   for(const c of word){if(!fits(line+c)){rows.push(line);line=''}line+=c}
  }
  if(line)rows.push(line);
  return rows;
 }
 const text=(x,y,s,size,weight=400,color='#233c36')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'">'+esc(s)+'</text>';
 const blocks=[];
 const showCriteria=tr.search?.rules?.length&&(outputEnabled('outLegend')||outputEnabled('outRules'));
 const legendZoom=Number($('legendSize').value);
 const colWidth=showCriteria?410:355,inner=colWidth-44;
 const sourceRows=outputEnabled('outSources')?lines('Quellen · '+credits.join(' · '),exportWidth-50,16,400):[];
 let contentHeight=height-(sourceRows.length?sourceRows.length*21+23:0);
 // Prefer a single, readable column. Split very tall legends near the midpoint.
 const wrapHeight=contentHeight;
 function block(svg,h){blocks.push({svg,h})}
 function section(title,entries){
  const rows=lines(title,inner,21,700);
  let head=rows.map((s,i)=>text(0,21+i*25,s,21,700)).join('');
  const headHeight=rows.length*25+9;
  const parts=[];
  for(const [i,item] of entries.entries()){
   if(item.value){
    const size=17,step=21;
    ctx.font='600 '+size+'px Arial, sans-serif';
    const valueWidth=Math.ceil(ctx.measureText(item.value).width);
    const stacked=valueWidth>inner*.49;
    const labels=lines(item.label,stacked?inner:inner-valueWidth-16,size,400);
    const values=stacked?lines(item.value,inner,size,600):[item.value];
    const y=i?0:headHeight;
    const height=y+(labels.length+(stacked?values.length:0))*step+10;
    const label=labels.map((v,j)=>text(0,y+size+j*step,v,size)).join('');
    const value=values.map((v,j)=>'<text x="'+inner+'" y="'+(y+size+(j+(stacked?labels.length:0))*step)+'" font-weight="600" font-size="'+size+'" text-anchor="end" fill="#154e39">'+esc(v)+'</text>').join('');
    parts.push([(i?'':head)+label+value+'<path d="M0 '+(height-5)+'h'+inner+'" stroke="#d7e4dc"/>',height]);
    continue;
   }
   const indent=item.kind?35:0,size=item.size||19;
   const content=lines(item.label,inner-indent,size,item.bold?600:400);
   const y=i?0:headHeight;
   const symbol=indent?'<g transform="translate(0 '+(y+13)+')">'+legendSymbol(item)+'</g>':'';
   const label=content.map((s,j)=>text(indent,y+size+j*(size+4),s,size,item.bold?600:400,item.colorText)).join('');
   parts.push([(i?'':head)+symbol+label,y+content.length*(size+4)+(indent?9:5)]);
  }
  const total=parts.reduce((sum,part)=>sum+part[1],0);
  if(total<=wrapHeight*.64){
   // Keep related keys together if the full section fits in one column.
   let offset=0;
   const content=parts.map(([svg,h])=>{
    const row='<g transform="translate(0 '+offset+')">'+svg+'</g>';offset+=h;return row;
   }).join('');
   block(content,total);
  }else for(const [svg,h] of parts)block(svg,h);
  if(blocks.length)blocks[blocks.length-1].h+=14;
 }
 if(outputEnabled('outRegion')&&!areaOptions.some(([id])=>outputEnabled(id)))section('Region',[{label:regionName()}]);
 if(showCriteria){
  const search=tr.search,key=criteriaKey(search.rules),total=GeoScope.counties().length;
  const counts=search.matches+' von '+total+(D.municipal?' Gemeinden · ':' Kreisen · ')+search.scope;
  const rows=[{kind:'match',label:key.title,bold:true,colorText:'#154e39'},{label:counts,size:17},...key.entries];
  if(search.unknown)rows.push({kind:'open',label:'Datenlücken · '+search.unknown+(D.municipal?(search.unknown===1?' Gemeinde':' Gemeinden'):(search.unknown===1?' Kreis':' Kreise')),size:17});
  rows.push(...key.notes.map(label=>({label,size:15,colorText:'#516a5b'})));
  section(D.municipal?'Gemeindeauswahl':'Kreisauswahl',rows);
 }
 if(items.length){
  const theme=items[0].kind==='heading';
  const n=theme?1+(tr.environment?tr.environment.legend.length:tr.bins.length):0;
  let end=n;
  if(theme&&items[n]?.label.startsWith('Keine '))end++;
  if(theme)section(items[0].label,items.slice(1,end));
  if(items.length>end)section('Legende',items.slice(end));
 }
 if(outputEnabled('outData'))section('Datengrundlage',[{label:definition().title}]);
 const requested=areaOptions.filter(([id])=>outputEnabled(id));
 const p=currentProtection();
 if(p&&requested.length){
  const fields=[{label:regionName(),bold:true},{label:'Anteil in '+titles[p],size:17}];
  for(const [,cat,title] of requested){
   const r=row(cat,p);
   fields.push({label:title+' · '+pct(percentage(cat,p)),bold:true});
   if(r)fields.push({label:format(r.protected_ha,1)+' von '+format(r.denominator_ha,1)+' ha',size:16,colorText:'#536760'});
  }
  section('Flächenbilanz',fields);
 }
 // First fit the legend in one column. Two columns are useful only if the
 // resulting text is actually larger. Leave at least half the page for the map.
 const room=contentHeight-36;
 const total=blocks.reduce((h,b)=>h+b.h,0);
 let factor=Math.min(legendZoom,room/(total||1)),split=blocks.length;
 let above=0;
 for(let i=1;i<blocks.length;i++){
  above+=blocks[i-1].h;
  const two=Math.min(legendZoom,exportWidth*.49/(2*colWidth),room/Math.max(above,total-above));
  if(two>factor){factor=two;split=i}
 }
 const columns=total?[blocks.slice(0,split),blocks.slice(split)].filter(c=>c.length):[];
 const sideWidth=columns.length*colWidth*factor;
 const available=exportWidth-sideWidth;
 const mapWidth=Math.min(available,contentHeight/ratio),mapHeight=mapWidth*ratio;
 const tallest=Math.max(0,...columns.map(c=>c.reduce((h,b)=>h+b.h,0)));
 if(slide){
  const trim=Math.max(0,Math.floor(contentHeight-Math.max(mapHeight,tallest*factor+36)));
  height-=trim;
  contentHeight-=trim;
 }
 const mapX=(available-mapWidth)/2,mapY=(contentHeight-mapHeight)/2;
 const top=Math.max(18,Math.min(mapY+18,contentHeight-tallest*factor-18));
 let svg=columns.map((col,i)=>{
  const left=mapX+mapWidth+(i*colWidth+22)*factor;
  let y=0;
  const content=col.map(b=>{
   const line='<g transform="translate(0 '+y+')">'+b.svg+'</g>';y+=b.h;return line;
  }).join('');
  return '<g transform="translate('+left+' '+top+') scale('+factor+')">'+content+'</g>';
 }).join('');
 if(outputEnabled('outScale')){
  const scale=mapWidth/frame[2];
  const max=160/scale,unit=10**Math.floor(Math.log10(max));
  const km=([5,2,1].find(n=>n*unit<=max)||1)*unit,len=km*scale;
  const label=km<1?format(km*1000)+' m':format(km)+' km';
  svg+='<g transform="translate('+(mapX+18)+' '+(mapY+mapHeight-66)+')"><rect width="'+(len+26)+'" height="50" rx="5" fill="white" opacity=".92"/>'+text(13,22,label,17,600)+'<path d="M13 31v10m0 -5h'+len+'m0 -5v10" fill="none" stroke="#233c36" stroke-width="2"/></g>';
 }
 svg+=sourceRows.map((s,i)=>text(22,contentHeight+28+i*21,s,16,400,'#50615b')).join('');
 return {mapWidth,mapHeight,mapX,mapY,available,contentHeight,height,svg};
}
function exportSnapshot(){
 const map=$('map'),rect=map.getBoundingClientRect();
 if(!rect.width||!rect.height||$('scope').disabled||$('definition').disabled)throw Error('Die Karte wird noch geladen.');
 window.LayerOpacity?.sync();
 const tr=window.Transfer.exportInfo(),items=outputEnabled('outLegend')?legendItems(map,tr):[];
 const clone=map.cloneNode(true);
 for(const attr of ['id','role','tabindex','aria-label'])clone.removeAttribute(attr);

 clone.setAttribute('overflow','hidden');
 const page=exportFrame(rect);
 clone.setAttribute('viewBox',page.frame.join(' '));
 // Retain label positions and convert screen strokes to map units once.
 const scale=map.getScreenCTM().a;
 // Keep the country silhouette visible on white slides, even without boundary layers.
 if(!$('county').checked&&!$('stateLines').checked&&!(D.municipal&&$('townLines').checked)){
  const base=clone.firstElementChild;
  base.setAttribute('stroke','#879d92');
  base.setAttribute('stroke-width',String(2.2/scale));
  base.setAttribute('stroke-linejoin','round');
  base.setAttribute('paint-order','stroke fill');
 }
 for(const p of clone.querySelectorAll('[vector-effect="non-scaling-stroke"]')){
  p.removeAttribute('vector-effect');
  p.setAttribute('stroke-width',Number(p.getAttribute('stroke-width')||1)/scale);
  const dash=p.getAttribute('stroke-dasharray');
  if(dash&&dash!=='none')p.setAttribute('stroke-dasharray',dash.split(/[ ,]+/).map(x=>Number(x)/scale).join(' '));
 }
 for(const p of clone.querySelectorAll('.county-hit')){
  if(p.getAttribute('stroke')==='none')p.remove();
  else p.removeAttribute('class');
 }
 for(const t of clone.querySelectorAll('.county-label')){
  t.setAttribute('font-family','system-ui, sans-serif');t.setAttribute('paint-order','stroke');
  t.setAttribute('stroke','#fff');t.setAttribute('stroke-linejoin','round');t.setAttribute('fill','#2e453a');
 }
 const credits=[D.municipal&&'Gemeinden · BKG VG250-EW 31.12.2025 · dl-de/by-2-0 · eigene Flächenberechnung (10-m-Raster)',D.root==='DE'?'WasserBLIcK/BfG & Länder · BfN nach Angaben der Länder · © BKG (2026) · CC BY 4.0 / dl-de/by-2-0':'Grundlage: UIS der LUBW · MLR (2026), dl-de/by-2-0 · © BKG (2026), dl-de/by-2-0 / LBM: CC BY 4.0',
  window.BAKERY_NETWORKS?.attribution,tr.additionalProtection?.length&&tr.additionalProtectionCredit,tr.environment?.credit,tr.catchment?.credit,
  ...Regional.credits([window.Transfer.selectedMetric(),...(tr.search?.rules||[]).map(r=>r.key)]),
  map.querySelector('[data-place]')&&'GeoNames (CC BY 4.0) · https://www.geonames.org/', 'Eigene Darstellung · https://delbasso.github.io/Schutzgebiete/'].filter(Boolean);
 const layout=exportLayout(items,tr,page,credits);
 const transparent=outputEnabled('outTransparent');
 clone.setAttribute('width',layout.mapWidth);clone.setAttribute('height',layout.mapHeight);
 const meta=JSON.stringify({credits,transparent,orientation:layout.height>exportWidth?'portrait':'landscape',slide:page.slide,definition:definition().title,region:regionName(),viewBox:clone.getAttribute('viewBox'),
  legend:items.map(i=>i.label),sources:[...Regional.sources,...sources.map(s=>({title:s[0],url:s[2]})),...(definition().sources||[])],
  additionalProtection:tr.additionalProtection,environment:tr.environment,catchment:tr.catchment,criteria:tr.search?.rules});
 return {clone,...layout,transparent,meta,filename:'Schutzgebiete_'+(D.municipal?'Gemeinden_':'')+state.region+'_'+state.definition};
}
$('exportQuality').onchange=()=>{
 const p=currentProtection();
 for(const [id] of areaOptions)$(id).disabled=!p;
 const rules=window.Transfer?.exportInfo().search?.rules||[];
 const withLegend=outputEnabled('outLegend');
 $('outRules').disabled=!rules.length||withLegend;
 $('outRules').parentElement.hidden=$('outRules').disabled;
 $('criteriaHint').hidden=!rules.length||!withLegend;
 $('outStatsHint').textContent=!p?'Dafür Natur- oder Wasserschutzgebiete aktivieren.':areaOptions.some(([id])=>outputEnabled(id))?regionName()+' · '+titles[p]:'';
 $('outStatsHint').hidden=!$('outStatsHint').textContent;
 updateOrientation();
};
$('mapExportMenu').addEventListener('change',()=>$('exportQuality').onchange());
$('mapExportMenu').addEventListener('toggle',()=>$('exportQuality').onchange());
$('exportQuality').onchange();
async function svgCanvas(svg,width,height){
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
 try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Kartenbild konnte nicht gerendert werden.'));img.src=url});const c=document.createElement('canvas');c.width=width;c.height=height;c.getContext('2d').drawImage(img,0,0,width,height);return c}finally{URL.revokeObjectURL(url)}
}
async function preparedSvg(key,embed=false){
 await Promise.all([window.Standort?.ready(),window.ExtraProtection?.ready()]);
 const shot=exportSnapshot(),{clone,mapWidth,mapHeight,mapY,height,meta}=shot;
 const width=exportLevels[key].width;
 let map=new XMLSerializer().serializeToString(clone);
 if(embed){
  const canvas=await svgCanvas(map,Math.round(mapWidth*width/exportWidth),Math.round(mapHeight*width/exportWidth));
  map='<image width="'+mapWidth+'" height="'+mapHeight+'" preserveAspectRatio="none" href="'+canvas.toDataURL('image/png')+'"/>';
 }
 const svg='<svg xmlns="'+NS+'" width="'+exportWidth+'" height="'+height+'" viewBox="0 0 '+exportWidth+' '+height+'">'+
  '<metadata>'+esc(meta)+'</metadata>'+(shot.transparent?'':'<rect width="100%" height="100%" fill="#fff"/>')+
  '<g transform="translate('+shot.mapX+' '+mapY+')">'+map+'</g>'+
  '<g font-family="Arial, sans-serif" fill="#233c36">'+shot.svg+'</g></svg>';
 return {svg,width,height:Math.round(width*height/exportWidth),meta,filename:shot.filename};
}
// Preserve attribution outside the visible image in a standard PNG iTXt chunk.
async function pngWithSources(canvas,meta){
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
 if(!blob)throw Error('PNG konnte nicht erzeugt werden.');
 const data=new TextEncoder().encode('iTXtDescription\0\0\0\0\0'+meta);
 let crc=0xffffffff;
 for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const uint=n=>{const b=new DataView(new ArrayBuffer(4));b.setUint32(0,n);return b.buffer};
 return new Blob([blob.slice(0,-12),uint(data.length-4),data,uint(crc^0xffffffff),blob.slice(-12)],{type:'image/png'});
}
async function exportFile(kind){
 const key=$('exportQuality').value,q=exportLevels[key],btn=$(kind+'Export');btn.disabled=true;
 try{
  const {svg,width,height,meta,filename}=await preparedSvg(key,kind==='svg'&&key!=='high');
  const blob=kind==='svg'?new Blob([svg],{type:'image/svg+xml;charset=utf-8'}):await pngWithSources(await svgCanvas(svg,width,height),meta);
  download(blob,filename+'_'+key+'.'+kind);
  toast(q.label+' · '+kind.toUpperCase()+' exportiert ('+(blob.size/1024/1024).toFixed(2)+' MB).');
 }catch(e){toast('Export fehlgeschlagen: '+e.message)}finally{btn.disabled=false}
}
$('svgExport').onclick=()=>exportFile('svg');$('pngExport').onclick=()=>exportFile('png');
$('previewBtn').onclick=async()=>{
 const btn=$('previewBtn');btn.disabled=true;btn.textContent='Vorschau wird erstellt …';
 try{
  const {svg,width,height}=await preparedSvg('medium');
  const canvas=await svgCanvas(svg,width,height);
  const img=$('previewImage');img.src=canvas.toDataURL('image/png');await img.decode();
  const preview=$('exportPreview');
  // Match the image height limit in export.css while leaving space for the controls.
  preview.style.width='min(96vw,1350px,max(370px,calc((95dvh - 100px) * '+(width/height)+' + 40px)))';
  preview.showModal();
 }catch(e){toast('Vorschau konnte nicht erstellt werden. '+e.message)}
 finally{btn.disabled=false;btn.textContent='Kartenvorschau'}
};
$('previewEdit').onclick=()=>$('exportPreview').close();
$('previewPrint').onclick=()=>{$('exportPreview').close();$('printBtn').click()};
$('printBtn').onclick=async()=>{
 const btn=$('printBtn');btn.disabled=true;
 try{
  const {svg,width,height}=await preparedSvg('medium');
  const canvas=await svgCanvas(svg,width,height);
  let container=$('printOutput');
  if(!container){container=document.createElement('div');container.id='printOutput';document.body.append(container)}
  const img=new Image();img.alt='Kartenausschnitt mit ausgewählten Angaben';
  img.src=canvas.toDataURL('image/png');await img.decode();container.replaceChildren(img);
  // A single page rule also works in print engines that ignore named pages.
  let page=$('mapPrintFormat');
  if(!page){page=document.createElement('style');page.id='mapPrintFormat';document.head.append(page)}
  const portrait=height>width;
  page.textContent='@media print{@page{size:A4 '+(portrait?'portrait':'landscape')+';margin:8mm}'+
   'html,body,#printOutput{width:'+(portrait?190:280)+'mm!important;height:'+(portrait?280:190)+'mm!important}}';
  window.print();
 }catch(e){toast('Druckansicht konnte nicht erstellt werden.')}finally{btn.disabled=false}
};
$('csvExport').onclick=()=>{const lines=[['Gebiet','Definition','Bezugsfläche','Schutztyp','Bezugsfläche ha','geschützt ha','Anteil Prozent']];for(const [id,rows]of Object.entries(definition().records)){const name=regionName(id);for(const r of rows)lines.push([name,definition().title,r.land_category,r.protection,r.denominator_ha,r.protected_ha,r.denominator_ha?100*r.protected_ha/r.denominator_ha:''])}const csv=lines.map(l=>l.map(v=>'"'+String(typeof v==='number'?String(v).replace('.',','):v).replaceAll('"','""')+'"').join(';')).join('\r\n');download(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),`Kreise_${state.definition}.csv`)};
function packageDefinition(){return {schema:D.root==='BW'?'schutzgebiete-bw-definition-v1':'schutzgebiete-de-definition-v1',boundary:D.boundary,protection:D.protection,title:definition().title,note:definition().note,year:definition().year,sources:definition().sources||sources.map(s=>({title:s[0],url:s[2]})),records:definition().records}}
$('templateBtn').onclick=()=>download(new Blob([JSON.stringify(packageDefinition(),null,2)],{type:'application/json'}),'Flaechendefinition_Vorlage.json');
function validateDefinition(x){
 if(x?.schema!==(D.root==='BW'?'schutzgebiete-bw-definition-v1':'schutzgebiete-de-definition-v1')||x.boundary!==D.boundary||x.protection!==D.protection)throw Error('Schema, Gebietsgrenzen oder Schutzkulisse passen nicht. Bitte die JSON-Vorlage verwenden.');
 if(typeof x.title!=='string'||x.title.length<3||x.title.length>80||typeof x.note!=='string'||x.note.length>1500||!Number.isInteger(x.year)||x.year<1900||x.year>2100)throw Error('Titel, Beschreibung oder Jahr ist ungültig.');
 if(!Array.isArray(x.sources)||!x.sources.length||x.sources.length>20||x.sources.some(s=>typeof s.title!=='string'||s.title.length>150||typeof s.url!=='string'||!/^https:\/\//i.test(s.url)))throw Error('Mindestens eine Quelle mit HTTPS-Link ist erforderlich.');
 if(!x.records||!x.records[D.root]||Object.keys(x.records).some(k=>k!==D.root&&![...(D.states||[]),...D.counties].some(c=>c.id===k)))throw Error('Gebietskennungen sind ungültig oder das Gesamtgebiet fehlt.');
 const required=['NSG','WSG','BOTH','EITHER','NSG_ONLY','WSG_ONLY'];
 for(const [id,rows]of Object.entries(x.records)){
  if(!Array.isArray(rows)||rows.length!==18)throw Error('Je Gebiet werden 18 Zeilen benötigt: drei Bezugsflächen × sechs Schutztypen.');
  for(const cat of ['TOTAL','AGRICULTURE','ARABLE']){const subset=rows.filter(r=>r.land_category===cat);if(subset.length!==6||required.some(p=>subset.filter(r=>r.protection===p).length!==1))throw Error('Doppelte oder fehlende Kennzahl.');const t=Object.fromEntries(subset.map(r=>[r.protection,r]));for(const r of subset){if(!Number.isFinite(r.denominator_ha)||!Number.isFinite(r.protected_ha)||r.denominator_ha<=0||r.protected_ha<0||r.protected_ha>r.denominator_ha||Math.abs(r.denominator_ha-t.NSG.denominator_ha)>.001)throw Error('Ungültige Flächenwerte.')}if(Math.abs(t.NSG.protected_ha+t.WSG.protected_ha-t.BOTH.protected_ha-t.EITHER.protected_ha)>.02||Math.abs(t.NSG_ONLY.protected_ha+t.BOTH.protected_ha-t.NSG.protected_ha)>.02||Math.abs(t.WSG_ONLY.protected_ha+t.BOTH.protected_ha-t.WSG.protected_ha)>.02)throw Error('Flächenidentitäten stimmen nicht.');if(cat==='TOTAL'){const ref=D.definitions[D.defaultDefinition].records[id];if(!ref||subset.some(r=>{const s=ref.find(s=>s.land_category===cat&&s.protection===r.protection);return Math.abs(s.denominator_ha-r.denominator_ha)>.1||Math.abs(s.protected_ha-r.protected_ha)>.1}))throw Error('Die Gesamtfläche/Schutzkulisse weicht von diesem Atlas ab.')}}
  const den=cat=>rows.find(r=>r.land_category===cat).denominator_ha;if(den('ARABLE')>den('AGRICULTURE')||den('AGRICULTURE')>den('TOTAL'))throw Error('Ackerland muss Teil der Landwirtschaftsfläche sein.');
  for(const p of required){const a=cat=>rows.find(r=>r.land_category===cat&&r.protection===p).protected_ha;if(a('ARABLE')>a('AGRICULTURE')+.001||a('AGRICULTURE')>a('TOTAL')+.001)throw Error('Geschütztes Ackerland muss innerhalb der geschützten Landwirtschaftsfläche liegen; diese innerhalb der gesamten Schutzfläche.');}
 }
 return {id:'custom',title:x.title,note:x.note,year:x.year,sources:x.sources,records:x.records,custom:true};
}
$('dataUpload').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>12000000)throw Error('Datei ist größer als 12 MB.');const def=validateDefinition(JSON.parse(await f.text()));D.definitions.custom=def;let o=$('customOption');if(!o){o=document.createElement('option');o.id='customOption';o.value='custom';$('definition').append(o)}o.textContent='Eigene Daten · '+def.title;state.definition='custom';$('definition').value='custom';if(!def.records[state.region])state.region=D.root;$('region').value=state.region;$('removeCustom').hidden=false;$('importMessage').textContent='Definition geladen. Formale Prüfungen bestanden; keine amtliche Validierung.';render();toast('Eigene Definition geladen. Landwirtschaftsgeometrien sind für diesen Import nicht verfügbar.')}catch(err){$('importMessage').textContent=err.message}finally{e.target.value=''}};
$('removeCustom').onclick=()=>{delete D.definitions.custom;$('customOption')?.remove();state.definition=D.defaultDefinition;$('definition').value=state.definition;$('removeCustom').hidden=true;$('importMessage').textContent='Eigene Definition entfernt.';render()};
new ResizeObserver(()=>{drawCities();updateOrientation()}).observe($('map'));
function fitMapToViewport(){
 const header=document.querySelector('body>header'),top=document.querySelector('.workspace-top');
 // Document layout is independent of scroll position, so scrolling never resizes the map.
 const available=window.innerHeight-header.offsetHeight-18;
 document.documentElement.style.setProperty('--map-panel-height',Math.max(120,available)+'px');
}
new ResizeObserver(fitMapToViewport).observe(document.querySelector('body>header'));
new ResizeObserver(fitMapToViewport).observe(document.querySelector('.workspace-top'));
window.addEventListener('resize',fitMapToViewport);fitMapToViewport();
configureData();document.body.classList.add('initial-loading');$('regionTitle').textContent='Deutschland';$('scope').value='DE';switchScope('DE');
