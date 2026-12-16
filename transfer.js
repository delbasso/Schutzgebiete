'use strict';
(() => {
const T=window.TRANSFER_DATA;
const bakeryGroups={
 standard:['Bäckereien · konventionell belegt','#905137','K'],
 mixed:['Bäckereien · Bio & konventionell','#b6590d','B'],
 bakery:['Bäckereien · Status offen','#586b78','?'],
 bioGrain:['Nur Bio bei Brot oder Getreide','#82701f','G'],
 organic:['Reine Bio-Bäckereien','#457934','Ö']
};
const groups={...bakeryGroups,mill:['Mühlen','#7253a0','M'],trade:['Agrarhandel','#bb3d57','H'],water:['Wasserversorger','#176ca1','W'],nature:['Naturschutz & Vermittlung','#39713b','N']};
const specs={
 none:{title:'Keine zusätzliche Flächenfärbung'},
 agShare:{title:'Landwirtschaft / Kreisfläche',unit:'%',bins:[15,30,45,60],year:2021},
 arableShare:{title:'Ackerland / Kreisfläche',unit:'%',bins:[10,20,35,50],year:2021},
 overlapShare:{title:'Ackerland in Natur- ∩ Wasserschutzgebiet',unit:'% des Ackerlands',bins:[.1,1,3,7],year:2021},
 overlapHa:{title:'Ackerland in Natur- ∩ Wasserschutzgebiet · ha',unit:'ha',bins:[10,100,500,1500],year:2021},
 grain:{title:'Getreide inkl. Körnermais und CCM / Ackerland',unit:'%',bins:[25,40,55,70],year:2020},
 maize:{title:'Maisanteil am Ackerland',unit:'%',bins:[5,15,25,40],year:2020},
 grainMaize:{title:'Getreide + Silomais / Ackerland',unit:'%',bins:[40,55,70,85],year:2020},
 density:{title:'Bevölkerungsdichte',unit:'EW/km²',bins:[75,150,300,1000],year:2023},
 income:{title:'Verfügbares Einkommen pro Kopf 2022',unit:'€/Jahr',bins:[23000,26000,29000,32000],year:2022},
 farmSize:{title:'Durchschnittliche Betriebsgröße',unit:'ha LF/Betrieb',bins:[30,60,100,200],year:2020},
 farms:{title:'Zahl landwirtschaftlicher Betriebe',unit:'Betriebe',bins:[100,500,1000,2000],year:2020},
 middle:{title:'Gemeinden mit Mittelzentrumsfunktion',unit:'Gemeinden',bins:[1,3,5,8],year:2023},
 upper:{title:'Gemeinden mit Oberzentrumsfunktion',unit:'Gemeinden',bins:[1,2,3,4],year:2023}
};
Object.assign(specs,window.ProtectionStats?.specs||{},Regional.specs);
const palette=['#f3f5d8','#cee1c5','#91c3a9','#4f9a88','#1c625a'];
const metricYear=k=>D.municipal&&k==='density'?2025:specs[k]?.year==='land'?definition().year:window.ProtectionStats?.specs[k]?window.ProtectionStats.year(k,definition().year):['agShare','arableShare','overlapShare','overlapHa'].includes(k)?definition().year:specs[k].year;
let metric='none'; let active=new Set(); let filter=''; let drawPending=false;
const cid=id=>id.startsWith('county:')?id:/^\d{5}$/.test(id)?'county:'+id:id;
function value(c,key,scope=D.root,def=definition()){
 if(c.ags){
  if(MunicipalData.countyValue(key))return value(c.parent,key,scope,window.ATLAS_DE.definitions[def.id]);
  if(key==='density')return c.pop/c.km2;
  if(Regional.specs[key])return Regional.municipalValue(c,key,def);
 }
 if(Regional.specs[key])return Regional.value(c.id,key,scope,def);
 if(window.ProtectionStats?.specs[key])return window.ProtectionStats.value(def,c.id,key);
 if(['agShare','arableShare','overlapShare','overlapHa'].includes(key)){
  const rows=def.records[c.id]; if(!rows)return null;
  const r=cat=>rows.find(r=>r.land_category===cat&&r.protection==='BOTH');
  if(key==='overlapHa')return r('ARABLE')?.protected_ha??null;
  const den=key==='overlapShare'?r('ARABLE')?.denominator_ha:r('TOTAL')?.denominator_ha;
  const n=key==='agShare'?r('AGRICULTURE')?.denominator_ha:key==='arableShare'?r('ARABLE')?.denominator_ha:r('ARABLE')?.protected_ha;
  return den>0&&n!=null?100*n/den:null;
 }
 return T.records[cid(c.id)]?.[key]??null;
}
function color(v){return v==null?'url(#transfer-missing)':palette[specs[metric].bins.filter(b=>v>=b).length]}
const box=document.createElement('section');box.id='transferControls';
box.innerHTML=`<label class="field" for="transferMetric">Suchkriterium · Kreisvergleich</label><select id="transferMetric"><option value="none">Keine zusätzliche Kreisfarbe</option>${Regional.options(specs,k=>`<option value="${k}">${esc(specs[k].title)}</option>`)}</select><p id="transferMetricNote" hidden></p><section id="partnerControls"><div class="section-title">Potenzielle Partner <button id="partnerList" class="text-btn">Liste ↗</button></div><div class="partner-grid">${Object.entries(groups).map(([k,[name,col,symbol]])=>`<label class="layer"><span><i class="partner-key" style="--swatch:${col}">${symbol}</i>${name}</span><input type="checkbox" data-partner-group="${k}"${bakeryGroups[k]?' data-baker':''}></label>`).join('')}</div><label class="sr-only" for="partnerSearch">Partner oder Ort suchen</label><input id="partnerSearch" type="search" placeholder="Partner oder Ort suchen"></section>`;
document.querySelector('.controls .section-title').before(box);
const panel=document.createElement('section');panel.id='transferSummary';panel.className='transfer-summary';document.querySelector('.metricPanel').before(panel);
const legend=document.createElement('div');legend.id='transferLegend';legend.className='transfer-legend';$('transferMetric').after(legend);
const controls=document.querySelector('.controls');const orientation=controls.querySelectorAll('fieldset')[2];orientation.classList.add('orientation');orientation.before($('partnerControls'));
const dialog=document.createElement('dialog');dialog.id='transferDialog';dialog.innerHTML='<div class="dialog-head"><h2 id="transferDialogTitle"></h2><button id="transferClose" aria-label="Schließen">✕</button></div><div id="transferDialogBody"></div>';document.body.append(dialog);$('transferClose').onclick=()=>dialog.close();
function show(title,html){$('transferDialogTitle').textContent=title;$('transferDialogBody').innerHTML=html;if(!dialog.open)dialog.showModal()}
const bakeryData=window.BAKERY_NETWORKS;
const partners=[...T.partners,{id:'pbad',type:'water',name:'Badenova Netze',city:'Freiburg im Breisgau',county:'county:08311',isBW:true,x:4157.11,y:2766.11,role:'Wasserschutz und Agrarförderung',precision:'Gemeindepunkt (BKG VG250), kein Brunnenstandort',checked:'2026-12-14',url:'https://www.badenova.de/privatkunden/wasser/wasserschutz-landwirtschaft#foerderungen',contact:'agrarfoerderung@badenovanetze.de'}],byPartnerId=new Map(partners.map(p=>[p.id,p]));
function osmLink(ref){return 'https://www.openstreetmap.org/'+({n:'node',w:'way',r:'relation'})[ref[0]]+'/'+ref.slice(1)}
// Explicitly checked at brand level, never inferred from the sustainability topic alone.
const bakeryEvidence=new Map([
 ["b12",{"name":"Backbord","type":"organic","detail":"Der Betrieb gibt für seine Backwaren 100 % Bio an.","url":"https://www.backbord.de/"}],
 ["b21",{"name":"Bäckerei Barth","type":"bioGrain","detail":"Bio-Qualität für Brot und Brötchen.","url":"https://cdf.bewusst-besser.de/detail/biobaeckerei-barth/winningen"}],
 ["b26",{"name":"BeckaBeck","type":"bioGrain","detail":"Ausschließlich Bio-Getreide von der Schwäbischen Alb.","url":"https://beckabeck.de/"}],
 ["b39",{"name":"BioBackHaus","type":"organic","detail":"Das BioBackHaus gibt 100 % Bio an.","url":"https://das-biobackhaus.de/"}],
 ["b72",{"name":"Cumpanum","type":"organic","detail":"Der Betrieb nennt ausschließlich Zutaten aus Bio-Anbau.","url":"https://www.cumpanum.de/"}],
 ["b121",{"name":"Gehr","type":"bioGrain","detail":"Ausschließlich regionales Bio-Getreide.","url":"https://www.baeckerei-gehr.de/ueber-uns"}],
 ["b175",{"name":"Hofpfisterei","type":"organic","detail":"Die Hofpfisterei beschreibt die Umstellung auf rein ökologische Produktion.","url":"https://www.hofpfisterei.de/hpf_oekologie_weg.php"}],
 ["b191",{"name":"Kaisers Gute Backstube","type":"bioGrain","detail":"Seit 2020 das gesamte Brotsortiment in Bio-Qualität.","url":"https://www.kaisers-backstube.de/wir-sind-kaiser/ueber-uns.html"}],
 ["b471",{"name":"Zeit für Brot","type":"organic","detail":"Der Betrieb bezeichnet sich als vollständig biologisch wirtschaftende Bäckerei.","url":"https://zeitfuerbrot.com/"}],
 ["b478",{"name":"Bio-Bäckerei Fahland","type":"organic","detail":"Frank Fahland berichtet im Interview von der vollständigen Umstellung des Sortiments auf Bio im Jahr 2008.","url":"https://www.mbs.de/content/dam/myif/mbs-potsdam/work/dokumente/pdf/mbs/sanssouci/MBS-sanssouci-November-2024.pdf#page=12"}],
 ["p9",{"name":"Märkisches Landbrot","type":"bioGrain","detail":"Demeter-Bäckerei mit Getreide aus ökologischem Anbau.","url":"https://www.landbrot.de/natur"}],
 ["p10",{"name":"Steinofenbäcker","type":"organic","detail":"Der Betrieb beschreibt die Umstellung auf 100 % Bio.","url":"https://www.steinofenbaecker.de/index.php?article_id=2"}],
 ["osmn11440039026",{"name":"Baier","type":"bioGrain","detail":"Getreide vollständig vom Demeter-Hof.","url":"https://www.baecker-baier.de/baecker-baier/regionales-handwerk/"}],
 ["osmn10111578840",{"name":"Beumer & Lutum","type":"organic","detail":"Laut Betrieb kommen ausschließlich Bio-Rohstoffe zum Einsatz.","url":"https://www.beumer-lutum.de/handwerk"}],
 ["osmn13201659601",{"name":"Neulinger Brot & Feinbäckerei","type":"bioGrain","detail":"Ausschließlich Bio-Mehl. Andere Zutaten können konventionell sein.","url":"https://baeckerei-neulinger.de/sortiment/"}],
 ["osmn419352669",{"name":"Bio-Bäckerei Berger","type":"organic","detail":"Der Betrieb nennt 100 % Bio-Zutaten.","url":"https://www.bio-baecker-berger.de/"}],
 ["osmn11203115596",{"name":"Biokaiser","type":"organic","detail":"Alle Produkte werden in Bio-Qualität angeboten.","url":"https://www.biokaiser.de/produkte/"}],
 ["osmn3191649061",{"name":"Brotgarten","type":"organic","detail":"Das gesamte Sortiment ist biozertifiziert.","url":"https://brot-garten.de/handwerk/"}],
 ["osmn1347109333",{"name":"Bio-Bäckerei Gürtner","type":"bioGrain","detail":"Getreide ausschließlich aus Bioland-Anbau.","url":"https://www.xn--bckerei-grtner-5hb60b.de/%C3%BCber-uns"}],
 ["osmn1241095434",{"name":"Die Brotschmiede","type":"bioGrain","detail":"Bio-Getreide für Brot und Brötchen.","url":"https://diebrotschmiede.de/"}],
 ["osmn2940190720",{"name":"Effenberger Vollkornbäckerei","type":"organic","detail":"Die Bäckerei beschreibt ihre Backwaren als ökologisch erzeugt.","url":"https://effenberger-vollkornbaeckerei.de/angebot/herstellung.php"}],
 ["osmn11613559204",{"name":"Fritz Mühlenbäckerei","type":"bioGrain","detail":"Bio-Backwaren aus kontrolliert biologischem Anbau mit einzelnen Ausnahmen bei Zutaten.","url":"https://www.fritz-muehlenbaeckerei.de/service/oeko-kontrollstelle"}],
 ["osmn11579184217",{"name":"Lokalbäckerei Brotzeit","type":"organic","detail":"Die Bäckerei gibt 100 % Bio an.","url":"https://lokalbaeckerei-brotzeit.de/"}],
 ["osmn1928798218",{"name":"Mahlzahn Bio-Vollkorn-Bäckerei","type":"organic","detail":"Alle Produkte aus kontrolliert biologischem Anbau.","url":"https://www.mahlzahn.de/"}],
 ["osmn1334028347",{"name":"Martins Backstube","type":"mixed","detail":"Die Backstube in Dorfen bietet zertifizierte Bio-Backwaren und konventionelle Backwaren an.","url":"https://www.martins-backstube.de/"}],
 ["osmn12376527877",{"name":"Vollkornbäckerei Niemand","type":"organic","detail":"Der Betrieb nennt ausschließlich biologisch zertifizierte Zutaten.","url":"https://web.arbeitsagentur.de/vermittlung/ag-darstellung-ui/anzeigen/yRaIHa1rnoqK8EXomV-zpoEoN2tlz-vstkvNq3OMy9k%3D"}],
 ["osmn2020468580",{"name":"Siebenkorn","type":"organic","detail":"Das Sortiment besteht aus Demeter- und Bio-Backwaren.","url":"https://www.siebenkorn.de/ueber-uns/genuss"}],
 ["osmn2489095505",{"name":"Springer Biobackwerk","type":"organic","detail":"Der Betrieb nennt 100 % Bio.","url":"https://www.springer.bio/"}],
 ["p50",{"name":"Mestemacher","type":"mixed","detail":"Mestemacher nennt für 2022 Roggenvollkornbrote in Bio- und konventioneller Qualität. Aktuelles Sortiment zu klären.","source":"Unternehmensangabe 2022","url":"https://www.aerzener-brot.de/wp-content/uploads/2022/02/1.-Presse-Information-f%C3%BCr-Medien-2022-mit-Sperrfrist.pdf#page=3"}],
 ["b356",{"name":"Schäfer’s (EDEKA)","type":"mixed","detail":"Im Werk Osterweddingen werden Bio-Backwaren und konventionelle Berliner getrennt produziert. Die Bio-Artikel enthalten Bioland-Rohstoffe.","url":"https://verbund.edeka/minden-hannover/presse/blick-hinter-die-kulissen/schaefers-werk-so-werden-unsere-bioland-backwaren-produziert/index-2/"}],
 ["b339",{"name":"Riegler","type":"bakery","detail":"Der Betrieb nennt Mehle und Bio-Mehle aus der Region. Konventionelle Verarbeitung noch zu klären.","url":"https://baeckerei-riegler.de/"}],
 ["b385",{"name":"Schüren","type":"mixed","detail":"Das NRW-Praxisbeispiel nennt Bio-Vollwertbackwaren und ein gemischtes Klassiksortiment. Stand 2021, aktuelle Produktion zu klären.","url":"https://www.mlv.nrw.de/wp-content/uploads/2022/11/NRW_OCP_Broschuere_2021.pdf#page=8","source":"Praxisbeispiel 2021"}],
 ["b451",{"name":"Wasgau Bäckerei","type":"mixed","detail":"Eine Bio-Linie und eine konventionelle Linie sind für 2018 dokumentiert. Aktuelles Sortiment zu klären.","url":"https://rundschau.de/news/wasgau-strukturiert-eigenmarken-neu/","source":"Branchenbericht 2018"}],
]);
const openLabels={
 possible:'Hinweis auf Nicht-Bio · offen',
 bio:'Bio-Hinweis · Umfang offen',
 grain:'Getreide genannt · Status offen',
 site:'Keine klare Zuordnung',
 missing:'Sortimentsquelle fehlt'
};
const auditNotes={
 bio:'Bio-Hinweis zu Sortiment, Zutaten oder Zertifizierung. Ob auch konventionelles Getreide verarbeitet wird, bleibt offen.',
 grain:'Angaben zu Getreide oder Mehl gefunden. Keine eindeutige Aussage zur konventionellen Verarbeitung.',
 site:'Die geprüften Angaben lassen keine sichere Zuordnung des Sortiments zu.',
 index:'Die öffentlich auffindbaren Auszüge erlauben keine sichere Zuordnung. Die Website war nur eingeschränkt auswertbar.',
 missing:'Keine ausreichend aussagekräftige und eindeutig zuordenbare Quelle zum Sortiment gefunden.'
};
function audit(p){
 return (p.branch?byPartnerId.get(p.parent):p).assortment;
}
const isBaker=p=>Object.hasOwn(bakeryGroups,p.type);
const bakersActive=()=>Object.keys(bakeryGroups).some(k=>active.has(k));
const branchColor=p=>groups[p.type][1];
function classifyBakery(p){
 const bio=bakeryEvidence.get(p.network?.id||p.id);
 if(!bio||bio.name!==p.name)return;
 p.type=bio.type;
 const d=window.BAKERY_RESEARCH?.profiles[window.BAKERY_RESEARCH.companies[p.network?.id||p.id]];
 p.bakeryProfile={...d,source:bio.source,name:d?.name||p.name,tag:'B',more:d?.tag==='B'?d.more:(['X','O'].includes(d?.tag)?undefined:d?.tag),
  detail:bio.detail+(d?.detail&&!['B','O','X'].includes(d.tag)?' '+d.detail:''),url:bio.url,
  otherUrl:d?.url!==bio.url?d?.url:null,date:'2026-12-16'};
}
for(const p of partners)if(p.type==='bakery')classifyBakery(p);
const towns=[];
for(const b of bakeryData.catalog){
 const p=b.existing?partners.find(p=>isBaker(p)&&p.name===b.name):{
  id:b.id,type:'bakery',name:b.name,city:b.city,x:b.x,y:b.y,county:b.county,
  role:b.hq?'Unternehmensort':'Beispiel einer kartierten Verkaufsstelle',
  precision:b.hq?'Gemeindepunkt (BKG), keine Aussage zum Produktionsort':'Verkaufsstelle laut OpenStreetMap, Zentrale offen',
  contact:b.site?'Über den verlinkten Betriebseintrag':'Über die kartierte Verkaufsstelle',url:b.site||osmLink(b.ref),checked:bakeryData.date
 };
 if(!p)continue;
 if(!b.existing){partners.push(p);byPartnerId.set(p.id,p)}
 p.network=b;
 classifyBakery(p);
 if(!p.bakeryProfile&&!window.BAKERY_RESEARCH?.companies[b.id]){
  p.pendingProfile={name:p.name,tag:'O',pending:true,city:p.city,url:p.url};
 }
 b.count=b.towns.reduce((n,t)=>n+t[2],0);
 for(const [city,county,count,x,y,ref] of b.towns){
  const t={id:'shop'+ref,type:p.type,name:p.name,city,county:'county:'+county,x,y,branch:true,count,ref,parent:p.id,role:'Verkaufsstelle'};
  towns.push(t);byPartnerId.set(t.id,t);
 }
}
// Bind the review to the brand, never to a particular shop or to a sibling brand.
for(const p of partners.filter(isBaker)){
 const id=companyKey(p);
 const prior=bakeryEvidence.get(id);
 const [tag,url,detail]=window.BakeryAudit?.[id]||[];
 if(!tag&&prior?.type===p.type){
  p.assortment={status:groups[p.type][0].replace('Bäckereien · ',''),note:prior.detail,url:prior.url};
  continue;
 }
 const open=tag==='index'?'site':tag||'missing';
 if(bakeryGroups[tag])p.type=tag;
 const status=p.type==='bakery'?openLabels[open]:groups[p.type][0].replace('Bäckereien · ','');
 p.assortment={status,note:detail||auditNotes[tag]||auditNotes.missing,url:url||'',open:p.type==='bakery'?open:''};
 if(tag==='bio'||tag==='bioGrain'||tag==='mixed'){
  const d=p.bakeryProfile||window.BAKERY_RESEARCH?.profiles[window.BAKERY_RESEARCH.companies[id]];
  if(!d||['X','O'].includes(d.tag)){
   p.bakeryProfile={name:d?.name||p.name,tag:'B',url,detail:p.assortment.note,date:'2026-12-16',assortmentOnly:true};
  }else if(d.tag!=='B'&&!d.more){
   p.bakeryProfile={...d,more:'B'};
  }
 }
}
for(const t of towns)t.type=byPartnerId.get(t.parent).type;
const support=window.SupportTable||{init(){},switchTo(){},searchText(){return ''},card(){return ''},forPoint(){return []}};
const fundJump=document.createElement('a');
fundJump.href='#foerderung';fundJump.textContent='Nachhaltigkeit und Förderung ↓';
fundJump.className='fund-jump';$('partnerSearch').after(fundJump);
fundJump.onclick=()=>{
 const selected=Object.keys(bakeryGroups).filter(k=>active.has(k));
 support.switchTo(selected.length&&!active.has('water')?'bakery':'water',selected.length===1?(selected[0]==='bakery'&&openChoice.value?'open:'+openChoice.value:selected[0]):'');
};
const openChoice=document.createElement('select');
openChoice.id='bakeryReview';
openChoice.hidden=true;
openChoice.setAttribute('aria-label','Offene Bäckereien nach Prüfergebnis filtern');
openChoice.style.cssText='max-width:100%;width:100%;padding:3px;font-size:11.5px;margin:0 0 4px';
openChoice.add(new Option('Alle offenen Sortimente',''));
for(const [id,title] of Object.entries(openLabels))openChoice.add(new Option(title,id));
const openBox=$('partnerControls').querySelector('[data-partner-group="bakery"]');
openBox.closest('label').after(openChoice);
openBox.addEventListener('change',()=>{
 openChoice.hidden=!openBox.checked;
 if(openChoice.hidden)openChoice.value='';
});
openChoice.onchange=drawPoints;
const scopeNote=document.createElement('div');
scopeNote.className='hint';
scopeNote.textContent='Sortiment je Betrieb oder Marke · Belege in den Details.';
$('partnerControls').querySelector('[data-partner-group="organic"]').closest('label').after(scopeNote);
let showTowns=false;
const townControl=document.createElement('label');
townControl.className='layer';townControl.innerHTML='<span><i class="partner-key" style="--swatch:#89562f">F</i>Filialorte zusätzlich anzeigen</span><input id="bakeryTowns" type="checkbox">';
$('partnerSearch').before(townControl);
$('bakeryTowns').onchange=e=>{showTowns=e.target.checked;drawPoints()};
const research=window.BAKERY_RESEARCH;
const topics={P:'Pflanzenschutz & Wasser',V:'Vertragsanbau',G:'Getreide & Mühlen',A:'Artenvielfalt',B:'Bio-Rohstoffe',R:'Herkunft & Lieferwege',F:'Lebensmittelrettung',E:'Energie & Mobilität',M:'Verpackung & Mehrweg',T:'Fairer Handel',C:'Klimaschutz',U:'Umweltschutz',S:'Soziales Engagement',N:'Allgemeine Aussage',X:'Kein eindeutiger Hinweis',O:'Recherche offen'};
const bakeryFilters=[['','Alle Themen'],['PVGABRFEMTCUSN','Mit veröffentlichtem Hinweis'],['PV','Pflanzenschutz, Wasser & Vertragsanbau'],['G',topics.G],['A',topics.A],['B',topics.B],['R',topics.R],['FM','Lebensmittelrettung & Mehrweg'],['ECU','Energie, Umwelt & Klima'],['TS','Fairer Handel & Soziales'],['N',topics.N],['X',topics.X],['O',topics.O]];
const topicControl=document.createElement('div');
topicControl.innerHTML='<label class="field" for="bakeryTopic">Nachhaltigkeit · nur Bäckereien</label><select id="bakeryTopic" style="width:100%;min-width:0;font-size:12px">'+bakeryFilters.map(([id,text])=>'<option value="'+id+'">'+text+'</option>').join('')+'</select>';
if(research)townControl.before(topicControl);
const topicSelect=topicControl.querySelector('select');
topicSelect.onchange=drawPoints;
function companyKey(p){
 const parent=p.branch?byPartnerId.get(p.parent):p;
 return parent.network?.id||(parent.name.startsWith('Harry-Brot ·')?'p1':parent.id);
}
function profile(p){
 if(!isBaker(p))return null;
 const parent=p.branch?byPartnerId.get(p.parent):p;
 return parent.bakeryProfile||research?.profiles[research.companies[companyKey(parent)]]||parent.pendingProfile;
}
function topicText(d){
 return [d.tag,d.more].filter(Boolean).map(tag=>topics[tag]).join(' · ');
}
function assortmentCard(p){
 const a=audit(p);
 if(!a)return '';
 const src=a.url?'<a target="_blank" rel="noopener" href="'+esc(a.url)+'">Quelle zum Sortiment ↗</a> · ':'';
 return '<section class="fund-card"><strong>'+esc(a.status)+'</strong><p>'+esc(a.note)+'</p><div>'+src+'Prüfung 16.12.2026</div></section>';
}
function researchCard(p){
 const d=profile(p);
 if(!d)return '';
 if(d.assortmentOnly||d.pending||p.assortment?.note===d.detail&&!d.otherUrl)return '';
 const link=(url,title)=>'<a target="_blank" rel="noopener" href="'+esc(url)+'">'+title+' ↗</a>';
 const links=[];
 if(d.url&&d.url!==p.assortment?.url)links.push(link(d.url,d.second?'Kamps':d.tag==='X'?'Geprüfte Website':'Zum Original'));
 if(d.otherUrl)links.push(link(d.otherUrl,'Weitere Angaben'));
 if(d.second)links.push(link(d.second,'Bäckerei Schmidt'));
 if(d.proof)links.push(link(d.proofById?.[companyKey(p)]||d.proof,'Gruppenzugehörigkeit'));
 const message=d.detail||(d.tag==='O'?'Keine eindeutig zuordenbare Unternehmensseite auswertbar.':'Auf den geprüften Unternehmensseiten war kein eindeutiger Hinweis zu finden. Das lässt offen, welche Maßnahmen es gibt.');
 return '<section style="margin:10px 0;padding:9px 12px;border-left:3px solid #a85a20;background:#faf6ef"><b>Nachhaltigkeit · '+esc(topicText(d))+'</b>'+
 (message===p.assortment?.note?'':'<p>'+esc(d.name)+' – '+esc(message)+'</p>')+
 (links.length?'<p>'+links.join(' · ')+'</p>':'')+
 '<div class="hint">'+(d.detail?esc(d.source||'Eigenangabe')+' · ':'')+(d.date||research.date)+(d.proof?' · Geltungsbereich je Marke prüfen.':'')+'</div></section>';
}
function partnerMatches(p){
 if(!active.has(p.type))return false;
 if(p.type==='bakery'&&openChoice.value&&audit(p).open!==openChoice.value)return false;
 const d=profile(p),t=topicSelect.value;
 if(isBaker(p)&&t&&(!d||!(t.includes(d.tag)||(d.more&&t.includes(d.more)))))return false;
 if(!filter)return true;
 const extra=d?[d.name,topicText(d),d.detail,audit(p)?.status,audit(p)?.note].filter(Boolean).join(' '):support.searchText(p);
 return [p.name,p.city,p.role,extra].join(' ').toLocaleLowerCase('de').includes(filter)||!!p.network?.towns.some(([town])=>town.toLocaleLowerCase('de').includes(filter));
}
function selectedPoints(){
 const main=partners.filter(partnerMatches).filter(inScope);
 if(!showTowns||!bakersActive())return main;
 return main.concat(towns.filter(t=>inScope(t)&&partnerMatches(t)));
}
function networkInfo(b){
 const reported=b.reported?'<a href="'+esc(b.reported[1])+'" target="_blank" rel="noopener">'+esc(b.reported[0])+' laut Betrieb ↗</a> · ':'';
 return '<p>'+reported+'<b>'+b.count+' kartierte Verkaufsstellen</b> in '+b.towns.length+(b.towns.length===1?' Gemeinde':' Gemeinden')+' · <a href="'+osmLink(b.ref)+'" target="_blank" rel="noopener">OpenStreetMap ↗</a></p>'+
 '<details><summary style="cursor:pointer">Filialorte ansehen</summary><p>'+b.towns.map(([city,,n])=>esc(city)+(n>1?' ('+n+')':'')).join(' · ')+'</p></details>'+
 '<p class="hint">Stand 14.12.2026 · Zuordnung nach Name, Website und Nähe. Die kartierte Zahl kann vom aktuellen Filialbestand abweichen.</p>';
}
function cards(list){
 if(list.length<30)return list.map(partnerCard).join('');
 return list.map(p=>'<button style="display:block;text-align:left;width:100%;margin-bottom:3px" data-card="'+p.id+'">'+esc(p.name)+' · '+esc(p.city)+' <small style="font-weight:400">'+(isBaker(p)?esc(audit(p).status)+' · ':'')+(p.branch?'Filialort':p.network?p.network.count+' kartierte Verkaufsstellen · '+esc(topicText(profile(p))):esc(profile(p)?topicText(profile(p)):groups[p.type][0]))+'</small></button>').join('');
}
dialog.addEventListener('click',e=>{
 const item=e.target.closest('[data-card]');if(!item)return;
 const p=byPartnerId.get(item.dataset.card);show(p.name,partnerCard(p));dialog.scrollTop=0;
});
function branchCard(p){
 const parent=byPartnerId.get(p.parent);
 return '<article class="source"><span class="transfer-tag" style="background:'+branchColor(p)+'">'+'Filialort · '+esc(groups[p.type][0])+'</span><h3>'+esc(p.name)+' · '+esc(p.city)+'</h3><p>'+p.count+' kartierte '+(p.count===1?'Verkaufsstelle':'Verkaufsstellen')+' in dieser Gemeinde. Der Punkt zeigt eine davon.</p><p><a href="'+osmLink(p.ref)+'" target="_blank" rel="noopener">Verkaufsstelle auf OpenStreetMap ↗</a> · <a href="'+esc(parent.url)+'" target="_blank" rel="noopener">Betrieb / Quelle ↗</a></p><button data-locate-partner="'+p.id+'">Filialort zeigen</button> <button data-bakery-parent="'+p.parent+'">Betrieb ansehen</button></article>';
}
dialog.addEventListener('click',e=>{
 const button=e.target.closest('[data-bakery-parent]');if(!button)return;
 const p=byPartnerId.get(button.dataset.bakeryParent);
 show(p.name,partnerCard(p));dialog.scrollTop=0;
});
function partnerCard(p){if(p.branch)return branchCard(p);return `<article class="source"><span class="transfer-tag" style="background:${groups[p.type][1]}">${esc(groups[p.type][0])}</span><h3>${esc(p.name)}</h3><p>${esc(p.role)} · ${esc(p.city)}</p>${p.address?`<p>${esc(p.address)}</p>`:''}${assortmentCard(p)}${researchCard(p)}${support.card(p)}${p.network?networkInfo(p.network):''}<p><b>Kontakt:</b> ${esc(p.contact)}</p><p><a href="${esc(p.url)}" target="_blank" rel="noopener">Quelle / Kontakt ↗</a></p><p class="hint">${esc(p.precision)}. Quelle geprüft: ${p.checked}. Eignung, Liefergebiet und Kooperationsbereitschaft offen.</p><button data-locate-partner="${p.id}" ${inScope(p)?'':'disabled title="In der Deutschlandansicht verfügbar"'}>In der Karte zeigen</button></article>`}
dialog.addEventListener('click',e=>{const b=e.target.closest('[data-locate-partner]');if(!b)return;const p=byPartnerId.get(b.dataset.locatePartner);if(!p)return;dialog.close();const [x,y]=xy(p);setView([x-40,y-30,80,60]);});

function xy(p){const [ox,oy]=D.root==='DE'?[4031.3,3551.5]:[4134.15,2964.4];return [p.x-ox,oy-p.y]}
function inScope(p){return D.root==='DE'||p.isBW===true||p.county?.startsWith('county:08')}
function drawTheme(){
 const svg=$('map');svg.querySelector('#transferTheme')?.remove();
 if(metric==='none'){legend.hidden=true;return}
 const s=specs[metric];legend.hidden=false;
 const n=(window.GeoScope?.counties()||D.counties).filter(c=>value(c,metric)!=null).length;
 legend.innerHTML=`<strong>${esc(s.title)}</strong><small>${metricYear(metric)} · ${esc(s.unit)}</small>${palette.map((col,i)=>`<span><i style="--swatch:${col}"></i>${i===0?'unter '+format(s.bins[0]):i===4?'ab '+format(s.bins[3]):format(s.bins[i-1])+' bis unter '+format(s.bins[i])}</span>`).join('')}<span><i class="missing-swatch"></i>Keine vergleichbaren Daten</span><small>${n} von ${(window.GeoScope?.counties()||D.counties).length} ${D.municipal?'Gemeinden':'Kreisen'} mit Wert</small>`;
 const layer=svgEl('g',{id:'transferTheme','pointer-events':'none'});
 const defs=svgEl('defs');const pat=svgEl('pattern',{id:'transfer-missing',width:5,height:5,patternUnits:'userSpaceOnUse'});pat.append(svgEl('rect',{width:5,height:5,fill:'#ecece8'}),svgEl('path',{d:'M0 5L5 0',stroke:'#c2c7c2','stroke-width':.5}));defs.append(pat);layer.append(defs);
 for(const c of D.counties)layer.append(svgEl('path',{d:c.path,fill:color(value(c,metric)),'fill-rule':'evenodd'}));
 svg.insertBefore(layer,svg.children[1]||null);
}
function drawPoints(){
 if(drawPending)return;drawPending=true;requestAnimationFrame(()=>{drawPending=false;paintPoints()})
}
function paintPoints(){
 const svg=$('map');svg.querySelector('#transferPoints')?.remove();
 const [vx,vy,vw,vh]=state.view;const rect=svg.getBoundingClientRect();const unit=Math.max(vw/Math.max(rect.width,1),vh/Math.max(rect.height,1));
 const all=selectedPoints();
 townControl.style.display=bakersActive()?'':'none';
 topicControl.hidden=!bakersActive();
 $('partnerList').textContent=`Liste (${all.length}) ↗`;
 $('partnerList').title='Alle Einträge der gewählten Kategorien und Suche in dieser Kartenansicht';
 const buckets=new Map();
 for(const p of all){const [x,y]=xy(p);if(x<vx||x>vx+vw||y<vy||y>vy+vh)continue;const key=`${Math.round((x-vx)/(22*unit))}:${Math.round((y-vy)/(22*unit))}`;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push({...p,sx:x,sy:y})}
 const layer=svgEl('g',{id:'transferPoints'});
 for(const items of buckets.values()){
  const p=items[0],x=items.reduce((s,p)=>s+p.sx,0)/items.length,y=items.reduce((s,p)=>s+p.sy,0)/items.length;
  const multi=items.length>1,fill=multi?'#243b43':p.branch?branchColor(p):groups[p.type][1];
  const g=svgEl('g',{transform:`translate(${x} ${y}) scale(${unit})`,class:'transfer-point',tabindex:'0',role:'button','aria-label':multi?`${items.length} Einträge anzeigen`:p.name});
  const shape=svgEl('circle',{r:10,fill,stroke:'white','stroke-width':1.5});
  g.append(shape);const text=svgEl('text',{x:0,y:3.5,'text-anchor':'middle','font-size':10,'font-family':'Arial, sans-serif','font-weight':700,fill:'white','pointer-events':'none'});text.textContent=multi?String(items.length):p.branch?'F':groups[p.type][2];g.append(text);
  const tip=svgEl('title');tip.textContent=items.map(p=>p.branch?p.name+' · '+p.city:p.name).join('\n');g.append(tip);
  const open=()=>show(multi?`${items.length} Einträge im Kartenausschnitt`:p.name,items.length>=30?cards(items):items.map(partnerCard).join(''));
  g.addEventListener('pointerdown',e=>e.stopPropagation());g.addEventListener('click',e=>{e.stopPropagation();open()});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();open()}});layer.append(g);
 }
 svg.insertBefore(layer,svg.querySelector('#stateFocus'));
}
function summary(){
 const geo=['agShare','arableShare','overlapShare','overlapHa'].includes(metric)||!!window.ProtectionStats?.specs[metric];
 $('transferMetricNote').textContent=specs[metric].hint||(metric==='none'?'Partnerpunkte lassen sich mit allen bestehenden Schutz- und Flächenebenen kombinieren.':geo?'Berechnet aus der gewählten Flächendefinition und Schutzkulisse. Die Färbung gilt für den gesamten Kreis.':'Kreisstatistik '+specs[metric].year+'. Gilt für den gesamten Kreis, nicht speziell für Schutzgebiete. Schraffur = fehlende, geschützte oder räumlich nicht vergleichbare Werte.');
 const county=D.counties.find(c=>c.id===state.region);const v=T.records[cid(state.region)];
 const table=county?`<div class="transfer-kpis">${[...new Set([metric,'arableShare',...(window.NocsPanel?.profileKeys()||['wsgShare','wheatArable']),'farmAPct','perHead','density','nitrate','overlapShare','grainMaize','farmSize'].filter(k=>k!=='none'))].map(k=>{const x=value(county,k);return `<div><span>${esc(specs[k].title)} · ${metricYear(k)}</span><strong>${x==null?'keine Daten':format(x,k==='income'||k==='density'?0:1)+' '+esc(specs[k].unit.startsWith('%')?'%':specs[k].unit)}</strong></div>`}).join('')}</div>`:'';
 let neighbours='';if(v?.neighbours?.length){neighbours=`<details><summary>Angrenzende Kreise · Bevölkerungsdichte 2023</summary><div class="transfer-neighbours">${v.neighbours.map(id=>{const c=window.ATLAS_DE?.counties.find(c=>c.id===id);const n=T.records[id]?.density;return `<button data-neighbour="${esc(id)}">${esc(c?.name||id)} · ${n==null?'keine Daten':format(n)+' EW/km²'}</button>`}).join('')}</div></details>`}
 const sid=county?.state_id||(county?cid(county.id).slice(7,9):null)||(state.region.startsWith('state:')?state.region.slice(6):null);
 const f=T.funding[sid];const fund=f?`<details><summary>Förderansatz · ${esc(f.name)}</summary><p><b>${esc(f.program)}</b></p><p>${esc(f.note)}</p><a href="${esc(f.url)}" target="_blank" rel="noopener">Amtliche Quelle ↗</a></details>`:'';
 panel.innerHTML=`<div class="section-title">Regionsprofil · ${esc(regionName())}<button id="profileCSV" class="text-btn">Profil CSV ↓</button><button id="transferCompare" class="text-btn" title="Kreisvergleich">Tabelle ↗</button></div>${table}`;
 const more=$('regionMore');more.hidden=!v&&!neighbours&&!fund;
 more.innerHTML=`<summary>Weitere Angaben zur Region</summary>${v?`<p class="hint">2023 gab es ${v.middle??0} Gemeinden mit Mittel- und ${v.upper??0} mit Oberzentrumsfunktion. Verbundzentren werden hier als Teilgemeinden gezählt.</p>`:''}${neighbours}${fund}`;
 $('transferCompare').onclick=compare;
 more.querySelectorAll('[data-neighbour]').forEach(b=>b.onclick=()=>{const c=D.counties.find(c=>cid(c.id)===b.dataset.neighbour);if(c)chooseRegion(c.id)});
}
function compare(){const key=metric==='none'?'overlapHa':metric;const arr=D.counties.map(c=>({c,v:value(c,key)})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v);show('Kreisvergleich · '+specs[key].title,`<p>${metricYear(key)} · ${esc(specs[key].unit)}. Sortierung nach einem Kriterium; keine Gesamtbewertung der Eignung.</p><table><thead><tr><th>Kreis</th><th>Wert</th></tr></thead><tbody>${arr.map(x=>`<tr><td><button data-region-link="${esc(x.c.id)}">${esc(x.c.name)}</button></td><td>${format(x.v,1)}</td></tr>`).join('')}</tbody></table>`);dialog.querySelectorAll('[data-region-link]').forEach(b=>b.onclick=()=>{dialog.close();chooseRegion(b.dataset.regionLink)})}
function methodsHTML(){return `${Regional.methods}<h3>Nachhaltigkeit der Bäckereien</h3><p>Stand 14.12.2026. Die Recherche erfasst Veröffentlichungen von Unternehmen und Gruppen, keine einzelnen Verkaufsstellen. Wo die Konzernzuordnung offen ist, steht der veröffentlichende Betrieb im Profil. Bei erkennbar gemeinsamen Gruppen führen mehrere Marken zum selben Profil. Aussagen können einzelne Produkte, Zeiträume oder Marken betreffen.</p><p>Der Filter gilt nur für Bäckereien und ihre Filialorte. Er durchsucht die ausgewählten Beispiele, keine vollständigen Maßnahmenkataloge. Auch Angaben zu Lieferanten und Herkunft sind erfasst. Sie belegen für sich keine Umweltwirkung. „Kein eindeutiger Hinweis“ bezieht sich nur auf die geprüften Seiten. „Recherche offen“ umfasst noch ungeprüfte und bisher nicht sicher zuordenbare Unternehmensseiten. Die Angaben sind keine unabhängige Prüfung oder Eignungsbewertung.</p><h3>Regionssuche: Datenstand und offene Kriterien</h3><p>Ergänzung vom 9. Dezember 2026. Schutzgebiets- und Flächendaten der bestehenden Karte wurden nicht neu berechnet.</p><h3>Was ist bereits abgebildet?</h3><ul><li>Landwirtschafts- und Ackerflächen sowie Schutzgebietsüberschneidung: vorhandene GIS-Auswertung; Datengrundlage links wählbar.</li><li>Die älteren Getreide-, Mais- und Betriebskennzahlen beziehen sich auf den Kreis im Jahr 2020. Getreide enthält Körnermais/CCM; „Getreide + Silomais“ zählt Körnermais deshalb nur einmal. „Mais“ enthält Körnermais/CCM und Silomais/Grünmais.</li><li>Bevölkerungsdichte: 2023. Ältere Einkommensreihe 2022, verfügbarer Betrag pro Kopf, kein Median und keine gemessene Zahlungsbereitschaft.</li><li>Mittel-/Oberzentren: BBSR 2023, INKAR 2025. Gezählt werden Gemeinden einschließlich Teilzentren. Gemeindeanzahl ist nicht die Zahl eigenständiger Verbundzentren.</li><li>${partners.length} recherchierte Partnerstandorte/Anlaufstellen (Bäckereien ergänzt am 14.12.2026, übrige Einträge ${T.partnersUpdated||T.retrieved}): Auswahl, kein vollständiges Branchenverzeichnis. Produktionsstandorte, Mühlen, Erfassungsstellen und Verwaltungs-/Verbandskontakte sind in ihrer Funktion beschrieben. Orts-/Gemeindepunkte sind nicht adressgenau. Insbesondere Verwaltungssitze der Wasserversorger zeigen weder Wassergewinnung noch Versorgungs- oder Einzugsgebiete. Eine leere Region bedeutet keine nachgewiesene Abwesenheit von Partnern. Keine Kontaktaufnahme erfolgt.</li><li><b>Bäckereien und Filialorte</b> · Ergänzt wurden ${bakeryData.catalog.filter(b=>!b.existing).length} Einträge. Aufnahme weiterer Bäckereien ab vier kartierten Verkaufsstellen je Betrieb oder Marke. Bei unklarer Zuordnung bleiben Standorte außen vor. Die Anzahl kann vom tatsächlichen Filialbestand abweichen. Grundlage sind benannte Bäckereien in Deutschland aus <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap-Mitwirkende, ODbL 1.0</a> vom 14.12.2026. Namen, Marken, Websites und räumliche Nähe wurden zusammengeführt, nahe Dubletten entfernt. Ergänzend wurden Unternehmensangaben und das <a href="https://www.wer-zu-wem.de/ranking/groessten-baeckerien.html" target="_blank" rel="noopener">Branchenranking</a> zur Orientierung herangezogen. Es können Betriebe fehlen, gleichnamige Läden zusammengefasst oder Marken eines Unternehmens getrennt erfasst sein. Verkaufsstellen sind keine Produktionsnachweise. Für die Sortimentsprüfung vom 16.12.2026 wurden öffentlich erreichbare Unternehmensseiten automatisiert nach Angaben zu Getreide, Mehl, Brot und Zertifizierung durchsucht und ausgewählte Belege sowie ergänzende Quellen einzeln geprüft. Die Angaben sind keine Vollerhebung durch Befragung. K kennzeichnet ausdrücklich genannte konventionelle Produkte ohne belegtes Mischsortiment, B steht für belegte Mischbetriebe, ? für offenen Status, G für ausschließlich ökologische Angaben zum Brotsortiment oder Getreide und Ö für reine Bio-Bäckereien laut Selbstauskunft. Ein Bio-Artikel allein lässt den Status offen. Angaben gelten für die genannte Marke oder Produktion. Ältere Belege sind mit Jahr gekennzeichnet. Eine Abnahme von NOcsPS-Getreide ist separat zu klären. F zeigt je Marke und Gemeinde eine beispielhafte Verkaufsstelle. Die Zahl am Sammelpunkt zählt Karteneinträge. Gemeindezuordnung und Gemeindeorte © BKG (2026), dl-de/by-2-0. <a href="bakeries.js" download>Bearbeitete Standortdaten (ODbL 1.0) ↓</a></li></ul><h3>Extensiver Ackerbau</h3><p>Geringerer Einsatz von Betriebsmitteln, insbesondere Düngung und Pflanzenschutz. Es gibt unterschiedliche Maßnahmen und Intensitätsstufen. Getreide-/Maisanteile, Betriebsgröße und die LBM-Klasse N214 beweisen keine extensive Bewirtschaftung eines Ackers. Deshalb gibt es hier keine als gesichert ausgegebene Extensitätskarte.</p><p>Für die nächste Ausbaustufe: Bewirtschaftungs-/Maßnahmendaten zu Dünge- und Pflanzenschutzaufwand, AUKM und Wasserschutzkooperationen auf geeigneter räumlicher Ebene beschaffen. Die Kulturkarte für 2025 liefert einen ersten Vergleich der Wasserschutzgebiete. Schlagbezogene Anbauangaben sind weiterhin zu prüfen.</p><h3>Grenzen des Kreisvergleichs</h3><p>Hanau und Main-Kinzig-Kreis: ältere Kreisstatistiken passen nicht zur Trennung im Grenzstand 2026 und bleiben leer. Wartburgkreis: Agrarwerte 2020 werden wegen der Eingliederung Eisenachs nicht übernommen. Geheim gehaltene oder nicht verfügbare Werte bleiben leer; „–“ als nichts vorhanden wird bei den Agrarflächen als null gelesen. Keine Schätzung.</p><h3>Förderung und Zuständigkeit</h3><p>Erste amtliche Förderansätze für Baden-Württemberg, Niedersachsen, Nordrhein-Westfalen und Bayern sind hinterlegt. Für andere Länder steht die Prüfung noch aus. Förderfähigkeit, Kombinationen, jährliche Antragsbedingungen und örtliche Zuständigkeiten müssen vor einer Antragstellung geklärt werden. Schutzgebietsüberlappung allein beweist weder zusätzliche Auflagen noch einen Förderanspruch.</p>${Object.values(T.sources).map(s=>`<p><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}${s.year?' · '+s.year:''} ↗</a></p>`).join('')}<p>Statistik: Statistische Ämter des Bundes und der Länder, dl-de/by-2-0. Zentrale Orte: BBSR, INKAR 2025. Ortspunkte: GeoNames (CC BY 4.0); Gemeindepunkte: BKG VG250 (dl-de/by-2-0). Quellen der Organisationen stehen an jedem Eintrag.</p>`}
function refresh(){drawTheme();drawPoints();summary()}
function csvSelection(){
 const types=[...active].map(key=>({key,label:key==='bakery'&&openChoice.value?'Bäckereien · '+openLabels[openChoice.value]:groups[key][0],baker:!!bakeryGroups[key]}));
 const branches=bakersActive()&&showTowns;
 return {types,branches,points:selectedPoints(),xy,filter,
  topic:bakersActive()&&topicSelect.value?topicSelect.selectedOptions[0].textContent:'',
  details(p){
   const parent=p.branch?byPartnerId.get(p.parent):p,d=profile(parent);
   return {support:support.forPoint(p),parent,d,audit:parent.assortment,topic:d?topicText(d):'',label:groups[p.type][0],url:p.branch?osmLink(p.ref):p.url,
    proof:d?.proofById?.[companyKey(parent)]||d?.proof,date:d&&!d.pending?(d.date||research.date):''};
  }};
}
window.Transfer={csvSelection,specs,value,metricYear,cid,selectedMetric:()=>metric,methodsHTML,refresh,drawTheme,drawPoints,activeTheme:()=>metric!=='none',prepareExport:paintPoints,exportInfo:()=>({title:metric==='none'?'Keine zusätzliche Kreisfärbung':specs[metric].title+' · '+metricYear(metric)+' · '+specs[metric].unit,bins:metric==='none'?[]:palette.map((color,i)=>({color,label:i===0?'unter '+format(specs[metric].bins[0]):i===4?'ab '+format(specs[metric].bins[3]):format(specs[metric].bins[i-1])+' bis unter '+format(specs[metric].bins[i])})),groups:[...active].map(k=>({name:k==='bakery'&&openChoice.value?'Bäckereien · '+openLabels[openChoice.value]:groups[k][0],color:groups[k][1],symbol:groups[k][2],baker:!!bakeryGroups[k]})),filter,sources:T.sources,partners:partners.filter(partnerMatches).filter(inScope),bakeryTowns:showTowns&&bakersActive()})};
controls.querySelectorAll('[data-partner-group]').forEach(b=>b.onchange=()=>{b.checked?active.add(b.dataset.partnerGroup):active.delete(b.dataset.partnerGroup);drawPoints()});
 $('transferMetric').onchange=e=>{window.Standort?.clear();metric=e.target.value;render()};$('partnerSearch').oninput=e=>{filter=e.target.value.trim().toLocaleLowerCase('de');drawPoints()};
 $('partnerList').onclick=()=>{const list=selectedPoints();show(`${list.length} Partnerstandorte / Anlaufstellen`,list.length?'<button id="pointCSV">Partner mit Indikatoren als CSV ↓</button>'+cards(list):'<p>Keine Einträge für diese Auswahl.</p>');if(list.length)$('pointCSV').onclick=()=>window.IndicatorCSV.save('partners','all')};
 new ResizeObserver(drawPoints).observe($('map'));
 render();
 support.init(partners,profile,topicText,companyKey,bakeryGroups,openLabels);
})();
