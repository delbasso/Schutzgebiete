'use strict';
(()=>{
 const source='https://geoportal.julius-kuehn.de/#/map/public/5e1f04bfe9208e35a71e24a8';
 const group='Ährenfusariose im Winterweizen';
 const credit='Befallsatlas 1999, Ährenfusariose · © Julius Kühn-Institut, Bundesforschungsinstitut für Kulturpflanzen · eigene räumliche Auswertung';
 const hint='JKI-Atlas von 1999. Der Anteil beschreibt Fläche in den Klassen „stark“ und „sehr stark“. Er ist keine Befallswahrscheinlichkeit.';
 const legend=['gering','mittel','stark','sehr stark'].map((label,i)=>({label:(i+1)+' · '+label,color:['#f6e57f','#f6c545','#e65e00','#e50000'][i]}));
 const layers={},related={};
 const variants=[['fusDensity','Klima + Anbaudichte','WW_FUS_A'],['fusClimate','nur Klima','WW_FUS2']];
 for(const [key,name,code] of variants){
  layers[key]={title:'Ährenfusariose · '+name,stamp:'JKI-Atlas 1999',unit:'Gefährdung 1999',legend,source,credit,
   note:'Winterweizen · Fusarium culmorum · '+code+'. Historische Gefährdung in vier Klassen. Keine Vorhersage für die aktuelle Saison.',
   file:key+'.js',bbox:[4000000,2600000,4700000,3600000],fusKey:key};
  related[key]=[key+'Cover'];
  related[key+'Wheat']=[key+'WheatCover',key+'Base'];
 }
 function register(add,pct){
  for(const [j,[key,name]] of variants.entries()){
   const i=j*2;
   const cuts=[1,25,50,75],coverage=[25,50,75,95];
   const county=(s,z,r,k)=>FusariumData.counties[k]?.[i];
   const covered=(s,z,r,k)=>FusariumData.counties[k]?.[i+1];
   const wheat=(s,z,r,k,scope)=>FusariumData.wheat[scope+k];
   const tag=' · '+name;
   const onWheat='JKI 1999 / DLR 2025';
   add(group,key,'Fusarien stark bis sehr stark im Kreis'+tag,'% der bewerteten Kreisfläche',cuts,'JKI 1999',county,hint);
   add(group,key+'Wheat','Fusarien stark bis sehr stark auf Winterweizen im WSG'+tag,'% der bewerteten Winterweizenfläche im WSG',cuts,onWheat,
     (...args)=>pct(wheat(...args)?.[i],wheat(...args)?.[i+1]),hint+' Bezugsfläche ist der 2025 kartierte Winterweizen im Wasserschutzgebiet mit JKI-Klasse.');
   add(group,key+'Cover','Fusarien · Abdeckung im Kreis'+tag,'% der Kreisfläche',coverage,'JKI 1999',covered,'Anteil der Kreisfläche mit einer Gefährdungsklasse im historischen JKI-Atlas.');
   add(group,key+'WheatCover','Fusarien · Abdeckung auf Winterweizen im WSG'+tag,'% der Winterweizenfläche im WSG',coverage,onWheat,
     (...args)=>pct(wheat(...args)?.[i+1],args[1][2]),'Anteil der 2025 kartierten Winterweizenfläche im Wasserschutzgebiet mit JKI-Klasse.');
   add(group,key+'Base','Fusarien · bewerteter Winterweizen im WSG'+tag+' · ha','ha',[10,100,500,1000],onWheat,
     (...args)=>args[1][2]&&wheat(...args)?.[i+1]!=null?wheat(...args)[i+1]/100:null,'Winterweizenfläche 2025 im Wasserschutzgebiet mit gültiger JKI-Klasse. Bei kleinen Flächen sind Prozentwerte besonders unsicher.');
  }
 }
 const methods=`<h3>Ährenfusariose bei Winterweizen</h3>
 <p>Die <a href="${source}" target="_blank" rel="noopener">Karten des Julius Kühn-Instituts ↗</a> zeigen die historische potenzielle Gefährdung durch <i>Fusarium culmorum</i>. Grundlage ist der Befallsatlas von Kluge, Enzian und Gutsche (1999, ISBN 3-930037-01-7). „Klima + Anbaudichte“ bezieht die damalige Anbaudichte ein. „Nur Klima“ lässt sie außen vor. Keine der beiden Karten stellt einen gemessenen Befall oder eine aktuelle Prognose dar.</p>
 <p><b>Flächenkarte.</b> Eigene Darstellung aus dem <a href="https://geoservices.julius-kuehn.de/geoserver/schaderreger/wfs?service=WFS&amp;version=2.0.0&amp;request=GetCapabilities" target="_blank" rel="noopener">JKI-Geodatendienst ↗</a>, Abruf 14.12.2026. Auswahl über SCHAD_KURZ (WW_FUS_A bzw. WW_FUS2). Die vier Stufen reichen von gering über mittel und stark bis sehr stark. Klasse 0 und Gebiete ohne Zuordnung bleiben unbewertet. Das 250-m-Anzeigeraster in EPSG:3035 macht die historische Karte nicht schlaggenau.</p>
 <p><b>Kreisvergleich.</b> Eigene Verschneidung der Originalpolygone mit den Kreisgrenzen. Gezählt wird der Anteil der Klassen 3 und 4 an der bewerteten Fläche. Ein Wert von 80 % bedeutet, dass acht Zehntel der bewerteten Fläche in diesen beiden Klassen liegen. Er sagt nichts darüber aus, wie viele Ähren befallen sind.</p>
 <p><b>Winterweizen im Wasserschutzgebiet (WSG).</b> Separate Auswertung der 10-m-Zellen der DLR-Karte 2025 (Klasse 11) mit Mittelpunkt im WSG. Der Anteil bezieht sich nur auf Zellen mit historischer Einstufung. Die Verbindung beider Datenstände dient dem räumlichen Vergleich. Bei der Interpretation die Hektarzahl und die Abdeckung mitprüfen. Ohne bewertete Fläche bleibt der Anteil offen. Die Abdeckung bezieht sich auf die gesamte Kreisfläche bzw. die gesamte kartierte Winterweizenfläche im WSG.</p>
 <p>${credit}. Die CSV enthält bei Auswahl einer JKI-Flächenkarte die zugehörigen Kreiswerte beider Bezugsflächen.</p>`;
 window.Fusarium={layers,related,group,source,credit,register,methods};
})();
