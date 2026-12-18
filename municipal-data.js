'use strict';
// A separate atlas keeps the original county geometry, lookups and definitions intact.
window.MunicipalData=(()=>{
 const inherited=new Set(['overallRank','organicShare','speltHa','yield5','yield2021','yield2022','yield2023','yield2024','yield2025','disposable','perHead','popAvg','farmSize','farms','grain','maize','grainMaize','middle','upper']);
 function countyValue(key){return inherited.has(key)||key.startsWith('extra_')}
 function geometry(rings){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,largest=0,anchor;
  const path=rings.map(ring=>{
   let x=0,y=0,left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,d='';
   for(let j=0;j<ring.length;j+=2){
    x+=ring[j];y+=ring[j+1];
    left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
    d+=(j?'L':'M')+x/100+','+y/100;
   }
   x0=Math.min(x0,left);y0=Math.min(y0,top);x1=Math.max(x1,right);y1=Math.max(y1,bottom);
   const area=(right-left)*(bottom-top);
   if(area>largest){
    largest=area;
    // The widest interval on a horizontal cross-section usually fits the name best.
    const mid=(top+bottom)/2,ix=[];
    let px=x,py=y;x=0;y=0;
    for(let i=0;i<ring.length;i+=2){
     x+=ring[i];y+=ring[i+1];
     if((y>mid)!==(py>mid))ix.push(px+(mid-py)*(x-px)/(y-py));
     px=x;py=y;
    }
    ix.sort((a,b)=>a-b);
    anchor=[(left+right)/200,mid/100];
    let span=0;
    for(let i=0;i+1<ix.length;i+=2)if(ix[i+1]-ix[i]>span){span=ix[i+1]-ix[i];anchor[0]=(ix[i+1]+ix[i])/200}
   }
   return d+'Z';
  }).join('');
  return {path,anchor:anchor||[x0/100,y0/100],bounds:[x0/100,y0/100,(x1-x0)/100,(y1-y0)/100]};
 }
 const sum=(v,i,j)=>{let n=0;for(;i<=j;i++)n+=v[i];return n};
 function stats(v){
  return [sum(v,5,9),v[6],sum(v,7,9),sum(v,13,18),sum(v,16,18),
   v[11]+v[12]+v[14]+v[15]+v[17]+v[18],v[12]+v[15]+v[18],
   v[14]+v[15]+v[17]+v[18],v[15]+v[17]+v[18],v[20]+v[21],v[21]];
 }
 const ha=10.002558818256349**2/10000;
 function records(c,intensive){
  const result=[];
  for(const [category,i] of [['TOTAL',0],['AGRICULTURE',1],['ARABLE',2]]){
   const parts=c.cells.map(v=>i===0?v[0]:i===1?sum(v,intensive?3:1,4):v[4]+(intensive?0:v[2]));
   const total=parts.reduce((a,b)=>a+b,0),[,w,n,b]=parts;
   for(const [protection,num] of Object.entries({WSG:w+b,NSG:n+b,BOTH:b,EITHER:w+n+b,WSG_ONLY:w,NSG_ONLY:n})){
    result.push({land_category:category,protection,denominator_ha:total*ha,protected_ha:num*ha,percent:total?100*num/total:null});
   }
  }
  return result;
 }
 function build(base,places,counts){
  if(places.length!==10751||counts.length!==places.length)throw Error('Unvollständige Gemeindedaten.');
  const districts=new Map(base.counties.map(c=>[c.id,c]));
  const byId=new Map(),counties=[];
  const definitions={};
  for(const key of ['lbm','lbm_intensive']){
   const source=base.definitions[key];
   definitions[key]={...source,records:Object.create(source.records),title:source.title+' · Gemeinden (10-m-Raster)'};
  }
  for(let i=0;i<places.length;i++){
   const [ags,name,city,pop,km2,env,farm,rings]=places[i];
   // VG250-EW still lists Hanau under its 2025 municipal code.
   const parent=districts.get('county:'+(ags==='06435014'?'06415':ags.slice(0,5)));
   if(!parent)throw Error('Kreiszuordnung fehlt für '+name);
   const cells=counts[i],id='gemeinde:'+ags;
   const aggregate=indices=>cells[0].map((_,j)=>indices.reduce((v,k)=>v+cells[k][j],0));
   const w=aggregate([1,3]),a=stats(w);
   const areas=[a,stats(aggregate([2,3])),stats(aggregate([1,2,3])),stats(aggregate([0,1,2,3]))];
   const c={id,ags,name,kind:city?'Stadt':'Gemeinde',parent,state_id:ags.slice(0,2),pop,km2,env,farm,cells,areas,
    zone:[w[0],a[0],w[6],w[7],w[8],w[9],...a.slice(3,9)],wheat:[w[21],w[20]+w[21],w[24],w[23]+w[24]],...geometry(rings)};
   counties.push(c);byId.set(id,c);
   for(const def of Object.values(definitions)){
    Object.defineProperty(def.records,id,{enumerable:true,configurable:true,get(){
     const value=records(c,def.id==='lbm_intensive');
     Object.defineProperty(def.records,id,{value,enumerable:true});return value;
    }});
   }
  }
  if(byId.size!==10751)throw Error('Gemeindeschlüssel nicht eindeutig.');
  return {...base,municipal:true,counties,definitions,byId,districts};
 }
 return {build,countyValue};
})();
