'use strict';
(()=>{
 const land=$('landChoice'),special=$('specialBasis'),scope=$('scope');
 let filter='all',available='';
 function counties(){if(D.municipal)return Municipal.list();return filter==='all'||D.root==='BW'?D.counties:D.counties.filter(c=>'state:'+c.state_id===filter)}
 function name(){if(D.municipal)return Municipal.name();return filter==='all'||D.root==='BW'?D.rootName:D.states.find(x=>x.id===filter)?.name||D.rootName}
 function align(id){
  if(D.municipal){available='';Municipal.align(id);return}
  const next=D.root==='BW'?'state:08':id===D.root?'all':id.startsWith('state:')?id:
   filter!=='all'&&id.startsWith('county:')?'state:'+id.slice(7,9):'all';
  const list=window.ATLAS_DE?.states||[];
  if(list.length&&!land.options.namedItem('land-08')){
   land.innerHTML='<option value="DE">Deutschland</option>'+list.map(s=>'<option id="land-'+s.id.slice(-2)+'" value="'+s.id+'">'+esc(s.name)+'</option>').join('');
  }
  land.disabled=!list.length;filter=next;
  land.value=next==='all'?'DE':next;
  if(available!==D.root+next||!Array.from($('region').options).some(o=>o.value===id)){
   fillRegions(D.root==='BW'?'all':filter);available=D.root+next;
  }
  $('region').value=id;
  special.hidden=next!=='state:08'&&!id.startsWith('county:08');
  const def=definition();
  $('basisShort').textContent=def.custom?'Eigene Daten':state.definition==='fiona'?'FIONA 2022':state.definition==='lbm_intensive'?'LBM · intensiv':'LBM 2021';
 }
 function clickTarget(id){if(D.municipal)return id;return D.root==='DE'&&state.region==='DE'?'state:'+id.slice(7,9):id}
 land.onchange=async()=>{
  const id=land.value;
  if(D.municipal){chooseRegion(id,true,false);return}
  if(D.root==='BW'){
   scope.value='DE';await switchScope('DE');
   if(D.root!=='DE'){align(state.region);return}
  }
  chooseRegion(id,true,false);
 };
 scope.onchange=async()=>{
  const prev=state.region;
  const to=scope.value;
  await switchScope(to);
  if(D.root!==to){align(state.region);return}
  const code=prev.slice(-5),found=D.counties.find(c=>c.id.slice(-5)===code);
  chooseRegion(found?.id||(D.root==='DE'?'state:08':'BW'),true,false);
 };
 window.GeoScope={name,counties,align,clickTarget};
 window.addEventListener('atlascontext',()=>{align(state.region);window.RegionSearch?.update()});
 $('definition').addEventListener('change',()=>align(state.region));
 if(!document.body.classList.contains('initial-loading'))align(state.region);
})();
