'use strict';
(()=>{
 const topics=['Alle Themen','Flächen & Schutz','Ranglisten','Kreisvergleich','Boden & Wasser','PSM-Messstellen','Partner & Förderung','Quellenverzeichnis'];
 const refs=topics.length-1, table=$('refTable'), query=$('refQuery'), nav=$('refTopics');
 const fold=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');
 const clean=node=>node.textContent.replace(/\s+/g,' ').replace(/ [↗↓]$/,'').trim();
 const headers=['Thema','Stand / Bezug','Was wird erfasst?','Was ist zu beachten?','Quelle'];
 const columns=['Datenquelle','Bereich','Zugang','Hinweise & Lizenz'];
 let active=0, rows=[], register=[], visible=[], last, scope;
 // Read the original notes and credits from the modules that own the data.
 function build(){
  rows=[];register=[];
  const def=definition(),de=D.root==='DE',fiona=def.id==='fiona',local=def.custom;
  const report=de?'Methodik_de.txt':'Methodik_bw.txt';
  const byURL=new Map(),notes=new Map(),tmp=document.createElement('template');
  tmp.innerHTML=Transfer.methodsHTML();
  const link=(name,url)=>({name,url});
  const ref=(title,url,area,label='Öffnen',extra='')=>{
   if(!url)return;
   if(!byURL.has(url)){
    const item={title,url,area,label,extra};
    register.push(item);byURL.set(url,item);
   }
   return link(title,url);
  };
  const lookup=re=>sources.find(([t])=>re.test(t))?.[2];
  const base=(name,re)=>link(name,lookup(re));
  for(const [name,note,url,label] of sources)ref(name,url,'Kartengrundlage',label,note);
  for(const s of def.sources||[])ref(s.title,s.url,'Flächendefinition');
  ref('Eigene Flächenberechnung · '+D.rootName,report,'Flächen & Schutz','Methodik (TXT)');
  ref('Wasserschutzgebiete im Ländervergleich','Wasserschutz-Pruefung.html','Flächen & Schutz','Länderabgleich');
  ref('AELF Augsburg · Bodennutzung 2025','https://www.aelf-au.bayern.de/landwirtschaft/pflanzenbau/114565/index.php','Winterdinkel im Landkreis','InVeKoS, Mai 2025');
  const R=Regional.sources,T=TRANSFER_DATA.sources;
  const statistics='Statistische Ämter des Bundes und der Länder · dl-de/by-2-0';
  const areas=['Kulturen im WSG','Kulturen im WSG','Kulturen im WSG','WSG im Vergleich','Boden & Erosion','Boden & Erosion','Boden & Erosion','Grundwasser','Ertrag','Ertrag','Ertrag','Bevölkerung & Einkommen','Bevölkerung & Einkommen','Bevölkerung & Einkommen','Ährenfusariose'];
  const credits=['DLR CropTypes 2025 V2.1 · Gessner et al. (2025), Asam et al. (2022) · CC BY 4.0','','','','© BGR, Hannover, 2024','© BGR, Hannover, 2024','© BGR, Hannover','WasserBLIcK/BfG und Länder · WRRL 2022–2027 · CC BY 4.0','Offermann und Duden (2025) · CC BY 4.0','',statistics,'',statistics,'© BKG (2026) · dl-de/by-2-0',Fusarium.credit,'',Farm.credit];
  R.forEach((s,i)=>ref(s.title,s.url,areas[i]||'PSM-Messstellen','Öffnen',credits[i]));
  for(const [k,s] of Object.entries(T))ref(s.title+(s.year?' · '+s.year:''),s.url,'Kreisvergleich','Öffnen',k==='centres'?'BBSR · INKAR 2025':k==='extensive'?'':statistics);
  for(const s of Object.values(STANDORT_DATA))ref(s.title,s.source,'Standortkarten','Datenzugang',s.stamp+' · '+s.credit);
  const fragments=[...tmp.content.querySelectorAll('a[href]')];
  const find=re=>fragments.find(a=>re.test(a.textContent))?.getAttribute('href');
  // Group supplementary paragraphs under their subject. Each appears only on request.
  let heading='',key='';
  for(const node of tmp.content.children){
   if(node.matches('h3')){heading=clean(node);key=heading;continue}
   if(node.matches('article'))continue;
   for(const el of node.matches('ul')?node.children:[node]){
    const b=el.querySelector(':scope > b:first-child');
    if(b)key=clean(b).replace(/\.$/,'');
    if(key==='Grundwasser'&&el.matches('li'))key='Weitere Grundwasserdaten';
    if(el.matches('details'))continue;
    if(!notes.has(key))notes.set(key,[]);
    notes.get(key).push(el.innerHTML);
   }
  }
  for(const a of fragments){
   const url=a.getAttribute('href');
   if(byURL.has(url))continue;
   const owner=a.closest('article')?.querySelector('h3');
   let section=a;
   while(section.parentElement)section=section.parentElement;
   while(section&&!section.matches('h3'))section=section.previousElementSibling;
   const sectionName=section?clean(section):'Ergänzungen';
   const topic={'Was ist bereits abgebildet?':'Bäckereien','Was weiterhin fehlt':'Datenlücken','Trinkwassereinzugsgebiete sind keine Wasserschutzgebiete':'Einzugsgebiete','Weitere Daten zur PSM-Belastung':'PSM-Messungen'}[sectionName]||sectionName;
   const title={'Lizenz':'Creative Commons · CC BY 4.0','laut UBA nicht ortsrepräsentativ':'UBA · Repräsentativität der GerES-Daten'}[clean(a)]||clean(a);
   ref(owner?clean(owner):title,url,topic,a.hasAttribute('download')?'Download ↓':'Öffnen ↗');
  }
  // Pair each original resource with a readable entry point, without changing the data used.
  const cards=new Map();
  const organic=ref('Regionalatlas · Ökologischer Landbau 2020','https://www.regionalstatistik.de/genesisws/downloader/00/tables/AI-N-02_00.csv','Kreisvergleich','AI-N-02 (CSV)','© Statistische Ämter des Bundes und der Länder 2025 · dl-de/by-2-0');
  describe(organic.url,'Regionalatlas · Landbewirtschaftung 2020 (AI-N-02)','https://www.regionalstatistik.de/genesis/online/table/AI-N-02','Ökologischer Landbau (CSV)','Tabelle');
  function describe(raw,title,url=raw,format='Originalquelle',label='Datensatz'){
   if(raw)cards.set(raw,{title,url,format,label});
  }
  const bfn='https://www.geoportal.de/info/bec888f9-ba0c-42dc-846e-177b8265dafa';
  const wsgPage='https://www.govdata.de/suche/daten/wasserschutzgebiete-de5b83e';
  const waterPage='https://md.umwelt.info/dataset/geodatenkatalog-bfg/268d52a5-8409-4fb4-94ed-98f0c7b71d8d';
  const origin=STANDORT_DATA;
  for(const s of register){
   const u=s.url;
   if(u.includes('geodienste.bfn.de/ogc/'))describe(u,'BfN · Schutzgebiete Deutschlands',bfn,/wms/i.test(u)?'BfN-Kartendienst (WMS, XML)':'BfN-Geodatendienst (WFS, XML)','Dienstbeschreibung');
   if(u.includes('waterProtectionArea/'))describe(u,'BfG · Wasserschutzgebiete-DE',wsgPage,u.endsWith('.zip')?'Wasserschutzgebiete und Codelisten (GDB, ZIP)':'BfG-Downloadverzeichnis (XML)');
   if(u.includes('lbm-de2021.'))describe(u,'BKG · Landbedeckungsmodell 2021','https://gdz.bkg.bund.de/index.php/default/digitales-landbedeckungsmodell-deutschland-stand-2021-lbm-de.html',u.endsWith('.zip')?'LBM-DE2021 (GeoPackage, ZIP)':'Produktdokumentation (PDF)');
   if(u.includes('WFS_LW-BW_FIONA'))describe(u,'MLR BW · FIONA-Antragsflächen 2022','https://www.govdata.de/suche/daten/flacheninformationen-und-online-antrag-baden-wurttemberg-fiona-ga-2022','Flächendienst (WFS, XML)');
   if(u.includes('geoservices.julius-kuehn.de'))describe(u,'JKI · Karten zu Schaderregern',Fusarium.source,'JKI-Geodatendienst (WFS, XML)','Kartenatlas');
   if(u.includes('rips-metadaten.lubw.de'))describe(u,s.title.split(' · ')[0]==='Naturschutzgebiete'?'LUBW · Naturschutzgebiete BW':'LUBW · Wasserschutzgebiete BW',u,undefined,'Metadaten');
   if(u.includes('Nutzcodeliste'))describe(u,'MLR BW · Nutzcodeliste 2022',u,undefined,'Nutzcodes (PDF)');
   if(u.includes('www.geonames.org/export'))describe(u,'GeoNames · Ortsverzeichnis cities500',u,undefined,'Ortsdaten');
   if(u.includes('vg250-01-01.html'))describe(u,'BKG · Verwaltungsgebiete VG250',u,undefined,'Produktseite');
   if(u.includes('regionalstatistik.de/genesisws/')){
    const code=u.split('/').pop().split('_')[0];
    const topic={'AI002-1-5':'Bevölkerungsdichte','41141-02-02-4':'Fruchtarten','41141-01-01-4':'Betriebe und Nutzfläche','41241-01-03-4':'Ernteerträge 2025','12411-01-01-4':'Bevölkerungsstand 2025'}[code];
    if(topic)describe(u,'Regionalstatistik · '+topic+' · '+code,'https://www.regionalstatistik.de/genesis/online/table/'+code,'Tabelle '+code+' (CSV)','Tabelle');
   }
  }
  describe(R[0].url,'DLR · Kulturarten 2025 (CropTypes V2.1)','https://geoservice.dlr.de/web/datasets/croptypes_de','Rasterdateien 2025 (10 m)');
  describe(R[1].url,'Gessner et al. (2025) · Kulturartenkarten für Deutschland','https://elib.dlr.de/215530/','Publikation (DOI)','DLR-Bibliothek');
  describe(R[2].url,'Asam et al. (2022) · Kulturarten aus Sentinel-Zeitreihen','https://elib.dlr.de/187093/','Publikation (DOI)','DLR-Bibliothek');
  describe(R[3].url,'Szillat et al. (2025) · Trinkwasserschutzgebiete in Deutschland',R[3].url,undefined,'Fachartikel');
  describe(R[9].url,'Duden et al. (2024) · Erträge und Anbauflächen 1979–2021',R[9].url,undefined,'Fachartikel');
  describe(R[13].url,'BKG · Verwaltungsgebiete mit Einwohnerzahlen (VG250-EW)');
  describe(find(/Konzentrationsvergleich/),'UFZ · Wirkstoffe in Kleingewässern');
  describe(find(/Messnetze für Flüsse/),'UBA · Chemisches Monitoring der Flüsse');
  describe(R[4].url,'BGR · Bodenübersichtskarte BÜK250 V6.0');
  describe(R[5].url,'BGR · Bodenprofile zur BÜK250');
  describe(R[6].url,'BGR · Wassererosion auf Ackerböden','https://numis.niedersachsen.de/trefferanzeige?docuuid=876F61A9-36C0-4CDD-9FC1-C243685BC1E8','Erosionsraster (Kartendienst)');
  describe(R[7].url,'BfG · Wasserkörper der WRRL 2022–2027',waterPage,'Wasserkörper (XML-Verzeichnis)');
  describe(R[8].url,'Offermann & Duden · Kreiserträge bis 2024',R[8].url,undefined,'OpenAgrar (DOI)');
  describe(R[11].url,'VGR der Länder · Einkommen der Haushalte',R[11].url,undefined,'Kreisergebnisse');
  describe(Fusarium.source,'JKI · Ährenfusariose im Winterweizen',Fusarium.source,undefined,'Kartenatlas');
  describe(T.centres.url,'BBSR · Zentrale Orte (INKAR 2025)',T.centres.url,undefined,'Regionalatlas');
  describe(T.extensive.url,'LWK NRW · Extensive Ackernutzung',T.extensive.url,undefined,'Fachinformation');
  describe(origin.soil.source,'BGR · Bodenarten im Oberboden','https://numis.niedersachsen.de/trefferanzeige?docuuid=DADB8BB6-4A7A-4CB7-908D-EA0767B068D7','BOART1000OB (Kartendienst)');
  describe(origin.humus.source,'BGR · Humus im Oberboden','https://numis.niedersachsen.de/trefferanzeige?docuuid=02F23B5B-5FB8-48BA-ADDA-7ECA7481C4DE','HUMUS1000OB (Kartendienst)');
  describe(origin.erosion.source,'BGR · Wassererosion auf Ackerböden','https://numis.niedersachsen.de/trefferanzeige?docuuid=876F61A9-36C0-4CDD-9FC1-C243685BC1E8','PEGWasser1000 (Kartendienst)');
  describe(origin.recharge.source,'BGR · Grundwasserneubildung (GWN1000)');
  describe(origin.catchment.source,'LfU Bayern · Einzugsgebiete der Wasserversorgung','https://www.lfu.bayern.de/umweltdaten/geodatendienste/index_detail.htm?id=a8419373-e6ab-4d48-a07a-2aa312765a19&profil=WMS','Einzugsgebiete (WMS, XML)','Dienstbeschreibung');
  describe(origin['rain-year'].source,'DWD · Niederschlag 1991–2020 (HYRAS-DE)','https://opendata.dwd.de/climate_environment/CDC/grids_germany/multi_annual/hyras_de/precipitation/BESCHREIBUNG_GRD_DEU_P30Y_RR_HYRAS-DE_de.pdf','Niederschlagsraster (Datenverzeichnis)','Beschreibung (PDF)');
  describe(Farm.sources[0][1],'UBA · FARM-Studie zu Pflanzenschutzmitteln (Cooke et al. 2026)','https://openumwelt.de/entities/publication/702604a1-7931-42af-a5d6-09ec5ce75f60','FARM-Studie (DOI)','Studie');
  describe(Farm.sources[1][1],'BGR & Länder · PSM-Messwerte im Grundwasser','https://www.govdata.de/suche/daten/bundesweiter-datensatz-zu-pflanzenschutzmitteln-im-grundwasser','Messreihen (DOI)');
  describe(Farm.sources[2][1],'LAWA · Grundwasserbericht 2024, Anhänge A, D und F',Farm.sources[2][1],undefined,'Publikation (PDF)');
  describe(find(/Thünen/),'Thünen-Institut · pH-Wert im Oberboden');
  describe(find(/PAPA/),'JKI · Pflanzenschutzmittelanwendung (PAPA)');
  describe(find(/UBA.*TFA/),'UBA · Trifluoressigsäure im Wasser');
  describe(find(/Jahresdaten/),'LUBW · Grundwasserdaten');
  describe(find(/NLWKN/),'NLWKN · Pflanzenschutzmittel im Grundwasser');
  describe(find(/Kleingewässer/),'UFZ · Kleingewässermonitoring');
  describe(find(/LUCAS/),'EU-Kommission · LUCAS Soil 2018');
  describe(find(/GerES/),'UBA · Umweltstudie GerES V (PDF)');
  describe(find(/OpenStreetMap/),'OpenStreetMap · Kartendaten und Lizenz');
  describe(find(/Branchenranking/),'wer-zu-wem · Bäckereien in Deutschland');
  describe('Wasserschutz-Pruefung.html','Eigener WSG-Ländervergleich','Wasserschutz-Pruefung.html',undefined,'Auswertung');
  describe(report,'Eigene Flächenberechnung · '+D.rootName,report,undefined,'Methodik (TXT)');
  describe('bakeries.js','Filialorte · bearbeitete Standortdaten','bakeries.js','Filialorte (JS)','Eigene Aufbereitung');
  const original=raw=>({name:cards.get(raw)?.format||raw,url:raw});
  const sourceCard=raw=>cards.get(raw)||{title:byURL.get(raw)?.title,url:raw};
  const more=(...keys)=>keys.flatMap(k=>notes.get(k)||[]).map(x=>'<div>'+x+'</div>').join('');
  const add=(group,title,stamp,what,limit,links=[],extra='')=>{
   rows.push({group,title,stamp,what,limit,links:[links].flat().filter(x=>x?.url),extra});
  };
  const area=(...args)=>add(1,...args),county=(...args)=>add(3,...args),site=(...args)=>add(4,...args),psm=(...args)=>add(5,...args),partner=(...args)=>add(6,...args);
  const method=link('Flächenmethodik',report),nsg=base(de?'BfN':'LUBW',/^Naturschutz/),wsg=base(de?'BfG':'LUBW',/^(Trink)?wasser|^Wasser/);
  const land=base(fiona?'FIONA':'BKG',fiona?/FIONA/:/Landbedeckung/);
  const regional=(name,i)=>link(name,R[i].url),stat=(name,k)=>link(name,T[k].url);
  const notesOf=url=>esc(byURL.get(url)?.extra||'');
  area('Naturschutzgebiete (NSG)',de?'2024':'19.10.2026',de?'Ausgewiesene Gebiete mit STATUS = 1.':'Verordnete Gebiete in Baden-Württemberg.',de?'32 Einträge mit STATUS = 2 bleiben außen vor.':'Auflagen können je Verordnung abweichen.',nsg,notesOf(nsg.url));
  area('Wasserschutzgebiete (WSG)',de?'2017–2026':'19.10.2026','Festgesetzte Trinkwasserschutzgebiete, alle verfügbaren Zonen zusammen.',de?'Je Land anderer Datenstand. Geplante Gebiete und Heilquellenschutzgebiete sind ausgeschlossen.':'Geplante und aufgehobene Gebiete sind ausgeschlossen.',de?[wsg,base('Geodaten',/WSG-Geodaten/)]:wsg,notesOf(wsg.url));
  area('Trinkwassereinzugsgebiete','10.12.2026','Die blaue Schraffur zeigt erfasste Einzugsgebiete in Bayern.','WSG und Einzugsgebiet können voneinander abweichen. Fehlende Umrisse sind kein Gegenbeleg.',link('LfU Bayern',STANDORT_DATA.catchment.source),more('Trinkwassereinzugsgebiete sind keine Wasserschutzgebiete')+esc(STANDORT_DATA.catchment.credit));
  const spatial=[method,nsg,wsg];
  const areaBase=[...spatial,base('Verwaltungsgebiete',/Verwaltungsgebiete/),...(local?def.sources.map(s=>link(s.title,s.url)):[land])];
  area('Wasser UND Naturschutz','Schnittmenge','Nur Flächen, die in beiden Schutzgebieten liegen. Violett, auch einzeln sichtbar.','Eine Überschneidung allein belegt keine zusätzlichen Auflagen.',spatial,more('Schutzgebiete und Flächenbasis'));
  area('Wasser ODER Naturschutz','Vereinigung','Alle Flächen in mindestens einem der beiden Gebiete.','Gemeinsame Flächen zählen einmal. FFH und weitere Gebietstypen bleiben separat.',spatial,more('Acker und Schutzflächen'));
  area('Geschützter Flächenanteil','Je Auswahl','Geschützte Fläche geteilt durch die gesamte Bezugsfläche im gewählten Gebiet, in Prozent.','Bei Ackerland ist der Nenner das gesamte Ackerland im Gebiet. Die Ebenensichtbarkeit ändert die Werte nicht.',areaBase,more('Flächenberechnung der zusätzlichen Gebietstypen · 11.12.2026'));
  if(local)area('Eigene Flächendefinition',String(def.year||'Import'),def.title,'Importierte Ergebnisse ohne eigene Geometrie oder Neuberechnung.',def.sources.map((s,i)=>link(s.title||'Importierte Quelle '+(i+1),s.url)),esc(def.note));
  else{
   area('Landwirtschaft',fiona?'FIONA 2022':'LBM 2021',fiona?'Antragsflächen für Ackerland, Grünland und Dauerkulturen.':def.id==='lbm_intensive'?'Nur intensive Nutzung (N211), ohne N214.':'Intensive und extensive Nutzung (N211 + N214).',fiona?'Die räumliche Summe liegt rund 4,24 % unter der Antragsübersicht. Keine Hochrechnung.':'Die geografische Abgrenzung weicht von der agrarstatistischen Nutzfläche ab.',land,esc(def.note));
   area('Ackerland',fiona?'FIONA 2022':'LBM 2021',fiona?'Antragsflächen der Kategorie AL.':'Bodenbedeckung B211 innerhalb der gewählten Landwirtschaftsfläche.','Ackerland ist in der Landwirtschaftsfläche enthalten. Beide Werte nicht addieren.',fiona?base('Nutzcodes',/Nutzcodeliste/):land,notesOf(land.url));
  }
  area('Gemeinden und Städte','VG250-EW · 31.12.2025','10.751 Gemeinden und Städte mit Bevölkerung, Gemeindegrenze und Schlüssel. Ohne gemeindefreie Gebiete.','Gemeindeansicht mit Bundesdaten. Hanau ist für den Kreisbezug dem Stadtkreis 06415 zugeordnet.',regional('BKG · Gemeinden und Einwohner',13),'Die Gemeindegrenzen sind für die Anzeige vereinfacht. Die Flächenberechnung verwendet die ursprünglichen Grenzen. Gemeindesummen können wegen Gebietsstand, gemeindefreier Flächen und Rasterung von Kreiswerten abweichen.');
  area('Gemeindeflächen','Raster ca. 10 m','Acker und Landwirtschaft laut LBM 2021. Kulturanteile im DLR-Raster 2025 für Gemeinde, WSG, NSG und deren Vereinigung.','Zellmittelpunkt entscheidet. Keine parzellenscharfe Aussage. Boden und Erosion im Raster von rund 50 m.',[regional('DLR',0),regional('BÜK250',4),regional('Erosion',6)],'Wasser- und Naturschutzgebiete zählen in der Vereinigung je Zelle einmal. Die Nennfläche entspricht der Anzahl der Zellen multipliziert mit ihrer Fläche im UTM-Raster. Erfasste Kulturflächen sind Näherungen. Kleine Bezugsflächen können zu extremen Anteilen führen.');
  county('Kreiswerte in der Gemeindeansicht','Übernommene Werte','Ertrag, verfügbares Einkommen, Betriebsdaten, Agrarstatistik und zusätzliche Schutzgebietsstatistiken bleiben Kreiswerte.','Alle Gemeinden eines Kreises erhalten für diese Größen denselben Wert. Die NOcsPS-Vorgaben für Kreiswerte verwenden jeden Kreis einmal.',[regional('Ertrag',8),regional('Einkommen',11)],'Die übrigen NOcsPS-Grenzen werden aus den gültigen Gemeindewerten bundesweit ermittelt. Eigene Grenzwerte bleiben beim Wechsel erhalten. Für Grundwasserkörper und historische Fusarienklassen der gesamten Gemeinde gilt eine Rasterung von 50 m. Die Gefährdung auf Winterweizen folgt den DLR-Zellen. Punktstandorte sind approximativ zugeordnet.');
  psm('PSM auf Gemeindeebene','FARM 1973–2021','3.329 Gemeinden mit mindestens einer auswertbaren Messstelle für Wirkstoffe und rM/xM. Davon 1.606 mit nur einer.','Nur eindeutige Lage im Gemeindegebiet, bei maskierten Koordinaten das gesamte 100-m-Quadrat. Keine Zuordnung in BW und Niedersachsen. Fehlende Daten bleiben offen.',link('FARM',Farm.sources[1][1]));
  area('Gebietsgrenzen','01.01.2026',de?'Kreisgrenzen aus VG250, GF4. Landeswerte aus den Kreisflächen.':'Landesfläche Baden-Württemberg nach VG250, GF4.',de?'Ohne Meer und Bodensee. Die BW-Detailansicht verwendet eigene Landesdaten.':'Ohne Bodensee. Landesdaten können von den Bundesdaten abweichen.',base('BKG',/Verwaltungsgebiete/));
  area('Kartenbild & Flächen','EPSG:3035','Kreisflächen aus Originalgeometrien, Gemeindewerte im 10-m-Raster. Landwirtschaft im '+D.rasterSize+'-m-Raster dargestellt.','Vereinfachte Grenzen können am Rand zu abweichenden Gebietsnamen beim Zeigen führen.',areaBase);
  area('WSG im Ländervergleich','19.10.2026','Abgleich des Flächenanteils von 11,13 % mit Literaturangaben um 15 %.','Vergleich für Deutschland. Datenstände und Gebietsauswahl beachten.',[link('Abgleich','Wasserschutz-Pruefung.html'),regional('Szillat et al.',3)]);
  area('Ortsnamen','19.10.2026','Ortspunkte aus GeoNames. Kleinere Orte erscheinen beim Zoomen.','Bei Platzmangel entfallen Namen. Punkte zeigen keine Stadtgrenzen.',base('GeoNames',/GeoNames/));
  for(const [k,p] of Object.entries(PROTECTION_DATA)){
   const kind=['ffh','spa'].includes(k)?'Teil von Natura 2000. ':['bio','nup'].includes(k)?'Gesamtgebiet einschließlich aller Zonen. ':'';
   area(p.title,p.year,kind+'Flächenanteile für Landwirtschaft und Ackerland sowie Ackerfläche in ha.','Überlappungen mit anderen Gebietstypen möglich. Anteile nicht addieren.',link('BfN',p.source),esc('BfN nach Daten von Bund und Ländern · Abruf 10.12.2026 · GeoNutzV. '+(p.excluded?p.excluded+' Datensätze ausgeschlossen.':''))+(k==='ffh'?more('FFH und weitere Schutzgebietskulissen'):''));
  }
  // National ranks and optional geographic filters have different populations.
  const rank=(...args)=>add(2,...args);
  const points=(...items)=>'<ul>'+items.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul>';
  rank('Rangliste · 15 Kriterien','5 Kernkriterien','Die fünf Kriterien oberhalb der Linie starten mit je 20 %. Die zehn darunter sind optional. Haken und Gewichte lassen sich einzeln ändern.','373 Kreise mit den fünf Kernkriterien. Mit gewichtetem Fusarienrisiko 344, als Ausschlusskriterium 176.',[regional('JKI',14),regional('DLR',0)],points('Höhere Werte vorn bei Ackerfläche im WSG (ha), Anteil Weizen und Winterroggen am kartierten Acker im WSG, Anteil auffälliger PSM-Messstellen, Einkommen pro Kopf und Bevölkerungsdichte.','Beim Fusarienrisiko stehen niedrigere Werte vorn. Der Schalter „Ausschlusskriterium“ stellt die Vorauswahl der Excel-Basisrangliste wieder her.'));
  rank('Weitere Kriterien','230 Kreise bei allen 15','Bei Auswahl aller 15 Kriterien sind vollständige Daten erforderlich. Die Fusariengrenze kann alternativ als Ausschlusskriterium dienen.','↓ Bioanteil, Nitrat und Fusarienrisiko möglichst niedrig. ↑ Alle übrigen Werte möglichst hoch.',[regional('Grundwasser',7)],points('Vier zusätzliche Flächenanteile. Acker an der WSG-Fläche, Acker an der Kreisfläche, Acker im WSG am gesamten Acker sowie Acker in NSG oder WSG am gesamten Acker.','Drei weitere Kulturanteile im WSG. Winterweizen, Winterroggen und die gemeinsame Klasse Winterdinkel und Triticale.','Nitrat und Fusarien. Anteil der Grundwasserfläche in schlechtem Zustand wegen Nitrat und Anteil stark oder sehr stark gefährdeter Winterweizenfläche im WSG. Bei Auswahl des Fusarienrisikos ist eine vollständige Bewertung nötig.'));
  rank('Bioanteil im Kreis','2020 · 347 Kreise','Ökologisch bewirtschaftete Fläche als Anteil der gesamten landwirtschaftlich genutzten Fläche im Kreis, einschließlich Grünland.','Niedrige Werte stehen vorn. Kein eigener Wert für Wasserschutzgebiete oder Gemeinden. Ohne Angabe entfällt der Kreis bei aktivem Kriterium.',organic,points('Regionalatlas AI-N-02. Ein Strich in der Quelle bedeutet 0 %, ein Punkt bleibt ohne Wert. Für Berlin und Hamburg gilt der flächengleiche Landeswert.','Die Kreisgrenzen von Hanau, Main-Kinzig-Kreis und Wartburgkreis haben sich seit 2020 geändert. Für diese Gebiete wird kein Wert übernommen.','Bei gleichzeitiger Auswahl des PSM-Anteils ist ein Messwert erforderlich.'));
  rank('Sechs Varianten vergleichen','4 PDF-Berichte','Deutschland und Rangplätze 1 bis 20 wählen. Ohne Zusatzfilter starten.','Unterhalb der Trennlinie bei Fusarienrisiko auf „Als Ausschlusskriterium verwenden“ klicken. Für die Variante ohne Risiko den Haken entfernen.',[],points('1. V1 und V2 · Die ersten fünf Kriterien jeweils mit Gewicht 1. Mit Ausschlusskriterium und ohne Fusarienrisiko je einen PDF-Bericht speichern.','2. V3 bis V6 · Nur die ersten drei Kriterien gewichten. Ackerfläche im WSG mit 3, PSM-Messstellen mit 2 und Einkommen pro Kopf mit 1.','3. PDF-Bericht öffnen und „Mit gleicher Gewichtung vergleichen“ aktivieren. Mit Ausschlusskriterium enthält der Bericht V3 und V5, ohne Fusarienrisiko V4 und V6. Beide Berichte speichern.'));
  rank('Ausschlusskriterium','Fusarien höchstens mittel','Zuerst nur Kreise mit vollständig bewertetem Winterweizen im WSG und höchstens mittlerem Risiko auswählen. Dann alle Einzelränge neu berechnen.','Kein Gewicht für Fusarien. Die verbleibenden Kriterien erhalten zusammen 100 %. Zum Abschalten den Haken entfernen.',[regional('JKI',14),regional('DLR',0)],points('Der Button unter „Fusarienrisiko im WSG“ funktioniert auch ohne vorherigen Haken. Ein erneuter Klick stellt den vorherigen Zustand wieder her.','Die Vorauswahl lässt 176 Kreise zu. Fehlende Werte anderer aktiver Kriterien können die Zahl weiter reduzieren. Ein Zusatzfilter auf der Karte begrenzt dagegen nur die Anzeige.'));
  rank('Fusarienrisiko im WSG','JKI 1999 · DLR 2025','Anteil der Winterweizenfläche im Wasserschutzgebiet mit starker oder sehr starker historischer Gefährdung. Niedrigere Anteile stehen vorn.','Abgewählt bleibt auch die Datenabdeckung unberücksichtigt. Bei Auswahl sind vollständig bewertete Winterweizenflächen erforderlich.',[regional('JKI',14),regional('DLR',0)],'Der JKI-Atlas von 1999 beruht auf damaligen Klima- und Anbaudaten. Die Zuordnung zu den Winterweizenflächen von 2025 ergibt keine aktuelle Befallsprognose. Bei Gewichtung erhalten auch hohe Risikowerte einen Rang. Ein separat eingestellter Flächenfilter wirkt zusätzlich.');
  rank('N, n und angezeigte Kreise','N = 401','N umfasst alle Kreise und kreisfreien Städte im Datensatz. n zählt die bundesweit vergleichbaren Kreise.','Die Wahl von Bundesland, Rangplätzen oder Zusatzfiltern begrenzt nur die Anzeige.',[],'Die Auswahl der Kriterien kann n ändern. Eine Änderung der Gewichte allein lässt n gleich. Ohne gewählte Kriterien zeigt n die Ausgangsgruppe des Modells. Gemeinden übernehmen den Platz ihres Kreises. Die bundesweiten Ranglisten verwenden durchgehend den Flächenstand LBM 2021 mit extensiver Nutzung.');
  rank('Gewichtung','Alle Kriterien','Anteil = eigenes Gewicht geteilt durch die Summe aller aktiven Gewichte. Abgewählte Kriterien entfallen.','Bei 3:2:1 zählen Ackerfläche im WSG, PSM und Einkommen pro Kopf zu 50 %, 33,33 % und 16,67 %.',[],'Die Reihenfolge im Beispiel ist Ackerfläche, PSM, Einkommen. Gewicht 3 gibt dem ersten Einzelrang dreimal so viel Einfluss wie Gewicht 1 dem dritten. 6:4:2 führt zum gleichen Ergebnis. Zulässig sind Werte von 0,01 bis 999 mit bis zu zwei Nachkommastellen. Die Berechnung verwendet die eingegebenen Gewichte, die Anzeige rundet die Prozentanteile. Die Gewichtung bildet fachliche Prioritäten ab.');
  rank('Rangmittel und Gesamtplatz','Rechenbeispiel','Jeden Einzelrang mit seinem Gewicht multiplizieren. Die Summe durch die Summe der Gewichte teilen. Das kleinste Rangmittel liegt vorn.','Einzelränge 4, 10 und 16 ergeben bei 1:1:1 ein Rangmittel von 10, bei 3:2:1 von 8.',[],'Beispiel mit fiktiven Rängen. (3 × 4 + 2 × 10 + 1 × 16) ÷ 6 = 8. Der Gesamtplatz ergibt sich erst aus dem Vergleich mit allen anderen Rangmitteln. Die Abstände der ursprünglichen Messwerte gehen dabei verloren. Ein guter Einzelrang kann einen schwächeren ausgleichen.');
  rank('PSM und Datenlücken','FARM 1973–2021','Bei PSM zusammen mit mindestens einem weiteren Kernkriterium oder gewichtetem Fusarienrisiko zählt ein fehlender PSM-Wert als 0 %, solange keine weiteren Kriterien hinzukommen.','Bei PSM allein oder mit einem der neun Kriterien unterhalb des Fusarienrisikos ist ein PSM-Messwert erforderlich. Fehlende Messungen belegen keine geringe Belastung.',[regional('FARM',16)],points('Anteil der auswertbaren Grundwassermessstellen mit mindestens einem Wert über 0,1 µg/l für Wirkstoffe oder relevante bzw. potenziell relevante Metaboliten. Ein hoher Anteil weist auf möglichen Handlungsbedarf hin.','Die Rangliste verwendet bei den fünf voreingestellten Kriterien für 96 von 373 Kreisen den PSM-Ersatzwert. In der Kombination teilen sich fehlende und gemessene 0 % denselben Einzelrang. Alle übrigen gewählten Kriterien benötigen einen Wert.'));
  rank('Gleichstände','Alle Kriterien','Gleiche Messwerte teilen sich den mittleren Einzelrang. Gleiche Rangmittel ergeben denselben Gesamtplatz.','Alle Kreise am letzten gewählten Platz zählen mit. Bei alleiniger Gewichtung des Fusarienrisikos teilen sich 176 Kreise mit 0 % stark oder sehr stark gefährdeter Fläche den ersten Platz.',[],'Belegen zwei identische Werte die Positionen 2 und 3, erhalten beide den Einzelrang 2,5. Bei Gleichstand im Gesamtergebnis lautet die Platzfolge beispielsweise 1, 2, 2, 4.');
  rank('Drei Kriterien gewichten','Beispiel 3:2:1','Nur die ersten drei Kriterien wählen und die Gewichte 3, 2 und 1 eintragen. Ohne Fusariengrenze liegt Viersen vorn (399 Kreise).','Mit Fusariengrenze führt Minden-Lübbecke (176 Kreise).',[],'Bundesweiter Vergleich ohne Zusatzfilter. Ohne Fusariengrenze zählt bei 106 Kreisen der PSM-Ersatzwert. Eine Änderung der Gewichte allein beeinflusst die Zahl der vergleichbaren Kreise nicht.');
  rank('Aussagekraft','Kreisebene','Ähnliche Kriterien können denselben Sachverhalt mehrfach gewichten, etwa Winterweizen einzeln und zusammen mit Winterroggen.','Partner vor Ort, Abnahmebereitschaft und die Lage im tatsächlichen Brunneneinzugsgebiet bleiben gesondert zu prüfen.',[regional('VGRdL',11),stat('Dichte','density')],'Die Rangliste dient der Vorauswahl von Regionen. Kreiswerte belegen weder ein gemeinsames Vorkommen auf einem Schlag noch eine bestimmte Einsparung bei der Trinkwasseraufbereitung. Einkommen und Bevölkerungsdichte geben Hinweise auf Absatzpotenzial. Die Zahlungsbereitschaft für NOcsPS-Brot bleibt offen.');
  rank('Vergleich und Export','Stand 17.12.2026','Tabelle, Auswahl-CSV und PDF beziehen sich auf die gewählte Rangliste. Die Excel-Basisrangliste vom 15.12.2026 enthält die ursprünglichen 176 Kreise mit höchstens mittlerem Fusarienrisiko.','Der PDF-Vergleich hält die Kriterien konstant und stellt eigene Gewichte der Gleichgewichtung gegenüber.',[],'Die Spalte „Platz“ im Bericht zeigt die jeweilige Variante. „Gesamtplatz“ bezeichnet dort die ursprüngliche Basisrangliste mit fünf Kriterien zu je 20 %. Ein Strich bedeutet, dass der Kreis dort keinen Platz hat. Bei unterschiedlichen Gewichten ist der Vergleich im PDF zuschaltbar.');
  county('NOcsPS-Eignung','Kartendarstellung','Türkis markiert Kreise innerhalb der gewählten Rangplätze und Zusatzfilter. Bei Schraffur fehlt ein Wert für einen Zusatzfilter.','Kreise ohne Rang liegen außerhalb der Rangplatzauswahl. Die Regeln für Datenlücken stehen unter „Ranglisten“.',[],'Die Trefferfarbe bleibt beim Ebenenwechsel aktiv. Bei 0 % Deckkraft bleibt der Umriss sichtbar. Die Deckkraft ändert die Auswahl nicht. Bei einer offenen Filterbedingung erscheint eine Schraffur nur, wenn alle bekannten Werte die übrigen Bedingungen erfüllen.');
  county('NOcsPS · Bezugsfläche','Wasserschutzgebiete (WSG)','Anbau und Fusarienrisiko beziehen sich auf Wasserschutzgebiete.','Die Rangliste verwendet bundesweite Kreiswerte. Andere Flächendefinitionen gelten für die Kartenebenen und Zusatzfilter.',[regional('DLR',0),regional('BÜK250',4),regional('Erosion',6),link('JKI',Fusarium.source)],'Ackeranteil an der Schutzfläche = Ackerfläche im Schutzgebiet geteilt durch die gesamte Schutzfläche. Anteil der Ackerfläche im Schutzgebiet = dieselbe Ackerfläche geteilt durch die gesamte Ackerfläche des Kreises oder der Gemeinde. Ranglisten auf Basis von LBM 2021 mit extensiver Nutzung. In der Karte ist je nach Ansicht auch FIONA verfügbar. Für die Kulturanteile zählen kartierte Ackerkulturen laut DLR 2025, für Boden und Erosion nur bewertbare Ackerzellen, für Fusarien nur bewerteter Winterweizen. Bei fehlender Bezugsfläche bleibt der Wert offen. Kleine Flächen können extreme Prozentwerte ergeben.'),
  county('NOcsPS · Flächenberechnung','DLR 2025 · BGR · JKI','Zuordnung nach Mittelpunkt der etwa 10 m großen DLR-Zellen. Für Boden und Erosion bilden je 5 × 5 Zellen das gemeinsame Raster.','Kreisgrenzen und Schutzflächen aus den Originalgeometrien. Die BW-Detailansicht verwendet die LUBW-Gebiete.',[regional('DLR',0),regional('BÜK250',4),regional('Erosion',6)],'Wasser- und Naturschutzgebiete werden getrennt erfasst und für die Vereinigung je Zelle gemeinsam gezählt. Boden- und Erosionsraster sind auf den tatsächlichen Zellabstand der Satellitenkarte ausgerichtet. Gegenüber der früheren Auswertung mit festem 50-m-Abstand können die Anteile abweichen.'),
  county('Zusatzfilter · Quartile und Median','Deutschland','Bei ≥ bleiben die oberen 75 %, 50 % oder 25 % der Kreise mit Wert, bei ≤ die unteren. Die mittlere Grenze ist der Median.','Quartile setzen optionale Filtergrenzen. Die Ranglisten verwenden Einzelränge.',[],'Die eigenen Filter nutzen bundesweite Gemeinde- bzw. Kreiswerte vor der Auswahl von Bundesland oder Filtern. Flächenreferenz LBM 2021 mit extensiver Nutzung. Die Grenzen bleiben bei anderer Flächendefinition gleich. Je Kriterium zählt jede Region mit gültigem Wert einmal. Übernommene Kreiswerte zählen je Kreis einmal. Die Mindestwerte für 75 %, 50 % und 25 % sind Q25, Median und Q75. Bei Höchstwerten ist die Reihenfolge umgekehrt. Die Quantile entsprechen p = 0,25, 0,50 und 0,75. Lineare Interpolation an der Position 1 + (n − 1) × p. Gefiltert wird mit dem angezeigten Wert, gerundet auf eine Nachkommastelle bzw. ganze Euro pro Kopf. Gleichstände zählen mit. Auf Kreisebene liegt Q25 bei Nitrat bei 0 %. Die Suchrichtung ist eine fachliche Annahme. Quartile sind keine validierten Eignungsgrenzen.');
  county('Zusatzfilter · PSM und Fusarien','Manuell änderbar','Optionale Grenzwerte für die Anzeige. Eine PSM-Mindestquote gilt in keiner Rangliste.','Beispiel für einen Filter mit mehr als 25 % auffälligen Messstellen. Genau 25 % reichen dafür nicht.',[link('JKI',Fusarium.source),link('FARM',Farm.sources[0][1])],'JKI 1999, Klima und damalige Anbaudichte auf Winterweizen im gewählten Gebiet laut DLR 2025. Nur die Klassen gering und mittel auf der bewerteten Fläche. Keine aktuelle Prognose. FARM 1973–2021 zählt Messstellen mit mindestens einem Einzelwert über 0,1 µg/l für Wirkstoffe oder relevante bzw. potenziell relevante Metaboliten. Genau 25 % reichen bei > 25 % nicht aus. Kleine Messnetze und fehlende Kreiszuordnungen beachten. Ein hoher Anteil ist ein Anlass zur Prüfung des Handlungsbedarfs. Er belegt keine heute vermeidbaren Aufbereitungskosten.');
  county('Zusätzliche Filter','Je Auswahl','Alle gewählten Grenzen gelten gleichzeitig. ≥ und ≤ schließen den Grenzwert ein, > schließt ihn aus.','Keine Gewichtung. Filter gelten für diese Sitzung. Die Merkliste bleibt im Browser gespeichert.',[],more('Eigene Kriterien und Regionenvergleich'));
  county('Quartile der Themenfilter','Je Gebiet','25 %, 50 % und 75 % der sortierten gültigen Kreiswerte vor der Filterung.','Bei weniger als vier Werten nur freie Grenzen. Gleichstände können in zwei Quartile fallen.');
  county('Fehlende Werte','Je Quelle','Schraffur bei fehlenden oder unvergleichbaren Werten. „Offene Daten“ bei ungeklärtem Treffer.','Grenzänderungen betreffen u. a. Hanau, Main-Kinzig und Wartburgkreis.',[],more('Grenzen des Kreisvergleichs'));
  county('Weizen und Winterroggen','DLR 2025','Winterweizen (11), Sommerweizen (21) und Winterroggen (13) zusammen oder einzeln. Sommerhafer (23) separat.','Anbaufläche ohne Aussage über Backqualität oder Verwendung. Erträge und Fusarien beziehen sich auf Winterweizen.',regional('DLR · Kulturarten',0),'Anteil an den kartierten Ackerkulturen der gewählten Bezugsfläche. Auch als Anteil an der gesamten Wasserschutzfläche verfügbar. Ohne kartierte Ackerkulturen bleibt der Wert offen.');
  county('Winterdinkel und Triticale','DLR 2025','Sonstiges Wintergetreide (14) als gemeinsame Klasse.','Kein reiner Dinkelwert. Die Klasse ist in Weizen + Winterroggen nicht enthalten.',[regional('DLR · Kulturarten',0),regional('Asam et al. · Tab. 1',2)]);
  county('Winterdinkel im Landkreis','Mai 2025','Winterdinkelfläche in Hektar für zehn bayerische Landkreise nach InVeKoS.','Ganzer Kreis. Keine Aufteilung nach Schutzgebiet oder Gemeinde. Sammelangaben und leere Zellen bleiben offen.',link('AELF Augsburg · Bodennutzung 2025','https://www.aelf-au.bayern.de/landwirtschaft/pflanzenbau/114565/index.php'));
  county('Getreide & Mais','2020','Getreide enthält Körnermais und CCM. Zur Kombination kommt Silomais hinzu.','Mais umfasst Körnermais, CCM und Silomais bzw. Grünmais. Körnermais nur einmal zählen.',stat('Statistik','crops'));
  county('Betriebe & Nutzfläche','2020','Landwirtschaftliche Betriebe und landwirtschaftlich genutzte Fläche je Kreis.','Die Betriebsgröße belegt keine bestimmte Bewirtschaftungsintensität.',stat('Statistik','farms'));
  county('Extensiver Ackerbau','Fachbegriff','Geringerer Einsatz von Betriebsmitteln wie Dünger und Pflanzenschutzmitteln.','Weder N214 noch Kulturanteile belegen, wie ein Schlag bewirtschaftet wird.',stat('LWK NRW','extensive'),more('Extensiver Ackerbau'));
  county('Kulturen im WSG','2025','Mittelpunkt der 10-m-Zelle liegt im WSG. 100 Zellen entsprechen etwa 1 ha.','Je Kennzahl zählen alle WSG-Zellen oder nur kartierte Ackerkulturen als Basis.',regional('DLR',0),more('Kulturen im Wasserschutzgebiet (WSG)'));
  county('Winterweizenertrag','2021–2025','Mittelwert in dt/ha bei fünf vollständigen Jahreswerten.','Fehlende oder gesperrte Werte bleiben offen. Historische Kreisgrenzen beachten.',[regional('2021–24',8),regional('2025',10)],more('Ertrag'));
  county('Ährenfusariose','Atlas 1999','Anteil der Klassen 3 und 4 an der bewerteten Fläche. Klima allein oder mit damaliger Anbaudichte.','Historische Gefährdung durch Fusarium culmorum. Keine aktuelle Befallsprognose.',link('JKI',Fusarium.source),more('Ährenfusariose bei Winterweizen','Flächenkarte','Kreisvergleich'));
  county('Fusariose auf Weizen im WSG','1999 / 2025','Historische Klassen 3 und 4 auf den bewerteten Winterweizenzellen im WSG.','Bezugsfläche und Abdeckung prüfen. Der Prozentwert beschreibt keinen Anteil befallener Ähren.',[link('JKI',Fusarium.source),regional('DLR',0)],more('Winterweizen im Wasserschutzgebiet (WSG)'));
  county('Bevölkerungsdichte','2023','Einwohner je Quadratkilometer im Kreis.','Der separate Bevölkerungsstand bezieht sich auf den 31.12.2025.',[stat('Dichte','density'),regional('Einwohner',12)]);
  county('Verfügbares Einkommen pro Kopf','2024','Verfügbares Jahreseinkommen der privaten Haushalte je Einwohner. VGR der Länder, Reihe 2 Band 3, Blatt 2.4, Spalte AL (2024).','Gemeinden übernehmen den Kreiswert. Die Bevölkerungsdichte ist ein eigenständiges Kriterium.',regional('VGRdL',11),more('Marktgröße'));
  county('Marktgröße','2024','Verfügbares Einkommen pro Kopf mal Jahresbevölkerung vor Rundung.','Gesamteinkommen der privaten Haushalte. Die tatsächliche Nachfrage bleibt offen.',regional('VGRdL',11),more('Marktgröße'));
  county('Mittel- & Oberzentren','2023','Gemeinden mit zentralörtlicher Funktion einschließlich Teilzentren.','Mehrere Gemeinden können gemeinsam ein Zentrum bilden.',stat('INKAR 2025','centres'));
  site('Bodenmerkmale kombinieren','500-m-Raster','Bodenart, Humus und potenzielle Erosion in den BGR-Karten. Nur Rasterzellen mit allen gewählten Klassen werden gezeigt.','Visueller Vergleich. Keine neue Kreisstatistik und keine schlaggenaue Abgrenzung.',[link('Bodenart',STANDORT_DATA.soil.source),link('Humus',STANDORT_DATA.humus.source),link('Erosion',STANDORT_DATA.erosion.source)],'Die Kombination nutzt die drei deckungsgleichen Kartenbilder. Zellen mit fehlender Klassifizierung eines gewählten Merkmals bleiben frei. Die Suchkriterien verwenden eigenständige Kreiswerte.');
  site('Schwere Böden im WSG','2024 / 2025','Bodenart beginnt mit T im Oberboden des flächenstärksten Ackerprofils.','Näherung für tonreiche Böden. Keine Messung am Schlag oder feste Ausschlussgrenze.',[regional('BÜK250',4),regional('Bodenprofile',5)],more('Boden und Erosion'));
  site('Erosionsrisiko im WSG','Klima 1961–1990','Ab 15 t/ha potenziellem Bodenabtrag im Jahr auf kartierten Ackerkulturen.','Bei „schwer oder erosionsgefährdet“ müssen beide Werte vorliegen. Jede Zelle zählt einmal.',regional('BGR',6));
  site('Grundwasserzustand','2022–2027','Anteil der Grundwasserfläche im Kreis mit schlechtem Zustand wegen Nitrat oder PSM.','Eine betroffene Schicht reicht aus. Keine Konzentrationsangabe für einzelne Brunnen.',regional('BfG',7),more('Grundwasser'));
  const siteLabels={
   soil:['Oberboden nach vorherrschender Bodenartengruppe.','Tonreiche Gruppen liefern einen ersten Hinweis auf schwere Böden.'],
   humus:['Typisierte Humusgehalte im Oberboden in Prozent.','Historische Profile. Humus und organischer Kohlenstoff sind verschiedene Größen.'],
   erosion:['Potenzielle Wassererosion in t/ha pro Jahr. Ursprungsraster 250 m.','Das Kartenbild mit 500 m zeigt weder tatsächlichen Abtrag noch PSM-Auswaschung.'],
   recharge:['Modellierter Mittelwert in mm pro Jahr.','Keine aktuelle Fördermenge oder Abgrenzung eines Einzugsgebiets.'],
   'rain-year':['November bis Oktober','Jahr'],'rain-summer':['Mai bis Oktober','Halbjahr'],'rain-winter':['November bis April','Halbjahr']
  };
  for(const [k,[what,limit]] of Object.entries(siteLabels)){
   const s=STANDORT_DATA[k],rain=k.startsWith('rain');
   site(s.title,s.stamp,rain?what+' · mittlere Summe in mm je '+limit+'.':what,rain?'Langjähriges Mittel. Starkregen und einzelne Anwendungstage bleiben offen.':limit,link(rain?'DWD':'BGR',s.source),esc(s.credit)+(k==='soil'?more('Interpretation der Boden- und Wasserinformationen','Standort, Wasser und Pflanzengesundheit'):''));
  }
  site('Datenlücken','Offen','pH-Wert, Herkunft und Mischung des Wassers, Zuordnung der Brunnen, lokale Wirkstoffe und Anwendungstermine.','Für die Prüfung vor Ort sind Daten von Betrieben, Versorgern und Behörden nötig.',[link('Thünen',find(/Thünen/)),link('JKI',find(/PAPA/))],more('Was weiterhin fehlt'));
  const farm=i=>link(Farm.sources[i][0],Farm.sources[i][1]);
  psm('Rote Punkte in der Karte','1973–2021','Georeferenzierte Symbole aus dem FARM-Bericht, Abb. 24 und 26.','Ein Bildpunkt entspricht etwa 1,55 km. Die Symbole zeigen weder exakte Brunnenlagen noch Flächenausdehnungen.',farm(0),more('Zwei unterschiedliche Auswertungen'));
  psm('Messstellen je Kreis','1973–2021','11.432 von 19.617 Stellen mit Messreihen lassen sich eindeutig einem Kreis zuordnen.','Für BW und Niedersachsen fehlen Koordinaten. Länderwerte können Stellen ohne Kreiszuordnung enthalten.',farm(1),esc(Farm.credit));
  psm('Wirkstoffe & Metaboliten','Abb. 24','Einzelwert über 0,1 µg/l für Wirkstoffe, relevante (rM) oder potenziell relevante Metaboliten (xM).','Variante ohne xM verfügbar. Gleichheit mit der Schwelle zählt nicht.',farm(0),more('Stoffzuordnung als Näherung'));
  psm('Nicht relevante Metaboliten','Abb. 26','Einzelwert über 3 µg/l für nicht relevante Metaboliten (nrM). Variante ohne TFA verfügbar.','Vergleichsschwelle der Abbildung. Kein allgemeiner Trinkwassergrenzwert.',farm(0));
  psm('Zählweise','1973–2021','Jede Messstelle zählt pro Gruppe einmal, sobald eine Einzelmessung die Schwelle überschreitet.','Für beide Gruppen dürfen die Messtage abweichen. Konzentrationen werden nicht addiert.',farm(1),more('Zählweise'));
  for(const [k,label] of Object.entries({WS:'Wirkstoffe',rM:'Relevante Metaboliten',xM:'Potenziell relevante Metaboliten',nrM:'Nicht relevante Metaboliten',offen:'Unklare Zuordnung'})){
   const names=FARM_DATA.groups[k];
   psm(label+' · '+k,'LAWA 2024',names.length+' Einträge im Abgleich nach Stoffname und LAWA-Nummer.',k==='offen'?'Aus der Berechnung ausgeschlossen.':'Eigene Zuordnung. Der Download enthält keine vollständige FARM-Einteilung.',farm(2),'<ul class="ref-names">'+names.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>');
  }
  psm('Aufbereitungskosten & TFA','Offen','Belastung, Wasserherkunft, Transportzeiten, Verfahren und Kosten vor Ort prüfen.','TFA hat mehrere Quellen. Kurzfristige Einsparungen sind aus den Kartendaten nicht ableitbar.',link('UBA',find(/UBA.*TFA/)),more('Aufbereitungskosten und TFA'));
  psm('Weitere Messnetze','Je Erhebung','Landesdaten zu Grundwasser sowie Monitoring in Flüssen und Bächen.','Stichproben und Schwellen unterscheiden sich.',[link('LUBW',find(/Jahresdaten/)),link('NLWKN',find(/NLWKN/)),link('UFZ',find(/Kleingewässer/))],more('Weitere Grundwasserdaten','Flüsse und Bäche'));
  psm('Boden & Menschen','2014–2018','LUCAS Soil für Böden und GerES V für menschliche Proben.','Keine repräsentative Zuordnung zu einzelnen Kreisen.',[link('LUCAS',find(/LUCAS/)),link('GerES V',find(/GerES/))],more('Boden','Menschen'));
  partner('Partnerstandorte','Dez. 2026','Ausgewählte Mühlen, Bäckereien, Handelsbetriebe, Wasserversorger und Naturschutzkontakte.','Ortsangaben sind teils angenähert. Verwaltungssitze zeigen keine Wassergewinnung. Keine vollständige Erhebung.',[],more('Was ist bereits abgebildet?'));
  partner('Bäckereien & Filialorte','14.12.2026','Auswahl ab vier kartierten Verkaufsstellen je Betrieb oder Marke. F für einen Filialort je Marke und Gemeinde.','Filialzahlen können abweichen. Verkaufsstellen belegen keine Produktion vor Ort. Sammelpunkte zählen Karteneinträge.',[link('OSM',find(/OpenStreetMap/)),link('Ranking',find(/Branchenranking/)),link('Daten','bakeries.js')],more('Bäckereien und Filialorte'));
  partner('Bäckereien · Bio und konventionell','16.12.2026','K · Konventionelle Backwaren belegt. B · Bio und konventionell belegt. ? · Status offen. G · Nur Bio bei Brot oder Getreide. Ö · Gesamte Bäckerei laut Eigenangabe bio.','Automatische Textsuche auf Unternehmensseiten und gezielte Prüfung einzelner Nachweise je Marke. Ein Bio-Artikel oder fehlende Angaben belegen keine Sortimentsart. Keine Zertifikatsprüfung oder Abnahmezusage.',[],more('Bäckereien und Filialorte'));
  partner('Nachhaltigkeit','14.–15.12.2026','Angaben der Unternehmen oder Gruppen. Gemeinsame Marken verweisen möglichst auf dasselbe Profil.','Maßnahmen können nur für einzelne Produkte gelten. Fehlende Hinweise belegen keine Untätigkeit.',[],more('Nachhaltigkeit der Bäckereien'));
  partner('Förderung','Je Programm','Leistung, Voraussetzungen und Quellen je Versorger und öffentlichem Programm unter „Tabellen“.','Kultur, Gebiet, Antragsfrist und Kombinierbarkeit prüfen. Prämien nicht pauschal addieren.',[],more('Förderung und Zuständigkeit'));
  partner('Wasserentnahmeentgelte','Je Bundesland','Regelungen, Ausnahmen und Mittelverwendung unter „Tabellen“.','Eine Abgabe allein belegt keinen Förderanspruch eines landwirtschaftlichen Betriebs.');
  const derivations={
   'Wasser UND Naturschutz':'Eigene Schnittmenge',
   'Wasser ODER Naturschutz':'Eigene Vereinigung',
   'Geschützter Flächenanteil':'Eigene Flächenberechnung',
   'Kartenbild & Flächen':'Eigene Kartenaufbereitung',
   'NOcsPS-Eignung':'Eigene Kriterienauswahl',
   'Zusatzfilter · Quartile und Median':'Eigene Berechnung',
   'Zusätzliche Filter':'Eigene Filterlogik',
   'Quartile der Themenfilter':'Eigene Berechnung',
   'Fehlende Werte':'Eigene Auswertungsregeln',
   'Partnerstandorte':'Eigene Recherche · Angaben je Standort'
  };
  const tabLinks={
   'Bäckereien · Bio und konventionell':[['Betriebe und Nachweise','bakery']],
   'Nachhaltigkeit':[['Unternehmensangaben · Bäckereien','bakery']],
   'Förderung':[['Wasserversorger','water'],['Förderprogramme','programs']],
   'Wasserentnahmeentgelte':[['Länderregelungen & Quellen','fees']]
  };
  rows.sort((a,b)=>a.group-b.group);
  for(const item of rows){
   const el=document.createElement('template');el.innerHTML=item.extra;
   const originals=new Map(),addRaw=raw=>originals.set(raw,original(raw));
   for(const a of el.content.querySelectorAll('a[href]')){
    const raw=a.getAttribute('href'),card=cards.get(raw);
    if(raw==='bakeries.js'){a.remove();continue}
    if(!card||card.url===raw)continue;
    addRaw(raw);a.href=card.url;a.textContent=card.title+' ↗';
   }
   item.extra=el.innerHTML;
   item.origin=derivations[item.title]||(item.group===2?'Eigene Auswertung':'');
   const readers=new Map();
   for(const {name,url:raw} of item.links){
    const card=sourceCard(raw);
    if(raw===report||raw==='bakeries.js'){
     originals.set(raw,{name:card.title+(raw===report?' (TXT)':' (JS)'),url:raw});continue;
    }
    if(card.url!==raw)addRaw(raw);
    const title=raw.includes('geodienste.bfn.de/ogc/')?
     'BfN · '+(raw===nsg.url?'Naturschutzgebiete':item.title):
     card.title||name;
    readers.set(card.url,link(title,card.url));
   }
   item.links=[...readers.values()];
   item.tabs=tabLinks[item.title]||[];
   item.originals=[...originals.values()];
   item.full=Array.from(el.content.querySelectorAll('li')).map(clean).join(' · ')||Array.from(el.content.childNodes).map(clean).join(' ');
   if(item.originals.length)item.extra+=rawLinks(item.originals);
   item.search=fold([topics[item.group],item.title,item.stamp,item.what,item.limit,item.full,item.origin,...item.tabs.map(x=>x[0]),...item.links.map(x=>x.name),...item.originals.flatMap(x=>[x.name,x.url])].join(' '));
  }
  // Combine multiple delivery formats of the same dataset in one catalogue entry.
  const merged=new Map();
  for(const s of register){
   const card=sourceCard(s.url),key=card.url;
   if(!merged.has(key))merged.set(key,{...s,title:card.title||s.title,url:key,label:card.label||s.label,originals:[],notes:new Set()});
   const entry=merged.get(key);
   if(s.extra)entry.notes.add(s.extra);
   if(key!==s.url||key==='bakeries.js')entry.originals.push(original(s.url));
  }
  register=[...merged.values()];
  for(const s of register){
   s.extra=[...s.notes].join(' · ');
   s.search=fold([s.title,s.area,s.label,s.url,s.extra,...s.originals.map(o=>o.url+' '+o.name)].join(' '));
  }
 }
 const anchor=({name,url})=>'<a href="'+esc(url)+'" '+(url==='bakeries.js'?'download':'target="_blank" rel="noopener noreferrer"')+'>'+esc(name.replace(/ [↗↓]$/,''))+(url==='bakeries.js'?' ↓':' ↗')+'</a>';
 const rawLinks=items=>items.length?'<div class="ref-original"><strong>Originalzugänge</strong> '+items.map(anchor).join(' · ')+'</div>':'';
 function sourceCell(s){
  const origin=s.origin?'<span class="ref-origin">'+esc(s.origin)+'</span>':'';
  const actions=s.tabs.map(([name,key])=>'<button type="button" class="ref-jump" data-source-tab="'+key+'" title="'+esc(name)+'">Tabelle'+(s.tabs.length>1?' · '+esc(name):'')+' ↗</button>').join('');
  return origin+s.links.map(anchor).join(' ')+actions||'–';
 }
 const trigger=(index,text,extra)=>extra?'<button type="button" class="ref-open" aria-expanded="false" aria-controls="ref-detail-'+index+'">'+esc(text)+'</button>':esc(text);
 function render(){
  const terms=fold(query.value).trim().split(/\s+/).filter(Boolean),inRefs=active===refs;
  const matches=s=>terms.every(t=>s.search.includes(t));
  const body=table.tBodies[0],head=inRefs?columns:headers;
  const matched=rows.filter(matches),found=register.filter(matches);
  visible=inRefs?found:matched.filter(r=>!active||r.group===active);
  for(const [i,button] of [...nav.children].entries()){
   const n=i===refs?found.length:i?matched.filter(r=>r.group===i).length:matched.length;
   button.setAttribute('aria-pressed',String(i===active));
   button.lastElementChild.textContent=n;
  }
  $('refCSV').disabled=!visible.length;
  table.classList.toggle('ref-list',inRefs);
  table.tHead.innerHTML='<tr>'+head.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr>';
  let prev=0,out='';
  visible.forEach((s,i)=>{
   if(!active&&s.group!==prev){
    prev=s.group;out+='<tr class="ref-group"><th colspan="5">'+topics[prev]+'</th></tr>';
   }
   const preview=terms.length&&!inRefs&&s.extra?terms.find(t=>fold(s.full).includes(t)&&!fold([s.title,s.what,s.limit,s.stamp].join(' ')).includes(t)):null;
   const start=preview?fold(s.full).indexOf(preview):-1;
   const snippet=start<0?'':'<small class="ref-match">'+(start>24?'…':'')+esc(s.full.slice(Math.max(0,start-24),start+preview.length+30))+(start+preview.length+30<s.full.length?'…':'')+'</small>';
   const detail=inRefs?esc(s.extra)+rawLinks(s.originals):s.extra;
   const cells=inRefs?[esc(s.area),s.url==='bakeries.js'?esc(s.label):anchor({name:s.label,url:s.url}),detail?trigger(i,s.originals.length?'Originalzugänge':'Hinweise',true):'–']:[esc(s.stamp),esc(s.what),esc(s.limit),sourceCell(s)];
   out+='<tr><th scope="row">'+trigger(i,s.title,!inRefs&&s.extra)+snippet+'</th>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>';
   if(detail)out+='<tr class="ref-detail" id="ref-detail-'+i+'" hidden><td colspan="'+head.length+'">'+detail+'</td></tr>';
  });
  body.innerHTML=out||'<tr><td colspan="'+head.length+'">Keine Treffer in dieser Ansicht. <button type="button" id="refReset">Alle Themen anzeigen</button></td></tr>';
  $('refScroll').scrollTop=0;$('refScroll').scrollLeft=0;
 }
 function init(){
  nav.innerHTML=topics.map(t=>'<button type="button">'+t+' <span></span></button>').join('');
  nav.onclick=e=>{const b=e.target.closest('button');if(b){active=[...nav.children].indexOf(b);render()}};
  query.oninput=render;
  table.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.id==='refReset'){active=0;query.value='';render();query.focus();return}
   if(b.dataset.sourceTab){
    const key=b.dataset.sourceTab;
    document.querySelector('.table-nav [aria-controls="'+(key==='fees'?'wasserentnahme':'foerderung')+'"]').click();
    if(key!=='fees')document.querySelector('[data-fund="'+key+'"]').click();
    return;
   }
   const node=$(b.getAttribute('aria-controls'));
   node.hidden=!node.hidden;b.setAttribute('aria-expanded',String(!node.hidden));
  };
  $('refCSV').onclick=()=>{
   const list=active===refs;
   const data=[(list?['Datenquelle','Bereich','Zugang','Hinweise & Lizenz','URL']:['Bereich',...headers,'Quellenlinks','Details']).concat('Originalzugänge')];
   const absolute=url=>new URL(url,document.baseURI).href;
   for(const s of visible){
    const record=list?[s.title,s.area,s.label,s.extra,s.url==='bakeries.js'?'':absolute(s.url)]:[topics[s.group],s.title,s.stamp,s.what,s.limit,[s.origin,...s.links.map(l=>l.name),...s.tabs.map(t=>t[0])].filter(Boolean).join(' | '),s.links.map(l=>absolute(l.url)).join(' | '),s.full];
    data.push([...record,s.originals.map(l=>l.name+' · '+absolute(l.url)).join(' | ')]);
   }
   const quote=s=>'"'+String(s).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"';
   download(new Blob(['\ufeff',data.map(row=>row.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),list?'Quellenverzeichnis.csv':'Methodik.csv');
  };
 }
 function refresh(){
  if(last===definition()&&scope===D)return;
  $('refBasis').textContent=D.rootName+' · '+definition().title;
  build();render();last=definition();scope=D;
 }
 function openRanking(){
  $('sourcesBtn').click();refresh();
  const target=rows.find(row=>row.title==='Rangliste · 15 Kriterien');
  if(!target)return;
  active=target.group;query.value='';render();
  const button=table.querySelector('[aria-controls="ref-detail-'+visible.indexOf(target)+'"]');
  if(!button)return;
  button.click();button.focus({preventScroll:true});
  const box=$('refScroll');
  box.scrollTop+=button.closest('tr').getBoundingClientRect().top-box.getBoundingClientRect().top-table.tHead.offsetHeight;
 }
 init();window.MethodTables={refresh,openRanking};
 if(location.hash==='#ranglisten'){active=2;$('sourcesBtn').click();refresh();render()}
 else if(location.hash==='#quellen')$('sourcesBtn').click();
 if(!$('sourcesDialog').hidden)refresh();
})();
