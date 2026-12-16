'use strict';
window.SupportTable=(()=>{
 const model=window.FARM_SUPPORT;
 const byPoint=new Map();
 for(const r of model.water){
  for(const key of r.id.split(' ')){
   const id='p'+key;
   if(!byPoint.has(id))byPoint.set(id,[]);
   byPoint.get(id).push(r);
  }
 }
 const forPoint=p=>p.type==='water'?byPoint.get(p.id)||[]:[];
 const searchText=p=>forPoint(p).map(r=>[r.name,r.topic,r.amount,r.region,r.detail].join(' ')).join(' ');
 const linksHTML=r=>r.links.map(([label,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>').join(' ');
 const card=p=>forPoint(p).map(r=>'<section class="fund-card"><strong>'+esc(r.topic+' · '+r.amount)+'</strong><div>'+esc(r.route+' · '+r.year)+'</div><p>'+esc(r.region)+' · '+esc(r.detail)+'</p>'+linksHTML(r)+'</section>').join('');
 const records={water:model.water,programs:model.programs,bakery:[]};
 const hints={
  water:'Die Tabelle trennt Eigenmittel, Kooperationen und öffentliche Gelder. Ältere Beträge dienen dem Vergleich. „Offen“ bedeutet, dass eine eigene Zahlung nicht belegt ist.',
  programs:'Ackerbau · Prämien nicht addieren. Für Öko-Regelungen und mehrjährige Agrarumweltmaßnahmen gelten unterschiedliche Vorgaben. Kultur, Gebiet, Antragsfrist und mögliche Doppelförderung vorab prüfen.',
  bakery:'Sortimentsprüfung am 16.12.2026 je Betrieb oder Marke. Automatische Textsuche und gezielte Prüfung von Belegen. Einzelne Bio-Artikel und fehlende Bio-Hinweise reichen für eine Zuordnung nicht aus. Nachweise unter Details.'
 };
 const search=$('supportQuery'),topic=$('supportTopic'),evidence=$('supportEvidence');
 const status=$('supportBakeryStatus');
 const tabs=[...document.querySelectorAll('[data-fund]')];
 const scroll=document.querySelector('#foerderung .fund-scroll');
 const details=tableDetails($('fundBody'),$('fundEntry'));
 let current='water';
 const isBaker=()=>current==='bakery';
 const headings=()=>isBaker()?['Bäckerei oder Marke','Schwerpunkt','Veröffentlichter Hinweis','Quellen']: [current==='water'?'Versorger oder Kooperation':'Fördermaßnahme','Leistung und Stand','Voraussetzungen und Grenzen','Quellen'];
 const lower=s=>s.toLocaleLowerCase('de');
 const searchAreas={BW:'Baden-Württemberg',BY:'Bayern',NW:'Nordrhein-Westfalen',NRW:'Nordrhein-Westfalen',HB:'Bremen',HH:'Hamburg',HE:'Hessen',NI:'Niedersachsen',BB:'Brandenburg',SN:'Sachsen',ST:'Sachsen-Anhalt',BE:'Berlin'};
 function selected(){
  const terms=lower(search.value).trim().split(/\s+/).filter(Boolean);
  return records[current].filter(r=>{
   if(isBaker()&&status.value&&r.type!==status.value&&'open:'+r.audit.open!==status.value)return false;
   if(topic.value&&!r.tags.includes(topic.value))return false;
   if(evidence.checked&&!(isBaker()?r.hint:r.amount.includes('€')))return false;
   if(!terms.length)return true;
   const area=r.region.replace(/\b[A-Z]{2,3}\b/g,m=>searchAreas[m]||m);
   const full=lower([r.name,r.region,r.status,r.audit?.note,r.topic,r.route,r.amount,r.year,r.brief,r.detail,area,r.topic==='PSM'?'Pflanzenschutzmittel':''].join(' '));
   return terms.every(t=>full.includes(t));
  });
 }
 function render(){
  const list=selected(),head=headings();
  $('supportCount').textContent=list.length===1?'1 Eintrag':list.length+' Einträge';
  $('fundColumns').innerHTML='<tr><th scope="col">'+head[0]+'</th>'+(isBaker()?'<th scope="col">Sortiment</th><th scope="col">Schwerpunkt</th>':'<th scope="col">'+head[1]+'</th><th scope="col">Kernbedingung</th>')+'<th scope="col">Details</th></tr>';
  details.reset(list.map(r=>({name:r.name,links:r.links,fields:[
   ...(isBaker()?[['Sortiment',r.status],['Prüfung 16.12.2026',r.audit.note]]:[]),
   [isBaker()?'Unternehmen / Gruppe':'Gebiet',r.region],
   [head[1],[r.amount,r.route,r.year].filter(Boolean).join(' · ')],[head[2],r.audit?.note===r.detail?'':r.detail]
  ]})));
  $('fundBody').innerHTML=list.map((r,i)=>{
   const title='<strong>'+esc(r.name)+'</strong>'+(!isBaker()&&r.region?'<span>'+esc(r.region)+'</span>':'');
   const amount='<b>'+esc(r.amount)+'</b>'+(!isBaker()&&r.year?'<span>'+esc(r.year)+'</span>':'');
   const cells=isBaker()?'<td data-label="Sortiment">'+esc(r.status)+'</td><td data-label="Schwerpunkt">'+amount+'</td>':
    '<td data-label="'+head[1]+'">'+amount+'</td><td data-label="Kernbedingung">'+esc(r.brief||r.detail)+'</td>';
   return '<tr><th scope="row">'+title+'</th>'+cells+'<td>'+details.trigger(r.name,i)+'</td></tr>';
  }).join('')||'<tr><td colspan="4">Keine Treffer. Suche oder Themenfilter ändern.</td></tr>';
  scroll.scrollTop=0;
 }
 function switchTo(key,selection=''){
  current=key;
  status.hidden=!isBaker();
  status.value=isBaker()?selection:'';
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.fund===key));
  $('fundGuide').textContent=hints[key];
  search.value='';evidence.checked=false;
  search.placeholder=isBaker()?'Bäckerei, Marke oder Initiative':key==='water'?'Versorger, Gebiet oder Maßnahme':'Land, Kultur oder Programm';
  evidence.nextElementSibling.textContent=isBaker()?'Mit Hinweis':'Mit Betrag';
  const tags=[...new Set(records[key].flatMap(r=>r.tags))].sort((a,b)=>a.localeCompare(b,'de'));
  topic.replaceChildren(new Option('Alle Themen',''));
  const long={PSM:'Pflanzenschutzmittel',Bio:'Ökolandbau',Auflagen:'Gesetzliche Verbote',Natur:'Vertragsnaturschutz',Boden:'Boden und Fruchtfolge',Offen:'Finanzierung offen'};
  for(const t of tags)topic.add(new Option(long[t]||t,t));
  render();
 }
 function csv(){
  const list=selected();
  if(!list.length){toast('Bitte zuerst die Filter anpassen.');return}
  const matrix=[[headings()[0],isBaker()?'Unternehmen / Gruppe':'Gebiet',...(isBaker()?['Sortiment','Prüfung 16.12.2026','Quelle zum Sortiment']:[]),'Thema','Leistung oder Hinweis','Art','Stand','Einordnung','Quelle 1','Quelle 2','Quelle 3','Quelle 4']];
  for(const r of list){
   const line=[r.name,r.region,...(isBaker()?[r.status,r.audit.note,r.audit.url]:[]),r.topic,r.amount,r.route,r.year,r.detail,...r.links.filter(([l,u])=>u!==r.audit?.url).map(([l,u])=>l+' '+u)];
   while(line.length<matrix[0].length)line.push('');
   matrix.push(line);
  }
  const quote=s=>'"'+(/^\s*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';
  const content=matrix.map(row=>row.map(quote).join(';')).join('\r\n');
  download(new Blob(['\ufeff',content],{type:'text/csv;charset=utf-8'}),({water:'Wasserversorger',programs:'Agrarfoerderung',bakery:'Baeckereien'})[current]+(isBaker()?'_Nachhaltigkeit_20261216.csv':'_Nachhaltigkeit_20261215.csv'));
 }
 function init(partners,profile,topicText,companyKey,groups,openLabels){
  const labels=Object.fromEntries(Object.entries(groups).map(([k,[label]])=>[k,label.replace('Bäckereien · ','')]));
  for(const [k,label] of Object.entries(labels)){
   status.add(new Option(label,k));
   if(k==='bakery')for(const [value,text] of Object.entries(openLabels))status.add(new Option('– '+text,'open:'+value));
  }
  for(const r of [...records.water,...records.programs])r.tags=[r.topic];
  const firms=new Map();
  for(const p of partners){
   if(!Object.hasOwn(groups,p.type))continue;
   const d=profile(p);
   if(!d)continue;
   const key=companyKey(p);
   if(!firms.has(key))firms.set(key,{d,type:p.type,audit:p.assortment,brand:p.name,urls:new Map()});
   const {urls}=firms.get(key);
   if(d.url&&!d.pending)urls.set(d.url,d.pending?'Betrieb / Standort':d.tag==='X'?'Geprüfte Website':d.second?'Kamps':'Zum Original');
   if(d.otherUrl)urls.set(d.otherUrl,'Weitere Angaben');
   if(d.second)urls.set(d.second,'Bäckerei Schmidt');
   const proof=d.proofById?.[companyKey(p)]||d.proof;
   if(proof)urls.set(proof,'Gruppenzuordnung');
   if(p.assortment.url)urls.set(p.assortment.url,'Sortiment');
  }
  records.bakery=Array.from(firms.values()).map(({d,type,audit,brand,urls})=>{
   const label=d.pending?'Weitere Themen ungeprüft':topicText(d);
   return {type,audit,status:audit.status+(d.source?' · '+d.source.slice(-4):''),name:d.pending?d.name+' · '+d.city:brand,region:d.name!==brand?d.name:'',tags:label.split(' · '),topic:label,amount:label,route:d.detail?(d.assortmentOnly?'Sortimentsprüfung':d.source||'Eigenangabe'):'',year:d.pending?'':(d.date||window.BAKERY_RESEARCH.date),
    detail:d.pending?'Weitere Nachhaltigkeitsangaben noch nicht geprüft.':d.detail||(d.tag==='O'?'Keine eindeutig zuordenbare Unternehmensseite auswertbar.':'Auf den geprüften Seiten wurde kein eindeutiger Hinweis gefunden.'),hint:!!d.detail,
    links:Array.from(urls,([url,l])=>[l,url])};
  }).sort((a,b)=>a.name.localeCompare(b.name,'de'));
  for(const b of tabs)b.onclick=()=>switchTo(b.dataset.fund);
  status.onchange=topic.onchange=evidence.onchange=search.oninput=render;
  $('supportCSV').onclick=csv;
  switchTo('water');
 }
 return {init,forPoint,searchText,card,switchTo};
})();
