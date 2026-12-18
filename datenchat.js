'use strict';
(()=>{
 const T=Transfer, specs=T.specs, map=$('map'), view=$('mapView'), wrap=map.parentElement;
 const el=(tag,cls,label)=>{
  const e=document.createElement(tag);if(cls)e.className=cls;if(label!=null)e.textContent=label;return e;
 };
 function button(label,fn,cls=''){
  const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;
 }
 const toggle=button('Datenchat',()=>show(true),'dc-toggle');
 toggle.setAttribute('aria-controls','datenchat');toggle.setAttribute('aria-expanded','false');
 const panel=el('aside','dc-panel');panel.id='datenchat';panel.hidden=true;
 panel.setAttribute('aria-label','Datenchat zur Karte');
 panel.innerHTML='<div class="dc-head"><strong>Datenchat</strong><button type="button" class="dc-reset">Neuer Chat</button><button type="button" class="dc-close" aria-label="Chat schließen">×</button></div>'+
 '<div class="dc-log" role="log" aria-label="Fragen und Antworten" aria-live="polite"></div>'+
 '<form class="dc-form"><label class="dc-check"><input type="checkbox" checked> Aktive Kartenfilter berücksichtigen</label>'+
 '<div class="dc-box"><input type="text" aria-label="Frage zu den Kartendaten" placeholder="Frage zur Karte …" maxlength="250" autocomplete="off"><button type="submit" aria-label="Frage senden">↑</button></div>'+
 '<small>Lokal im Browser · Kein Versand der Fragen</small></form>';
 wrap.append(toggle);view.append(panel);
 const log=panel.querySelector('.dc-log'),form=panel.querySelector('form'),input=form.querySelector('input[type=text]'),check=form.querySelector('input[type=checkbox]');
 const mobile=()=>matchMedia('(max-width: 1020px)').matches;
 let previous=null;
 function show(open){
  panel.hidden=!open;toggle.hidden=open;toggle.setAttribute('aria-expanded',String(open));
  view.classList.toggle('dc-open',open);
  if(!open)toggle.focus({preventScroll:true});else if(!mobile())input.focus({preventScroll:true});
 }
 panel.querySelector('.dc-close').onclick=()=>show(false);
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();show(false)}});
 const norm=s=>s.toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/\p{M}/gu,'')
  .replace(/wasserschutzgebiet\w*/g,'wsg').replace(/naturschutzgebiet\w*/g,'nsg')
  .replace(/ackerflach\w*|ackerland\w*/g,'acker').replace(/hektar/g,'ha')
  .replace(/[^a-z0-9%]+/g,' ').trim();
 const fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
 const states=()=>window.ATLAS_DE?.states||[];
 const unitLabel=()=>D.municipal?'Gemeinden':'Kreise';
 const basisNames={wsg:'WSG',nsg:'NSG',either:'WSG oder NSG'};
 function title(k){
  if(k==='overlapHa'||k==='overlapShare')return 'Acker in WSG und NSG · Schnittmenge';
  for(const [code,abbr] of Object.entries(basisNames)){
   if(k===code+'Ha')return 'Ackerfläche im '+abbr;
   if(k===code+'Share')return 'Anteil der Ackerfläche '+(D.municipal?'der Gemeinde':'des Kreises')+' im '+abbr;
   if(k===code+'Land')return code==='either'?'Ackeranteil an der Schutzfläche (WSG oder NSG)':'Ackeranteil an der '+abbr+'-Fläche';
  }
  return specs[k].title;
 }
 // Nearest-neighbour text classifier. The labelled examples and catalogue are local.
 // Character trigrams tolerate spelling variants. Rare features get higher IDF weights.
 const examples={
  wsgHa:['acker im wsg','acker in wsg','acker im wsg in ha','wsg acker','acker im wasserschutz'],
  wsgShare:['kreisacker im wsg','anteil acker im wsg','anteil der acker im wsg','anteil des acker im wsg','acker im wsg in prozent'],
  wsgLand:['ackeranteil an der wsg flache','anteil der wsg flache mit acker','ackeranteil im wsg'],
  nsgHa:['acker im nsg','acker in nsg'],nsgShare:['anteil acker im nsg','kreisacker im nsg'],nsgLand:['ackeranteil im nsg'],
  arableShare:['ackeranteil','anteil acker','acker im kreis','acker in der gemeinde','ackeranteil im kreis'],
  agShare:['landwirtschaftsanteil','landwirtschaftliche flache'],perHead:['einkommen','einkommen pro kopf','pro kopf einkommen','durchschnittseinkommen','verfugbares einkommen'],
  disposable:['gesamteinkommen'],population:['einwohner','einwohnerzahl','bevolkerung'],density:['einwohnerdichte','bevolkerungsdichte','einwohner pro km2'],
  farmAPct:['psm messstellen','psm belastung messstellen','anteil belasteter messstellen','psm messstellen im grundwasser','wirkstoffe und relevante metaboliten'],
  farmBPct:['nicht relevante metaboliten','nrm messstellen'],pesticides:['psm im grundwasser','grundwasser psm'],
  organicShare:['bioanteil','bioanteile','bio anteil','okoanteil','okoflachenanteil','okologischer landbau','anteil okolandbau','bioanteil im kreis'],
  nitrate:['nitrat','nitratbelastung','nitrat im grundwasser','nitratbelastung im grundwasser'],
  yield5:['winterweizenertrag','ertrag winterweizen','winterweizen ertrag','weizenertrag'],
  overallRank:['gesamtplatz','gesamtwertung','nocsps ranking','nocsps eignung','gesamtrang','nocsps'],
  grain:['getreideanteil'],maize:['mais','maisanteil'],farmSize:['betriebsgrosse'],farms:['zahl der betriebe']
 };
 for(const b of Regional.bases){
  for(const [field,terms] of Object.entries({
   wheatArable:['winterweizen','winterweizenanteil','ww'],ryeArable:['winterroggen','roggen'],
   speltMixArable:['dinkel und triticale','winterdinkel und triticale'],breadArable:['backgetreide','weizen und winterroggen'],
   rootsArable:['hackfruchte und raps','kartoffeln zuckerruben und raps'],risk:['erosion','erosionsrisiko','wassererosion'],
   clay:['schwere boden','tonboden'],eitherRisk:['erosion oder ton'],fusDensityWheat:['fusarien','fusarium','krankheitsdruck','fusariendruck']
  })){
   const key=b.keys[field];if(!specs[key])continue;
   examples[key]=terms.flatMap(t=>[t+' im '+b.short,...(b.id==='COUNTY'?[t]:[])]);
  }
 }
 const catalogue=Object.keys(specs).filter(k=>!['none','middle','upper'].includes(k));
 function train(){
  const grams=s=>new Set(s.split(' ').flatMap(w=>{
   const padded=' '+w+' ';return Array.from({length:w.length},(_,i)=>padded.slice(i,i+3));
  }));
  const docs=[],df=new Map();
  for(const k of catalogue){
   for(const text of new Set([specs[k].title,...(examples[k]||[])].map(norm))){
    const set=grams(text);docs.push({k,text,set});
    for(const g of set)df.set(g,(df.get(g)||0)+1);
   }
  }
  const weight=g=>Math.log((1+docs.length)/(1+(df.get(g)||0)))+1;
  const sum=set=>Array.from(set).reduce((a,g)=>a+weight(g),0);
  for(const doc of docs)doc.size=sum(doc.set);
  return text=>{
   const query=grams(text),size=sum(query),scores=new Map();
   for(const doc of docs){
    let shared=0;for(const g of doc.set)if(query.has(g))shared+=weight(g);
    const score=2*shared/(size+doc.size);
    if(score>(scores.get(doc.k)||0))scores.set(doc.k,score);
   }
   return [...scores].sort((a,b)=>b[1]-a[1]);
  };
 }
 let predict;
 function metric(text){
  if(!text)return {};
  const pair=/\bwsg\b/.test(text)&&/\bnsg\b/.test(text);
  if(pair&&/\backer\b|kreisacker/.test(text)&&!/(weizen|roggen|raps|erosion)/.test(text)){
   if(!/\b(und|oder|schnittmenge)\b/.test(text))return {};
   return {key:(text.includes('oder')?'either':'overlap')+(/anteil|%|prozent|kreisacker/.test(text)?'Share':'Ha')};
  }
  const area=text.match(/\b(wsg|nsg)\b/)?.[1];
  if(area&&/acker/.test(text)&&!text.replace(/\b(wsg|nsg|im|in|am|vom|an|mit|der|das|des|dem|die|den|von|als|kreises|gemeinde|bezogen|auf|gesamten?|%|prozent|ha|acker|ackeranteil|gemeindeacker|kreisacker|anteil|flache|absolut|absoluter|relativ|prozentual\w*)\b|%/g,'').trim()){
   if(/ackeranteil|(?:wsg|nsg) flache/.test(text)&&!/\bha\b/.test(text))return {key:area+'Land'};
   return {key:area+(/anteil|%|prozent|kreisacker|gemeindeacker|relativ/.test(text)?'Share':'Ha')};
  }
  predict??=train();
  const options=predict(text),[key,score]=options[0]||[];
  if(score>=.72&&score-(options[1]?.[1]||0)>.045)return {key};
  return {suggest:options.filter(([,score])=>score>.42).slice(0,3).map(([k])=>k)};
 }
 function scopeOf(text){
  const found=[];
  const names=[...states().map(s=>[norm(s.name),s.id]),['nrw','state:05'],['bawu','state:08'],['bw','state:08'],['deutschland','DE'],['bundesweit','DE'],['deutschlandweit','DE']];
  for(const [name,id] of names.sort((a,b)=>b[0].length-a[0].length)){
   const re=new RegExp('\\b'+name+'\\b','g');
   if(re.test(text)){found.push(id);text=text.replace(re,' ')}
  }
  return {text,ids:[...new Set(found)]};
 }
 function scopeName(id){return id==='DE'?'Deutschland':id?states().find(s=>s.id===id)?.name:GeoScope.name()}
 const areaKeys=k=>Object.keys(basisNames).find(s=>[s+'Ha',s+'Share',s+'Land'].includes(k));
 const mapStamp=()=>[KreisRang.gated,KreisRang.selected.join(','),KreisRang.weights.join(','),D.root,!!D.municipal,state.definition,$('landChoice').value,$('districtChoice').value].join('|');
 // Only match complete names. Keep both records when city and county share a name.
 let directory,source;
 function places(text){
  if(D.municipal)return {text,selected:[]};
  if(source!==D.counties){
   source=D.counties;directory=new Map();
   for(const c of source){
    const key=norm(c.name);
    if(!directory.has(key))directory.set(key,[]);
    directory.get(key).push(c);
   }
  }
  const selected=[];
  for(const name of [...directory.keys()].sort((a,b)=>b.length-a.length)){
   const offset=(' '+text+' ').indexOf(' '+name+' ');
   if(offset<0)continue;
   const prefix=text.slice(0,offset),kind=prefix.match(/\b(landkreis|stadt|stadtkreis|kreisfreie stadt|kreis)\s+$/)?.[1];
   const entries=directory.get(name).filter(c=>!kind||(/stadt/.test(kind)===/stadt/i.test(c.kind)));
   if(!entries.length)return {text,selected:[],error:'Für diese Gebietsart liegt kein passender Eintrag vor.'};
   selected.push(...entries);text=prefix.slice(0,prefix.length-(kind?kind.length+1:0))+' '+text.slice(offset+name.length);
  }
  return {text,selected};
 }
 // Explicitly named counties use the fixed national ranking, even across state borders.
 const rankNorm=s=>norm(s).replace(/\ba d\b/g,'an der').replace(/\bi d\b/g,'in der');
 let rankNames;
 function rankQuestion(raw){
  const text=rankNorm(raw);
  const why=/\b(warum|wieso|weshalb|woran|wodurch|wie kommt|wie ergibt|wie schneidet|wie gut|wie schlecht|erklar\w*|begrund\w*|einordnung|geeignet|ungeeignet|abschneid\w*)\b/.test(text);
  const compare=/\b(vergleich\w*|kreisvergleich|unterschied\w*|unterscheid\w*|gegenuber\w*|vs|versus|besser als|schlechter als|gegen)\b/.test(text);
  const ranking=/\b(platz\w*|rang\w*|gesamtplatz|gesamtrang|ranking|eignung|nocsps|kriterien|abschneiden|schneidet)\b/.test(text);
  const singleMetric=/\b(acker|einkommen|einwohner\w*|bevolkerungsdichte|psm|nitrat\w*|weizen|winterweizen\w*|roggen|winterroggen|anteil|hektar|ertrag\w*)\b/.test(text);
  const follow=previous?.rankIds&&previous.stamp===mapStamp()&&/^(und |mit |dagegen |im vergleich )/.test(text);
  if(!why&&!compare&&!ranking&&!follow&&!/\bund\b/.test(text))return;
  if(!why&&!compare&&!follow&&/\b(top|flop|median|mittelwert|hochsten|niedrigsten)\b/.test(text))return;
  if(singleMetric&&!ranking&&!why&&!follow&&!compare)return;
  const atlas=window.ATLAS_DE;
  if(!atlas)return;
  if(!rankNames){
   const names=new Map();
   for(const c of atlas.counties){
    const key=rankNorm(c.name);
    if(!names.has(key))names.set(key,[]);
    names.get(key).push(c);
   }
   rankNames=[...names].sort(([a],[b])=>b.length-a.length);
  }
  const matches=[];
  let rest=' '+text+' ';
  for(const [name,entries] of rankNames){
   for(let at;(at=rest.indexOf(' '+name+' '))>=0;){
   const end=at+name.length+1;
   const prefix=rest.slice(0,at).match(/ (landkreis|stadtkreis|kreisfreie stadt|stadt|kreis)$/)?.[1];
   const kind=prefix||rest.slice(end).match(/^ (landkreis|stadt|kreis|stadtkreis)\b/)?.[1];
   const choices=entries.filter(c=>!kind||kind.includes('stadt')===/stadt/i.test(c.kind));
   matches.push({at,ids:choices.map(c=>c.id)});
   rest=rest.slice(0,at)+' '.repeat(name.length+1)+rest.slice(end);
   }
  }
  matches.sort((a,b)=>a.at-b.at);
  const current=atlas.counties.find(c=>c.id===state.region);
  const slots=matches.map(m=>m.ids);
  if(!ranking&&!why&&!compare&&!follow&&slots.length!==2)return;
  if(!why&&!compare&&!follow&&slots.length===0&&!/^(gesamtplatz|ranking|platzierung|gesamtrang)$/.test(text))return;
  if(!ranking&&!compare&&!follow&&why&&!slots.length&&!current&&!/platz|rang|kreis/.test(text))return;
  if(!compare&&!why&&!ranking&&singleMetric)return;
  if(!compare&&!why&&!follow&&ranking&&slots.length===1&&singleMetric)return;
  if(!compare&&!why&&!ranking&&!follow&&rest.trim().replace(/\s+/g,' ')!=='und')return;
  if(!matches.length&&current&&/\b(dies\w*|hier|ausgewahlt\w*|aktuell\w*|mein\w*|der kreis|dieser kreis|mein kreis|er|sie)\b/.test(text))slots.push([current.id]);
  if(slots.length===1&&(compare||follow)&&/\b(mit|gegen|als|und|gegenuber|dazu|dagegen)\b/.test(text)){
   const ref=previous?.stamp===mapStamp()?previous.rankIds?.[0]:null;
   const first=ref||current?.id;
   if(first&&!slots[0].includes(first)&&(/^(und |mit |vergleiche (ihn|sie|diesen|den ausgewahlten|diesen kreis) |im vergleich |wie (ist|schneidet) .*dagegen)/.test(text)||/\b(dies\w*|ausgewahlt\w*)\b/.test(text)))slots.unshift([first]);
  }
  if(!slots.length&&previous?.rankIds&&previous.stamp===mapStamp()&&/^(warum|wieso|weshalb)$/.test(text))slots.push(...previous.rankIds.map(id=>[id]));
  if(slots.length>2)return {error:'Für den direkten Vergleich bitte genau zwei Kreise nennen.'};
  if(!slots.length)slots.push([]);
  if(compare&&slots.length===1)slots.push([]);
  return {rankSlots:slots,stamp:mapStamp()};
 }
 function parse(raw){
  const rank=rankQuestion(raw);if(rank)return rank;
  const scope=scopeOf(norm(raw).replace(/\b(top|flop)(?=\d)/g,'$1 ')),ids=scope.ids;
  const locations=places(scope.text);
  if(locations.error)return {error:locations.error};
  const {selected}=locations;
  const text=locations.text.replace(/\s+/g,' ').trim();
  if(ids.length>1)return {error:'Für den Vergleich bitte ein Bundesland oder Deutschland wählen.'};
  if(/\b(gemeinden?|kommunen?|stadte)\b/.test(text)&&!D.municipal)return {error:'Für einzelne Gemeinden unter „Orientierung“ die Auswertungsebene „Gemeinden und Städte“ wählen.'};
  if(/\b(landkreise|kreise|stadtkreise)\b/.test(text)&&D.municipal)return {error:'Für den Kreisvergleich unter „Orientierung“ auf „Land- und Stadtkreise“ wechseln.'};
  if(/[<>≥≤=]/.test(raw)||/\b(mindestens|hochstens|mehr als|weniger als|uber \d+|unter \d+|ab \d+|zwischen|ausser|ohne|bundeslander|warum|wieso|weshalb|wie viele|summe)\b/.test(text))return {error:'Für eine Erklärung bitte einen Kreis nennen, etwa „Warum liegt Pinneberg auf Platz 1?“. Für eine Kennzahl ein Kriterium wählen.'};
  const words=['null','eins','zwei','drei','vier','funf','sechs','sieben','acht','neun','zehn'];
  const count=text.match(/(?:^|\b(?:top|flop|letzten|ersten|die|niedrigsten?|hochsten?|kleinsten?|grossten?) )(\d+|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn)\b/)||text.match(/\b(\d+|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn) (?:regionen|kreise|landkreise|gemeinden|besten|hochsten|grossten|niedrigsten|kleinsten)\b/);
  const n=count?(words.includes(count[1])?words.indexOf(count[1]):Number(count[1])):null;
  if(n!==null&&(n<1||n>50))return {error:'Bitte eine Anzahl von 1 bis 50 wählen.'};
  const low=/\b(flop|niedrig\w*|gering\w*|kleinst\w*|wenigst\w*|letzten|aufsteigend)\b/.test(text);
  const high=/\b(top|hoch\w*|reichst\w*|grosst\w*|meist\w*|best\w*|absteigend)\b/.test(text);
  const calc=/\bmedian\b/.test(text)?'median':/\b(mittelwert|durchschnitt|durchschnittlich)\b/.test(text)?'avg':/\b(was bedeutet|was heisst|was ist|definition|wie wird|erklare)\b/.test(text)?'info':null;
  let clean=(count?text.replace(count[0],count[0].replace(count[1],'')):text)
   .replace(/\b(wie viel|wie hoch|wie gross|betragt|vergleiche|vergleich|gegenuber|auf welchem platz|liegt|welchen platz|belegt|am|ganz)\b/g,' ')
   .replace(/\b(was bedeutet|was heisst|was ist|wie wird|berechnet|erklare|definition|median|mittelwert|durchschnitt|durchschnittlich|kannst|du|zeigen|nenne|gib|zeige|zeig|ermittle|liste|finde|welch\w*|mir|bitte|haben|hat|mit|nach|aufsteigend|absteigend|nur|davon|jetzt|dann|noch|mal|auch|wo|gibt|es|sind|ist|es|das|fur|die|der|dem|des|den|regionen?|landkreise?|stadtkreise?|kreise|gemeinden|kommunen|gebiete|beim|zum|kriterium|indikator|wert\w*|top|flop|ersten|letzten|hoch\w*|grosst\w*|meist\w*|besten|niedrig\w*|gering\w*|kleinst\w*|wenigst\w*)\b/g,' ')
   .replace(/\s+/g,' ').trim().replace(/^(?:(?:und|im|in|von|aus|an)(?: |$))+| (an|in|aus|fur|von|im)$/g,'').trim();
  if(selected.length)clean=clean.replace(/\b(und|in|im|fur|aus|von|bei|zu)$/,'').trim();
  const prev=previous?.key&&previous.stamp===mapStamp()?previous:null;
  const shorthand=/^(und |in |als )*(ha|%|prozent|prozentual|absolut)$/.test(clean);
  const follow=prev&&(!clean||shorthand)&&(ids.length||selected.length||count||calc||low||high||shorthand);
  let {key,suggest}=metric(clean);
  if(follow){
   key=prev.key;
   if(shorthand){
    const base=areaKeys(key);
    if(!base)return {error:'Einheitenwechsel für Ackerflächen im WSG oder NSG verfügbar.'};
    key=base+(/ha|absolut/.test(clean)?'Ha':'Share');
   }
  }
  const opts={key,id:ids[0]??(follow?prev.id:null),n:n??(follow?prev.n:5),low:low||(!high&&follow?prev.low:false),calc:calc||(!count&&!low&&!high&&follow?prev.calc:null),stamp:mapStamp(),
   selected:shorthand&&follow?prev.selected:selected, rural:/\blandkreise\b/.test(text)||Boolean(follow&&prev.rural&&!/\bkreise\b/.test(text))};
  if(!key)return {...opts,suggest,error:'Kriterium nicht eindeutig. Bitte ein einzelnes Kriterium auswählen oder die Frage präzisieren.'};
  return opts;
 }
 const mask=svgEl('svg',{'aria-hidden':'true',class:'dc-overlay'});
 const removeMarks=button('Markierung entfernen ×',clearMarks,'dc-clear');
 wrap.append(mask,removeMarks);clearMarks();
 function clearMarks(){mask.replaceChildren();mask.hidden=true;removeMarks.hidden=true}
 function syncView(){if(mask.childElementCount)mask.setAttribute('viewBox',map.getAttribute('viewBox'))}
 new MutationObserver(syncView).observe(map,{attributes:true,attributeFilter:['viewBox']});
 function locate(items,stamp){
  if(mapStamp()!==stamp){toast('Kartenauswahl geändert. Frage bitte erneut stellen.');return}
  clearMarks();
  const x=Math.min(...items.map(c=>c.bounds[0])),y=Math.min(...items.map(c=>c.bounds[1]));
  const right=Math.max(...items.map(c=>c.bounds[0]+c.bounds[2])),bottom=Math.max(...items.map(c=>c.bounds[1]+c.bounds[3]));
  for(const c of items){
   const attrs={d:c.path,'fill-rule':'evenodd','vector-effect':'non-scaling-stroke','stroke-linejoin':'round'};
   mask.append(svgEl('path',{...attrs,stroke:'#fff','stroke-width':5,fill:'none'}),
    svgEl('path',{...attrs,stroke:'#973600','stroke-width':2.5,fill:'#ff953a','fill-opacity':.42}));
  }
  removeMarks.hidden=false;mask.hidden=false;setView(padded([x,y,right-x,bottom-y],.14));syncView();
  if(mobile()){show(false);wrap.scrollIntoView({block:'nearest'})}
 }
 function note(box,text){box.append(el('p','dc-note',text))}
 function picker(box,q){
  const select=el('select');select.setAttribute('aria-label','Kriterium für die Auswertung');
  select.append(new Option('Kriterium auswählen …',''));
  for(const [group,keys] of Regional.catalogue(specs)){
   const g=el('optgroup');g.label=group;
   for(const k of keys)if(catalogue.includes(k)&&!(D.municipal&&MunicipalData.countyValue(k)))g.append(new Option(title(k)+' · '+specs[k].unit,k));
   if(g.children.length)select.append(g);
  }
  select.onchange=()=>{
   const k=select.value;if(!k)return;
   submit(title(k),{...q,error:null,key:k,stamp:mapStamp()});select.value='';
  };
  box.append(select);
 }
 function rankAnswer(box,q){
  if(q.stamp!==mapStamp())return note(box,'Kartenauswahl geändert. Bitte die Frage erneut stellen.');
  if(!KreisRang.indices.length)return note(box,'Für eine Rangliste mindestens ein Kriterium wählen.');
  const data=KreisRang.data();
  if(!data)return note(box,'Die Rangdaten sind unvollständig. Bitte die Karte neu laden.');
  const {all,rows,size}=data;
  const indices=KreisRang.indices.length?KreisRang.indices:[0,1,2,3,4];
  const slots=q.rankSlots;
  function label(c){
   return (rankNames?.some(([,list])=>list.length>1&&list.includes(c))?
    (/stadt/i.test(c.kind)?'Stadt ':'Landkreis '):'')+c.name;
  }
  if(slots.some(ids=>ids.length!==1)||slots[0][0]===slots[1]?.[0]){
   box.append(el('strong','dc-heading',slots.length===2?'Zwei Kreise vergleichen':'Platzierung erklären'));
   if(slots.some(ids=>ids.length>1))note(box,'Name mehrfach vergeben. Bitte Stadt oder Landkreis auswählen.');
   const selects=slots.map((ids,i)=>{
    const sel=el('select');sel.setAttribute('aria-label','Kreis '+(i+1));
    sel.append(new Option('Kreis '+(i+1)+' auswählen …',''));
    const options=ids.length>1?ids.map(id=>rows.get(id)):all;
    for(const {c} of [...options].sort((a,b)=>a.c.name.localeCompare(b.c.name,'de')))sel.append(new Option(c.name+' · '+c.kind,c.id));
    sel.value=ids.length===1?ids[0]:'';
    box.append(sel);return sel;
   });
   const go=button(slots.length===2?'Vergleichen':'Platzierung erklären',()=>{
    const ids=selects.map(s=>s.value);
    submit(ids.map(id=>label(rows.get(id).c)).join(' und '),{rankSlots:ids.map(id=>[id]),stamp:q.stamp});
   },'dc-mark');
   function valid(){go.disabled=selects.some(s=>!s.value)||new Set(selects.map(s=>s.value)).size!==selects.length}
   selects.forEach(s=>s.onchange=valid);valid();box.append(go);return;
  }
  const picked=slots.map(([id])=>{const r=rows.get(id);return {...r,label:label(r.c)}});
  const names=picked.map(r=>r.label);
  previous={rankIds:picked.map(r=>r.c.id),stamp:q.stamp};
  const pair=picked.length===2;
  box.append(el('strong','dc-heading',pair?names.join(' und '):names[0]+' · '+(picked[0].place?'Platz '+picked[0].place+' von '+size:'ohne Gesamtplatz')));
  const desc=KreisRang.summary(picked,size,fmt);
  if(desc)box.append(el('p','dc-summary',desc));
  for(const r of picked)if(r.reason)note(box,r.label+' ist nicht in der Rangliste. '+r.reason);
  const grid=el('table','dc-profile');
  grid.setAttribute('aria-label','Bundesweite Platzierung nach ausgewählten Kriterien');
  const head=grid.createTHead().insertRow();
  for(const title of pair?['Kriterium',...names]:['Kriterium','Wert','Rang']){
   const cell=el('th','',title);cell.scope='col';head.append(cell);
  }
  const body=grid.createTBody();
  function line(label,values,ranks){
   const tr=body.insertRow(),th=el('th','',label);th.scope='row';tr.append(th);
   values.forEach((value,i)=>{
    const cell=tr.insertCell();cell.textContent=value;
    if(ranks&&pair)cell.append(el('small','',ranks[i]?'Rang '+fmt(ranks[i]):'ohne Rang'));
    if(ranks&&!pair)tr.insertCell().textContent=ranks[i]?fmt(ranks[i]):'–';
   });
  }
  if(pair)line('Platz von '+size,picked.map(r=>r.place||'–'));
  KreisRang.criteria.forEach(([title,unit],i)=>{
   if(!indices.includes(i))return;
   const values=picked.map(r=>{
    const v=r.values[i];
    if(!Number.isFinite(v))return 'k. A.';
    const str=fmt(v)+' '+unit;
    return i===2&&r.base?str+' ('+r.hits+'/'+r.base+')':str;
   });
   line(KreisRang.arrow(i)+' '+title,values,picked.map(r=>r.ranks[i]));
  });
  const avg=body.insertRow();avg.className='dc-mean';
  const th=el('th','',KreisRang.uniform?'Rangmittel':'Gewichtetes Rangmittel');th.scope='row';avg.append(th);
  for(const r of picked){
   const td=avg.insertCell();td.textContent=r.place?fmt(r.mean):'–';if(!pair)td.colSpan=2;
  }
  box.append(grid);
  if(indices.includes(2))for(const r of picked){
   if(r.values[2]==null)note(box,r.label+' · PSM-Daten fehlen.'+(r.place?' Für den Rang zählt der Ersatzwert 0 %.':''));
   else if(r.base===1)note(box,r.label+' · Nur eine auswertbare PSM-Messstelle.');
   else if(r.hits===0)note(box,r.label+' · Keine der '+r.base+' erfassten Messstellen lag über der PSM-Schwelle.');
  }
  if(picked.some(r=>r.place))note(box,KreisRang.description()+(indices.includes(2)?' · Ein hoher PSM-Anteil zählt als Hinweis auf Handlungsbedarf.':''));
  const local=!D.municipal?picked.map(r=>D.counties.find(c=>c.id.slice(-5)===r.c.id.slice(-5))):[];
  if(check.checked){
   const info=T.exportInfo().search;
   if(D.municipal||D.root!=='DE'||state.definition!=='lbm'||info.rules.length||$('landChoice').value!=='DE'){
    note(box,'Bundesweite Rangfolge · unabhängig von Kartenausschnitt und weiteren Filtern.');
   }
  }
  const details=el('details');details.append(el('summary','','Berechnung & Datengrundlage'));
  note(details,'Bei Bioanteil, Nitrat und Fusarien stehen niedrigere Werte vorn, sonst höhere. Gleiche Werte teilen sich den mittleren Rang. Jeder Einzelrang zählt entsprechend seinem Gewicht. Das kleinste Rangmittel ergibt Platz 1. Die Rangliste dient der regionalen Partnersuche. Sie sagt nichts über die Eignung einzelner Felder aus.');
  if(KreisRang.gated)note(details,'Vorauswahl · '+KreisRang.gateLabel+'. Nur vollständig bewerteter Winterweizen. Kein zusätzliches Gewicht.');
  if(KreisRang.selected.includes(KreisRang.fusKey))note(details,'Fusarienrisiko nach JKI 1999 · Anteil stark oder sehr stark gefährdeter Winterweizenfläche im WSG (DLR 2025). Nur vollständig bewertete Kreise. Keine aktuelle Prognose.');
  if(data.psmMissing)note(details,'Für '+data.psmMissing+' Kreise ohne PSM-Messdaten gilt in der Kombination der Ersatzwert 0 %.');
  note(details,'Acker im WSG · LBM 2021. Getreideanteil · Winter- und Sommerweizen sowie Winterroggen an den kartierten Ackerkulturen im WSG (DLR 2025). Dinkel ist nicht getrennt von Triticale erfasst.');
  note(details,'PSM · Anteil der Grundwassermessstellen mit mindestens einem Einzelwert über 0,1 µg/l für Wirkstoffe oder relevante bzw. potenziell relevante Metaboliten (FARM 1973–2021). In Klammern stehen auffällige und auswertbare Stellen. Kein Nachweis einer aktuellen Trinkwasserbelastung.');
  note(details,'Verfügbares Einkommen 2024 · Bevölkerungsdichte 2023. Stand der Rangliste 17.12.2026.');
  box.append(details);
  if(local.length&&local.every(Boolean))box.append(button('Auf Karte markieren',()=>locate(local,q.stamp),'dc-mark'));
  if(!pair)box.append(button('Mit anderem Kreis vergleichen',()=>submit(names[0]+' vergleichen',{rankSlots:[slots[0],[]],stamp:q.stamp}),'dc-suggest'));
 }
 function answer(box,q){
  if(q.rankSlots)return rankAnswer(box,q);
  const {key:k,id,n,low,calc,stamp}=q;
  if(q.error){
   note(box,q.error);
   if(q.suggest){
    for(const s of q.suggest)box.append(button(title(s),()=>submit(title(s),{...q,key:s,error:null}),'dc-suggest'));
    picker(box,q);
   }
   return;
  }
  if(stamp!==mapStamp())return note(box,'Kartenauswahl geändert. Bitte die Frage erneut stellen.');
  const spec=specs[k],unit=spec.unit.startsWith('%')?'%':spec.unit,area=areaKeys(k);
  if(D.municipal&&MunicipalData.countyValue(k))return note(box,'„'+title(k)+'“ liegt nur auf Kreisebene vor. Unter „Orientierung“ auf „Land- und Stadtkreise“ wechseln.');
  if(D.root==='BW'&&id&&id!=='state:08')return note(box,'Die aktuelle Landesdatenquelle umfasst nur Baden-Württemberg. Für andere Länder zuerst die Bundesdaten auswählen.');
  const basis=area?basisNames[area]:null;
  const land=area?(k.endsWith('Share')?'Ackerfläche im '+basis+' ÷ gesamte Ackerfläche '+(D.municipal?'der Gemeinde':'des Kreises'):k.endsWith('Land')?'Acker im '+basis+' ÷ gesamte Schutzgebietsfläche ('+basis+')':'Acker innerhalb der Schutzgebiete ('+basis+') in Hektar'):null;
  const info=land||spec.hint||spec.unit;
  const display=title(k).replace(/ · ha$/,'');
  const label=display+' · '+T.metricYear(k);
  if(calc==='info'){box.append(el('strong','',label));note(box,info);return}
  const search=check.checked?T.exportInfo().search:{valid:true,rules:[]};
  if(!search.valid)return note(box,'Ein Kartenfilter ist unvollständig. Grenze ergänzen oder „Aktive Kartenfilter berücksichtigen“ abwählen.');
  const pool=!id||D.root==='BW'?GeoScope.counties():id==='DE'?D.counties:D.counties.filter(c=>c.state_id===id.slice(6));
  const all=q.rural?pool.filter(c=>!/stadt/i.test(c.kind)):pool;
  const rows=[];let missing=0,unknown=0;
  for(const c of all){
   const status=RegionSearchCore.status(search.rules,key=>T.value(c,key));
   if(status!=='match'){if(status==='unknown')unknown++;continue}
   const value=T.value(c,k);
   if(Number.isFinite(value))rows.push({c,value});else missing++;
  }
  const asc=k==='overallRank'?!low:low;
  rows.sort((a,b)=>(asc?1:-1)*(a.value-b.value)||a.c.name.localeCompare(b.c.name,'de')||a.c.id.localeCompare(b.c.id));
  const total=rows.length;
  const named=q.selected?.length,listed=named?rows.filter(r=>q.selected.includes(r.c)):rows;
  if(named&&calc)return note(box,'Für einzelne Kreise bitte den Namen und das Kriterium angeben. Median und Mittelwert beziehen sich auf das gesamte Suchgebiet.');
  previous={...q};
  const text=named?'Einzelwerte':calc==='avg'?'Mittelwert':calc==='median'?'Median':!total?'Keine Werte':low?'Niedrigste '+Math.min(n,total):'Top '+Math.min(n,total);
  box.append(el('strong','dc-heading',text+' · '+display));
  note(box,[scopeName(id),q.rural?'Landkreise':unitLabel(),T.metricYear(k),search.rules.length?search.rules.length+' Filter':'ohne Filter'].join(' · '));
  if(named){
   note(box,'Platz unter '+total+' Kreisen mit Wert · '+(asc?'aufsteigend':'absteigend'));
   for(const c of q.selected)if(!listed.some(r=>r.c===c))note(box,c.name+' ('+c.kind+') · '+(!all.includes(c)?'außerhalb des gewählten Gebiets oder Kreistyps':!Number.isFinite(T.value(c,k))?'kein Wert vorhanden':'nicht in der Filterauswahl'));
  }
  if(area){
   const choices=el('div','dc-choices');
   for(const [suffix,caption] of [['Ha','Hektar'],['Share','% der Ackerfläche'],['Land','% der Schutzfläche']]){
    const target=area+suffix;
    const b=button(caption,()=>submit(caption,{...q,key:target}));b.setAttribute('aria-pressed',String(target===k));b.disabled=target===k;choices.append(b);
   }
   box.append(choices);note(box,info);
  }else if(spec.unit.startsWith('% '))note(box,spec.unit);
  if(total&&calc){
   const value=calc==='avg'?rows.reduce((s,r)=>s+r.value,0)/total:(rows[Math.floor(total/2)].value+rows[Math.floor((total-1)/2)].value)/2;
   box.append(el('b','dc-stat',fmt(value)+' '+unit));note(box,'Jede Region zählt gleich.');
  }else if(listed.length){
   const slice=named?listed:rows.slice(0,n),list=el('ol','dc-results');
   for(const row of slice){
    const {c,value}=row,i=rows.indexOf(row);
    const item=el('li'),b=button('',()=>locate([c],stamp));
    const name=el('span','dc-name',c.name);
    name.append(el('small','',c.ags?c.parent.name+' · '+c.ags:[c.kind,states().find(s=>s.id==='state:'+c.state_id)?.name].filter(Boolean).join(' · ')));
    b.append(el('span','dc-rank',i+1+'.'),name,el('b','',fmt(value)+' '+unit));
    b.title=c.name+' auf der Karte zeigen';item.append(b);list.append(item);
   }
   box.append(list,button('Auf Karte markieren',()=>locate(slice.map(r=>r.c),stamp),'dc-mark'));
   if(!named&&rows[n]&&rows[n].value===rows[n-1].value)note(box,'Weitere Regionen mit gleichem Wert. Bei Gleichstand entscheidet die alphabetische Reihenfolge.');
  }else if(!named)note(box,'Keine auswertbaren Regionen. Gebiet, Filter und Datenabdeckung prüfen.');
  note(box,[fmt(total)+' von '+fmt(all.length)+' mit Wert'+(search.rules.length?' und passenden Filtern':''),missing?missing+' ohne Messwert':'',unknown?unknown+' mit offenen Filterdaten':''].filter(Boolean).join(' · '));
  const details=el('details');details.append(el('summary','','Berechnung & Datengrundlage'));
  if(!area)note(details,info);
  if(area||['arableShare','agShare','overlapShare','overlapHa'].includes(k)||k.startsWith('extra_'))note(details,definition().title);
  for(const rule of search.rules)note(details,rule.label);
  note(details,'Sortierung vor Rundung. Fehlende Werte bleiben außen vor. Markierungen gelten nur für die Kartenansicht.');
  box.append(details);
 }
 function submit(raw,query){
  if(!raw.trim())return;
  const question=el('div','dc-question',raw.trim()),box=el('div','dc-answer');
  log.querySelector('.dc-start')?.remove();log.append(question,box);input.value='';clearMarks();
  if(document.body.classList.contains('initial-loading')||$('definition').disabled)note(box,'Die Karte lädt noch. Bitte gleich erneut versuchen.');
  else answer(box,query||parse(raw));
  log.scrollTop+=question.getBoundingClientRect().top-log.getBoundingClientRect().top-10;
  if(!mobile())input.focus({preventScroll:true});
 }
 function start(){
  clearMarks();previous=null;input.value='';log.replaceChildren();
  const intro=el('div','dc-start');
  intro.append(el('h3','','Fragen zu den Kartendaten'),el('p','','Platzierungen erklären, zwei Kreise vergleichen oder einzelne Kennzahlen abfragen.'));
  for(const text of ['Warum liegt Pinneberg auf Platz 1?','Vergleiche Dachau und Birkenfeld','Top 5 Regionen nach Ackerfläche im WSG']){
   intro.append(button(text,()=>submit(text),'dc-suggest'));
  }
  intro.append(button('Kreise selbst auswählen',()=>submit('Zwei Kreise vergleichen',{rankSlots:[[],[]],stamp:mapStamp()}),'dc-suggest'));
  picker(intro,{n:5,low:false,id:null});
  note(intro,'Anschlussfragen wie „Und in Hessen?“ sind möglich. Der Verlauf bleibt nur bis zum Neuladen oder Zurücksetzen erhalten.');
  log.append(intro);
 }
 panel.querySelector('.dc-reset').onclick=()=>{start();input.focus()};
 form.onsubmit=e=>{e.preventDefault();submit(input.value)};
 window.addEventListener('atlascontext',clearMarks);
 $('resetView').addEventListener('click',clearMarks);
 document.querySelector('.controls').addEventListener('change',clearMarks);
 start();
})();
