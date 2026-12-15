'use strict';
(()=>{
 const T=window.Transfer,areaLabels={TOTAL:'Gesamtfläche',AGRICULTURE:'Landwirtschaft',ARABLE:'Ackerland'};
 const marks=['NSG','WSG','BOTH','EITHER'];
 function serialize(title,header,rows){
  const matrix=[['Tabelle','Region','Flächenbasis',...header],...rows.map(r=>[title,regionName(),definition().title,...r])];
  const quote=v=>{
   let text=typeof v==='number'?String(v).replace('.',','):String(v??'');
   if(typeof v==='string'&&/^\s*[=+@-]/.test(text))text="'"+text;
   return '"'+text.replaceAll('"','""')+'"';
  };
  const csv=matrix.map(r=>r.map(quote).join(';')).join('\r\n');
  download(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),title.replaceAll(' ','_')+'_'+state.region.replace(':','-')+'.csv');
 }
 function areas(selected){
  return selected.flatMap(p=>Object.entries(areaLabels).map(([k,name])=>{
   const r=row(k,p);return [titles[p],name,r?.denominator_ha,r?.protected_ha,percentage(k,p)];
  }));
 }
 const header=['Schutzgebiet','Fläche','Bezugsfläche in ha','Geschützt in ha','Anteil in %'];
 $('metricsCSV').onclick=()=>{const p=currentProtection();if(p)serialize('Gewählte Schutzkulisse',header,areas([p]))};
 $('areaCSV').onclick=()=>serialize('Flächenbilanz',header,areas(marks));
 $('extraCSV').onclick=()=>{
  const values=Object.entries(PROTECTION_DATA).map(([k,p])=>{
   const r=ProtectionStats.row(definition(),D.byId?.get(state.region)?.parent.id||state.region,k);return [p.title,p.year,...[0,1,2].map(i=>r?.pct[i]),r?.ha[2]];
  });
  serialize(D.byId?.has(state.region)?'Weitere Schutzgebiete · Kreiswert '+D.byId.get(state.region).parent.name:'Weitere Schutzgebiete',['Gebietstyp','Stand','Gesamtfläche %','Landwirtschaft %','Ackerland %','Ackerland ha'],values);
 };
 function profile(){
  const county=D.counties.find(c=>c.id===state.region);
  const picks=[...new Set([...RegionSearch.chosen(),T.selectedMetric()].filter(k=>k!=='none'))];
  const button=$('profileCSV');
  $('metricsCSV').disabled=!currentProtection();
  const panel=$('transferSummary');
  if(!button)return;
  const list=county?(picks.length?picks:[...new Set(['arableShare',...(window.NocsPanel?.profileKeys()||['wsgShare','wheatArable']),'yield5','disposable','nitrate','overlapShare','grainMaize','density','income','farmSize'])]):[];
  const items=list.map(k=>[T.specs[k].title,T.metricYear(k),T.value(county,k),T.specs[k].unit]);
  const cards=panel.querySelector('.transfer-kpis');
  panel.hidden=!county;
  $('metricNote').textContent=currentProtection()?titles[currentProtection()]:'';
  if(cards)cards.innerHTML=items.map(([t,y,v,u])=>'<div><span>'+esc(t)+(y&&!t.includes(String(y))?' · '+esc(y):'')+'</span><strong>'+(v==null?'–':format(v,2)+' '+esc(u.startsWith('%')?'%':u))+'</strong></div>').join('');
  button.hidden=!county;
  button.onclick=()=>serialize('Regionsprofil',['Kriterium','Stand','Wert','Einheit','Quellen'],items.map(v=>[...v,Regional.credits(list).join(' · ')]));
  const lead=$('tableContext');
  lead.textContent=D.municipal&&!county?ATLAS_DE.definitions[state.definition].title:definition().title;
 }
 window.RegionTables={profile};
})();
