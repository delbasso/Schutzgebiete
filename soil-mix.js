'use strict';
window.SoilMix=(()=>{
 const sources=window.STANDORT_DATA,keys=['soil','humus','erosion'];
 const color='#71449c',names=['Bodenart','Humus','Erosion'];
 const info={title:'Bodenmerkmale kombiniert',unit:'Schnittmenge',stamp:'BGR · 500-m-Kartenbild',bbox:sources.soil.bbox,source:sources.soil.source,credit:keys.map(k=>sources[k].credit).join(' · '),legend:[],note:'Nur Rasterzellen mit allen gewählten Merkmalen. Keine Kreisstatistik.'};
 const fields=document.createElement('div');fields.className='soil-fields';
 const options=[[],[['ab 2 %',1,8],['ab 3 %',2,8],['ab 4 %',3,8],['unter 3 %',0,1]],[['unter 5 t/ha/Jahr',0,1],['unter 10 t/ha/Jahr',0,2],['unter 15 t/ha/Jahr',0,3],['ab 15 t/ha/Jahr',4,6]]];
 const selects=keys.map((key,i)=>{
  const label=document.createElement('label'),select=document.createElement('select');
  label.textContent=names[i];select.id='mix-'+key;select.add(new Option('Keine Einschränkung',''));
  for(const [text,lo,hi] of options[i])select.add(new Option(text,lo+'-'+hi));
  sources[key].legend.slice(0,[9,9,7][i]).forEach(({label},j)=>select.add(new Option(label,String(j))));
  label.append(select);fields.append(label);return select;
 });
 const status=document.createElement('small');status.setAttribute('role','status');fields.append(status);
 const cache=new Map();
 let signature='',pending;
 function update(){
  const selected=selects.filter(s=>s.value);
  const el=$('standortTheme'),button=fields.nextElementSibling;
  button.disabled=!selected.length;
  const labels=selects.map((s,i)=>s.value?names[i]+' '+s.selectedOptions[0].textContent:'').filter(Boolean);
  info.legend=[{label:labels.join(' + '),color}];
  info.title='Bodenmerkmale · '+(labels.length?labels.join(' + '):'kombiniert');
  status.textContent=labels.length?'Violett zeigt gemeinsame Rasterzellen. Die Kreisfilter bleiben unverändert.':'Eine oder mehrere Klassen wählen. Nur gemeinsame Rasterzellen werden angezeigt.';
  if(el.value==='soilMix'){
   if(!labels.length)el.value='none';
   el.dispatchEvent(new Event('change',{bubbles:true}));
  }
 }
 function mount(body){
  body.prepend(fields);selects.forEach(s=>s.onchange=update);update();
 }
 function reset(){selects.forEach(s=>s.value='');update()}
 // These three 500 m display rasters share origin, grid and projection.
 // Decode exact opaque palette colours only. Skip missing cells and non-soil classes.
 async function classes(k,load){
  if(cache.has(k))return cache.get(k);
  await load(k);
  const image=new Image();image.src=STANDORT_IMAGES[k];await image.decode();
  if(image.naturalWidth!==1400||image.naturalHeight!==2000||sources[k].bbox.join()!==info.bbox.join())throw Error('Standortraster sind nicht deckungsgleich.');
  const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=2000;
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,1400,2000).data,values=new Uint8Array(2800000).fill(255);
  const palette=new Map(sources[k].legend.map((b,i)=>[parseInt(b.color.slice(1),16),i]));
  for(let i=0,p=0;i<values.length;i++,p+=4){
   if(pixels[p+3]!==255)continue;
   const code=palette.get(pixels[p]*65536+pixels[p+1]*256+pixels[p+2]);
   if(code!==undefined)values[i]=code;
  }
  cache.set(k,values);return values;
 }
 function render(load){
  const values=selects.map(s=>s.value),id=values.join('|');
  if(id===signature&&pending)return pending;
  signature=id;
  if(window.STANDORT_IMAGES)delete STANDORT_IMAGES.soilMix;
  pending=(async()=>{
   const inputs=await Promise.all(values.map(async(v,i)=>{
    if(!v)return null;
    const [lo,hi=lo]=v.split('-').map(Number);
    return {lo,hi,values:await classes(keys[i],load)};
   }));
   if(id!==signature)return;
   const active=inputs.filter(Boolean);
   if(!active.length)throw Error('Zuerst Bodenmerkmale wählen.');
   const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=2000;
   const ctx=canvas.getContext('2d'),image=ctx.createImageData(1400,2000),data=image.data;
   let count=0;
   outer:for(let i=0,p=0;i<2800000;i++,p+=4){
    for(const a of active)if(a.values[i]<a.lo||a.values[i]>a.hi)continue outer;
    data[p]=113;data[p+1]=68;data[p+2]=156;data[p+3]=255;count++;
   }
   ctx.putImageData(image,0,0);
   STANDORT_IMAGES.soilMix=canvas.toDataURL('image/png');
   status.textContent=count?'Violett zeigt gemeinsame Rasterzellen. Die Kreisfilter bleiben unverändert.':'Keine gemeinsame Rasterzelle. Andere Klassen wählen.';
  })().catch(e=>{if(signature===id)pending=null;throw e});
  return pending;
 }
 return {info,mount,render,reset};
})();
