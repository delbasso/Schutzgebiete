// Same population, crop definition and tie handling as the published ranking.
// The map's current extent, display layers and optional filters must not rerank it.
'use strict';
window.KreisRang=(()=>{
 const criteria=[
  ['Acker im Wasserschutzgebiet','ha','Ackerfläche im WSG'],
  ['Weizen + Winterroggen am WSG-Acker','%','Anteil von Weizen und Winterroggen'],
  ['Auffällige PSM-Messstellen','%','Anteil auffälliger PSM-Messstellen'],
  ['Einkommen pro Kopf','€/Jahr','Einkommen pro Kopf'],
  ['Bevölkerungsdichte','EW/km²','Bevölkerungsdichte']
 ];
 let cache;
 function baseline(){
  if(cache)return cache;
  const atlas=window.ATLAS_DE;
  if(!atlas?.definitions?.lbm||!window.CountyRanking)return null;
  const all=atlas.counties.map(c=>{
   const id=c.id.slice(-5),score=CountyRanking[id],farm=FARM_DATA.rows[id]||[];
   const read=k=>Regional.value(c.id,k,'DE',atlas.definitions.lbm);
   const values=[read('wsgHa'),read('breadArable'),read('farmAPct'),read('perHead'),TRANSFER_DATA.records[c.id]?.density??null];
   const risk=read('fusDensityWheat'),coverage=read('fusDensityWheatCover');
   const reason=score?'':risk>0?'Auf einem Teil der Winterweizenfläche im WSG ist die Fusariengefährdung stark oder sehr stark.':
    !CountyData.zones['DE'+id]?.[2]?'Im Wasserschutzgebiet ist kein Winterweizen kartiert.':
    coverage!==100?'Die Fusarieneinstufung für den Winterweizen im WSG ist unvollständig.':'Für diesen Kreis ist kein Gesamtplatz veröffentlicht.';
   return {c,values,place:score?.[0],mean:score?.[1],ranks:[],hits:farm[0],base:farm[1],reason};
  });
  const ranked=all.filter(r=>r.place);
  criteria.forEach((_,i)=>{
   const val=r=>r.values[i]??0;
   const sorted=ranked.slice().sort((a,b)=>val(b)-val(a));
   for(let j=0;j<sorted.length;){
    let end=j+1;
    while(end<sorted.length&&val(sorted[end])===val(sorted[j]))end++;
    for(let k=j;k<end;k++)sorted[k].ranks[i]=(j+1+end)/2;
    j=end;
   }
  });
  // Supply an explanation only if all five component ranks reproduce the saved mean.
  if(!ranked.length||ranked.some(r=>r.ranks.reduce((a,b)=>a+b,0)/5!==r.mean))return null;
  cache={all,rows:new Map(all.map(r=>[r.c.id,r])),size:ranked.length};
  return cache;
 }
 // Freeze the national comparison group. Only the chosen ranks enter the mean.
 const keys=['wsgHa','breadArable','farmAPct','perHead','density'];
 const labels=['Ackerfläche im WSG','Weizen + Winterroggen im WSG','PSM-Messstellen > 0,1 µg/l','Einkommen pro Kopf','Bevölkerungsdichte'];
 // The extended model uses the 14 indicators from the former limits panel.
 const allKeys=[...keys,'wsgLand','wheatArable','ryeArable','speltMixArable','arableShare','wsgShare','eitherShare','nitrate','fusDensityWheat'];
 const allLabels=[...labels,'Ackeranteil an der WSG-Fläche','Winterweizen im WSG','Winterroggen im WSG','Winterdinkel + Triticale im WSG','Ackeranteil im Kreis','Anteil der Ackerfläche im WSG','Ackeranteil in NSG oder WSG','Nitrat · schlechter Zustand','Fusarienrisiko · stark bis sehr stark'];
 const allCriteria=[...criteria,...allLabels.slice(keys.length).map(label=>[label,'%',label])];
 const lower=i=>['nitrate','fusDensityWheat'].includes(allKeys[i]);
 const arrow=i=>lower(i)?'↓':'↑';
 let extended=false,extendedSource;
 function completeRanks(src,equally){
  if(!extendedSource){
   const def=window.ATLAS_DE.definitions.lbm;
   extendedSource=src.all.map(r=>{
    const values=allKeys.map((key,i)=>i<keys.length?r.values[i]:Transfer.value(r.c,key,'DE',def));
    // A partial risk assessment cannot be compared to complete coverage.
    if(Transfer.value(r.c,'fusDensityWheatCover','DE',def)!==100)values[allKeys.indexOf('fusDensityWheat')]=null;
    return {...r,values};
   });
  }
  const all=extendedSource.map(r=>{
   const missing=active.filter(i=>!Number.isFinite(r.values[i]));
   const reason=!active.length?'Keine Kriterien gewählt.':missing.length?'Unvollständige Daten · '+missing.map(i=>allLabels[i]).join(', '):'';
   return {...r,reason,place:null,mean:null,ranks:[]};
  });
  const ranked=all.filter(r=>!r.reason);
  for(const i of active){
   ranked.sort((a,b)=>(lower(i)?1:-1)*(a.values[i]-b.values[i]));
   for(let j=0;j<ranked.length;){
    let end=j+1;
    while(end<ranked.length&&ranked[end].values[i]===ranked[j].values[i])end++;
    for(let k=j;k<end;k++)ranked[k].ranks[i]=(j+1+end)/2;
    j=end;
   }
  }
  const total=equally?active.length:sumWeights();
  for(const row of ranked)row.mean=active.reduce((sum,i)=>sum+row.ranks[i]*(equally?1:units(weights[i])),0)/total;
  return places(all,ranked,equally);
 }
 const defaults=keys.map((_,i)=>i);
 // Integer hundredths keep ties exact even with decimal weights.
 const units=v=>Math.round(v*100);
 const validWeight=v=>Number.isFinite(v)&&v>=0.01&&v<=999&&units(v)/100===v;
 let active=defaults,weights=keys.map(()=>1),computed;
 const sumWeights=()=>active.reduce((sum,i)=>sum+units(weights[i]),0);
 const equal=()=>active.every(i=>weights[i]===weights[active[0]]);
 const original=()=>!extended&&(!active.length||(active.length===keys.length&&equal()));
 function select(selected=keys,ratios=[],wide=false){
  extended=wide;
  const pool=extended?allKeys:keys;
  weights=pool.map((_,i)=>validWeight(ratios?.[i])?ratios[i]:1);
  active=pool.map((_,i)=>i).filter(i=>selected.includes(allKeys[i]));
  computed=null;
 }
 function data(equally=false){
  const src=baseline();
  if(!src||original())return src;
  if(equally&&equal())return data();
  if(!equally&&computed)return computed;
  if(extended)return completeRanks(src,equally);
  // With PSM alone, unmeasured counties do not compete with measured zeroes.
  const onlyPSM=active.length===1&&active[0]===2;
  const total=equally?active.length:sumWeights();
  const all=src.all.map(r=>{
   if(!r.place)return r;
   if(onlyPSM&&r.values[2]==null)return {...r,place:null,mean:null,ranks:[],reason:'Keine zugeordneten PSM-Messstellen.'};
   const ranks=r.ranks.slice();
   return {...r,ranks,mean:active.reduce((sum,i)=>sum+ranks[i]*(equally?1:units(weights[i])),0)/total};
  });
  const ranked=all.filter(r=>r.place);
  if(onlyPSM){
   const zeroes=ranked.filter(r=>r.values[2]===0);
   for(const r of zeroes)r.mean=r.ranks[2]=ranked.length-(zeroes.length-1)/2;
  }
  return places(all,ranked,equally);
 }
 function places(all,ranked,equally){
  ranked.sort((a,b)=>a.mean-b.mean);
  // Competition places include all ties at the upper cutoff.
  ranked.forEach((r,i)=>{r.place=i&&r.mean===ranked[i-1].mean?ranked[i-1].place:i+1});
  const result={all,rows:new Map(all.map(r=>[r.c.id,r])),size:ranked.length};
  if(!equally)computed=result;
  return result;
 }
 function lookup(code){return data()?.rows.get('county:'+code)}
 function position(code){
  if(original())return window.CountyRanking?.[code]?.[0]??null;
  return lookup(code)?.place??null;
 }
 function description(){
  if(extended)return active.length?'Erweitert · '+data().size+' Kreise mit vollständigen Daten · '+active.map(i=>allLabels[i]+' '+arrow(i)+' '+weight(i)).join(' · '):'Keine Kriterien gewählt';
  if(original())return 'Alle fünf Kriterien · je 20 %';
  if(!equal())return active.map(i=>labels[i]+' ('+weight(i)+')').join(' · ');
  const share=active.length===1?'100 %':'je '+weight(active[0]);
  return active.map(i=>labels[i]).join(' + ')+' · '+share;
 }
 function weight(i){
  if(!active.includes(i))return '–';
  const pct=units(weights[i])*100/sumWeights();
  return pct<0.005?'< 0,01 %':pct.toLocaleString('de-DE',{maximumFractionDigits:2})+' %';
 }
 function summary(rows,size,fmt){
  const [a,b]=rows;
  const topic=['bei der Ackerfläche im WSG','beim Anteil von Weizen und Winterroggen','beim Anteil auffälliger PSM-Messstellen','beim Einkommen pro Kopf','bei der Bevölkerungsdichte'];
  if(!active.length||!a.place||b&&!b.place)return '';
  if(active.length===1)return allLabels[active[0]]+' · '+(lower(active[0])?'niedrigster':'höchster')+' Wert auf Platz 1.';
  topic.push(...allLabels.slice(5).map(label=>'beim Kriterium „'+label+'“'));
  if(b){
   const gaps=a.ranks.map((v,i)=>v-b.ranks[i]);
   const [first,second]=a.place<b.place?[a,b]:[b,a];
   const wins=active.filter(i=>first.ranks[i]<second.ranks[i]).length;
   const result=a.place===b.place?'Beide Kreise teilen sich Platz '+a.place+'.':
    wins===active.length?first.label+' liegt bei allen gewählten Kriterien vorn.':
    first.label+' liegt insgesamt vorn und erreicht bei '+wins+' von '+active.length+' Kriterien den besseren Rang.';
   const top=gaps.map((v,i)=>({i,v})).filter(({i,v})=>active.includes(i)&&v&&a.values[i]!=null&&b.values[i]!=null)
    .sort((x,y)=>Math.abs(y.v)-Math.abs(x.v))[0];
   if(!top)return result;
   const leader=top.v<0?a:b;
   return result+' Am größten ist der Abstand '+topic[top.i]+'. Hier liegt '+leader.label+' um '+fmt(Math.abs(top.v))+(Math.abs(top.v)===1?' Rang':' Ränge')+' vorn.';
  }
  const sorted=active.map(i=>({v:a.ranks[i],i})).sort((x,y)=>x.v-y.v);
  const front=sorted.filter(x=>x.v<=size/4).length;
  const pattern=front>=2?front+' von '+active.length+' Einzelrängen liegen im vorderen Viertel.':
   sorted.at(-1).v<=size/2?'Alle gewählten Ränge liegen in der vorderen Hälfte.':
   sorted[0].v>size/2?'Alle gewählten Ränge liegen in der hinteren Hälfte.':'';
  const describe=({i,v})=>topic[i]+' (Rang '+fmt(v)+')';
  return [pattern,'Am besten schneidet '+a.label+' '+describe(sorted[0])+' ab, am schwächsten '+describe(sorted.at(-1))+'.'].filter(Boolean).join(' ');
 }
 return {get criteria(){return extended?allCriteria:criteria},data,summary,keys,allKeys,allLabels,allCriteria,arrow,lower,
  get extended(){return extended},get labels(){return extended?allLabels:labels},select,position,lookup,description,weight,
  validWeight,get weights(){return weights.slice()},get uniform(){return equal()},
  get selected(){return active.map(i=>allKeys[i])},get indices(){return active.slice()}};
})();
