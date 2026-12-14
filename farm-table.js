'use strict';
(()=>{
 const box=$('farmTable'),{rows}=FARM_DATA,F=window.Farm;
 const states=['','Schleswig-Holstein','Hamburg','Niedersachsen','Bremen','Nordrhein-Westfalen','Hessen','Rheinland-Pfalz','Baden-Württemberg','Bayern','Saarland','Berlin','Brandenburg','Mecklenburg-Vorpommern','Sachsen','Sachsen-Anhalt','Thüringen'];
 const nf=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1});
 const fmt=v=>v==null?'–':nf.format(v);
 const pct=(r,i)=>r[i+1]?100*r[i]/r[i+1]:null;
 const period=(r,i)=>r[i]?r[i]+'–'+r[i+1]:'';
 const top=(r,i)=>(r[i]||[]).map(([name,n])=>name[0].toUpperCase()+name.slice(1)+' ('+n+')').join(' · ');
 box.innerHTML=`<div class="farm-head"><h2>PSM im Grundwasser · 1973–2021</h2><button id="farmCSV">CSV ↓</button></div>
 <div class="farm-tools">
 <select id="farmLand" aria-label="Bundesland für PSM-Messstellen"></select>
 <select id="farmLevel" aria-label="Räumliche Ebene"><option value="region">Kreise</option><option value="state">Bundesländer</option></select>
 <span id="farmGap" role="status" hidden></span>
 <input id="farmQuery" type="search" aria-label="Kreis oder Bundesland suchen" placeholder="Kreis oder Bundesland suchen">
 <select id="farmSort" aria-label="Messstellen sortieren"><option value="name">Name A–Z</option><option value="0">Anzahl über 0,1 µg/l ↓</option><option value="1">Anteil über 0,1 µg/l ↓</option><option value="2">Anzahl über 3 µg/l ↓</option><option value="3">Anteil über 3 µg/l ↓</option><option value="8">Beide Gruppen ↓</option></select>
 <span id="farmCount" role="status"></span></div>
 <div class="farm-scroll" tabindex="0" role="region" aria-label="Messstellen im Grundwasser"><table><thead><tr><th>Gebiet</th><th>Wirkstoffe + rM/xM<br>&gt; 0,1 µg/l</th><th>Nicht relevante Metaboliten<br>&gt; 3 µg/l</th><th>Beide Gruppen</th><th>Häufigste Stoffe</th></tr></thead><tbody id="farmRows"></tbody></table></div>
 <details class="table-notes"><summary>Messwerte &amp; Berichtskarten</summary>
 <div class="farm-links"><b>Berichtskarten öffnen</b><button data-figure="farmFig24">Abb. 24 · Wirkstoffe + rM/xM</button><button data-figure="farmFig26">Abb. 26 · nicht relevante Metaboliten</button></div>
 <p>Nur Gebiete und Stoffgruppen mit Messwerten. Baden-Württemberg und Niedersachsen haben nur Landeswerte. Für Berlin, Bremen und Hamburg fehlen Daten. Landeswerte können Messstellen ohne Kreiszuordnung enthalten. Stoffangaben in Klammern zählen Messstellen.</p>
 <p>„3 von 20“ bedeutet, dass drei von 20 Messstellen die Schwelle mindestens einmal überschritten haben. Die Gruppen können sich überschneiden. Kleine Stichproben und unterschiedlich lange Messreihen erschweren den Vergleich.</p>
 <p>rM sind relevante, xM potenziell relevante Metaboliten. Die Stoffgruppen sind eine eigene Annäherung an FARM. Die beiden Schwellen dienen dem Vergleich mit dem Bericht. Ein Strich bedeutet fehlende auswertbare Daten. Der CSV-Export enthält zusätzlich Varianten ohne xM und ohne TFA.</p></details>
 <details class="table-notes"><summary>Quellen &amp; weitere Daten</summary><p class="farm-note">${F.sources.map(([t,u])=>F.link(u,t)).join(' · ')}</p><small>${esc(F.credit)}</small>${F.further}</details>`;
 let list=[],lastScope=null,preferred='region',unsupported='';
 const land=$('farmLand'),level=$('farmLevel'),countyOption=level.options[0],stateOption=level.options[1];
 const valid=r=>!!(r?.[1]||r?.[3]||r?.[9]);
 const countries=states.slice(1).map((name,i)=>makeRow(name,null,String(i+1).padStart(2,'0'))).filter(o=>valid(o.r));
 land.add(new Option('Alle Bundesländer',''));
 for(const o of countries)land.add(new Option(o.name,o.code));
 function makeRow(name,id,code){return {name,id,code,r:rows[code]||[]}}
 function pair(r,i,yr){
  if(!r[i+1])return '–';
  return '<b>'+fmt(r[i])+' von '+fmt(r[i+1])+'</b><small>'+fmt(pct(r,i))+' %'+(yr?' · '+period(r,yr):'')+'</small>';
 }
 function refresh(){
  const source=window.ATLAS_DE||D;
  if(!source?.counties)return;
  const scope=D.root==='BW'?'08':state.region.startsWith('county:')?state.region.slice(7,9):state.region.startsWith('state:')?state.region.slice(-2):'';
  if(scope!==lastScope){
   lastScope=scope;
   unsupported=scope&&!countries.some(c=>c.code===scope)?states[+scope]:'';
   land.value=unsupported?'':scope;
   $('farmQuery').value='';
  }
  const code=land.value;
  const counties=source.counties.map(c=>makeRow(c.name,c.id,c.id.slice(-5))).filter(o=>valid(o.r)&&o.code.startsWith(code));
  const onlyState=!!code&&!counties.length;
  if(onlyState)countyOption.remove();
  else if(!countyOption.isConnected)level.prepend(countyOption);
  level.hidden=onlyState;
  stateOption.textContent=code?'Landeswert':'Bundesländer';
  level.value=onlyState||unsupported?'state':preferred;
  const federal=level.value==='state';
  const single=federal&&!!code;
  const gap=$('farmGap');
  gap.hidden=!onlyState&&!unsupported;
  gap.textContent=onlyState?'Nur Landeswert · keine Kreiszuordnung':unsupported?'Keine Messwerte für '+unsupported+' · Länder mit Daten':'';
  $('farmQuery').hidden=$('farmSort').hidden=single;
  const q=single?'':$('farmQuery').value.toLowerCase().trim();
  $('farmQuery').placeholder=federal?'Bundesland suchen':'Kreis oder Bundesland suchen';
  const items=federal?countries.filter(o=>!code||o.code===code):counties;
  for(const opt of $('farmSort').options){
   const base=opt.value==='name'?null:opt.value==='8'?9:+opt.value<2?1:3;
   opt.disabled=opt.hidden=base!==null&&!items.some(o=>o.r[base]);
   if(opt.disabled&&opt.selected)$('farmSort').value='name';
  }
  const sort=$('farmSort').value;
  list=items.filter(o=>(o.name+' '+o.code+' '+states[+o.code.slice(0,2)]).toLowerCase().includes(q));
  const columns=[1,3,9].map(base=>(list.length?list:items).some(o=>o.r[base]>0));
  const headings=box.querySelectorAll('thead th');
  columns.forEach((show,j)=>{headings[j+1].hidden=!show});
  const score=r=>sort==='name'?0:sort==='1'||sort==='3'?pct(r,+sort-1)??-1:r[+sort]??-1;
  list.sort((a,b)=>score(b.r)-score(a.r)||a.name.localeCompare(b.name,'de'));
  $('farmCSV').disabled=!list.length;
  $('farmCount').textContent=single?'':list.length+(federal?(list.length===1?' Land':' Länder'):(list.length===1?' Kreis':' Kreise'));
  $('farmRows').innerHTML=list.map(({r,name,code,id})=>{
   const title=id?'<button class="text-btn" data-pick="'+esc(id)+'">'+esc(name)+' ↗</button>':esc(name);
   const detail=[14,17].map((ix,j)=>top(r,ix)?'<div><b>&gt; '+(j?'3':'0,1')+' µg/l</b> '+esc(top(r,ix))+'</div>':'').join('');
   const info=detail?'<details><summary>Stoffliste</summary>'+detail+'</details>':'–';
   const cells=[pair(r,0,12),pair(r,2,15),pair(r,8)].map((value,j)=>'<td'+(columns[j]?'':' hidden')+'>'+value+'</td>').join('');
   return '<tr><th scope="row">'+title+(id&&!land.value?'<small>'+esc(states[+code.slice(0,2)])+'</small>':'')+'</th>'+cells+'<td>'+info+'</td></tr>';
  }).join('')||'<tr><td colspan="'+(2+columns.filter(Boolean).length)+'">Keine passenden Gebiete.</td></tr>';
  box.querySelector('.farm-scroll').scrollTop=0;
 }
 function downloadRows(){
  const types=[0,1,2,3,4],headers=['Gebiet','Schlüssel','Ebene',...types.flatMap(j=>[F.labels[j]+' · Anzahl',F.labels[j]+' · Basis',F.labels[j]+' · %']),'Messjahre Gruppe 1','Messjahre Gruppe 2','Häufigste Stoffe Gruppe 1','Häufigste Stoffe Gruppe 2','Quelle · Näherung 1973–2021'];
  const matrix=[headers,...list.map(({name,id,code,r})=>[name,code,id?'Kreis':'Land',...types.flatMap(j=>[r[j*2],r[j*2+1],pct(r,j*2)==null?null:pct(r,j*2).toFixed(3).replace('.',',')]),period(r,12),period(r,15),top(r,14),top(r,17),F.credit])];
  const csv=matrix.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(';')).join('\r\n');
  download(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),'FARM_'+$('farmLevel').value+'_1973-2021.csv');
 }
 $('farmCSV').onclick=downloadRows;
 $('farmQuery').oninput=refresh;
 $('farmSort').onchange=refresh;
 level.onchange=()=>{preferred=level.value;unsupported='';$('farmQuery').value='';refresh()};
 land.onchange=()=>{unsupported='';$('farmQuery').value='';refresh()};
 box.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pick){
   const code=b.dataset.pick.slice(-5);
   if(D.root==='BW'&&!code.startsWith('08')){$('scope').value='DE';await switchScope('DE')}
   const county=D.counties.find(c=>c.id.slice(-5)===code);
   if(county)chooseRegion(county.id);
  }
  if(b.dataset.figure){
   AtlasViews.map();
   const el=$('standortTheme'),choice=document.querySelector('[data-map-choice="'+b.dataset.figure+'"]');
   for(let p=choice?.parentElement;p;p=p.parentElement)if(p.matches('details'))p.open=true;
   el.value=b.dataset.figure;
   el.dispatchEvent(new Event('change',{bubbles:true}));choice?.focus();
  }
 };
 F.refresh=refresh;
})();
