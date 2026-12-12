// Permanent Studio contract: background work may refresh saved data, never draft/UI state.
export const STUDIO_ACTIVE_POLL_MS=15000,STUDIO_IDLE_POLL_MS=60000;
export function studioStability(root){
 let dirty=false,composing=false,dragging=false,lastInteraction=Date.now(),route='',painted=false;
 const expanded=new Map();
 const touched=e=>{lastInteraction=Date.now();if(e.type==='input'||e.type==='change')if(!e.target.closest?.('.rr-library,.rr-ready')&&e.target.matches?.('input:not([type=search]),textarea,select,[contenteditable=true]'))dirty=true};
 window.addEventListener('scroll',()=>lastInteraction=Date.now(),{passive:true});
 root.addEventListener('input',touched,true);root.addEventListener('change',touched,true);root.addEventListener('pointerdown',touched,true);root.addEventListener('keydown',touched,true);
 root.addEventListener('compositionstart',()=>composing=true,true);root.addEventListener('compositionend',()=>composing=false,true);root.addEventListener('dragstart',()=>dragging=true,true);root.addEventListener('dragend',()=>dragging=false,true);
 const key=n=>{
  if(n.nodeType!==1)return '';
  if(n.dataset.studioKey)return n.tagName+':'+n.dataset.studioKey;
  if(n.dataset.kitchenKey)return 'kitchen:'+n.dataset.kitchenKey;
  if(n.id)return '#'+n.id;
  if(n.tagName==='DETAILS')return 'details:'+(n.querySelector(':scope > summary')?.textContent||'');
  if(n.matches('section,article,.ms-panel')){const heading=n.querySelector(':scope > h2,:scope > h3');if(heading)return n.tagName+':'+heading.textContent;}
  return '';
 };
 const trail=n=>{const parts=[];for(let p=n;p&&p!==root;p=p.parentElement){const k=key(p);parts.unshift(k||p.tagName+':'+(p.className||[...p.parentElement.children].indexOf(p)))}return parts.join('/')};
 const detailsKey=n=>(n.closest('.ms-sidebar')?'sidebar':route)+'/'+trail(n);
 function remember(){if(!painted)return;for(const n of root.querySelectorAll('details'))expanded.set(detailsKey(n),n.open)}
 function restoreDetails(){for(const n of root.querySelectorAll('details')){const k=detailsKey(n);if(expanded.has(k)&&n.open!==expanded.get(k))n.open=expanded.get(k)}}
 function protectedWork(){const a=document.activeElement;return dirty||composing||dragging||!!document.querySelector('dialog[open],[role=dialog][aria-modal=true]')||root.contains(a)&&a.matches('input:not([type=checkbox]):not([type=radio]),textarea,select,[contenteditable=true]')}
 function patch(old,next){
  if(old===next)return old;
  if(old.nodeType!==next.nodeType||old.nodeName!==next.nodeName){old.replaceWith(next);return next}
  if(old.nodeType===3){if(old.nodeValue!==next.nodeValue)old.nodeValue=next.nodeValue;return old}
  if(old.nodeType!==1)return old;
  // Keep control groups and their closures together. Active/unsaved forms never enter this path.
  if(old.matches('button,a,form,label,input,textarea,select')||old.matches('.ms-panel')&&old.querySelector('input,textarea,select')){old.replaceWith(next);return next}
  for(const a of [...old.attributes])if(a.name!=='open'&&!next.hasAttribute(a.name))old.removeAttribute(a.name);
  for(const a of [...next.attributes])if(a.name!=='open'&&old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
  const original=[...old.childNodes],used=new Set(),keyed=new Map(original.map(n=>[key(n),n]).filter(([k])=>k));let cursor=old.firstChild;
  for(const fresh of [...next.childNodes]){
   const k=key(fresh);let existing=k?keyed.get(k):cursor&&!key(cursor)&&cursor.nodeName===fresh.nodeName?cursor:null;
   if(existing&&used.has(existing))existing=null;
   let actual;const atCursor=!!existing&&existing===cursor;
   if(existing){used.add(existing);actual=patch(existing,fresh)}else actual=fresh;
   if(!atCursor&&actual!==cursor)old.insertBefore(actual,cursor);
   cursor=actual.nextSibling;
  }
  for(const node of original)if(!used.has(node)&&node.parentNode===old)node.remove();
  return old;
 }
 function paint(next,{view='',background=false}={}){
  if(background&&protectedWork())return false;
  const same=painted&&route===view,x=window.scrollX,y=window.scrollY,a=document.activeElement;
  const focused=same&&root.contains(a)?{id:a.id,name:a.getAttribute('name'),label:a.getAttribute('aria-label'),text:a.textContent,tag:a.tagName,index:[...root.querySelectorAll(a.tagName)].indexOf(a),start:a.selectionStart,end:a.selectionEnd}:null;
  const scrolling=[...root.querySelectorAll('*')].filter(n=>n.scrollTop||n.scrollLeft).map(n=>({node:n,path:trail(n),top:n.scrollTop,left:n.scrollLeft}));
  remember();route=view;
  if(background&&same&&root.firstChild)patch(root.firstChild,next);else{root.replaceChildren(next);dirty=false}
  restoreDetails();painted=true;
  if(same){
   if(focused&&(!a.isConnected||document.activeElement!==a)){
    const candidates=[...root.querySelectorAll(focused.tag)],target=candidates.find(n=>focused.id&&n.id===focused.id||focused.name&&n.getAttribute('name')===focused.name||focused.label&&n.getAttribute('aria-label')===focused.label)||candidates.filter(n=>n.textContent===focused.text)[0]||candidates[focused.index];
    if(target){target.focus({preventScroll:true});if(typeof focused.start==='number')try{target.setSelectionRange(focused.start,focused.end)}catch{}}
   }
   for(const s of scrolling){const n=s.node.isConnected?s.node:[...root.querySelectorAll('*')].find(n=>trail(n)===s.path);if(n){n.scrollTop=s.top;n.scrollLeft=s.left}}
   if(window.scrollX!==x||window.scrollY!==y)window.scrollTo(x,y);
  }
  return true;
 }
 return {paint,protected:protectedWork,dirty:()=>dirty,idle:()=>Date.now()-lastInteraction>60000};
}
