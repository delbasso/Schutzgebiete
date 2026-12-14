'use strict';
// A single reading area below each table. Keep the table's own scroll position.
window.tableDetails=function(body,panel){
 let current=null;
 function close(back=false){
  const button=current;
  if(button)button.setAttribute('aria-expanded','false');
  current=null;
  panel.hidden=true;panel.replaceChildren();
  if(back&&button?.isConnected){
   button.focus({preventScroll:true});button.scrollIntoView({block:'center'});
  }
 }
 function trigger(label,index){
  return '<button type="button" class="entry-open" data-entry="'+index+'" aria-label="Details und Quellen für '+esc(label)+'" aria-expanded="false" aria-controls="'+panel.id+'">Details &amp; Quellen ↓</button>';
 }
 let items=[];
 function reset(list){close();items=list}
 body.addEventListener('click',e=>{
  const b=e.target.closest('button[data-entry]');if(!b)return;
  if(current===b){close();return}
  close();current=b;b.setAttribute('aria-expanded','true');
  const item=items[Number(b.dataset.entry)];
  panel.innerHTML='<div class="entry-head"><h3>'+esc(item.name)+'</h3><button type="button" class="text-btn" data-back>Zur Zeile ↑</button></div>'+
   '<dl>'+item.fields.filter(([,text])=>text).map(([label,text])=>'<dt>'+esc(label)+'</dt><dd>'+esc(text)+'</dd>').join('')+'</dl>'+
   (item.links.length?'<div class="entry-links">'+item.links.map(([label,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>').join('')+'</div>':'');
  panel.hidden=false;panel.focus({preventScroll:true});panel.scrollIntoView({block:'nearest'});
 });
 panel.addEventListener('click',e=>{if(e.target.closest('[data-back]'))close(true)});
 panel.addEventListener('keydown',e=>{if(e.key==='Escape')close(true)});
 return {trigger,reset};
};
