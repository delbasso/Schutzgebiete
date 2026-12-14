'use strict';
// One control per rendered surface. Search rules share a single intersection.
window.LayerOpacity=(()=>{
 const map=$('map'),master=$('opacity'),custom=new Map(),rows=new Map();
 const panel=document.createElement('details');
 panel.id='layerOpacity';panel.hidden=true;
 panel.innerHTML='<summary>Deckkraft</summary><div class="opacity-body"><div class="opacity-rows"></div><button type="button" class="text-btn">Standardwerte</button></div>';
 map.parentElement.append(panel);
 const list=panel.querySelector('.opacity-rows');
 let entries=[],matchAlpha=matchStyle.opacity/100;
 map.parentElement.style.setProperty('--match-fill',matchStyle.fill);
 map.parentElement.style.setProperty('--match-border',matchStyle.stroke);
 function collect(){
  const layers=[];
  function add(id,title,nodes,base,protection=false){
   if(nodes.length)layers.push({id,title,nodes,base,protection});
  }
  const all=selector=>Array.from(map.querySelectorAll(selector));
  const strength=Number(master.value);
  for(const [id,title] of [['nsg','Naturschutzgebiete'],['wsg','Wasserschutzgebiete'],['overlap','Natur- ∩ Wasserschutzgebiet']])
   add(id,title,all('[data-layer="'+id+'"]'),strength,true);
  for(const k of window.ExtraProtection.selected())
   add('extra-'+k,PROTECTION_DATA[k].title,all('[data-protection-layer="'+k+'"]'),strength,true);
  add('catchment','Trinkwassereinzugsgebiete · Bayern',all('#standortCatchment'),100);
  const metric=Transfer.selectedMetric();
  if(metric!=='none')add('metric-'+metric,Transfer.specs[metric].title,all('#transferTheme'),100);
  const image=$('standortTheme');
  if(image.value!=='none')add('site-'+image.value,image.selectedOptions[0].textContent,all('#standortRaster'),100);
  const land=Transfer.activeTheme()?12:82;
  add('agriculture','Landwirtschaftsfläche',all('[data-layer="agriculture"]'),land);
  add('arable','Ackerland',all('[data-layer="arable"]'),land);
  add('neighbors','Andere Bundesländer',all('#stateShade'),26);
  const overlay=map.querySelector('#searchOutlines');
  if(overlay?.hasAttribute('data-active'))layers.unshift({id:'match',title:'Trefferfüllung',nodes:all('[data-search-match]')});
  return layers;
 }
 function makeRow(item){
  const row=document.createElement('div'),id='alpha-'+item.id;
  row.className='opacity-row';
  row.innerHTML='<label for="'+id+'">'+esc(item.title)+'</label><output for="'+id+'"></output><input type="range" min="0" max="100" step="1" id="'+id+'">';
  const slider=row.querySelector('input'),out=row.querySelector('output');
  slider.oninput=()=>{custom.set(item.id,Number(slider.value));paint()};
  list.append(row);
  return {row,slider,out};
 }
 function paint(){
  const surface=entries.some(e=>e.id!=='match'&&e.id!=='neighbors'&&(custom.get(e.id)??e.base)>0);
  const protect=new Set();
  for(const e of entries){
   const match=e.id==='match';
   const value=custom.get(e.id)??(match?matchStyle.opacity:e.base);
   const {slider,out}=rows.get(e.id);
   slider.value=String(value);
   const label=match&&!value?'Nur Umriss':value+' %';
   if(out.textContent!==label)out.textContent=label;
   slider.setAttribute('aria-valuetext',label);
   if(e.protection)protect.add(value);
   if(match){
    matchAlpha=value/100;
    const legend=document.querySelector('.no-map-key');
    legend?.style.setProperty('--match-alpha',value+'%');
    legend?.style.setProperty('--open-alpha',value*matchStyle.openRatio+'%');
    map.querySelector('#searchMissing rect')?.setAttribute('fill-opacity',String(matchAlpha*matchStyle.openRatio));
   }
   for(const node of e.nodes)node.setAttribute(match?'fill-opacity':'opacity',String((e.id==='neighbors'?100-value:value)/100));
  }
  $('opacityValue').textContent=protect.size>1||protect.size===1&&!protect.has(Number(master.value))?'einzeln eingestellt':master.value+' %';
  const selection=map.querySelector('.county-hit[data-selected]');
  if(selection)selection.setAttribute('fill',surface||entries.some(e=>e.id==='match')?'transparent':'#fff1a323');
 }
 function sync(){
  entries=collect();
  const ids=new Set(entries.map(e=>e.id));
  for(const [id,r] of rows)if(!ids.has(id)){r.row.remove();rows.delete(id)}
  entries.forEach((e,i)=>{
   if(!rows.has(e.id))rows.set(e.id,makeRow(e));
   const row=rows.get(e.id).row;
   if(list.children[i]!==row)list.insertBefore(row,list.children[i]||null);
  });
  panel.hidden=!entries.length;
  if(panel.hidden)panel.open=false;
  paint();
 }
 function reset(){
  custom.clear();master.value='80';sync();
  window.TopicCards?.sync();
 }
 panel.querySelector('button').onclick=reset;
 $('defaults').addEventListener('click',()=>{custom.clear();panel.open=false},true);
 master.addEventListener('input',()=>{
  for(const id of custom.keys())if(['nsg','wsg','overlap'].includes(id)||id.startsWith('extra-'))custom.delete(id);
 },true);
 document.addEventListener('pointerdown',e=>{if(panel.open&&!panel.contains(e.target))panel.open=false});
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){panel.open=false;panel.querySelector('summary').focus()}});
 sync();
 return {sync,matchAlpha:()=>matchAlpha};
})();
