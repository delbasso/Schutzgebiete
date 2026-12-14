'use strict';
(()=>{
 const {rows,groups,credit:reference}=window.FARM_DATA;
 const report='https://doi.org/10.60810/openumwelt-8222',data='https://doi.org/10.25928/exxt-rh91';
 const group='PSM-Messstellen im Grundwasser',stamp='FARM 1973–2021';
 const credit=reference+' CC BY 4.0 · eigene Gruppierung und räumliche Auswertung nach FARM und LAWA 2024.';
 const labels=['Wirkstoffe + rM/xM > 0,1 µg/l','Nicht relevante Metaboliten > 3 µg/l','Wirkstoffe + rM ohne xM > 0,1 µg/l','Nicht relevante Metaboliten ohne TFA > 3 µg/l','Beide Gruppen über der Schwelle'];
 const layers={},related={};
 for(const [i,num] of [24,26].entries()){
  const key='farmFig'+num;
  layers[key]={farmKey:i?'farmB':'farmA',title:'PSM · Abb. '+num+' · '+labels[i],stamp,unit:'1973–2021',file:key+'.js',source:report,
   bbox:[4000000,2600000,4700000,3600000],legend:[{color:'#a10d33',label:'Mindestens eine Überschreitung · ungefähre Lage'}],
   credit:'Cooke et al. (2026) · UBA TEXTE 88/2026, BGR, Abb. '+num+' · '+report+' · eigene Digitalisierung',
   note:'Rote Markierungen der Berichtskarte. Ein Symbol ist rund 8–9 km breit. Keine genaue Brunnenlage. Mehrere Messstellen können sich überdecken. Freie Flächen sind kein Entlastungsnachweis.'};
 }
 const titleA='Wirkstoffe und relevante bzw. potenziell relevante Metaboliten';
 const titleB='Nicht relevante Metaboliten';
 function register(add,pct){
  const read=i=>(s,z,land,k)=>rows[k]?.[i]??null;
  for(const [j,key] of ['farmA','farmB','farmCore','farmNoTfa','farmBoth'].entries()){
   const i=j*2,label=labels[j],primary=j<2;
   const note='Mindestens ein Einzelwert über der Schwelle im gesamten Zeitraum. '+(j===4?'Beide Gruppen an derselben Stelle, auch zu unterschiedlichen Zeiten. ':'')+'Je Kreis nur eindeutig zugeordnete Messstellen. Fehlende Werte sind keine Null. Auswahl nach FARM und LAWA, Näherung.';
   add(group,key,'PSM · '+label,'Messstellen',[1,5,10,25],stamp,read(i),note);
   add(group,key+'Base','Auswertbare Messstellen · '+(j===4?'beide Gruppen':label),'Messstellen',[5,10,25,50],stamp,read(i+1),'Mindestens ein Messwert oder eine geeignete Nachweis- bzw. Bestimmungsgrenze in der Gruppe. Art und Umfang der Untersuchungen variieren.');
   related[key]=[key+'Base'];
   if(primary){
    add(group,key+'Pct','Anteil · '+label,'% der auswertbaren Messstellen',[1,10,25,50],stamp,
      (s,z,land,k)=>pct(rows[k]?.[i],rows[k]?.[i+1]),'Anteil der auswertbaren Messstellen, keine belastete Fläche. Bei kleinen Messnetzen die Anzahl mitprüfen. '+note);
    related[key+'Pct']=[key];
   }
  }
 }
 const sources=[['FARM · Cooke et al. (2026)',report],['BGR und Länder · FARM-Messwerte',data],['LAWA-Grundwasserbericht 2024 · Anhänge A, D und F','https://www.lawa.de/documents/psm-bericht-2023-12-22-barrierearm-final_2_3_4_1729507222.pdf']];
 const link=(url,txt)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(txt)+' ↗</a>';
 const further=`<h3>Weitere Daten zur PSM-Belastung</h3>
 <ul><li><b>Grundwasser.</b> Für die regionale Vertiefung stehen der ${link('https://www.lubw.baden-wuerttemberg.de/de/wasser/grundwasserdaten','Jahresdatenkatalog der LUBW')} und die ${link('https://www.nlwkn.niedersachsen.de/wasserwirtschaft/grundwasser/grundwasserbeschaffenheit/messergebnisse_landesweit/pflanzenschutzmittel/pflanzenschutzmittel-im-grundwasser-38697.html','PSM-Auswertungen des NLWKN')} zur Verfügung. Die vorhandene Kreisfarbe „Grundwasser · schlechter Zustand wegen PSM“ zeigt dagegen den Flächenanteil betroffener Grundwasserkörper im WRRL-Bewirtschaftungszyklus 2022–2027.</li>
 <li><b>Flüsse und Bäche.</b> Das ${link('https://www.ufz.de/kgm/index.php?de=44371','UFZ-Kleingewässermonitoring')} untersuchte 2018/19 insgesamt 124 Gewässerabschnitte. Der ${link('https://www.ufz.de/kgm/index.php?en=48130','Konzentrationsvergleich')} ordnet Wirkstoffe nach Messwerten ein. Außerdem gibt es die ${link('https://www.umweltbundesamt.de/themen/wasser/fluesse/ueberwachung-bewertung/messnetze-chemisches-monitoring','Messnetze für Flüsse')}. Die Stichproben und Schwellen unterscheiden sich vom Grundwasser.</li>
 <li><b>Boden.</b> ${link('https://esdac.jrc.ec.europa.eu/content/pesticides-residues-european-agricultural-soils','LUCAS Soil 2018')} enthält Rückstände von 118 Stoffen an 3.473 europäischen Probenorten. Veröffentlicht sind regionale Mittelwerte auf NUTS-2-Ebene. Die Zuordnung zu einzelnen Kreisen wäre zu fein.</li>
 <li><b>Menschen.</b> ${link('https://www.umweltbundesamt.de/system/files/medien/479/publikationen/uug_02-2023_deutsche_umweltstudie_zur_gesundheit_von_kindern_und_jugendlichen_2014-2017.pdf#page=51','GerES V')} erfasste unter anderem Glyphosat und AMPA in Urinproben von Kindern und Jugendlichen. Die Stichproben sind ${link('https://www.umweltbundesamt.de/service/uba-fragen/werden-die-ergebnisse-fuer-die-untersuchungsorte','laut UBA nicht ortsrepräsentativ')}. Eine hohe Grundwasserbelastung lässt keine Aussage über die individuelle Aufnahme zu.</li></ul>`;
 const methods=`<h3 id="farmMethods">PSM-Messstellen im Grundwasser</h3>
 <p>${sources.map(([t,u])=>link(u,t)).join(' · ')}</p>
 <p><b>Zwei unterschiedliche Auswertungen.</b> Die roten Signaturen stammen direkt aus den FARM-Abbildungen 24 und 26 auf S. 83–84. Das Gradnetz wurde in ETRS89 / UTM 32N eingepasst und die roten Bildbereiche nach EPSG:3035 übertragen. Ein Bildpunkt entspricht etwa 1,55 km. Die roten Flächen sind vergrößerte Symbole. Sie beschreiben weder die Ausdehnung einer Belastung noch die genaue Lage von Brunnen.</p>
 <p>Die Kreiswerte beruhen auf den veröffentlichten Einzelmessungen. Der Bericht beschreibt ursprünglich 26.192 Messstellen und nennt für die erste Gruppe 6.256 betroffene Stellen im Gesamtzeitraum (S. 67 und 81). Die öffentliche Datei enthält 20.079 Stammdatensätze. Zu 19.617 davon liegen Messreihen vor. Nur 11.432 lassen sich mit den veröffentlichten Koordinaten eindeutig einem Kreis desselben Bundeslandes zuordnen. In Baden-Württemberg und Niedersachsen fehlen die Koordinaten. Für NRW werden nur vollständig innerhalb eines Kreises liegende 100-m-Felder berücksichtigt. Es gibt keine Rückrechnung anonymisierter Standorte. Länderwerte schließen auch Messstellen ohne Kreiszuordnung ein.</p>
 <p><b>Zählweise.</b> Identität über Land und Messstellenkennung. Je Gruppe zählt jede Stelle höchstens einmal, sobald ein unzensierter Einzelwert (MW) strikt über der Schwelle liegt. Keine Addition von Stoffkonzentrationen. Ein exakter Schwellenwert zählt nicht als Überschreitung. Für die Basis genügt ein Messwert oder eine positive Bestimmungs- bzw. Nachweisgrenze bis zur Schwelle. Nur Datensätze mit eindeutiger Einheit µg/l werden verwendet. 14.857 Zeilen mit fehlender oder abweichender Einheitenangabe bleiben außen vor. Keine Daten werden geschätzt.</p>
 <p><b>Stoffzuordnung als Näherung.</b> Der Download enthält keine vollständige Gruppenzuordnung zum FARM-Stand März 2023. Eigener Abgleich über LAWA-Nummern und Stoffnamen mit dem LAWA-Bericht 2024. Wie in FARM S. 77 werden potenziell relevante Metaboliten (xM) zusammen mit relevanten Metaboliten (rM) und Wirkstoffen ausgewertet. Für nicht relevante Metaboliten (nrM) gilt hier die Vergleichsschwelle der Abb. 26 von 3 µg/l. Das ist kein allgemeiner Trinkwassergrenzwert. Unklare Fälle sind ausgeschlossen. Als Varianten gibt es Gruppe 1 ohne xM und Gruppe 2 ohne TFA. TFA kann auch aus anderen Quellen stammen.</p>
 <p>Beide Gruppen können dieselbe Stelle betreffen. „Beide Gruppen“ verlangt je mindestens eine Überschreitung, auch an verschiedenen Tagen. Probenjahre, Messnetzdichte, Stoffauswahl und Analysegrenzen variieren stark. Anteile sind keine aktuelle Gefährdungsbewertung, kein Nachweis für PSM-Einsatz vor Ort und keine Aussage über das abgegebene Trinkwasser.</p>
 ${Object.entries({WS:'Wirkstoffe und zugeordnete Stoffe',rM:'Relevante Metaboliten',xM:'Potenziell relevante Metaboliten',nrM:'Nicht relevante Metaboliten',offen:'Ausgeschlossene Zuordnungen'}).map(([k,t])=>'<details><summary>'+t+' ('+groups[k].length+')</summary><p>'+esc(groups[k].join(' · '))+'</p></details>').join('')}
 <p>${esc(credit)} <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">Lizenz ↗</a></p>${further}`;
 window.Farm={group,layers,related,labels,titleA,titleB,methods,further,register,credit,sources,link};
})();
