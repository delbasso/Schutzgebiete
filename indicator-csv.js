'use strict';
(() => {
 const T=window.Transfer, P=window.ProtectionStats;
 const menu=$('csvOptions').closest('details'), select=$('csvScope');
 const missing='Keine Daten';
 const known=v=>Number.isFinite(v)?v:missing;
 const percent=(n,d)=>Number.isFinite(n)&&d>0?100*n/d:null;
 const byName=(a,b)=>a.name.localeCompare(b.name,'de')||a.id.localeCompare(b.id,'de');
 const checked=id=>$(id).checked&&!$(id).disabled;
 const areaTypes=[['TOTAL','Gesamtfläche'],['AGRICULTURE','Landwirtschaftsfläche'],['ARABLE','Ackerland']];
 const pathCache=new WeakMap(), context=document.createElement('canvas').getContext('2d');
 function countyOf(p,xy){
  if(!D.municipal&&p.county)return T.cid(p.county);
  // Older entries have a representative town point but no county code.
  const [x,y]=xy(p);
  for(const c of D.counties){
   const [u,v,w,h]=c.bounds;
   if(x<u||y<v||x>u+w||y>v+h)continue;
   if(!pathCache.has(c))pathCache.set(c,new Path2D(c.path));
   if(context.isPointInPath(pathCache.get(c),x,y,'evenodd'))return T.cid(c.id);
  }
  return null;
 }
 function snapshot(mode,ids){
  const info=T.exportInfo(),search=info.search,def=definition(),partners=T.csvSelection();
  if(!search.valid)throw Error('Bitte die Suchgrenzen vervollständigen oder das offene Kriterium entfernen.');
  const saved=new Set(search.saved.map(x=>T.cid(x.id)));
  const counties=ids?new Map(D.counties.map(c=>[c.id,c])):null;
  const source=ids?ids.map(id=>counties.get(id)):[...(mode==='selection'?D.counties:GeoScope.counties())].sort(byName);
  const rows=new Map();
  for(const c of source){
   const id=T.cid(c.id),status=window.RegionSearchCore.status(search.rules,k=>T.value(c,k));
   if(!ids){
    if(mode==='saved'&&!saved.has(id))continue;
    if((mode==='selection'||mode==='matches')&&status!=='match')continue;
    if(mode==='selection'&&state.region!==D.root&&state.region!==c.id&&state.region!==c.parent?.id&&state.region!=='state:'+c.state_id)continue;
   }
   const land=def.records[c.id]||[];
   const areas=new Map(land.map(r=>[r.land_category+'_'+r.protection,r]));
   const extra=new Map(info.additionalProtection.map(p=>[p.key,P.row(def,c.parent?.id||c.id,p.key)]));
   rows.set(id,{c,id,status,saved:saved.has(id),land,areas,extra,points:[]});
  }
  let count=0;
  for(const p of partners.points){
   const id=countyOf(p,partners.xy);
   if(!id&&D.municipal)continue;
   if(!id)throw Error('Kreiszuordnung fehlt für '+p.name+' in '+p.city+'.');
   if(rows.has(id)){rows.get(id).points.push(p);count++}
  }
  return {info,search,def,partners,rows:[...rows.values()],count};
 }
 function columns(data,detail,additional){
  const {info,search,def,partners}=data,cols=[],seen=new Set();
  function add(label,get,key=label){
   if(!seen.has(key)){cols.push({label,get});seen.add(key)}
  }
  if(D.municipal){
   add('Gemeinde',r=>r.c.name);
   add('Gemeindeschlüssel (VG250-EW)',r=>r.c.ags);
   add('Kreis',r=>r.c.parent.name);
   add('Kreisschlüssel',r=>r.c.parent.id.slice(7));
   if(detail)add('Gebietszuordnung',()=>'Standortpunkt, näherungsweise');
  }else{
  add('Kreis',r=>r.c.name);
  add('Kreistyp',r=>r.c.kind);
  add('Kreisschlüssel',r=>r.id.slice(7));
  }
  if(detail){
   add('Partnergruppe',(_,a)=>a.label);
   add('Partner',(_,a)=>a.p.name);
   add('Ort',(_,a)=>a.p.city);
   add('Rolle',(_,a)=>a.p.role);
   add('Standortgenauigkeit',(_,a)=>a.p.branch?'Kartierte Verkaufsstelle im Filialort':a.p.precision);
   add('Kontakt des Betriebs',(_,a)=>a.parent.contact);
   add('Adresse des Betriebs',(_,a)=>a.parent.address);
   add('Quelle zum Standort',(_,a)=>a.url);
   add('Quelle zum Betrieb',(_,a)=>a.parent.url);
   add('Stand der Partnerdaten',(_,a)=>a.parent.checked);
   if(partners.types.some(t=>t.key==='water')){
    const field=(title,fn)=>add(title,(_,a)=>a.support.map(fn).join(' | '));
    field('Wasserversorger · Förderweg',r=>r.route+' · '+r.topic);
    field('Wasserversorger · Fördergebiet',r=>r.region);
    field('Wasserversorger · Leistung und Stand',r=>r.amount+' ('+r.year+')');
    field('Wasserversorger · Voraussetzungen',r=>r.detail);
    field('Wasserversorger · Belege',r=>r.links.map(([l,url])=>l+' '+url).join(' / '));
   }
   if(partners.types.some(t=>t.baker)){
    add('Sortiment · Prüfung 16.12.2026',(_,a)=>a.audit?.status);
    add('Sortiment · Einordnung',(_,a)=>a.audit?.note);
    add('Quelle zum Sortiment',(_,a)=>a.audit?.url);
    add('Unternehmen / Gruppe',(_,a)=>a.d?.name);
    add('Nachhaltigkeit · Thema oder Recherchestatus',(_,a)=>a.topic);
    add('Nachhaltigkeit · Eigenangabe',(_,a)=>a.d?.assortmentOnly?'':a.d?.detail);
    add('Nachhaltigkeit · Quelle',(_,a)=>a.d?.url);
    add('Nachhaltigkeit · weitere Quelle',(_,a)=>a.d?.second||a.d?.otherUrl);
    add('Gruppenzuordnung · Quelle',(_,a)=>a.proof);
    add('Recherche vom',(_,a)=>a.date);
    add('Kartierte Verkaufsstellen des Betriebs gesamt',(_,a)=>a.parent.network?.count);
    if(partners.branches)add('Kartierte Verkaufsstellen am Filialort',(_,a)=>a.p.branch?a.p.count:'');
   }
  }
  add('Kartenansicht',()=>D.rootName);
  add('Datengrundlage',()=>def.title);
  add(D.municipal?'Gemerkte Gemeinde':'Gemerkter Kreis',r=>r.saved?'Ja':'Nein');
  add('Auswahlstatus',r=>search.rules.length?({match:'Alle Grenzen erfüllt',unknown:'Offene Daten',outside:'Außerhalb der Grenzen'})[r.status]:'Keine Grenzen gesetzt');
  if(search.rules.length)add('Grenzwerte (UND)',()=>search.rules.map(r=>r.label).join(' UND '));
  const metric=k=>{
   if(k==='none')return;
   const s=T.specs[k];
   add(s.title.replace(/ · ha$/,'')+' ['+s.unit+' · '+T.metricYear(k)+']',r=>known(T.value(r.c,k)),k);
   for(const extra of Regional.related[k]||Fusarium.related[k]||Farm.related[k]||[])metric(extra);
  };
  search.rules.forEach(r=>metric(r.key));
  if(search.rules.some(r=>r.key==='overallRank')){
   const row=r=>KreisRang.lookup((r.c.parent||r.c).id.slice(-5));
   const weights=KreisRang.weights;
   add('Rangliste · Modell',()=>KreisRang.extended?'14 Kriterien · vollständige Daten':'6 Kriterien · kompakt');
   add('Rangliste · Ausschlusskriterium',()=>KreisRang.gated?KreisRang.gateLabel:'Keines');
   add('Rangliste · Kreise mit Rang',()=>KreisRang.data().size);
   add('Rangliste · Rangmittel',r=>known(row(r)?.mean));
   if(KreisRang.data().psmMissing)add('Rangliste · PSM-Ersatzwert 0 %',r=>row(r)?.place&&row(r)?.values[2]==null?'ja':'');
   for(const i of KreisRang.indices){
    const label='Rangliste · '+KreisRang.labels[i]+(KreisRang.allKeys[i]===KreisRang.fusKey?' · stark bis sehr stark (JKI 1999)':'');
    add(label+' ['+KreisRang.criteria[i][1]+']',r=>known(row(r)?.values[i]));
    add(label+' · Einzelrang',r=>known(row(r)?.ranks[i]));
    add(label+' · Gewicht',()=>weights[i]);
    add(label+' · Zielrichtung',()=>KreisRang.lower(i)?'niedrig':'hoch');
    if(i===2){
     add('Rangliste · auffällige Messstellen',r=>known(row(r)?.hits));
     add('Rangliste · auswertbare Messstellen',r=>known(row(r)?.base));
    }
   }
  }
  metric(T.selectedMetric());
  additional.forEach(metric);
  const land=areaTypes.filter((_,i)=>i===0||checked(i===1?'agriculture':'arable'));
  for(const [cat,title] of land){
   add(title+' [ha]',r=>known(r.land.find(x=>x.land_category===cat)?.denominator_ha));
   if(cat!=='TOTAL')metric(cat==='ARABLE'?'arableShare':'agShare');
  }
  const both=checked('nsg')&&checked('wsg');
  const protections=[checked('nsg')&&'NSG',checked('wsg')&&'WSG',checked('overlap')&&'BOTH',both&&'EITHER'].filter(Boolean);
  for(const k of protections){
   for(const [cat,title] of land){
    const row=r=>r.areas.get(cat+'_'+k);
    if(k==='BOTH'&&cat==='ARABLE'){metric('overlapHa');metric('overlapShare');continue}
    if(cat==='ARABLE'&&['WSG','NSG','EITHER'].includes(k)){metric(k.toLowerCase()+'Ha');metric(k.toLowerCase()+'Share');continue}
    const label=titles[k]+' · '+title;
    add(label+' [ha]',r=>known(row(r)?.protected_ha));
    add(label+' [% der '+(cat==='ARABLE'?'Ackerfläche':title)+']',r=>known(percent(row(r)?.protected_ha,row(r)?.denominator_ha)));
   }
  }
  for(const p of info.additionalProtection){
   for(const [cat,title] of land){
    const i=areaTypes.findIndex(([id])=>id===cat),label=p.title+' ('+p.year+') · '+title+(D.municipal?' · Kreiswert':'');
    if(i===2){metric('extra_'+p.key+'_arableHa');metric('extra_'+p.key+'_arableShare');continue}
    add(label+' [ha]',r=>known(r.extra.get(p.key)?.ha[i]));
    if(i===1)metric('extra_'+p.key+'_agShare');
    else add(label+' [% der Gesamtfläche]',r=>known(r.extra.get(p.key)?.pct[i]));
   }
  }
  for(const layer of [info.environment,info.catchment].filter(Boolean)){
   if(layer.fusKey){metric(layer.fusKey);metric(layer.fusKey+'Wheat');continue}
   if(layer.farmKey){metric(layer.farmKey+'Pct');add(layer.title+' · Bezug',()=>layer.credit+' · Regionale Werte aus separater Rohdatenauswertung');continue}
   add(layer.title+' · '+layer.stamp,()=>'Nur Kartenebene, kein Kreiswert');
  }
  if(partners.types.length){
   if(partners.filter)add('Partnersuche',()=>partners.filter);
   if(partners.topic)add('Nachhaltigkeitsfilter für Bäckereien',()=>partners.topic);
   if(!detail){
    for(const {key,label} of partners.types){
     const ofType=r=>r.points.filter(p=>p.type===key&&!p.branch);
     add(label+' · kartierte Standorte',r=>ofType(r).length);
     add(label+' · Namen',r=>ofType(r).map(p=>p.name).join(' | '));
    }
    if(partners.branches)for(const {key,label,baker} of partners.types){
     if(!baker)continue;
     add(label+' · Filialorte je Betrieb summiert',r=>r.points.filter(p=>p.branch&&p.type===key).length);
     add(label+' · kartierte Verkaufsstellen '+(D.municipal?'in der Gemeinde':'im Kreis'),r=>r.points.reduce((n,p)=>n+(p.branch&&p.type===key?p.count:0),0));
    }
   }
   if(partners.types.some(t=>t.baker))add('Quelle der Filialdaten',()=>window.BAKERY_NETWORKS.attribution);
  }
  add('Gebietsgrundlage',()=>D.boundary+' · '+D.protection);
  const credits=Regional.credits([...seen]);if(credits.length)add('Quellen der neuen Kreisindikatoren',()=>credits.join(' · '));
  return cols;
 }
 function quote(v){
  let s=typeof v==='number'?String(v).replace('.',','):String(v??'');
  if(typeof v==='string'&&/^\s*[=+@-]/.test(s))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
 }
 function save(kind,mode=select.value,ids=null,additional=[]){
  try{
   const detail=kind==='partners',data=snapshot(mode,ids);
   if(!data.rows.length)throw Error('Keine Regionen in dieser Auswahl.');
   if(detail&&!data.count)throw Error('Keine ausgewählten Partner in diesen Regionen.');
   const cols=columns(data,detail,additional);
   const lines=[cols.map(col=>quote(col.label)).join(';')];
   function write(r,p){lines.push(cols.map(col=>quote(col.get(r,p))).join(';'))}
   for(const r of data.rows){
    if(!detail)write(r);
    else for(const p of r.points)write(r,{p,...data.partners.details(p)});
   }
   const name=detail?'Partner':D.municipal?'Gemeinden':'Kreise';
   download(new Blob(['\ufeff',lines.join('\r\n')],{type:'text/csv;charset=utf-8'}),name+'_Indikatoren_'+D.root+'_'+state.definition+'.csv');
  }catch(e){toast(e.message)}
 }
 function refresh(){
  if(!menu.open)return;
  const region=$('csvRegions'),partner=$('csvPartners'),hint=$('csvInfo');
  try{
   const data=snapshot(select.value);
   region.disabled=!data.rows.length;
   partner.disabled=!data.count;
   const scope=select.value==='selection'?regionName()+' · ':'';
   hint.textContent=scope+data.rows.length+(D.municipal?(data.rows.length===1?' Gemeinde · ':' Gemeinden · '):(data.rows.length===1?' Kreis · ':' Kreise · '))+data.count+(data.count===1?' Partnerstandort':' Partnerstandorte')+
    (data.info.environment?.farmKey?' · Mit regionalen FARM-Werten, sofern zuordenbar.':data.info.environment?.fusKey?' · Mit JKI-Flächenanteilen und Abdeckung.':data.info.environment||data.info.catchment?' · Standortkarten und Einzugsgebiete nur als Hinweis, ohne Kreiswerte.':'');
  }catch(e){region.disabled=partner.disabled=true;hint.textContent=e.message}
 }
 window.IndicatorCSV={save};
 $('csvRegions').onclick=()=>save('regions');
 $('csvPartners').onclick=()=>save('partners');
 let pending=false;
 function schedule(){
  if(!menu.open||pending)return;
  pending=true;requestAnimationFrame(()=>{pending=false;refresh()});
 }
 menu.addEventListener('toggle',refresh);
 for(const type of ['change','input','click'])document.addEventListener(type,schedule);
 window.addEventListener('atlascontext',schedule);
 const original=T.refresh;
 T.refresh=()=>{original();schedule()};
})();
