'use strict';
((root)=>{
 const P=root.PROTECTION_DATA,S=root.PROTECTION_STATS;
 const names={ffh:'FFH-Gebieten',spa:'Vogelschutzgebieten',lsg:'Landschaftsschutzgebieten',nlp:'Nationalparks',nup:'Naturparken',bio:'Biosphärenreservaten',nnm:'Nationalen Naturmonumenten'};
 const specs={};
 for(const [type,name] of Object.entries(names)){
  for(const [suffix,land,unit,bins] of [['agShare','Landwirtschaft','% der Landwirtschaftsfläche',[1,5,15,30]],['arableShare','Ackerland','% des Ackerlands',[1,5,15,30]],['arableHa','Ackerland','ha',[10,100,500,1500]]]){
   specs[`extra_${type}_${suffix}`]={title:`${land} in ${name}${suffix==='arableHa'?' · ha':''}`,unit,bins,type,suffix,year:P[type].year};
  }
 }
 const normalize=id=>id==='BW'?'state:08':/^\d{5}$/.test(id)?'county:'+id:id;
 function row(def,id,type){
  if(def.custom)return null;
  const data=S.definitions[def.id]?.[normalize(id)]?.[type],base=def.records[id];
  if(!data||!base)return null;
  const den=['TOTAL','AGRICULTURE','ARABLE'].map(cat=>base.find(r=>r.land_category===cat)?.denominator_ha);
  return {ha:data,pct:data.map((v,i)=>den[i]>0?100*v/den[i]:null)};
 }
 function value(def,id,key){const spec=specs[key];if(!spec)return null;const r=row(def,id,spec.type);if(!r)return null;return spec.suffix==='arableHa'?r.ha[2]:r.pct[spec.suffix==='agShare'?1:2];}
 function year(key,landYear){return `${landYear} / Schutz ${specs[key].year}`;}
 root.ProtectionStats={specs,row,value,year};
})(window);
