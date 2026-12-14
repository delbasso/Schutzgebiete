'use strict';
(()=>{
 const tabs=[...document.querySelectorAll('.page-tabs button')];
 const tables=[...document.querySelectorAll('.table-nav button')];
 const target=b=>$(b.getAttribute('aria-controls'));
 const layout=$('atlasLayout'),controls=layout.querySelector('.controls');
 const land=$('landChoice'),picker=land.parentElement;
 function layoutFor(tab,panel){
  const isTable=tab===tabs[1];
  const linked=panel.id==='areaTables'||panel.id==='comparisonTable';
  const standalone=isTable&&!linked;
  layout.hidden=tab===tabs[2];
  controls.hidden=standalone;
  layout.classList.toggle('table-only',standalone);
  document.body.classList.toggle('table-mode',isTable);
  // Only the state selector affects the PSM list. Reuse it to preserve the map scope.
  const owner=isTable&&panel.id==='farmTable'?$('farmScope'):picker;
  if(land.parentElement!==owner)owner.append(land);
 }
 let active=tabs[0],table=tables[1];
 function refresh(){
  const save=$('regionSave');
  $('mapActions').hidden=state.region===D.root;
  $('mapSave').hidden=!save;
  if(save){
   $('mapSave').textContent=save.textContent;
   $('mapSave').setAttribute('aria-pressed',save.getAttribute('aria-pressed'));
  }
  $('tableContext').textContent=definition().title+' · Flächen für das gewählte Gebiet, unabhängig von Suchgrenzen';
  if(active===tabs[1]&&table===tables[0])window.RegionTables?.profile();
  if(active===tabs[1]&&table===tables[1])RegionSearch.renderTable();
  if(active===tabs[1]&&target(table).id==='farmTable')Farm.refresh();
  if(active===tabs[2])openSources();
 }
 function currentLabel(){
  const field=$('transferMetric');
  return field.value==='none'?'Ohne Kreisfarbe':field.selectedOptions[0].textContent;
 }
 function select(tab,next=table,focus=false){
  active=tab;table=next;
  for(const button of tabs){
   const on=tab===button;
   target(button).hidden=!on;
   button.tabIndex=on?0:-1;
   button.setAttribute('aria-selected',String(on));
  }
  for(const button of tables){
   const on=button===next;
   // Remember the chosen table, but expose its content only in the Tables tab.
   target(button).hidden=tab!==tabs[1]||!on;
   button.setAttribute('aria-pressed',String(on));
  }
  document.body.classList.toggle('reading',tab!==tabs[0]);
  layoutFor(tab,target(next));
  window.AreaNames?.hide();
  refresh();
  if(focus)tab.focus({preventScroll:true});
  window.scrollTo(0,0);
  if(tab===tabs[0]){
   fitMapToViewport();
   drawCities();Transfer.drawPoints();updateOrientation();
  }
 }
 const map=()=>select(tabs[0],table,true);
 window.AtlasViews={refresh,map,compare:()=>select(tabs[1],tables[1],true)};
 tabs.forEach((b,i)=>{
  b.onclick=()=>select(b);
  b.onkeydown=e=>{
   const j={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
   if(j===undefined)return;
   e.preventDefault();select(tabs[j],table,true);
  };
 });
 tables.forEach(b=>b.onclick=()=>select(tabs[1],b));
 document.querySelectorAll('[data-home]').forEach(b=>b.onclick=map);
 document.querySelector('.brand').onclick=e=>{e.preventDefault();map()};
 $('mapSave').onclick=()=>$('regionSave')?.click();
 $('showProfile').onclick=()=>select(tabs[1],tables[0],true);
 window.addEventListener('atlascontext',refresh);
 refresh();
})();
