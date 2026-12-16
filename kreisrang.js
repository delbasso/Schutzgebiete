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
 function data(){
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
 function summary(rows,size,fmt){
  const [a,b]=rows;
  const topic=['bei der Ackerfläche im WSG','beim Anteil von Weizen und Winterroggen','beim Anteil auffälliger PSM-Messstellen','beim Einkommen pro Kopf','bei der Bevölkerungsdichte'];
  if(!a.place||b&&!b.place)return '';
  if(b){
   const gaps=a.ranks.map((v,i)=>v-b.ranks[i]);
   const [first,second]=a.place<b.place?[a,b]:[b,a];
   const wins=first.ranks.filter((rank,i)=>rank<second.ranks[i]).length;
   const result=a.place===b.place?'Beide Kreise teilen sich Platz '+a.place+'.':
    wins===5?first.label+' liegt bei allen fünf Kriterien vorn.':
    first.label+' liegt insgesamt vorn und erreicht bei '+wins+' von 5 Kriterien den besseren Rang.';
   const top=gaps.map((v,i)=>({i,v})).filter(({i,v})=>v&&a.values[i]!=null&&b.values[i]!=null)
    .sort((x,y)=>Math.abs(y.v)-Math.abs(x.v))[0];
   if(!top)return result;
   const leader=top.v<0?a:b;
   return result+' Am größten ist der Abstand '+topic[top.i]+'. Hier liegt '+leader.label+' um '+fmt(Math.abs(top.v))+(Math.abs(top.v)===1?' Rang':' Ränge')+' vorn.';
  }
  const sorted=a.ranks.map((v,i)=>({v,i})).sort((x,y)=>x.v-y.v);
  const front=sorted.filter(x=>x.v<=size/4).length;
  const pattern=front>=3?front+' von 5 Einzelrängen liegen im vorderen Viertel.':
   sorted[4].v<=size/2?'Alle fünf Ränge liegen in der vorderen Hälfte.':
   sorted[0].v>size/2?'Alle fünf Ränge liegen in der hinteren Hälfte.':'';
  const describe=({i,v})=>topic[i]+' (Rang '+fmt(v)+')';
  return [pattern,'Am besten schneidet '+a.label+' '+describe(sorted[0])+' ab, am schwächsten '+describe(sorted[4])+'.'].filter(Boolean).join(' ');
 }
 return {criteria,data,summary};
})();
