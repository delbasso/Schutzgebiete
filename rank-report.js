'use strict';
// A separate print document leaves the map's own print settings intact.
window.RankReport=(()=>{
 const R=KreisRang;
 const box=document.createElement('dialog');
 box.id='rankReportDialog';box.setAttribute('aria-labelledby','reportTitle');
 box.innerHTML='<div class="report-tools"><strong id="reportTitle">Rangliste als PDF</strong><label><input type="checkbox" id="reportCompare"> Mit gleicher Gewichtung vergleichen</label><button type="button" id="reportPrint">Drucken / PDF speichern</button><button type="button" id="reportClose">Schließen</button></div><iframe title="Vorschau der Rangliste"></iframe><p class="report-help">Im Druckdialog „Als PDF speichern“ wählen. Format A4 quer, Kopf- und Fußzeilen ausschalten.</p>';
 document.body.append(box);
 const frame=box.querySelector('iframe'),compare=$('reportCompare'),print=$('reportPrint');
 const n=(v,d=0)=>v.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});
 const rank=v=>n(v,v%1?1:0);
 const labels=['Acker im WSG','Weizen + Winterroggen im WSG','PSM-Anteil','Einkommen pro Kopf','Dichte','Ackeranteil an WSG-Fläche','Winterweizen im WSG','Winterroggen im WSG','Winterdinkel + Triticale im WSG','Ackeranteil im Kreis','Acker im WSG / Acker gesamt','Acker in NSG oder WSG / Acker gesamt','Nitrat · schlechter Zustand','Fusarien · stark bis sehr stark im WSG','Bioanteil im Kreis'];
 const years=[2021,2025,'bis 2021',2024,2023,2021,2025,2025,2025,2021,2021,2021,'WRRL 2022–27','JKI 1999, DLR 2025',2020];
 const units=[' ha',' %',' %',' €',' EW/km²'];
 function display(row){
  const c=row.c;
  const city=/stadt/i.test(c.kind);
  return esc((['Augsburg','Bayreuth','Rostock','Hof','München'].includes(c.name)?city?'Stadt ':'Landkreis ':'')+c.name);
 }
 const css=`
 @page{size:A4 landscape;margin:10mm}
 *{box-sizing:border-box}
 body{margin:0;color:#163438;font:12px/1.35 "Segoe UI",Arial,sans-serif;print-color-adjust:exact;-webkit-print-color-adjust:exact}
 section+section{break-before:page}
 header{display:flex;align-items:center;gap:14px;color:#496461;padding-bottom:7px;border-bottom:1px solid #c9dbd5;font-size:13px}
 header b{font-size:17px;color:#11594f}
 h1,h2{margin:8px 0 4px;line-height:1.2;letter-spacing:-.3px}
 h1{font-size:23px}h2{font-size:18px}
 p{margin:4px 0}a{color:#106557}
 .legend,.maps{display:flex;gap:12px;margin:12px 0}
 .legend i{display:inline-block;width:11px;height:11px;margin-right:5px;border:1px solid #b1c6c2;border-radius:2px;vertical-align:-1px}
 article{flex:1;padding:9px;border:1px solid #c7d4d0;border-radius:10px}
 article b,article strong{font-size:14px}article strong{color:#08776c}
 article p,footer,.method{color:#496461}
 svg{width:100%;height:220px;display:block;margin:4px 0 6px}
 .lead{padding-top:6px;border-top:1px solid #dfe7e4;font-weight:600}
 .strip{border-left:4px solid #12675e;padding:8px 12px;background:#e4efea;font-size:13px;margin:10px 0}
 .method{border-top:1px solid #cedbd5;padding-top:5px}
 table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;margin:10px 0 6px;font-size:12px}
 td,th{padding:5px 6px;text-align:right;white-space:nowrap}
 th{font-size:11px;font-weight:600;white-space:normal;background:#214c47;color:white;vertical-align:bottom}
 td{border-bottom:1px solid #dce6e2}tr{break-inside:avoid}
 th:first-child,td:first-child{text-align:center}
 td:first-child,.common{background:#e6f4ee;color:#09564d;font-weight:700}
 th:first-child{background:#08776c}
 td:nth-child(2),th:nth-child(2){text-align:left}
 td:nth-child(2){font-weight:600;white-space:normal;max-width:215px}
 .top{font-weight:700;color:#9e3f0b}
 footer{font-size:11px;margin-top:8px}
 @media screen{body{background:#edf2f0;padding:12px}section{margin:0 auto 16px;background:white;padding:22px;width:1040px;min-height:710px;box-shadow:0 2px 6px #143b3321}}
 @media screen and (max-width:1065px){
  section{width:100%;min-height:0;padding:14px;overflow-x:auto}
  .maps,.legend,header{flex-wrap:wrap}
  article{min-width:min(100%,215px)}
  td:nth-child(2){min-width:132px}
  td:nth-child(3){white-space:normal}
  table{min-width:650px}
 }
 @media print{body.wide .maps,body.wide .legend{margin:6px 0}body.wide svg{height:170px}body.wide .strip{font-size:12px;margin:6px 0}body.wide td{font-size:11px;padding:3px 4px}body.wide th{max-width:118px;padding-inline:4px}td{padding:4px 5px}td:nth-child(3){white-space:normal}tbody tr{break-inside:avoid}thead{display:table-header-group}footer{break-before:avoid}}
 `;
 function makeReport(scope,custom,baseline,selection,extra){
  const {indices,weights}=R, dual=!!baseline;
  const original=window.CountyRanking;
  const previous=row=>original[row.c.id.slice(-5)]?.[0]??null;
  const inTop=row=>previous(row)!=null&&previous(row)<=20;
  const heading=i=>R.arrow(i)+' '+labels[i];
  const label=indices.map(i=>heading(i)+' ('+years[i]+')').join(' · ');
  const ratio=indices.map(i=>weights[i].toLocaleString('de-DE')).join(':');
  const subtitle=indices.map(i=>heading(i)+' '+R.weight(i)).join(' · ');
  const equal=indices.length===1?'Einzelkriterium':'Gleiche Gewichte';
  const current=R.uniform?equal:'Gewichtung '+ratio;
  const count=group=>group.length+(group.length===1?' Kreis':' Kreise');
  const range=selection.min===1?'Top '+selection.max:'Plätze '+selection.min+' bis '+selection.max;
  const group=(title,rows,other,weightsLabel)=>({title,rows,other,weightsLabel,ids:new Set(rows.map(r=>r.c.id))});
  const groups=[];
  if(dual)groups.push(group(equal,baseline.list,custom,'Je '+(100/indices.length).toLocaleString('de-DE',{maximumFractionDigits:2})+' %'));
  groups.push(group(current,custom.list,baseline,subtitle));
  if(dual)groups.push(group('In beiden Ranglisten',baseline.list.filter(r=>groups[1].ids.has(r.c.id)),custom,'Sortiert nach der gleich gewichteten Rangliste'));
  const all=custom.data.all;
  const names=new Map(ATLAS_DE.states.map(s=>[s.state_id,s.name]));
  const shapes=all.map((r,i)=>'<path id="c'+i+'" d="'+esc(r.c.path)+'"/>').join('');
  const bounds=ATLAS_DE.bounds.join(' ');
  function map(g,i){
   const areas=all.map((r,j)=>{
    const fill=g.ids.has(r.c.id)?inTop(r)?'#ba501b':'#087c72':r.place?'#e2e8e7':'#f4f5f3';
    return '<use href="#c'+j+'" fill="'+fill+'"/>';
   }).join('');
   return '<svg viewBox="'+bounds+'" fill-rule="evenodd" stroke="white" stroke-width=".65">'+(i===0?'<defs>'+shapes+'</defs>':'')+areas+'</svg>';
  }
  const cards=groups.map((g,i)=>{
   const first=g.rows[0];
   const lead=i===2?'Gemeinsame Auswahl':first?'Platz '+first.place+' &nbsp; <strong>'+display(first)+'</strong>':'Keine Treffer';
   return '<article><b>'+esc(g.title)+'</b>'+map(g,i)+'<div class="lead">'+lead+'</div><p>'+count(g.rows)+' · '+g.rows.filter(r=>inTop(r)).length+' in der bisherigen Gesamt-Top-20</p></article>';
  }).join('');
  const key=[['#087c72','Auswahl'],['#ba501b','Auch in der bisherigen Gesamt-Top-20'],['#e2e8e7','Weitere bewertete Kreise'],['#f4f5f3','Ohne Platz']].map(([color,s])=>'<span><i style="background:'+color+'"></i>'+s+'</span>').join('');
  const scopeText=esc(scope)+' · '+range+' bundesweit'+(R.gated?' · Fusarien höchstens mittel':'');
  const notes=extra.length?'<p><b>Zusätzliche Filter</b> &nbsp; '+extra.map(esc).join(' · ')+'</p>':'';
  const psm=indices.includes(2)?'<p><b>PSM</b> &nbsp; Anteil der Grundwassermessstellen im Kreis mit mindestens einem Befund über 0,1 µg/l für Wirkstoffe oder relevante bzw. potenziell relevante Metaboliten bis 2021. '+(custom.data.psmMissing?'Für '+custom.data.psmMissing+' Kreise ohne PSM-Daten gilt der Ersatzwert 0 %.':'Nur Kreise mit Messdaten.')+'</p>':'';
  const summary=dual?'<b>'+groups[2].rows.length+' gemeinsame Treffer.</b> Gleiche Gewichte im Vergleich mit '+esc(subtitle)+'.':esc(subtitle);
  let result='<section><header><b>NOcsPS</b> Kreisvergleich &nbsp; / &nbsp; '+scopeText+' · '+new Date().toLocaleDateString('de-DE')+'</header><h1>'+(dual?'Wie verändert die Gewichtung die Rangliste?':'Welche Kreise liegen vorn?')+'</h1><p>'+esc(label)+'</p><div class="legend">'+key+'</div><div class="maps">'+cards+'</div><div class="strip">'+summary+'</div>'+notes+
   '<div class="method"><p><b>'+R.countLabel()+'</b> &nbsp; N = '+all.length+' bundesweit · n = '+custom.data.size+' vergleichbare Kreise. '+(R.gated?'Ausschlusskriterium · '+R.gateLabel+'. Nur vollständig bewerteter Winterweizen. Kein Ranggewicht.':R.selected.includes(R.fusKey)?'Fusarienrisiko nach JKI 1999, nur vollständig bewerteter Winterweizen im WSG. Keine aktuelle Prognose.':'Fusarienrisiko bleibt unberücksichtigt.')+'</p>'+
   '<p><b>Berechnung</b> &nbsp; ↑ Höhere Werte zuerst, ↓ niedrigere Werte zuerst. Rangmittel = Summe der gewichteten Einzelränge geteilt durch die Summe der aktiven Gewichte. Kleinster Wert zuerst. Gleiche Werte teilen sich den mittleren Einzelrang, gleiche Rangmittel denselben Platz. Gebiet und Filter begrenzen die Anzeige.</p>'+psm+
   (R.selected.includes('organicShare')?'<p><b>Bioanteil</b> &nbsp; Ökologisch bewirtschaftete Fläche im Verhältnis zur gesamten landwirtschaftlich genutzten Fläche des Kreises, einschließlich Grünland. Kein WSG-Wert. Regionalatlas AI-N-02, 2020 · © Statistische Ämter des Bundes und der Länder 2025 · dl-de/by-2-0.</p>':'')+
   '<p><b>Gesamtplatz</b> &nbsp; Basisrangliste vom 15.12.2026 (176 Kreise, Fusarienrisiko höchstens mittel) mit je 20 % für Ackerfläche im WSG, Anteil Weizen und Winterroggen am WSG-Acker, PSM-Anteil, Einkommen pro Kopf und Bevölkerungsdichte.</p></div>'+
   '<footer><a href="https://delbasso.github.io/Schutzgebiete/#ranglisten">Quellen und Methodik</a> · VG250 und LBM 2021 © BKG (2026), dl-de/by-2-0 · WasserBLIcK/BfG und Länder, DLR CropTypes 2025, CC BY 4.0 · FARM · VGRdL · Regionalatlas · JKI</footer></section>';
  for(const [index,g] of groups.entries()){
   // Keep district and final place on each sheet of a wide ranking.
   const span=indices.length===6?6:5,parts=Math.ceil(indices.length/span);
   for(let part=0;part<parts;part++){
   const columns=indices.slice(part*span,(part+1)*span);
   const heads=columns.map(i=>'<th>'+heading(i)+'</th>').join('');
   const partLabel=parts>1?' · Kriterien '+(part*span+1)+'–'+(part*span+columns.length)+' von '+indices.length:'';
   const pageSize=g.rows.length<=22&&indices.length<=3?22:20;
   for(let start=0;start<g.rows.length;start+=pageSize){
    const body=g.rows.slice(start,start+pageSize).map(row=>{
     const other=g.other?.data.rows.get(row.c.id),old=previous(row)??'–';
     const cells=columns.map(i=>'<td>'+(row.values[i]==null?'k. A.':n(row.values[i],[1,2,2,0,1][i]??2)+(units[i]??' %'))+'</td>').join('');
     const station=columns.includes(2)?'<td>'+(row.base?row.hits+' / '+row.base:'k. A.')+'</td>':'';
     return '<tr><td>'+row.place+'</td><td>'+display(row)+'</td><td>'+esc(names.get(row.c.state_id)||row.c.state_id)+'</td>'+cells+station+'<td>'+n(row.mean,2)+'</td>'+(other?'<td class="'+(g.other.list.includes(other)?'common':'')+'">'+other.place+'</td>':'')+'<td class="'+(old<=20?'top':'')+'">'+old+'</td></tr>';
    }).join('');
    result+='<section><h2>'+(index+1)+' · '+esc(g.title)+' · '+count(g.rows)+partLabel+(g.rows.length>pageSize?' · Seite '+(1+start/pageSize)+' von '+Math.ceil(g.rows.length/pageSize):'')+'</h2><p>'+scopeText+' · '+esc(parts>1&&g===groups[dual?1:0]?columns.map(i=>heading(i)+' '+R.weight(i)).join(' · '):g.weightsLabel)+'</p><table><thead><tr><th>Platz</th><th>Kreis oder Stadt</th><th>Land</th>'+heads+(columns.includes(2)?'<th>Messstellen<br>auffällig / gesamt</th>':'')+'<th>Rangmittel</th>'+(dual?'<th>Platz<br>'+(index===1?'gleich':'gewichtet')+'</th>':'')+'<th>Gesamt-<br>platz</th></tr></thead><tbody>'+body+'</tbody></table><footer>NOcsPS · WSG = Wasserschutzgebiet · '+(dual?'Grün in der Vergleichsspalte = in beiden Listen · ':'')+'Orange = bisherige Gesamt-Top-20 mit fünf Kriterien</footer></section>';
   }
   }
  }
  return '<!doctype html><html lang="de"><head><meta charset="utf-8"><title>NOcsPS - Kreisvergleich</title><style>'+css+'</style></head><body class="'+(indices.length>=5?'wide':'')+'">'+result+'</body></html>';
 }
 function open(){
  const {scope,rules,valid}=Transfer.exportInfo().search;
  const range=rules.find(r=>r.key==='overallRank');
  if(!valid||!range||D.municipal)return toast('Für den Bericht eine gültige Kreisrangliste wählen.');
  function snapshot(data){return {data,list:RegionSearch.rankSnapshot(data)}}
  const current=snapshot(R.data());
  if(!current.list.length)return toast('Keine Kreise für diesen Bericht. Bitte Gebiet oder Filter prüfen.');
  const reference=R.uniform?null:snapshot(R.data(true));
  compare.checked=!!reference;
  compare.parentElement.hidden=!reference;
  const draw=()=>{
   print.disabled=true;
   frame.onload=()=>{print.disabled=false};
   frame.srcdoc=makeReport(scope,current,compare.checked?reference:null,range,rules.filter(r=>r!==range).map(r=>r.label));
  };
  compare.onchange=draw;
  box.showModal();draw();
 }
 print.onclick=()=>frame.contentWindow.print();
 $('reportClose').onclick=()=>box.close();
 box.onclose=()=>{frame.onload=null;frame.removeAttribute('srcdoc');compare.onchange=null};
 return {open};
})();
