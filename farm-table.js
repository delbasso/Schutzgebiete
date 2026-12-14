'use strict';
(()=>{
 const box=$('farmTable'),{rows}=FARM_DATA,F=window.Farm;
 const states=['','Schleswig-Holstein','Hamburg','Niedersachsen','Bremen','Nordrhein-Westfalen','Hessen','Rheinland-Pfalz','Baden-Württemberg','Bayern','Saarland','Berlin','Brandenburg','Mecklenburg-Vorpommern','Sachsen','Sachsen-Anhalt','Thüringen'];
 const nf=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1});
 const fmt=v=>v==null?'–':nf.format(v);
 const pct=(r,i)=>r[i+1]?100*r[i]/r[i+1]:null;
 const period=(r,i)=>r[i]?r[i]+'–'+r[i+1]:'';
 const top=(r,i)=>(r[i]||[]).map(([name,n])=>name[0].toUpperCase()+name.slice(1)+' ('+n+')').join(' · ');
 box.innerHTML=`<div class="farm-head"><div><h2>PSM im Grundwasser</h2><p>Messstellen mit mindestens einer Überschreitung im Zeitraum 1973–2021</p></div><button id="farmCSV">Tabelle als CSV ↓</button></div>
 <div class="farm-tools">
 <select id="farmLevel" aria-label="Räumliche Ebene"><option value="region">Kreise</option><option value="state">Bundesländer</option></select>
 <label id="farmScope">Bundesland </label>
 <input id="farmQuery" type="search" aria-label="Kreis oder Bundesland suchen" placeholder="Kreis oder Bundesland suchen">
 <select id="farmSort" aria-label="Messstellen sortieren"><option value="name">Name A–Z</option><option value="0">Anzahl über 0,1 µg/l ↓</option><option value="1">Anteil über 0,1 µg/l ↓</option><option value="2">Anzahl über 3 µg/l ↓</option><option value="3">Anteil über 3 µg/l ↓</option><option value="8">Beide Gruppen ↓</option></select>
 <span id="farmCount" role="status"></span></div>
 <div class="farm-summary" id="farmSummary"></div>
 <p class="farm-note"><b>Lesebeispiel</b> „3 von 20“ bedeutet, dass an drei der 20 auswertbaren Messstellen mindestens ein Einzelwert über der Schwelle lag. Kleine Stichproben und unterschiedlich lange Messreihen erschweren den Vergleich. Die Gruppen können sich überschneiden.</p>
 <div class="farm-links"><b>Berichtskarten öffnen</b><button data-figure="farmFig24">Abb. 24 · Wirkstoffe + rM/xM</button><button data-figure="farmFig26">Abb. 26 · nicht relevante Metaboliten</button></div>
 <p id="farmGap"></p>
 <div class="farm-scroll" tabindex="0" role="region" aria-label="Messstellen im Grundwasser"><table><thead><tr><th>Gebiet</th><th>Wirkstoffe + rM/xM<br>&gt; 0,1 µg/l</th><th>Nicht relevante Metaboliten<br>&gt; 3 µg/l</th><th>Beide Gruppen</th><th>Häufigste Stoffe über der Schwelle <small>bis zu drei je Gruppe · Anzahl Messstellen</small></th></tr></thead><tbody id="farmRows"></tbody></table></div>
 <p>rM sind relevante, xM potenziell relevante Metaboliten. Die Stoffgruppen sind eine eigene Annäherung an FARM. Die beiden Schwellen dienen dem Vergleich mit dem Bericht. Ein Strich bedeutet fehlende auswertbare Daten. Der CSV-Export enthält zusätzlich Varianten ohne xM und ohne TFA.</p>
 <details><summary>Weitere Daten für Gewässer, Boden und Menschen</summary>${F.further}</details>
 <p class="farm-note">${F.sources.map(([t,u])=>F.link(u,t)).join(' · ')}</p><small>${esc(F.credit)}</small>`;
 let list=[];
 function makeRow(name,id,code){return {name,id,code,r:rows[code]||[]}}
 function pair(r,i,yr){
  if(!r[i+1])return '–';
  return '<b>'+fmt(r[i])+' von '+fmt(r[i+1])+'</b><small>'+fmt(pct(r,i))+' %'+(yr?' · '+period(r,yr):'')+'</small>';
 }
 function refresh(){
  const federal=$('farmLevel').value==='state',q=$('farmQuery').value.toLowerCase().trim(),sort=$('farmSort').value;
  $('farmScope').hidden=federal;
  const items=federal?states.slice(1).map((name,i)=>makeRow(name,null,String(i+1).padStart(2,'0'))):GeoScope.counties().map(c=>makeRow(c.name,c.id,c.id.slice(-5)));
  list=items.filter(o=>(o.name+' '+o.code+' '+states[+o.code.slice(0,2)]).toLowerCase().includes(q));
  const score=r=>sort==='name'?0:sort==='1'||sort==='3'?pct(r,+sort-1)??-1:r[+sort]??-1;
  list.sort((a,b)=>score(b.r)-score(a.r)||a.name.localeCompare(b.name,'de'));
  $('farmCSV').disabled=!list.length;
  $('farmCount').textContent=list.filter(x=>x.r[11]).length+' von '+list.length+(federal?' Ländern':' Kreisen')+' mit Daten';
  $('farmGap').textContent=federal?'Länderwerte umfassen auch Messstellen ohne Kreiszuordnung. Die drei Stadtstaaten fehlen im FARM-Datensatz.':'Für Baden-Württemberg und Niedersachsen fehlen die Koordinaten. Länderwerte stehen unter „Bundesländer“. Die roten Markierungen im Bericht zeigen dort die ungefähre Lage. Unabhängig von Grenzwerten. Suchgebiet · '+GeoScope.name()+'';
  const sum=i=>list.reduce((v,o)=>v+(o.r[i]||0),0);
  $('farmSummary').innerHTML=[[0,'Wirkstoffe + rM/xM'],[2,'Nicht relevante Metaboliten'],[8,'Beide Gruppen']].map(([i,t])=>'<div>'+t+'<strong>'+(sum(i+1)?fmt(sum(i))+' von '+fmt(sum(i+1)):'Keine Zuordnung')+'</strong></div>').join('');
  $('farmRows').innerHTML=list.map(({r,name,code,id})=>`<tr><th scope="row">${id?'<button class="text-btn" data-pick="'+esc(id)+'">'+esc(name)+' ↗</button>':esc(name)}<small>${federal?'':esc(states[+code.slice(0,2)])+' · '}${code}</small></th>${r.length?'<td>'+pair(r,0,12)+'</td><td>'+pair(r,2,15)+'</td><td>'+pair(r,8)+'</td><td>'+[14,17].map((ix,j)=>top(r,ix)?'<div><b>&gt; '+(j?'3':'0,1')+' µg/l</b> '+esc(top(r,ix))+'</div>':'').join('')+'</td>':'<td colspan="4">'+(!federal&&['08','03'].includes(code.slice(0,2))?'Keine Koordinaten im Download':'Keine zuordenbaren Daten')+'</td>'}</tr>`).join('')||'<tr><td colspan="5">Keine passenden Gebiete.</td></tr>';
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
 $('farmLevel').onchange=()=>{$('farmQuery').value='';refresh()};
 box.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pick)chooseRegion(b.dataset.pick);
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
