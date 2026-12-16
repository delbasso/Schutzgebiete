'use strict';
// Shared by the map and its validation tests. No geographic assumptions here.
((root)=>{
 function number(text){
  const s=String(text??'').trim();if(!s)return null;
  if(!/^\d+(?:[.,]\d+)?$/.test(s))return NaN;
  const n=Number(s.replace(',','.'));return Number.isFinite(n)?n:NaN;
 }
 function validate(rows,specs){
  const seen=new Set(),rules=[],errors={};
  rows.forEach((r,i)=>{
   const s=specs[r.key],min=number(r.min),max=number(r.max);
   const strictMin=r.strictMin===true&&min!==null;
   let error='';
   if(!s||r.key==='none')error='Kriterium wählen.';
   else if(seen.has(r.key))error='Kriterium ist bereits enthalten.';
   else if(Number.isNaN(min)||Number.isNaN(max))error='Zahl ab 0 eingeben, z. B. 12,5.';
   else if(min===null&&max===null)error='Mindestens eine Grenze eingeben.';
   else if(strictMin&&min===max)error='Die Untergrenze ist ausgeschlossen.';
   else if(strictMin&&min===100&&s.unit?.startsWith('%'))error='Über 100 % ist nicht möglich.';
   else if(min!==null&&max!==null&&min>max)error='Minimum darf nicht größer als Maximum sein.';
   else if(s.unit?.startsWith('%')&&((min??0)>100||(max??0)>100))error='Prozentgrenzen müssen zwischen 0 und 100 liegen.';
   // Only the NOcsPS class selector requires full coverage for the low-risk group.
   const classFilter=r.key==='fusDensityWheat'&&r.classFilter===true&&
    ((max===0&&min===null)||(strictMin&&min===0&&max===null));
   if(error)errors[i]=error;else rules.push({key:r.key,min,max,...(classFilter?{classFilter:true}:{}),...(strictMin?{strictMin:true}:{})});
   seen.add(r.key);
  });
  return {rules,errors,valid:Object.keys(errors).length===0};
 }
 function status(rules,get){
  let unknown=false;
  for(const r of rules){const v=get(r.key);
   if(v==null||!Number.isFinite(v)){if(r.key==='overallRank')return 'outside';unknown=true;continue}
   if((r.min!==null&&(r.strictMin?v<=r.min:v<r.min))||(r.max!==null&&v>r.max))return 'outside';
   if(r.classFilter&&r.max===0&&get('fusDensityWheatCover')!==100)unknown=true;
  }
  return unknown?'unknown':'match';
 }
 function quartiles(values){
  const v=values.filter(Number.isFinite).sort((a,b)=>a-b),n=v.length;
  if(!n)return null;
  if(n<4)return null;
  const a=Math.round(n/4),b=Math.round(n/2),c=Math.round(n*3/4);
  return {n,ranges:[['',v[a-1]],[v[a],v[b-1]],[v[b],v[c-1]],[v[c],'']]};
 }
 // National NOcsPS reference, inclusive linear interpolation (QUANTILE.INKL).
 function quartilePair(values,digits=1){
  const v=values.filter(Number.isFinite).sort((a,b)=>a-b),n=v.length;
  if(n<4)return null;
  function q(p){
   const x=(n-1)*p,i=Math.floor(x);
   return Number((v[i]+(x-i)*(v[i+1]-v[i])).toFixed(digits));
  }
  return {n,q25:q(.25),median:q(.5),q75:q(.75)};
 }
 const api={quartilePair,quartiles,number,validate,status};root.RegionSearchCore=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
