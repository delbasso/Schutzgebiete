'use strict';
(()=>{
 const T=window.Transfer,menu=$('transferMetric'),scope=document.querySelector('.controls');
 const nav=document.createElement('section');
 nav.id='topicMenu';
 nav.innerHTML=`<div class="topic-head"><label for="topicQuery">Kreisindikatoren</label><button type="button" class="text-btn" id="browseTopics" aria-expanded="false" aria-controls="topicList">Alle Themen ▾</button></div>
 <input id="topicQuery" type="search" placeholder="Themen durchsuchen …" autocomplete="off" aria-controls="topicList">
 <div id="topicList" hidden><div class="topic-tabs"><button id="allTopics" aria-pressed="true">Alle</button><button id="myTopics" aria-pressed="false">Auswahl</button></div><p>Name färbt die Kreise. „+ Filter“ setzt Grenzen.</p><div id="topicGroups"></div></div>`;
 $('regionSearch').before(nav);
 const query=$('topicQuery'),list=$('topicList'),groups=$('topicGroups'),browse=$('browseTopics');
 const fold=s=>s.toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u');
 const chosen=()=>[...document.querySelectorAll('select[data-rule-key]')].filter(s=>s.value);
 let activeOnly=false;
 function draw(){
  const selected=new Set(chosen().map(s=>s.value)),used=new Set(selected);
  if(menu.value!=='none')used.add(menu.value);
  const layer=$('standortTheme').value;if(Fusarium.layers[layer]||Farm.layers[layer])used.add(layer+'Map');
  $('myTopics').textContent='Auswahl ('+used.size+')';
  $('myTopics').setAttribute('aria-pressed',String(activeOnly));
  $('allTopics').setAttribute('aria-pressed',String(!activeOnly));
  if(list.hidden)return;
  const terms=fold(query.value).split(/\s+/).filter(Boolean);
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
    items.push(`<div class="topic-row"><button data-paint="${k}" aria-pressed="${on}" title="${esc(s.hint||name)}">${esc(name)}<small>${esc(s.unit)} · ${esc(T.metricYear(k))}</small></button><button data-limit="${k}" aria-label="Filter für ${esc(name)}" title="Grenzwerte bearbeiten">${selected.has(k)?'✓ Filter':'+ Filter'}</button></div>`);
   }
   if(items.length)result.push(`<details data-topic="${esc(group)}" ${terms.length||activeOnly||open.has(group)?'open':''}><summary>${esc(group)} <small>${items.length}</small></summary>${items.join('')}</details>`);
  }
  groups.innerHTML=result.join('')||'<p>'+(activeOnly?'Keine passenden Indikatoren ausgewählt.':'Kein Treffer. Kürzeren Suchbegriff versuchen.')+'</p>';
 }
 function show(on){
  list.hidden=!on;browse.setAttribute('aria-expanded',String(on));browse.textContent=on?'Schließen ×':'Alle Themen ▾';
  if(!on){query.value='';activeOnly=false;groups.replaceChildren()}
  draw();
 }
 browse.onclick=()=>show(list.hidden);
 query.oninput=()=>{activeOnly=false;show(true)};
 query.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();show(false)}};
 $('allTopics').onclick=()=>{activeOnly=false;draw()};
 $('myTopics').onclick=()=>{activeOnly=true;query.value='';draw()};
 function change(el,key){el.value=key;el.dispatchEvent(new Event('change',{bubbles:true}))}
 groups.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const {paint,limit}=b.dataset;
  show(false);
  if(b.dataset.fusMap){
   const el=$('standortTheme');
   site.open=true;
   change(el,el.value===b.dataset.fusMap?'none':b.dataset.fusMap);
   el.focus();return;
  }
  if(paint){
   change(menu,menu.value===paint?'none':paint);
   menu.focus();return;
  }
  $('searchEditor').open=true;
  const selectors=()=>[...document.querySelectorAll('select[data-rule-key]')];
  let field=selectors().find(s=>s.value===limit)||selectors().find(s=>!s.value);
  if(!field){$('addRule').click();field=selectors().at(-1)}
  const i=field.dataset.ruleKey;
  if(field.value!==limit)change(field,limit);
  $('ruleMin'+i).focus();
 };
 const sections=[];
 function wrap(label,elements,expanded=false){
  const block=document.createElement('details');
  block.className='map-topic';block.open=expanded;
  block.innerHTML='<summary>'+label+' <small></small></summary>';
  elements[0].before(block);block.append(...elements);
  sections.push(block);return block;
 }
 const site=wrap('Standort, Wasser, PSM & Fusarien',[$('standortControls')]);
 wrap('Schutzgebiete',[$('nsg').closest('fieldset'),$('extraProtectionControls'),scope.querySelector('label[for="opacity"]'),$('opacity')],true);
 wrap('Flächennutzung',[$('arable').closest('fieldset')]);
 wrap('Partner & Nachhaltigkeit',[$('partnerControls')]);
 wrap('Orientierung',[$('county').closest('fieldset')]);
 function sync(){
  for(const block of sections){
   const count=block.querySelectorAll('input[type=checkbox]:checked:not(:disabled)').length+(block===site&&$('standortTheme').value!=='none'?1:0);
   block.querySelector('summary small').textContent=count?count+' aktiv':'';
  }
  $('transferMetricNote').hidden=!T.specs[menu.value]?.hint;
  if(!list.hidden)draw();
 }
 scope.addEventListener('change',e=>{if(e.target!==query)sync()});
 menu.addEventListener('change',sync);
 $('defaults').addEventListener('click',sync);
 window.addEventListener('atlascontext',sync);
 new MutationObserver(sync).observe($('searchRows'),{childList:true});
 sync();
})();
