'use strict';
(()=>{
 const T=window.Transfer,menu=$('transferMetric'),scope=document.querySelector('.controls');
 const nav=document.createElement('section');
 nav.id='topicMenu';
 nav.innerHTML=`<div class="topic-head"><label for="topicQuery">Kriterien</label><button type="button" class="text-btn" id="browseTopics" aria-expanded="true" aria-controls="topicList">Einklappen ▴</button></div>
 <input id="topicQuery" type="search" placeholder="Kriterium oder Ebene suchen …" autocomplete="off" aria-controls="topicList">
 <div id="topicList"><div class="topic-tabs"><button id="allTopics" aria-pressed="true">Alle</button><button id="myTopics" aria-pressed="false">Auswahl</button></div><p>Kreiswerte · eine Farbe, mehrere Filter möglich.</p><div id="topicGroups"></div></div>`;
 $('regionSearch').before(nav);
 const query=$('topicQuery'),list=$('topicList'),groups=$('topicGroups'),browse=$('browseTopics');
 const fold=s=>s.toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u');
 const chosen=()=>RegionSearch.chosen();
 let activeOnly=false;
 function draw(){
  const selected=new Set(chosen()),used=new Set(selected);
  if(menu.value!=='none')used.add(menu.value);
  const layer=$('standortTheme').value;if(layer!=='none')used.add(layer+'Map');
  $('myTopics').textContent='Auswahl ('+used.size+')';
  $('myTopics').setAttribute('aria-pressed',String(activeOnly));
  $('allTopics').setAttribute('aria-pressed',String(!activeOnly));
  if(list.hidden)return;
  const terms=fold(query.value).split(/\s+/).filter(Boolean);
  groups.dataset.search=terms.length||activeOnly?'yes':'';
  const open=new Set([...groups.querySelectorAll('details[open]')].map(e=>e.dataset.topic));
  const result=[];
  for(const [group,keys] of Regional.catalogue(T.specs)){
   const items=[];
   const fus=group===Fusarium.group,farm=group===Farm.group;
   const aliases=farm?'PSM Pflanzenschutzmittel Pestizide Grundwasser Messstellen FARM Wirkstoffe relevante Metaboliten rM nrM xM Belastung':'Fusarium Fusarien Fusariose Befallswahrscheinlichkeit Befall Ährenfusariose Weizen Winterweizen JKI';
   if(fus||farm)for(const [id,entry] of Object.entries(farm?Farm.layers:Fusarium.layers)){
    if(activeOnly&&layer!==id)continue;
    if(!terms.every(t=>fold(aliases+' '+entry.title+' Flächenkarte').includes(t)))continue;
    items.push(`<div class="topic-row"><button data-fus-map="${id}" aria-pressed="${layer===id}">${esc(entry.title)}<small>${farm?'Berichtskarte · ungefähre Lage 1973–2021':'Flächenkarte · JKI 1999 · vier Stufen'}</small></button></div>`);
   }
   for(const k of keys){
    if(activeOnly&&!used.has(k))continue;
    const s=T.specs[k],name=s.title;
    const tags=[fus||farm?aliases:"",group,name,s.unit,T.metricYear(k),s.type||'',({
      rootsArable:'hackfrüchte',rootsWSG:'hackfrüchte',clay:'schwere Böden',eitherRisk:'schwere Böden',disposable:'Einwohner Kaufkraft',pesticides:'Pflanzenschutzmittel Pestizide',
      nsgShare:'NSG',nsgHa:'NSG',wsgHa:'WSG',wsgShare:'WSG',wsgLand:'WSG'
    })[k]||'',/WSG|Wasserschutz/.test(name)?'WSG Wasserschutzgebiet':'',/extra_(spa|ffh)/.test(k)?'Natura 2000':''].join(' ');
    if(!terms.every(t=>fold(tags).includes(t)))continue;
    const on=menu.value===k;
    items.push(`<div class="topic-row"><button data-paint="${k}" aria-pressed="${on}" title="${esc(s.hint||name)}"><span class="paint-state">${on?'✓ Farbe':'Farbe'}</span>${esc(name)}<small>${esc(s.unit)} · ${esc(T.metricYear(k))}</small></button><button data-limit="${k}" aria-label="Filter für ${esc(name)}" title="Grenzwerte bearbeiten">${selected.has(k)?'✓ Filter':'+ Filter'}</button></div>`);
   }
   if(items.length)result.push(`<details data-topic="${esc(group)}" ${terms.length||activeOnly||open.has(group)?'open':''}><summary>${esc(group)} <small>${items.length}</small></summary>${items.join('')}</details>`);
  }
  const maps=Object.entries(window.STANDORT_DATA).filter(([id,item])=>id!=='catchment'&&(!activeOnly||id===layer)&&terms.every(t=>fold('Standortkarte '+item.title+' '+item.unit).includes(t)));
  if(maps.length)result.push(`<details data-topic="Standortkarten" ${terms.length||activeOnly||open.has('Standortkarten')?'open':''}><summary>Standortkarten <small>${maps.length}</small></summary>${maps.map(([id,item])=>`<div class="topic-row"><button data-fus-map="${id}" aria-pressed="${id===layer}">${esc(item.title)}<small>Flächenkarte · ${esc(item.stamp)}</small></button></div>`).join('')}</details>`);
  groups.innerHTML=result.join('')||'<p>'+(activeOnly?'Keine passenden Indikatoren ausgewählt.':'Kein Treffer. Kürzeren Suchbegriff versuchen.')+'</p>';
 }
 function show(on){
  list.hidden=!on;browse.setAttribute('aria-expanded',String(on));browse.textContent=on?'Einklappen ▴':'Alle Themen ▾';
  if(!on){query.value='';activeOnly=false;groups.replaceChildren()}
  draw();
 }
 browse.onclick=()=>show(list.hidden);
 query.oninput=()=>{activeOnly=false;show(true)};
 query.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();query.value='';show(true)}};
 $('allTopics').onclick=()=>{activeOnly=false;draw()};
 $('myTopics').onclick=()=>{activeOnly=true;query.value='';draw()};
 function change(el,key){el.value=key;el.dispatchEvent(new Event('change',{bubbles:true}))}
 groups.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const {paint,limit}=b.dataset;
  query.value='';activeOnly=false;groups.replaceChildren();groups.scrollTop=0;
  if(b.dataset.fusMap){
   const el=$('standortTheme');
   site.open=true;
   change(el,el.value===b.dataset.fusMap?'none':b.dataset.fusMap);
   sync();return;
  }
  if(paint){
   change(menu,menu.value===paint?'none':paint);
   sync();return;
  }
  if(limit)RegionSearch.add(limit);
  sync();






 };
 const sections=[];
 function wrap(label,elements,expanded=false){
  const block=document.createElement('details');
  block.className='map-topic';block.open=expanded;
  block.innerHTML='<summary>'+label+' <small></small></summary>';
  elements[0].before(block);block.append(...elements);
  sections.push(block);return block;
 }
 const site=wrap('Legende der Standortkarte',[$('standortControls')],true);
 $('standortTheme').hidden=true;scope.querySelector('label[for="standortTheme"]').hidden=true;
 const tone=document.createElement('button');tone.id='clearTone';tone.className='text-btn';tone.onclick=()=>change(menu,'none');$('transferLegend').before(tone);
 const catchment=$('catchmentLayer').closest('label');
 $('extraProtectionControls').after(catchment,$('catchmentCoverage'));
 const clearSite=document.createElement('button');clearSite.className='text-btn';clearSite.textContent='Standortkarte entfernen ×';clearSite.onclick=()=>change($('standortTheme'),'none');$('standortControls').prepend(clearSite);
 wrap('Schutzgebiete',[$('nsg').closest('fieldset'),$('extraProtectionControls'),catchment,$('catchmentCoverage'),scope.querySelector('label[for="opacity"]'),$('opacity')],false);
 wrap('Flächennutzung',[$('arable').closest('fieldset')]);
  $('arable').closest('details').append($('landBasis'));
 wrap('Partner & Nachhaltigkeit',[$('partnerControls')]);
 wrap('Orientierung',[$('county').closest('fieldset')]);
 $('transferControls').after($('regionSearch'));
 let restored=null;
 function isolate(){
  const nodes=[...scope.querySelectorAll('#nsg,#wsg,#overlap,#agriculture,#arable,[data-partner-group],[data-protection],#transferCentres,#catchmentLayer')];
  const reset=!!restored;
  const before=restored||{checks:nodes.map(n=>n.checked),tone:menu.value,layer:$('standortTheme').value};
  const picks=reset?before.checks:nodes.map(n=>n.id==='overlap');
  restored=reset?null:before;
  for(const [i,n] of nodes.entries()){
   if(n.checked===picks[i])continue;
   if(layerIds.includes(n.id))n.checked=picks[i];else n.click();
  }
  if(menu.value!==(reset?before.tone:'none'))change(menu,reset?before.tone:'none');
  if($('standortTheme').value!==(reset?before.layer:'none'))change($('standortTheme'),reset?before.layer:'none');
  $('onlyBoth').textContent=reset?'Nur Schnittmenge anzeigen':'Vorherige Ebenen wiederherstellen';
  $('overlap').dispatchEvent(new Event('change',{bubbles:true}));
 }
 $('onlyBoth').onclick=isolate;
 $('defaults').addEventListener('click',()=>{if(restored){
  const keep=restored;restored=null;$('onlyBoth').textContent='Nur Schnittmenge anzeigen';
  const nodes=[...scope.querySelectorAll('#nsg,#wsg,#overlap,#agriculture,#arable,[data-partner-group],[data-protection],#transferCentres,#catchmentLayer')];
  nodes.forEach((n,i)=>{if(n.matches('[data-partner-group],#transferCentres')&&n.checked!==keep.checks[i])n.click()});
 }});

 function sync(){
  const cur=T.selectedMetric();tone.hidden=cur==='none';
  tone.textContent=cur==='none'?'':'Farbe · '+T.specs[cur].title+' ×';
  site.hidden=$('standortTheme').value==='none';
  if(!site.hidden)site.querySelector('summary').firstChild.textContent=$('standortTheme').selectedOptions[0].textContent+' ';
  for(const block of sections){
   const count=block.querySelectorAll('input[type=checkbox]:checked:not(:disabled)').length+(block===site&&$('standortTheme').value!=='none'?1:0);
   block.querySelector('summary small').textContent=count?count+' aktiv':'';
  }
  $('transferMetricNote').hidden=!T.specs[menu.value]?.hint;
  $('transferControls').hidden=T.selectedMetric()==='none'&&site.hidden;
  if(!list.hidden)draw();
 }
 scope.addEventListener('change',e=>{if(e.target!==query)sync()});
 menu.addEventListener('change',sync);
 $('defaults').addEventListener('click',sync);
 window.addEventListener('atlascontext',sync);
 new MutationObserver(sync).observe($('searchRows'),{childList:true});
 sync();show(true);
})();
