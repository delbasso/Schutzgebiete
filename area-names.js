'use strict';
(()=>{
 const pending=new Map(),layers=new Map(),errors=new Set(),label=$('hoverLabel');
 let last=null,frame=0;
 const cell=(x,y)=>Math.floor(x/4000)*1024+Math.floor(y/4000);
 function decode(bytes){
  const cut=bytes.indexOf(10),names=JSON.parse(new TextDecoder().decode(bytes.subarray(0,cut)));
  let pos=cut+1;
  function num(){
   let n=0,s=0;
   while(pos<bytes.length){
    const c=bytes[pos++];n|=(c&127)<<s;if(c<128)return n;s+=7;
   }
   throw Error('Ungültiger Namensindex.');
  }
  function delta(){const n=num();return (n>>>1)^-(n&1)}
  const grid=new Map();
  while(pos<bytes.length){
   const name=names[num()],rings=[];
   let x=0,y=0,left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
   for(let j=num();j>0;j--){
    const ring=new Int32Array(2*num());
    for(let i=0;i<ring.length;i+=2){
     ring[i]=x+=delta();ring[i+1]=y+=delta();
     left=Math.min(x,left);right=Math.max(x,right);bottom=Math.min(y,bottom);top=Math.max(y,top);
    }
    rings.push(ring);
   }
   const pol={name,rings,left,right,bottom,top};
   for(let i=Math.floor(left/4000);i<=Math.floor(right/4000);i++)for(let j=Math.floor(bottom/4000);j<=Math.floor(top/4000);j++){
    const c=i*1024+j;if(!grid.has(c))grid.set(c,[]);grid.get(c).push(pol);
   }
  }
  return grid;
 }
 function matches(k,x,y){
  const names=new Set();
  for(const p of layers.get(k)?.get(cell(x,y))||[]){
   if(x<p.left||x>p.right||y<p.bottom||y>p.top)continue;
   let inside=false;
   for(const a of p.rings){
    for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
     if((a[i+1]>y)!==(a[j+1]>y)&&x<(a[j]-a[i])*(y-a[i+1])/(a[j+1]-a[i+1])+a[i])inside=!inside;
    }
   }
   if(inside)names.add(p.name);
  }
  return [...names];
 }
 async function accept(k,b64){
  try{
   const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
   layers.set(k,decode(new Uint8Array(await new Response(stream).arrayBuffer())));
   show();
  }catch{errors.add(k);show()}
 }
 const key=k=>D.root==='BW'&&['nsg','wsg'].includes(k)?'bw_'+k:k;
 function active(){
  const keys=['nsg','wsg'].filter(k=>$(k).checked||$('overlap').checked);
  return keys.concat(window.ExtraProtection?.selected()||[]);
 }
 function prepare(){
  for(const k of active().map(key)){
   if(pending.has(k))continue;
   pending.set(k,loadDataScript('names-'+k+'.js?v=20261214-areas1').catch(()=>{errors.add(k);show()}));
  }
 }
 function show(){
  frame=0;if(!last||state.drag||$('mapView').hidden)return;
  const {p,c}=last,base=D.root==='DE'?[4031.3,3551.5]:[4134.15,2964.4];
  const x=(base[0]+p.x)*200,y=(base[1]-p.y)*200;
  const list=[],names={};
  const ink=id=>$('map').querySelector('[data-layer="'+id+'"]')?.isPointInFill(p);
  const both=$('overlap').checked&&ink('overlap');
  for(const k of active()){
   const main=k==='nsg'||k==='wsg';
   if(main&&!both&&!($(k).checked&&ink(k)))continue;
   const title=main?(k==='nsg'?'Naturschutzgebiet':'Wasserschutzgebiet'):PROTECTION_DATA[k].title;
   const n=matches(key(k),x,y);
   if(n.length)list.push(title+' · '+n.join(' / '));
   else if(main)list.push(title+(errors.has(key(k))?' · Namen nicht geladen':layers.has(key(k))?'':' · Namen laden …'));
  }
  if(RegionSearch.chosen().includes('overallRank')){
   const item=KreisRang.lookup((c.parent||c).id.slice(-5));
   list.unshift(item?.place?'Platz '+item.place+' · Ø Rang '+item.mean.toLocaleString('de-DE',{maximumFractionDigits:2})+(item.values[2]==null&&KreisRang.indices.includes(2)?' · PSM fehlt, mit 0 gewertet':''):'Ohne Gesamtplatz');
  }
  label.textContent=[c.name+' · '+c.kind,...list].join('\n');
  label.hidden=false;
 }
 function move(c,p){
  if(!c){hide();return}
  last={c,p};prepare();
  if(!frame)frame=requestAnimationFrame(show);
 }
 function hide(){last=null;label.hidden=true}
 window.AreaNames={accept,move,hide,prepare};
 $('map').addEventListener('pointerleave',hide);
 $('map').addEventListener('pointerdown',hide);
 $('map').addEventListener('wheel',hide,{passive:true});
 document.querySelector('.controls').addEventListener('change',()=>{hide();prepare()});
 window.addEventListener('atlascontext',()=>{hide();prepare()});
 if(!document.body.classList.contains('initial-loading'))prepare();
})();
