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
   let error='';
   if(!s||r.key==='none')error='Kriterium wählen.';
   else if(seen.has(r.key))error='Kriterium ist bereits enthalten.';
   else if(Number.isNaN(min)||Number.isNaN(max))error='Zahl ab 0 eingeben, z. B. 12,5.';
   else if(min===null&&max===null)error='Mindestens eine Grenze eingeben.';
   else if(min!==null&&max!==null&&min>max)error='Minimum darf nicht größer als Maximum sein.';
   else if(s.unit?.startsWith('%')&&((min??0)>100||(max??0)>100))error='Prozentgrenzen müssen zwischen 0 und 100 liegen.';
   if(error)errors[i]=error;else rules.push({key:r.key,min,max});
   seen.add(r.key);
  });
  return {rules,errors,valid:Object.keys(errors).length===0};
 }
 function status(rules,get){
  let unknown=false;
  for(const r of rules){const v=get(r.key);
   if(v==null||!Number.isFinite(v)){unknown=true;continue}
   if((r.min!==null&&v<r.min)||(r.max!==null&&v>r.max))return 'outside';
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
 const api={quartiles,number,validate,status};root.RegionSearchCore=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
