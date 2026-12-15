'use strict';
// Coordinates and viewport are in km, EPSG:3035. No dependence on BW identifiers.
window.PlaceLabels = (() => {
 const NS='http://www.w3.org/2000/svg';
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
 const overlaps=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
 function layout(cities, origin, view, width, height, measure, reserved=[],font=12,includeAll=false) {
  const scale=Math.min(width/view[2],height/view[3]);
  if(!Number.isFinite(scale)||scale<=0)return [];
  const kmPerPixel=1/scale;
  const minimum=includeAll?0:kmPerPixel>1.2?100000:kmPerPixel>.35?50000:kmPerPixel>.12?10000:kmPerPixel>.05?2500:0;
  const boxes=[...reserved], result=[];
  const left=(width-view[2]*scale)/2, top=(height-view[3]*scale)/2;
  for(const c of cities){
   if(c[4]<minimum)continue;
   const x=c[2]-origin[0],y=origin[1]-c[3];
   if(x<view[0]||y<view[1]||x>view[0]+view[2]||y>view[1]+view[3])continue;
   const px=left+(x-view[0])*scale,py=top+(y-view[1])*scale,w=measure(c[1],font);
   // Keep every visible point and its label together, avoiding labels already placed.
   const candidates=[[7,-4],[7,14],[-w-7,-4],[-w-7,14]];
   for(const [dx,dy] of candidates){
    const box=[Math.min(px-4,px+dx-5),Math.min(py-4,py+dy-font-4),Math.max(px+4,px+dx+w+5),Math.max(py+4,py+dy+7)];
    if(box[0]<left+4||box[1]<top+4||box[2]>width-left-4||box[3]>height-top-4||boxes.some(b=>overlaps(box,b)))continue;
    boxes.push(box);result.push({id:c[0],name:c[1],x,y,dx:dx/scale,dy:dy/scale,font:font/scale,r:2.4/scale,halo:3/scale,box});break;
   }
   if(result.length>=160)break;
  }
  return result;
 }
 // Work in screen pixels so halos and the space between labels remain legible at any zoom.
 const urban=c=>c.kind==='Stadtkreis'||c.kind==='Kreisfreie Stadt';
 function layoutCounties(counties,view,width,height,measure,reserved,selected,matches,inside,districts){
  const k=Math.min(width/view[2],height/view[3]);
  if(!Number.isFinite(k)||k<=0)return [];
  const ox=(width-view[2]*k)/2-view[0]*k,oy=(height-view[3]*k)/2-view[1]*k;
  const font=Math.max(11,Math.min(16,2.5*k)),line=font+9;
  const boxes=[...reserved],placed=[];
  const priority=c=>c.id===selected?2:matches.has(c.id)?1:0;
  const visible=counties.filter(c=>{
   const x=ox+c.anchor[0]*k,y=oy+c.anchor[1]*k;
   return x>=0&&x<=width&&y>=0&&y<=height;
  }).sort((a,b)=>priority(b)-priority(a)||b.bounds[2]*b.bounds[3]-a.bounds[2]*a.bounds[3]);
  for(const c of visible){
   const name=c.name+(c.kind==='Stadtkreis'||(urban(c)&&districts.has(c.name))?' (Stadt)':'');
   const w=measure(name,font),half=w/2+5;
   const ax=ox+c.anchor[0]*k,ay=oy+c.anchor[1]*k;
   const gap=Math.min(w*.3,2*font),dx=Math.max(half+2-ax,Math.min(0,width-half-2-ax));
   // Try the anchor, then a nearby line or lateral offset, always over the same district.
   const offsets=[[0,0],[dx,-line],[dx,line],[-gap,0],[gap,0],[-gap,-line],[gap,-line],[-gap,line],[gap,line]];
   if(dx&&Math.abs(dx)<w*.45)offsets.splice(1,0,[dx,0]);
   for(const [sx,sy] of offsets){
    const x=ax+sx,y=ay+sy;
    const box=[x-half,y-line/2,x+half,y+line/2];
    if(box[0]<2||box[1]<2||box[2]>width-2||box[3]>height-2||boxes.some(b=>overlaps(box,b)))continue;
    const mx=(x-ox)/k,my=(y-oy)/k;
    if((sx||sy)&&!inside(c.id,mx,my))continue;
    boxes.push(box);
    placed.push({id:c.id,city:urban(c)?c.name:null,name,x:mx,y:my+font*.34/k,font:font/k,width:w/k,halo:3.6/k,box});
    break;
   }
  }
  return placed;
 }
 function draw(svg,{data,transform,view,enabled,counties=[],selected=null,exportSize=null,visibleIds=null}){
  svg.querySelector('[data-layer="cities"]')?.remove();
  svg.querySelector('[data-layer="countyNames"]')?.remove();
  svg.querySelector('[data-layer="rankNumbers"]')?.remove();
  const ranking=[...svg.querySelectorAll('[data-place-rank]')].sort((a,b)=>a.dataset.placeRank-b.dataset.placeRank);
  if(!enabled&&!counties.length&&!ranking.length)return;
  const rect=exportSize?{width:exportSize[0],height:exportSize[1]}:svg.getBoundingClientRect(), scale=Math.min(rect.width/view[2],rect.height/view[3]);
  if(!Number.isFinite(scale)||scale<=0)return;
  const reserved=[];
  for(const el of exportSize?[]:svg.parentElement.querySelectorAll('.map-tools,.map-legend,.no-map-key:not([hidden])')){
   const r=el.getBoundingClientRect();if(r.width&&r.height)reserved.push([r.left-rect.left,r.top-rect.top,r.right-rect.left,r.bottom-rect.top]);
  }
  const insert=g=>svg.insertBefore(g,svg.querySelector('#transferPoints,#stateFocus'));
  if(ranking.length){
   const group=document.createElementNS(NS,'g');
   group.setAttribute('data-layer','rankNumbers');group.setAttribute('pointer-events','none');
   for(const node of ranking){
    const rank=node.dataset.placeRank,[x,y]=node.dataset.at.split(',').map(Number);
    const px=(rect.width-view[2]*scale)/2+(x-view[0])*scale,py=(rect.height-view[3]*scale)/2+(y-view[1])*scale;
    const font=exportSize?15:11,half=(rank.length*.32+.35)*font,h=font*.82;
    const box=[px-half-1,py-h-1,px+half+1,py+h+1];
    if(box[0]<0||box[1]<0||box[2]>rect.width||box[3]>rect.height||reserved.some(b=>overlaps(box,b)))continue;
    reserved.push(box);
    const badge=document.createElementNS(NS,'rect'),num=document.createElementNS(NS,'text');
    for(const [k,v] of Object.entries({x:x-half/scale,y:y-h/scale,width:2*half/scale,height:2*h/scale,rx:h*.7/scale,fill:'#064859',stroke:'#fff','stroke-width':1/scale}))badge.setAttribute(k,v);
    for(const [k,v] of Object.entries({x,y:y+font*.34/scale,'font-size':font/scale,'text-anchor':'middle','font-weight':700,'font-family':'Arial, sans-serif',fill:'#fff'}))num.setAttribute(k,v);
    num.textContent=rank;group.append(badge,num);
   }
   insert(group);
  }
  const showPlaces=enabled&&data?.cities&&transform?.origin;
  const cities=showPlaces?(visibleIds?data.cities.filter(c=>visibleIds.has(String(c[0]))):data.cities):[];
  const measure=(name,font)=>{ctx.font=`600 ${font}px Arial, sans-serif`;return ctx.measureText(name).width;};
  const placeCities=items=>layout(items,transform.origin,view,rect.width,rect.height,measure,reserved,exportSize?16:12,!!exportSize);
  const cityNames=new Set(),labels=[];
  if(counties.length){
   const paths=new Map(Array.from(svg.querySelectorAll('.county-hit'),p=>[p.dataset.county,p]));
   const inside=(id,x,y)=>paths.get(id)?.isPointInFill(new DOMPoint(x,y));
   const matches=new Set(Array.from(svg.querySelectorAll('[data-search-match]'),p=>p.dataset.searchMatch));
   const size=(name,font)=>{ctx.font=font+'px system-ui, sans-serif';return ctx.measureText(name).width};
   const districts=new Set(counties.filter(c=>!urban(c)).map(c=>c.name));
   const names=[];
   function addCounties(items){
    for(const c of layoutCounties(items,view,rect.width,rect.height,size,reserved,selected,matches,inside,districts)){
     names.push(c);reserved.push(c.box);
     if(c.city)cityNames.add(c.city);
    }
   }
   // On overview maps leave room for major cities after the selected district and matches.
   if(showPlaces&&scale<3){
    const focus=c=>c.id===selected||matches.has(c.id);
    addCounties(counties.filter(focus));
    for(const c of placeCities(cities.filter(c=>c[4]>=500000&&!cityNames.has(c[1])))){
     labels.push(c);reserved.push(c.box);cityNames.add(c.name);
    }
    addCounties(counties.filter(c=>!focus(c)&&!(urban(c)&&cityNames.has(c.name))));
   }else addCounties(counties);
   const group=document.createElementNS(NS,'g');
   group.setAttribute('data-layer','countyNames');group.setAttribute('pointer-events','none');
   for(const c of names){
    const t=document.createElementNS(NS,'text');
    for(const [key,value] of Object.entries({x:c.x,y:c.y,'font-size':c.font,'text-anchor':'middle',class:'county-label',textLength:c.width,lengthAdjust:'spacingAndGlyphs'}))t.setAttribute(key,value);
    t.style.strokeWidth=String(c.halo);
    t.textContent=c.name;group.append(t);
   }
   insert(group);
  }
  if(!showPlaces)return;
  labels.push(...placeCities(cityNames.size?cities.filter(c=>!cityNames.has(c[1])):cities));
  const g=document.createElementNS(NS,'g');g.setAttribute('data-layer','cities');g.setAttribute('pointer-events','none');
  for(const c of labels){
   const dot=document.createElementNS(NS,'circle');
   for(const [key,value] of Object.entries({cx:c.x,cy:c.y,r:c.r,fill:'#26372f',stroke:'#fff','stroke-width':1/scale}))dot.setAttribute(key,value);
   const text=document.createElementNS(NS,'text');
   for(const [key,value] of Object.entries({x:c.x+c.dx,y:c.y+c.dy,'font-family':'Arial, sans-serif','font-weight':600,'font-size':c.font,fill:'#26372f',stroke:'#fff','stroke-width':c.halo,'stroke-linejoin':'round','paint-order':'stroke','data-place':c.id}))text.setAttribute(key,value);
   text.textContent=c.name;g.append(dot,text);
  }
  insert(g);
 }
 return {layout,draw};
})();
