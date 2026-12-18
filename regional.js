'use strict';
(()=>{
 const {stats,zones}=window.CountyData;
 const specs={},getters={},groups=new Map();
 const area='Ackerland & Schutzgebiete',crop='Kulturen im Wasserschutzgebiet',site='Boden & Erosion im Wasserschutzgebiet',harvest='Erträge im Kreis',water='Grundwasser',market='Bevölkerung & Einkommen';
 const pct=(n,d)=>d>0&&n!=null?100*n/d:null;
 function add(group,key,title,unit,bins,year,read,hint){
  specs[key]={title,unit,bins,year,group,hint};
  getters[key]=read;
 }
 const cuts=[5,15,30,50],ha=[50,250,1000,3000],share=[1,5,10,20];
 for(const [k,p,name] of [['wsg','WSG','Wasserschutzgebieten'],['nsg','NSG','Naturschutzgebieten'],['either','EITHER','Natur- oder Wasserschutzgebieten']]){
  for(const abs of [false,true])add(area,k+(abs?'Ha':'Share'),'Ackerland in '+name+(abs?' · ha':''),abs?'ha':'% des Ackerlands',abs?ha:cuts,'land',
   (s,z,rows)=>{const a=rows?.find(r=>r.protection===p&&r.land_category==='ARABLE');return abs?a?.protected_ha:pct(a?.protected_ha,a?.denominator_ha)},
   'Bezugsfläche ist das Ackerland des Kreises nach gewählter Datengrundlage. Überschneidungen zählen nur einmal.');
 }
 add(area,'wsgLand','Ackeranteil an der Wasserschutzfläche','% der WSG',cuts,'land',(s,z,rows)=>{
  const get=cat=>rows?.find(r=>r.protection==='WSG'&&r.land_category===cat)?.protected_ha;
  return pct(get('ARABLE'),get('TOTAL'));
 },'Anteil der Wasserschutzfläche im Kreis, der nach gewählter Datengrundlage Ackerland ist.');
 add('Rangliste','overallRank','Gesamtplatz','Platz',[11,26,51,101],'17.12.2026',(s,z,rows,k)=>KreisRang.position(k),'Bundesweiter Platz nach den gewählten Kriterien der aktiven Rangliste. 1 = bester Rang.');
 const mapped='DLR-Satellitenkarte 2025. Kleine Flächen können unsichere Anteile ergeben.';
 add(crop,'cropArea','Kartierte Ackerkulturen im WSG · ha','ha',ha,2025,(s,z)=>z[1]?z[1]/100:null,mapped);
 // DLR 2025 cells per area. Winter wheat is already present in the base dataset.
 const bread=[
  ['bread','Weizen + Winterroggen',[10,20,30,40],'Winter- und Sommerweizen sowie Winterroggen. Ohne die Sammelklasse für Dinkel und Triticale. Keine Aussage über die Backqualität.'],
  ['rye','Winterroggen',[1,3,5,10],'DLR-Klasse 13.'],
  ['speltMix','Winterdinkel + Triticale',[1,3,5,10],'Sammelklasse 14 (sonstiges Wintergetreide). Der Dinkelanteil allein ist unbekannt.'],
  ['springWheat','Sommerweizen',[0.5,1,2,5],'DLR-Klasse 21.'],
  ['oats','Sommerhafer',[0.5,1,2,5],'DLR-Klasse 23.']
 ];
 const cellCount=(key,k,scope,index,wheat)=>{
  const cells=scope?.areas?scope.baking?.[index]:window.BakingCrops?.[scope+k]?.[index];
  if(!cells)return null;
  if(key==='bread')return wheat+cells[0]+cells[1];
  return cells[{rye:0,springWheat:1,oats:2,speltMix:4}[key]];
 };
 for(const [key,label,bins,hint] of bread){
  for(const total of [false,true])add(crop,key+(total?'WSG':'Arable'),label+(total?' / gesamte WSG-Fläche':' / Ackerkulturen im WSG'),total?'% der WSG':'% der kartierten Ackerkulturen im WSG',bins,2025,
   (s,z,rows,k,scope)=>z[1]?pct(cellCount(key,k,scope,0,z[2]),z[total?0:1]):null,hint+' '+mapped);
 }
 // InVeKoS figures are separate from satellite cells and never assigned to protection zones.
 // AI-N-02 (2020), Öko-LF / LF, in %. © Statistische Ämter des Bundes und der Länder 2025, dl-de/by-2-0.
 // Berlin/Hamburg are coterminous states. No reassignment across the Hanau or Eisenach boundary changes.
 // A dash denotes an observed zero. Suppressed or unavailable cells remain absent.
 const organicShare={'01003':20.3,'01004':0,'01051':7.9,'01053':8.2,'01054':8.6,'01055':3.3,'01056':2.8,'01057':5.2,'01058':5.3,'01059':7.4,'01060':5.4,'01061':4.4,'01062':7.4,'02000':8.6,'03102':0,'03151':5.4,'03153':5.4,'03155':3.7,'03158':6.3,'03159':7,'03241':4.8,'03251':5.1,'03252':7.6,'03254':3,'03255':4.6,'03256':3.5,'03257':4,'03351':2.1,'03352':4.3,'03353':7.8,'03354':17,'03355':11.8,'03356':10.2,'03357':2.7,'03358':13.1,'03359':4.8,'03360':5.7,'03361':5.7,'03401':8.6,'03403':0,'03404':2.7,'03451':1.8,'03452':4,'03453':0.8,'03454':1.8,'03455':5.4,'03456':1,'03457':4.2,'03458':2.9,'03459':3.1,'03460':1.1,'03461':7.7,'03462':2.5,'05112':2.3,'05113':8.3,'05119':0,'05120':5.4,'05124':9.1,'05154':2.6,'05158':6.1,'05162':1.8,'05166':2,'05170':3.1,'05314':3.6,'05334':8.7,'05358':3,'05362':2.3,'05366':10.7,'05370':0.7,'05374':16.8,'05378':10.9,'05382':15.9,'05513':0,'05515':3.6,'05554':1.8,'05558':1.5,'05562':2.2,'05566':2.1,'05570':2.2,'05711':14.8,'05754':3.9,'05758':3.1,'05762':7.6,'05766':6.5,'05770':4,'05774':7.5,'05913':7.1,'05915':5.3,'05916':0,'05954':8.7,'05958':15.3,'05962':13.4,'05970':34,'05974':3.6,'05978':4,'06411':22,'06412':7.3,'06413':0,'06414':24.2,'06431':6.6,'06432':5.6,'06433':4.1,'06434':9.1,'06436':6.2,'06437':9.9,'06438':4.8,'06439':10.9,'06440':9.8,'06531':20,'06532':41.7,'06533':12,'06534':21.1,'06535':24.4,'06611':15.3,'06631':18.3,'06632':15.2,'06633':11.6,'06634':8.6,'06635':13.5,'06636':14.1,'07131':7.3,'07133':9,'07135':5.7,'07137':6.2,'07138':20.3,'07140':8.5,'07141':8.8,'07143':30.7,'07231':12.1,'07232':10.6,'07233':14.4,'07311':18.9,'07315':8.7,'07316':9.7,'07317':12.9,'07319':4.8,'07332':10.4,'07333':6.9,'07334':5.7,'07335':11.9,'07336':17.1,'07337':7.5,'07338':10.7,'07339':5.1,'07340':13.1,'08111':10.3,'08115':8.9,'08116':9.8,'08117':11.7,'08118':6.3,'08119':15,'08121':3.3,'08125':6.5,'08126':9.6,'08127':9.2,'08128':12.8,'08135':11.8,'08136':9.5,'08211':18.7,'08212':10.4,'08215':9.3,'08216':4.7,'08222':0,'08225':8.6,'08226':6.9,'08235':11,'08236':20,'08237':13.4,'08311':11.7,'08315':19,'08316':10.2,'08317':10.1,'08325':14.1,'08326':17.8,'08327':15.1,'08335':15.8,'08336':15.6,'08337':24,'08415':15.6,'08416':23.6,'08417':19.5,'08421':3.4,'08425':8.3,'08426':8,'08435':16.5,'08436':17.7,'08437':11.8,'09161':11.4,'09162':28.4,'09163':3.9,'09171':8.4,'09172':18.7,'09173':24.5,'09174':13.6,'09175':10.8,'09176':7.9,'09177':6.7,'09178':13.6,'09179':12.8,'09180':16.5,'09181':17.3,'09182':36,'09183':7.7,'09184':7.8,'09185':6.3,'09186':8.7,'09187':18.3,'09188':20.5,'09189':17.1,'09190':23.4,'09261':12.7,'09262':13.4,'09263':3.7,'09271':3.6,'09272':12.8,'09273':6.8,'09274':7.7,'09275':6.5,'09276':10,'09277':6.2,'09278':4.2,'09279':8.4,'09361':10.5,'09362':12.5,'09363':11.8,'09371':9.7,'09372':5.1,'09373':14.6,'09374':8.1,'09375':14,'09376':7.8,'09377':7.6,'09461':45.6,'09462':3.9,'09471':8,'09472':9.4,'09473':9.4,'09474':13.1,'09475':14.5,'09476':23.4,'09477':16.4,'09478':8.2,'09479':18.9,'09561':13.4,'09562':16.7,'09564':12.5,'09571':5.8,'09572':13.7,'09573':6.4,'09574':17.4,'09575':7.5,'09576':6.4,'09577':7,'09663':8.2,'09671':27.9,'09672':23.1,'09673':19.4,'09674':18.6,'09675':7.3,'09676':17.3,'09677':20,'09678':17.7,'09679':14.3,'09761':8.8,'09762':35.4,'09763':32.5,'09764':3.2,'09771':9.8,'09772':7.2,'09773':4.9,'09774':9.8,'09775':8.3,'09776':28.8,'09777':24.3,'09778':12.9,'09779':10,'10041':17,'10042':18.9,'10043':26.9,'10044':10.6,'10045':17.7,'10046':21.4,'11000':15.8,'12060':20.6,'12061':33.2,'12062':4.8,'12063':14.1,'12064':7.9,'12065':14.8,'12066':19.6,'12067':14,'12068':13,'12069':9.5,'12070':5.7,'12071':20.1,'12072':10.7,'12073':14.5,'13071':11.7,'13072':12,'13073':9.9,'13074':5.4,'13075':17.4,'13076':13.9,'14511':1.3,'14521':11.3,'14522':5.9,'14523':21.3,'14524':2.2,'14612':13.7,'14625':7,'14626':4.4,'14627':7.8,'14628':10.5,'14713':5.7,'14729':7.1,'14730':7.3,'15002':47.5,'15081':11.2,'15082':11.2,'15083':4,'15084':3.5,'15085':8,'15086':8.2,'15087':7,'15088':4.2,'15089':3.9,'15090':16.3,'15091':19.5,'16051':5.9,'16052':5.9,'16054':0,'16061':6.4,'16062':2.8,'16064':5.4,'16065':6.5,'16066':15.6,'16067':13.5,'16068':2.8,'16069':3.6,'16070':3.4,'16071':2.4,'16072':1.1,'16073':20.2,'16074':3.7,'16075':7.7,'16076':3,'16077':5.5};
 add('Landwirtschaft im Kreis','organicShare','Bioanteil im Kreis','%',[3,5,10,20],2020,
  (s,z,rows,k)=>organicShare[k]??null,'2020 · Ökologisch bewirtschafteter Anteil der gesamten landwirtschaftlich genutzten Fläche einschließlich Grünland. Kein eigener WSG-Wert. Bei Auswahl mit dem PSM-Anteil zählen nur Kreise mit beiden Angaben.');
 const speltHa={'09771':1234,'09773':1741,'09779':2469,'09774':711,'09775':1177,'09174':491,'09179':383,'09181':329,'09185':679,'09186':483};
 add('Landwirtschaft im Kreis','speltHa','Winterdinkel · 10 bayerische Landkreise','ha',[400,700,1200,1700],2025,
  (s,z,rows,k)=>speltHa[k]??null,'AELF Augsburg, InVeKoS Mai 2025. Nur eindeutig zuordenbare Landkreise. Ganzer Kreis, ohne Schutzgebietsbezug. Fehlende Angaben sind keine Nullwerte.');
 for(const [key,label,ix] of [['wheat','Winterweizen',2],['roots','Kartoffeln, Zuckerrüben und Raps',0],['potato','Kartoffeln',3],['beet','Zuckerrüben',4],['rape','Raps',5]]){
  const n=z=>ix?z[ix]:z[3]+z[4]+z[5];
  for(const total of [false,true])add(crop,key+(total?'WSG':'Arable'),label+(total?' / gesamte WSG-Fläche':' / Ackerkulturen im WSG'),total?'% der WSG':'% der kartierten Ackerkulturen im WSG',ix===2&&!total?[10,20,30,40]:share,2025,
    (s,z)=>z[1]?pct(n(z),z[total?0:1]):null,total?'Kartierter Flächenanteil einschließlich nicht klassifizierter Zellen im Nenner. '+mapped:'Bezugsfläche sind die kartierten Ackerkulturen im Wasserschutzgebiet. '+mapped);
 }
 for(const [key,label,offset,text] of [['clay','Tonreiche Oberböden',6,'BÜK250, Bodenarten der T-Gruppe als Näherung für schwere Böden.'],['risk','Hohe Wassererosionsgefahr',8,'Potenzielle Erosion ab 15 t/ha im Jahr nach BGR.'],['eitherRisk','Tonboden oder hohe Erosionsgefahr',10,'Beide Karten müssen Werte liefern. Überschneidungen zählen einmal.']]){
  add(site,key,label+' auf Acker im WSG','% des auswertbaren WSG-Ackers',cuts,'DLR 2025 / BGR',(s,z)=>pct(z[offset+1],z[offset]),text+' Die Abdeckung gibt an, welcher Teil der kartierten Ackerkulturen auswertbar ist.');
  add(site,key+'Cover','Abdeckung im WSG · '+({6:'Boden',8:'Erosion',10:'beide Karten'})[offset],'% der kartierten Ackerkulturen im WSG',[25,50,75,90],'DLR 2025 / BGR',(s,z)=>pct(z[offset],z[1]),'Anteil der kartierten Ackerkulturen mit Standortdaten. '+text);
 }
 for(const [key,label,i,unit,bins,year] of [
  ['population','Einwohner am 31.12.2025',0,'Personen',[75000,150000,250000,500000],2025],
  ['disposable','Verfügbares Einkommen insgesamt',1,'Mio. €/Jahr',[1500,3000,5000,10000],2024],
  ['perHead','Verfügbares Einkommen pro Kopf 2024',2,'€/Jahr',[23000,26000,29000,32000],2024],
  ['popAvg','Einwohner im Jahresmittel 2024',3,'Personen',[75000,150000,250000,500000],2024]
 ])add(market,key,label,unit,bins,year,s=>s[i],i===0?'Bevölkerungsstand zum Jahresende.':i===2?'Verfügbares Jahreseinkommen der privaten Haushalte je Einwohner im Kreis.':i===3?'Durchschnittliche Einwohnerzahl im Jahr 2024.':'Gesamteinkommen entspricht Einwohnerzahl im Jahresmittel × Pro-Kopf-Einkommen 2024 vor Rundung.');
 for(const [key,label,i] of [['nitrate','Grundwasser · schlechter Zustand wegen Nitrat',4],['pesticides','Grundwasser · schlechter Zustand wegen PSM',5],['groundCover','Abdeckung der Grundwasserkörper im Kreis',6]]){
  add(water,key,label,i===6?'% der Kreisfläche':'% der kartierten Grundwasserfläche',i===6?[50,75,90,99]:[1,10,30,60],'WRRL 2022–2027',s=>s[i],'Flächenanteil im Kreis nach Bewertung der Grundwasserkörper. Keine Konzentration am Brunnen.');
 }
 const yieldBins=[55,65,75,85],yieldHint='Ertrag im gesamten Kreis. Mittelwert nur bei fünf vollständigen, vergleichbaren Jahreswerten.';
 add(harvest,'yield5','Winterweizenertrag · Mittel 2021–2025','dt/ha',yieldBins,'2021–2025',s=>s.slice(7).every(Number.isFinite)?Number((s.slice(7).reduce((a,b)=>a+b,0)/5).toFixed(6)):null,yieldHint);
 for(let y=2025;y>=2021;y--)add(harvest,'yield'+y,'Winterweizenertrag '+y,'dt/ha',yieldBins,y,s=>s[7+y-2021],yieldHint);
 Fusarium.register(add,pct);
 Farm.register(add,pct);
 // Each criterion keeps its own key across the map, saved filters, tables and exports.
 const bases=[
  {id:'WSG',name:'Wasserschutzgebiete',short:'WSG',land:'wsgLand',share:'wsgShare'},
  {id:'NSG',name:'Naturschutzgebiete',short:'NSG',land:'nsgLand',share:'nsgShare'},
  {id:'EITHER',name:'Wasser- oder Naturschutzgebiete',short:'WSG oder NSG',land:'eitherLand',share:'eitherShare'},
  {id:'COUNTY',name:'Gesamter Kreis',short:'Kreis',land:'arableShare'}
 ];
 const related={},areaGroups=[];
 for(const [index,b] of bases.entries()){
  const tag=' · '+b.short;
  b.keys={land:b.land,share:b.share};
  const group='Anbau · '+b.name;
  if(index)areaGroups.push(group);
  const dataset=(k,scope)=>scope?.areas?scope.areas[index]:window.AtlasAreas[scope+k]?.[index];
  if(index&&b.share)add(group,b.land,'Ackeranteil an der Gebietsfläche'+tag,'% der Gebietsfläche',cuts,'land',(s,z,rows)=>{
   const get=category=>rows?.find(r=>r.protection===b.id&&r.land_category===category)?.protected_ha;
   return pct(get('ARABLE'),get('TOTAL'));
  },'Ackerfläche geteilt durch die gesamte ausgewählte Gebietsfläche im Kreis. Überschneidungen zählen einmal.');
  for(const [key,title,unit,n,d,bins,year,brief] of [
   ...bread.map(([key,label,bins])=>[key+'Arable',label,'% der kartierten Ackerkulturen',null,0,bins,2025,label+' am Acker']),
   ['wheatArable','Winterweizen','% der kartierten Ackerkulturen',1,0,[10,20,30,40],2025,'Winterweizen am Acker'],
   ['rootsArable','Kartoffeln, Zuckerrüben und Raps','% der kartierten Ackerkulturen',2,0,share,2025,'Hackfrüchte und Raps am Acker'],
   ['risk','Hohe Wassererosionsgefahr','% des auswertbaren Ackers',6,5,cuts,'DLR 2025 / BGR','Acker mit hoher Erosionsgefahr'],
   ['clay','Tonreiche Oberböden','% des auswertbaren Ackers',4,3,cuts,'DLR 2025 / BGR','Acker mit schwerem Boden'],
   ['eitherRisk','Tonboden oder hohe Wassererosionsgefahr','% des auswertbaren Ackers',8,7,cuts,'DLR 2025 / BGR','Acker mit hoher Erosionsgefahr oder schwerem Boden'],
   ['fusDensityWheat','Fusarien stark bis sehr stark auf Winterweizen (Klima + Anbaudichte)','% des bewerteten Winterweizens',10,9,[1,25,50,75],'JKI 1999 / DLR 2025','Winterweizen mit starker bis sehr starker Fusariengefahr (JKI 1999)'],
   ['cropArea','Kartierte Ackerkulturen','ha',0,null,ha,2025,'Kartierte Ackerkulturen'],
   ['fusDensityBase','Bewerteter Winterweizen','ha',9,null,ha,'JKI 1999 / DLR 2025','Bewerteter Winterweizen'],
   ['fusDensityWheatCover','Abdeckung der Fusarienkarte','% des Winterweizens',9,1,[25,50,75,95],'JKI 1999 / DLR 2025','Abdeckung der Fusarienkarte'],
   ['riskCover','Abdeckung der Erosionskarte','% der kartierten Ackerkulturen',5,0,[25,50,75,95],'DLR 2025 / BGR','Abdeckung der Erosionskarte'],
   ['clayCover','Abdeckung der Bodenkarte','% der kartierten Ackerkulturen',3,0,[25,50,75,95],'DLR 2025 / BGR','Abdeckung der Bodenkarte'],
   ['eitherRiskCover','Abdeckung beider Standortkarten','% der kartierten Ackerkulturen',7,0,[25,50,75,95],'DLR 2025 / BGR','Abdeckung beider Standortkarten']
  ]){
   const baked=bread.find(([id])=>key===id+'Arable');
   const code=index?b.id+'_'+key:key;
   b.keys[key]=code;
   if(index){
    add(group,code,title+tag,unit,bins,year,(s,z,rows,k,scope)=>{
     const v=dataset(k,scope);
     if(baked)return v?pct(cellCount(baked[0],k,scope,index,v[1]),v[0]):null;
     return !v?null:d===null?(v[n]?v[n]/100:null):pct(v[n],v[d]);
    },'Bezugsfläche · '+b.name+'. '+(baked?baked[3]+' ':key.startsWith('fus')?'Historische Gefährdung, keine aktuelle Vorhersage. ':key==='clay'?'Tonreiche Oberböden als Näherung für schwere Böden. ':key==='risk'?'Potenzielle Erosion ab 15 t/ha im Jahr. ':'')+'Kleine Bezugsflächen und Datenabdeckung beachten.');
   }
   // Apply the aligned five-cell soil grid to the original WSG indicators, too.
   if(!index&&/^(risk|clay|eitherRisk)/.test(code))getters[code]=(s,z,rows,k,scope)=>{
    const v=dataset(k,scope);
    return v?pct(v[n],v[d]):null;
   };
   specs[code].basis=b.id;
   specs[code].brief=brief+tag;
   specs[code].areaMetric=key;
  }
  for(const name of ['risk','clay','eitherRisk'])related[b.keys[name]]=[b.keys[name+'Cover'],b.keys.cropArea];
  for(const name of [...bread.map(([id])=>id+'Arable'),'wheatArable','rootsArable'])related[b.keys[name]]=[b.keys.cropArea];
  related[b.keys.fusDensityWheat]=[b.keys.fusDensityWheatCover,b.keys.fusDensityBase];
  if(b.share)specs[b.land].brief='Ackeranteil an der Gebietsfläche'+tag;
 }

 function municipalValue(c,key,def){
  if(key==='population')return c.pop;
  const env=['nitrate','pesticides','groundCover','fusDensity','fusDensityCover','fusClimate','fusClimateCover'].indexOf(key);
  if(env>=0)return c.env[env];
  if(key.startsWith('farm')){
   const i=['farmA','farmB','farmCore','farmNoTfa','farmBoth'].indexOf(key.replace(/(Base|Pct)$/,''));
   const total=c.farm?.[i*2+1];
   if(i<0||!total)return null;
   const hit=c.farm[i*2];
   return key.endsWith('Base')?total:key.endsWith('Pct')?pct(hit,total):hit;
  }
  if(key.startsWith('fus')){
   const i=key.startsWith('fusDensity')?0:2,base=c.wheat[i+1];
   return key.endsWith('Cover')?pct(base,c.zone[2]):key.endsWith('Base')?(base?base/100:null):pct(c.wheat[i],base);
  }
  const v=getters[key](null,c.zone,def.records[c.id],c.ags,c);
  return Number.isFinite(v)?v:null;
 }
 function value(id,key,scope,def){
  const k=id.slice(-5),s=stats[k],z=zones[scope+k];
  if(!s||!z)return null;
  const v=getters[key](s,z,def.records[id],k,scope);
  return Number.isFinite(v)?v:null;
 }
 function catalogue(all){
  if(groups.size)return groups;
  for(const g of [area,crop,harvest,Fusarium.group,site,Farm.group,water,market,'Landwirtschaft im Kreis','Weitere Schutzgebiete','Rangliste',...areaGroups])groups.set(g,[]);
  for(const [key,s] of Object.entries(all)){
   if(key==='none')continue;
   const g=s.group||(key.startsWith('extra_')?'Weitere Schutzgebiete':['agShare','arableShare','overlapHa','overlapShare'].includes(key)?area:['density','middle','upper'].includes(key)?market:'Landwirtschaft im Kreis');
   groups.get(g).push(key);
  }
  return groups;
 }
 function options(all,render){
  return [...catalogue(all)].map(([g,keys])=>'<optgroup label="'+esc(g)+'">'+keys.map(render).join('')+'</optgroup>').join('');
 }
 const sources=[
  ['DLR CropTypes 2025 V2.1','https://download.geoservice.dlr.de/CROPTYPES/files/CROPTYPES_DE_P1Y_2025_V021/'],
  ['Gessner et al. (2025)','https://doi.org/10.1109/LGRS.2025.3587517'],
  ['Asam et al. (2022)','https://doi.org/10.3390/rs14132981'],
  ['Szillat et al. (2025)','https://doi.org/10.1186/s12302-025-01233-3'],
  ['BÜK250 V6.0','https://geoportal.bgr.de/mapapps/resources/apps/geoportal/index.html?lang=de#/datasets/portal/d443a2ac-8eb5-49f7-ad80-bdfa05a96b47'],
  ['BÜK250-Datenbank V1.0','https://numis.niedersachsen.de/trefferanzeige?docuuid=6178e5a0-45d1-410b-9bd9-e5104d865899&plugid=%2Fingrid-group%3Aiplug-csw-dsc-bgr'],
  ['PEGWasser1000_250 V1.0','https://services.bgr.de/arcgis/rest/services/boden/pegwasser1000/MapServer/1'],
  ['WasserBLIcK / BfG und Länder, INSPIRE','https://geoportal.bafg.de/inspire/download/AM/waterBodyForWFD/datasetfeed.xml'],
  ['Offermann und Duden (2025)','https://doi.org/10.3220/253-2025-244'],
  ['Duden et al. (2024)','https://doi.org/10.1038/s41597-024-02951-8'],
  ['Regionalstatistik 41241-01-03-4 (CSV)','https://www.regionalstatistik.de/genesisws/downloader/00/tables/41241-01-03-4_00.csv'],
  ['VGR der Länder, Reihe 2 Band 3','https://www.statistikportal.de/de/vgrdl/ergebnisse-kreisebene/einkommen-kreise'],
  ['Regionalstatistik 12411-01-01-4 (CSV)','https://www.regionalstatistik.de/genesisws/downloader/00/tables/12411-01-01-4_00.csv'],
  ['BKG VG250-EW','https://gdz.bkg.bund.de/index.php/default/digitale-geodaten/verwaltungsgebiete/verwaltungsgebiete-1-250-000-mit-einwohnerzahlen-stand-31-12-vg250-ew-31-12.html'],
  ['JKI · Ährenfusariose im Winterweizen',Fusarium.source],...Farm.sources
 ].map(([title,url])=>({title,url}));
 function credits(keys){
  const active=new Set(keys.map(k=>specs[k]?.group));
  for(const k of keys){
   const code=specs[k]?.areaMetric;
   if(!code)continue;
   active.add(crop);
   if(code.startsWith('fus'))active.add(Fusarium.group);
   if(/^(risk|clay|eitherRisk)/.test(code))active.add(site);
  }
  return [
   active.has(Fusarium.group)&&Fusarium.credit,
   active.has(Farm.group)&&Farm.credit,
   keys.includes('organicShare')&&'Regionalatlas AI-N-02 · Ökolandbau 2020 · © Statistische Ämter des Bundes und der Länder 2025 · dl-de/by-2-0',
   keys.includes('speltHa')&&'AELF Augsburg · Bodennutzung 2025, InVeKoS Mai 2025',
   (active.has(crop)||active.has(site)||keys.some(k=>/^fus(Density|Climate)(Wheat|Base)/.test(k)))&&'DLR CropTypes 2025 V2.1 · Gessner et al. (2025), Asam et al. (2022) · CC BY 4.0',
   active.has(site)&&'BÜK250 V6.0 und Datenbank V1.0 (2024), PEGWasser1000_250 · © BGR, Hannover',
   active.has(water)&&'WasserBLIcK/BfG & Länder · WRRL 2022–2027 · CC BY 4.0',
   active.has(harvest)&&'Offermann und Duden (2025) · 10.3220/253-2025-244 · CC BY 4.0',
   active.has(market)&&'VGR der Länder, Reihe 2 Band 3 · BKG VG250-EW',
   (active.has(market)||active.has(harvest))&&'© Statistische Ämter des Bundes und der Länder 2026 · dl-de/by-2-0'
  ].filter(Boolean);
 }
 const link=i=>'<a target="_blank" rel="noopener" href="'+esc(sources[i].url)+'">'+esc(sources[i].title)+' ↗</a>';
 const methods=`<h3 id="regionalMethods">Kreisindikatoren · 14.12.2026</h3>
 ${Fusarium.methods}
 ${Farm.methods}
 <p>Die Farbe stellt jeweils einen Wert für den ganzen Kreis dar. Filter lassen sich unabhängig davon kombinieren. Die Klassengrenzen dienen der Darstellung. Schraffur bedeutet fehlende oder räumlich nicht vergleichbare Daten.</p>
 <p><b>Acker und Schutzflächen.</b> Die Flächenbilanz verwendet die gewählte Datengrundlage. „In Natur- oder Wasserschutzgebieten“ zählt die Vereinigung von NSG und WSG, die Schnittmenge nur einmal. FFH und Vogelschutz sind getrennt auswählbar. Ihre Anteile können sich überlappen. Für WSG gelten die Schutzgebiete der jeweiligen Kartenansicht mit allen verfügbaren Zonen zusammen. Auch ${link(3)} behandelt die Zonen gemeinsam. Die Studie ersetzt hier keine amtlichen Grenzen. Ein Schutzgebiet ist kein Nachweis für das tatsächliche Einzugsgebiet eines Brunnens.</p>
 <p><b>Kulturen im Wasserschutzgebiet (WSG).</b> Eigene Verschneidung der unvereinfachten WSG je Kreis mit ${link(0)} (CC BY 4.0, ${link(1)}, ${link(2)}). Maßgeblich ist der Mittelpunkt der 10-m-Zelle. 100 Zellen entsprechen ungefähr einem Hektar. Weizen und Winterroggen umfassen die Klassen 11, 21 und 13. Die Klasse 14 enthält Winterdinkel und Triticale gemeinsam. Sommerhafer ist Klasse 23. Winterweizen hat Code 11, Kartoffeln 50, Zuckerrüben 60 und Raps 71. Die Summe der letzten drei zählt jede Zelle einmal.</p>
 <p>„Gesamte WSG-Fläche“ schließt alle Rasterzellen im WSG ein, auch nicht klassifizierte. „Ackerkulturen im WSG“ umfasst die DLR-Klassen 11–14, 21–23, 30, 40–42, 50, 60, 71, 72, 84 und 120. Grünland, Dauerkulturen und sonstige oder unbekannte Nutzung bleiben dabei außen vor. Diese Näherung bleibt unabhängig von LBM und FIONA. Ohne kartierte Ackerkulturen bleibt der Kulturanteil offen. Satellitenklassifikationen können Kulturen verwechseln. Bei kleinen Flächen die Hektarzahl mitprüfen. Keine Aussage zu einzelnen Schlägen oder zum Einsatz von Pflanzenschutzmitteln (PSM).</p>
 <p><b>Boden und Erosion.</b> Eigene Auswertung von ${link(4)} und ${link(5)}, © BGR, Hannover, 2024. Je Legendeneinheit (GEN_ID) gilt das flächenstärkste Ackerprofil mit mineralischer Bodenart im obersten Horizont, bei Gleichstand die niedrigere Bodenformnummer. Bodenarten mit T am Anfang dienen als enge Näherung für schwere Böden. Das ist eine Arbeitsdefinition und keine Messung am Schlag.</p>
 <p>${link(6)}, © BGR, Hannover. Potenzielle Wassererosion ab der Klasse „hoch“ (≥ 15 t/ha im Jahr). Auswertung der Kartenklassen im 250-m-Raster, Klima 1961–1990, CORINE 2006. Für die Verknüpfung mit den DLR-Zellen wurden beide Standortkarten auf ein gemeinsames 50-m-Raster übertragen (Zellmittelpunkt, nächstgelegene Klasse). Die räumliche Aussagekraft bleibt durch die ursprünglichen Übersichtskarten begrenzt. Die Übersichtsebene zur Orientierung kann gröber dargestellt sein. Die Anteile beziehen sich auf die jeweils auswertbaren kartierten Ackerkulturen im WSG. Für „oder“ müssen beide Standortwerte vorliegen. Jede betroffene Zelle zählt einmal. Der jeweilige Abdeckungswert zeigt die Größe der Datenlücke.</p>
 <p><b>Grundwasser.</b> ${link(7)} (CC BY 4.0), dritter Bewirtschaftungszyklus 2022–2027. Flächen der Grundwasserkörper mit schlechtem chemischem Zustand wegen Nitrat bzw. PSM (Code 3), geteilt durch die insgesamt kartierte Grundwasserfläche im Kreis. Überlagerte Horizonte zählen je Fläche einmal, eine betroffene Schicht reicht aus. 0 % bedeutet keine entsprechende Einstufung. Daraus folgen keine Messwerte in mg/l, Aufbereitungskosten oder Aussagen zum Trinkwasser einzelner Brunnen.</p>
 <p><b>Ertrag.</b> Winterweizen im Kreis, arithmetisches Mittel der fünf Jahreserträge 2021–2025 nur bei vollständiger Reihe. 2021–2024 nach ${link(8)} (CC BY 4.0, Methode ${link(9)}, t/ha × 10), 2025 nach ${link(10)} in dt/ha. Gebietsstand der historischen Reihe 2020. Beim Wartburgkreis bleibt nur 2025. Rheinland-Pfalz ordnet die Stadtergebnisse umliegenden Landkreisen zu. Fehlende und gesperrte Werte bleiben offen. Hanau und Main-Kinzig erhalten keine gemeinsamen historischen Kreiswerte.</p>
 <p><b>Marktgröße.</b> ${link(11)}, Jahr 2024, Tabellen 2.1, 2.4 und 3. Für die NOcsPS-Auswahl zählen verfügbares Einkommen pro Kopf und Bevölkerungsdichte getrennt. Das amtliche Gesamteinkommen der privaten Haushalte entspricht dem Produkt aus Jahresbevölkerung und verfügbarem Einkommen je Kopf vor Rundung. Das ist keine Nachfrageprognose. Der Stichtagswert 31.12.2025 aus ${link(12)} wurde mit ${link(13)} abgeglichen und bleibt separat. © Statistische Ämter des Bundes und der Länder, Deutschland 2026, dl-de/by-2-0. Eigene Zusammenstellung und Berechnung.</p>`;
 window.Regional={municipalValue,bases,related,areaGroups,specs,value,catalogue,options,sources,credits,methods};
})();
