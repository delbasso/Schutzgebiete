'use strict';
(()=>{
 const topics=['Alle Themen','Flächen & Schutz','Kreisvergleich','Boden & Wasser','PSM-Messstellen','Partner & Förderung','Quellenverzeichnis'];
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
  ref('Methodenbericht · '+D.rootName,report,'Flächen & Schutz','Bericht (TXT)');
  ref('Wasserschutzgebiete im Ländervergleich','Wasserschutz-Pruefung.html','Flächen & Schutz','Länderabgleich');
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
  const more=(...keys)=>keys.flatMap(k=>notes.get(k)||[]).map(x=>'<div>'+x+'</div>').join('');
  const add=(group,title,stamp,what,limit,links=[],extra='')=>{
   rows.push({group,title,stamp,what,limit,links:[links].flat().filter(x=>x?.url),extra});
  };
  const area=(...args)=>add(1,...args),county=(...args)=>add(2,...args),site=(...args)=>add(3,...args),psm=(...args)=>add(4,...args),partner=(...args)=>add(5,...args);
  const method=link('Bericht',report),nsg=base(de?'BfN':'LUBW',/^Naturschutz/),wsg=base(de?'BfG':'LUBW',/^(Trink)?wasser|^Wasser/);
  const land=base(fiona?'FIONA':'BKG',fiona?/FIONA/:/Landbedeckung/);
  const regional=(name,i)=>link(name,R[i].url),stat=(name,k)=>link(name,T[k].url);
  const notesOf=url=>esc(byURL.get(url)?.extra||'');
  area('Naturschutzgebiete (NSG)',de?'2024':'19.10.2026',de?'Ausgewiesene Gebiete mit STATUS = 1.':'Verordnete Gebiete in Baden-Württemberg.',de?'32 Einträge mit STATUS = 2 bleiben außen vor.':'Auflagen können je Verordnung abweichen.',nsg,notesOf(nsg.url));
  area('Wasserschutzgebiete (WSG)',de?'2017–2026':'19.10.2026','Festgesetzte Trinkwasserschutzgebiete, alle verfügbaren Zonen zusammen.',de?'Je Land anderer Datenstand. Geplante Gebiete und Heilquellenschutzgebiete sind ausgeschlossen.':'Geplante und aufgehobene Gebiete sind ausgeschlossen.',de?[wsg,base('Geodaten',/WSG-Geodaten/)]:wsg,notesOf(wsg.url));
  area('Trinkwassereinzugsgebiete','10.12.2026','Die blaue Schraffur zeigt erfasste Einzugsgebiete in Bayern.','WSG und Einzugsgebiet können voneinander abweichen. Fehlende Umrisse sind kein Gegenbeleg.',link('LfU Bayern',STANDORT_DATA.catchment.source),more('Trinkwassereinzugsgebiete sind keine Wasserschutzgebiete')+esc(STANDORT_DATA.catchment.credit));
  area('Wasser UND Naturschutz','Schnittmenge','Nur Flächen, die in beiden Schutzgebieten liegen. Violett, auch einzeln sichtbar.','Eine Überschneidung allein belegt keine zusätzlichen Auflagen.',method,more('Schutzgebiete und Flächenbasis'));
  area('Wasser ODER Naturschutz','Vereinigung','Alle Flächen in mindestens einem der beiden Gebiete.','Gemeinsame Flächen zählen einmal. FFH und weitere Gebietstypen bleiben separat.',method,more('Acker und Schutzflächen'));
  area('Geschützter Flächenanteil','Je Auswahl','Geschützte Fläche geteilt durch die gesamte Bezugsfläche im gewählten Gebiet, in Prozent.','Bei Ackerland ist der Nenner das gesamte Ackerland im Gebiet. Die Ebenensichtbarkeit ändert die Werte nicht.',method,more('Flächenberechnung der zusätzlichen Gebietstypen · 11.12.2026'));
  if(local)area('Eigene Flächendefinition',String(def.year||'Import'),def.title,'Importierte Ergebnisse ohne eigene Geometrie oder Neuberechnung.',def.sources.map((s,i)=>link('Quelle '+(i+1),s.url)),esc(def.note));
  else{
   area('Landwirtschaft',fiona?'FIONA 2022':'LBM 2021',fiona?'Antragsflächen für Ackerland, Grünland und Dauerkulturen.':def.id==='lbm_intensive'?'Nur intensive Nutzung (N211), ohne N214.':'Intensive und extensive Nutzung (N211 + N214).',fiona?'Die räumliche Summe liegt rund 4,24 % unter der Antragsübersicht. Keine Hochrechnung.':'Die geografische Abgrenzung weicht von der agrarstatistischen Nutzfläche ab.',land,esc(def.note));
   area('Ackerland',fiona?'FIONA 2022':'LBM 2021',fiona?'Antragsflächen der Kategorie AL.':'Bodenbedeckung B211 innerhalb der gewählten Landwirtschaftsfläche.','Ackerland ist in der Landwirtschaftsfläche enthalten. Beide Werte nicht addieren.',fiona?base('Nutzcodes',/Nutzcodeliste/):land,notesOf(land.url));
  }
  area('Gebietsgrenzen','01.01.2026',de?'Kreisgrenzen aus VG250, GF4. Landeswerte aus den Kreisflächen.':'Landesfläche Baden-Württemberg nach VG250, GF4.',de?'Ohne Meer und Bodensee. Die BW-Detailansicht verwendet eigene Landesdaten.':'Ohne Bodensee. Landesdaten können von den Bundesdaten abweichen.',base('BKG',/Verwaltungsgebiete/));
  area('Kartenbild & Flächen','EPSG:3035','Flächen aus Originalgeometrien. Landwirtschaft im '+D.rasterSize+'-m-Raster dargestellt.','Vereinfachte Grenzen können am Rand zu abweichenden Gebietsnamen beim Zeigen führen.',method);
  area('WSG im Ländervergleich','19.10.2026','Abgleich des Flächenanteils von 11,13 % mit Literaturangaben um 15 %.','Vergleich für Deutschland. Datenstände und Gebietsauswahl beachten.',link('Abgleich','Wasserschutz-Pruefung.html'));
  area('Ortsnamen','19.10.2026','Ortspunkte aus GeoNames. Kleinere Orte erscheinen beim Zoomen.','Bei Platzmangel entfallen Namen. Punkte zeigen keine Stadtgrenzen.',base('GeoNames',/GeoNames/));
  for(const [k,p] of Object.entries(PROTECTION_DATA)){
   const kind=['ffh','spa'].includes(k)?'Teil von Natura 2000. ':['bio','nup'].includes(k)?'Gesamtgebiet einschließlich aller Zonen. ':'';
   area(p.title,p.year,kind+'Flächenanteile für Landwirtschaft und Ackerland sowie Ackerfläche in ha.','Überlappungen mit anderen Gebietstypen möglich. Anteile nicht addieren.',link('BfN',p.source),esc('BfN nach Daten von Bund und Ländern · Abruf 10.12.2026 · GeoNutzV. '+(p.excluded?p.excluded+' Datensätze ausgeschlossen.':''))+(k==='ffh'?more('FFH und weitere Schutzgebietskulissen'):''));
  }
  county('NOcsPS-Eignung','Suchhilfe','Alle angehakten Grenzwerte gelten gleichzeitig. Grüner Umriss für Treffer, graue Schraffur für offene Fälle.','Die Suche vergleicht Kreise. Ob die Bedingungen auf demselben Schlag vorliegen, bleibt offen.',[],'Mit weiteren Flächenebenen bleiben Treffer standardmäßig ungefüllt. Unter „Deckkraft“ lassen sich die gemeinsame Trefferfüllung und jede aktive Flächenebene einzeln ändern. Die Darstellung ändert weder die Filter noch die Trefferzahl. Fehlende Werte werden nicht als null gewertet. Eine bekannte Verletzung schließt einen Kreis aus. Niedriger Ertrag allein belegt keine extensive Bewirtschaftung.');
  county('NOcsPS · Beispielwerte','Eigene Festlegung','Die drei Stufen und ihre Grenzen sind frei gewählt. Die Zahlen beruhen auf bundesweiten Kreiswerten (LBM 2021 mit extensiver Nutzung für Flächen).','Die Stufen beschreiben die Strenge der Suche. Aus einem Treffer lässt sich keine fachlich bestätigte Eignung ableiten.',[],'Die hohe Stufe wurde gezielt so gewählt, dass bundesweit im verwendeten Datensatz ein Kreis alle neun Kriterien mit „Erosion oder Ton“ erfüllt. Andere Grenzen können zu anderen Ergebnissen führen. Mindestwerte für niedrig, mittel und hoch entsprechen dem 25., 30. und 42. Perzentil, Höchstwerte dem 75., 70. und 58. Perzentil. Grundlage je Kriterium sind die sortierten gültigen Werte. Lineare Interpolation bei (n−1) × p, Rundung auf eine Nachkommastelle bzw. ganze Millionen Euro. Alle aktiven Bedingungen gelten gleichzeitig. Die Grenzen bleiben bei regionaler Auswahl und weniger Kriterien gleich. „Eigene Grenzwerte“ setzt bei Auswahl alle neun Werte auf 0. Häkchen und Grenzrichtungen bleiben erhalten.');
  county('Kriterien kombinieren','Je Auswahl','Ein Kreis muss alle gewählten Grenzen erfüllen. Grenzwerte zählen mit.','Keine Gewichtung. Filter gelten für diese Sitzung. Die Merkliste bleibt im Browser gespeichert.',[],more('Eigene Kriterien und Regionenvergleich'));
  county('Quartile','Je Gebiet','25 %, 50 % und 75 % der sortierten gültigen Kreiswerte vor der Filterung.','Bei weniger als vier Werten nur freie Grenzen. Gleichstände können in zwei Quartile fallen.');
  county('Fehlende Werte','Je Quelle','Schraffur bei fehlenden oder unvergleichbaren Werten. „Offene Daten“ bei ungeklärtem Treffer.','Grenzänderungen betreffen u. a. Hanau, Main-Kinzig und Wartburgkreis.',[],more('Grenzen des Kreisvergleichs'));
  county('Getreide & Mais','2020','Getreide enthält Körnermais und CCM. Zur Kombination kommt Silomais hinzu.','Mais umfasst Körnermais, CCM und Silomais bzw. Grünmais. Körnermais nur einmal zählen.',stat('Statistik','crops'));
  county('Betriebe & Nutzfläche','2020','Landwirtschaftliche Betriebe und landwirtschaftlich genutzte Fläche je Kreis.','Die Betriebsgröße belegt keine bestimmte Bewirtschaftungsintensität.',stat('Statistik','farms'));
  county('Extensiver Ackerbau','Fachbegriff','Geringerer Einsatz von Betriebsmitteln wie Dünger und Pflanzenschutzmitteln.','Weder N214 noch Kulturanteile belegen, wie ein Schlag bewirtschaftet wird.',stat('LWK NRW','extensive'),more('Extensiver Ackerbau'));
  county('Kulturen im WSG','2025','Mittelpunkt der 10-m-Zelle liegt im WSG. 100 Zellen entsprechen etwa 1 ha.','Je Kennzahl zählen alle WSG-Zellen oder nur kartierte Ackerkulturen als Basis.',regional('DLR',0),more('Kulturen im Wasserschutzgebiet (WSG)'));
  county('Winterweizenertrag','2021–2025','Mittelwert in dt/ha bei fünf vollständigen Jahreswerten.','Fehlende oder gesperrte Werte bleiben offen. Historische Kreisgrenzen beachten.',[regional('2021–24',8),regional('2025',10)],more('Ertrag'));
  county('Ährenfusariose','Atlas 1999','Anteil der Klassen 3 und 4 an der bewerteten Fläche. Klima allein oder mit damaliger Anbaudichte.','Historische Gefährdung durch Fusarium culmorum. Keine aktuelle Befallsprognose.',link('JKI',Fusarium.source),more('Ährenfusariose bei Winterweizen','Flächenkarte','Kreisvergleich'));
  county('Fusariose auf Weizen im WSG','1999 / 2025','Historische Klassen 3 und 4 auf den bewerteten Winterweizenzellen im WSG.','Bezugsfläche und Abdeckung prüfen. Der Prozentwert beschreibt keinen Anteil befallener Ähren.',[link('JKI',Fusarium.source),regional('DLR',0)],more('Winterweizen im Wasserschutzgebiet (WSG)'));
  county('Bevölkerungsdichte','2023','Einwohner je Quadratkilometer im Kreis.','Der separate Bevölkerungsstand bezieht sich auf den 31.12.2025.',[stat('Dichte','density'),regional('Einwohner',12)]);
  county('Einkommen je Kopf','2022','Ältere Reihe zum verfügbaren Einkommen pro Person.','Durchschnittswert. Die Zahlungsbereitschaft lässt sich daraus nicht ablesen.',stat('Statistik','income'));
  county('Marktgröße','2024','Verfügbares Einkommen pro Kopf mal Jahresbevölkerung vor Rundung.','Gesamteinkommen der privaten Haushalte. Die tatsächliche Nachfrage bleibt offen.',regional('VGRdL',11),more('Marktgröße'));
  county('Mittel- & Oberzentren','2023','Gemeinden mit zentralörtlicher Funktion einschließlich Teilzentren.','Mehrere Gemeinden können gemeinsam ein Zentrum bilden.',stat('INKAR 2025','centres'));
  site('Bodenmerkmale kombinieren','500-m-Raster','Bodenart, Humus und potenzielle Erosion in den BGR-Karten. Nur Rasterzellen mit allen gewählten Klassen werden gezeigt.','Visueller Vergleich. Keine neue Kreisstatistik und keine schlaggenaue Abgrenzung.',[link('Bodenart',STANDORT_DATA.soil.source),link('Humus',STANDORT_DATA.humus.source),link('Erosion',STANDORT_DATA.erosion.source)],'Die Kombination nutzt die drei deckungsgleichen Kartenbilder. Zellen mit fehlender Klassifizierung eines gewählten Merkmals bleiben frei. Die neun Suchkriterien verwenden eigenständige Kreiswerte.');
  site('Schwere Böden im WSG','2024 / 2025','Bodenart beginnt mit T im Oberboden des flächenstärksten Ackerprofils.','Näherung für tonreiche Böden. Keine Messung am Schlag oder feste Ausschlussgrenze.',regional('BÜK250',4),more('Boden und Erosion'));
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
  const farm=i=>link(['Bericht','Messwerte','LAWA'][i],Farm.sources[i][1]);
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
  partner('Bäckereien & Filialorte','14.12.2026','Auswahl ab etwa zehn Verkaufsstellen. B steht für Betrieb oder Beispielstandort, F für einen Filialort je Marke und Gemeinde.','Verkaufsstellen belegen keine Produktion vor Ort. Sammelpunkte zählen Karteneinträge.',[link('OSM',find(/OpenStreetMap/)),link('Ranking',find(/Branchenranking/)),link('Daten','bakeries.js')],more('Bäckereien und Filialorte'));
  partner('Nachhaltigkeit','14.12.2026','Angaben der Unternehmen oder Gruppen. Gemeinsame Marken verweisen möglichst auf dasselbe Profil.','Maßnahmen können nur für einzelne Produkte gelten. Fehlende Hinweise belegen keine Untätigkeit.',[],more('Nachhaltigkeit der Bäckereien'));
  partner('Förderung','Je Programm','Leistung, Voraussetzungen und Quellen je Versorger und öffentlichem Programm unter „Tabellen“.','Kultur, Gebiet, Antragsfrist und Kombinierbarkeit prüfen. Prämien nicht pauschal addieren.',[],more('Förderung und Zuständigkeit'));
  partner('Wasserentnahmeentgelte','Je Bundesland','Regelungen, Ausnahmen und Mittelverwendung unter „Tabellen“.','Eine Abgabe allein belegt keinen Förderanspruch eines landwirtschaftlichen Betriebs.');
  for(const item of rows){
   const el=document.createElement('template');el.innerHTML=item.extra;
   item.full=Array.from(el.content.querySelectorAll('li')).map(clean).join(' · ')||Array.from(el.content.childNodes).map(clean).join(' ');
   item.search=fold([topics[item.group],item.title,item.stamp,item.what,item.limit,item.full,...item.links.map(x=>x.name+' '+(byURL.get(x.url)?.title||''))].join(' '));
  }
  for(const s of register)s.search=fold([s.title,s.area,s.label,s.url,s.extra].join(' '));
 }
 const anchor=({name,url})=>'<a href="'+esc(url)+'" '+(url==='bakeries.js'?'download':'target="_blank" rel="noopener noreferrer"')+'>'+esc(name.replace(/ [↗↓]$/,''))+(url==='bakeries.js'?' ↓':' ↗')+'</a>';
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
   const cells=inRefs?[esc(s.area),anchor({name:s.label,url:s.url}),s.extra?trigger(i,'Hinweise',true):'–']:[esc(s.stamp),esc(s.what),esc(s.limit),s.links.map(anchor).join(' ')||'–'];
   out+='<tr><th scope="row">'+trigger(i,s.title,!inRefs&&s.extra)+snippet+'</th>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>';
   if(s.extra)out+='<tr class="ref-detail" id="ref-detail-'+i+'" hidden><td colspan="'+head.length+'">'+(inRefs?esc(s.extra):s.extra)+'</td></tr>';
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
   const node=$(b.getAttribute('aria-controls'));
   node.hidden=!node.hidden;b.setAttribute('aria-expanded',String(!node.hidden));
  };
  $('refCSV').onclick=()=>{
   const list=active===refs;
   const data=[list?['Datenquelle','Bereich','Zugang','Hinweise & Lizenz','URL']:['Bereich',...headers,'Quellenlinks','Details']];
   for(const s of visible)data.push(list?[s.title,s.area,s.label,s.extra,new URL(s.url,document.baseURI).href]:[topics[s.group],s.title,s.stamp,s.what,s.limit,s.links.map(l=>l.name).join(' | '),s.links.map(l=>new URL(l.url,document.baseURI).href).join(' | '),s.full]);
   const quote=s=>'"'+String(s).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"';
   download(new Blob(['\ufeff',data.map(row=>row.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),list?'Quellenverzeichnis.csv':'Methodik.csv');
  };
 }
 function refresh(){
  if(last===definition()&&scope===D)return;
  $('refBasis').textContent=D.rootName+' · '+definition().title;
  build();render();last=definition();scope=D;
 }
 init();window.MethodTables={refresh};
 if(location.hash==='#quellen')$('sourcesBtn').click();
 if(!$('sourcesDialog').hidden)refresh();
})();
