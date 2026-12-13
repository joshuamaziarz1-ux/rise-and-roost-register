from pathlib import Path
import json
R=Path('/workspace/mixed-pickups');W=R/'workstreams/product-photos';A=R/'design-release/effective-assets';ops=[]
def op(t,o,n):ops.append(dict(target=t,old=o,new=n))
s=(A/'management.mjs').read_text();start=s.index('        p.images.map((photo, index)');end=s.index("        f('Description'",start)
op('/management.mjs',s[start:end],"        productPhotos(p),\n")
anchor='  function flightConfiguration('
pos=s.index(anchor)
helper='''  function productPhotos(p) {
    const move=(from,to)=>{if(busy||to<0||to>=p.images.length)return;const [photo]=p.images.splice(from,1);p.images.splice(to,0,photo);marked();render();};
    const add=async files=>{const chosen=Array.from(files||[]);if(!chosen.length||busy)return;if(chosen.length>6-p.images.length){error='Choose no more than '+(6-p.images.length)+' additional photographs (six per product).';render();return;}for(const file of chosen){const count=p.images.length;await upload(file,src=>p.images.push({src,alt:p.name||'',x:50,y:50}),'Photograph uploaded. Save product live to keep your changes.');if(p.images.length===count)break;}};
    return panel('Product photographs',h('p',{class:'ms-note'},'Up to six photographs. The main photograph appears in the Shop. Changes are kept when you save this product.'),
      h('div',{class:'rr-product-photos'},p.images.map((photo,index)=>h('section',{class:'rr-product-photo rr-studio-card','aria-label':'Product photograph '+(index+1),'data-studio-key':'product-photo:'+index},
        h('img',{src:photo.src,alt:photo.alt||p.name,loading:'lazy',class:'rr-product-photo-thumb'}),h('h3',{},index===0?'Main photograph':'Photograph '+(index+1)),
        f('Photo description '+(index+1),photo,'alt',{maxlength:300}),
        h('div',{class:'ms-actions'},button('Make main',()=>move(index,0),{class:'ms-secondary',disabled:busy||index===0,'aria-label':'Make photograph '+(index+1)+' main'}),button('Move earlier',()=>move(index,index-1),{class:'ms-secondary',disabled:busy||index===0,'aria-label':'Move photograph '+(index+1)+' earlier'}),button('Move later',()=>move(index,index+1),{class:'ms-secondary',disabled:busy||index===p.images.length-1,'aria-label':'Move photograph '+(index+1)+' later'})),
        h('label',{class:'field'},'Replace photograph',h('input',{type:'file',accept:studioPhotoAccept,disabled:busy,'aria-label':'Replace photograph '+(index+1),onchange:event=>upload(event.target.files[0],src=>photo.src=src,'Photograph uploaded. Save product live to keep your changes.')})),
        button('Remove photograph',()=>{if(busy)return;p.images.splice(index,1);marked();render();},{class:'ms-text',disabled:busy,'aria-label':'Remove photograph '+(index+1)})
      ))),
      p.images.length<6?h('label',{class:'field'},'Add photographs',h('input',{type:'file',accept:studioPhotoAccept,multiple:true,disabled:busy,'aria-label':'Add product photographs',onchange:event=>add(event.target.files)})):h('p',{class:'ms-note',role:'status'},'All six photograph spaces are in use. Replace or remove a photograph to add another.'));
  }
'''
op('/management.mjs',anchor,helper+anchor)
op('/management.mjs','async function upload(file, onDone) {','async function upload(file, onDone, successMessage) {')
op('/management.mjs',"contentUploadStatus = 'Photo uploaded. Save draft to keep it, then Preview or Publish changes to update the website.';","contentUploadStatus = successMessage || 'Photo uploaded. Save draft to keep it, then Preview or Publish changes to update the website.';")
# Existing optimized upload and save/version/auth flow remain unchanged.
css='''
.management .rr-product-photos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--studio-gap)}
.management .rr-product-photo{min-width:0;margin:0;overflow-wrap:anywhere}
.management .rr-product-photo-thumb{display:block;width:160px;height:140px;max-width:100%;object-fit:contain;background:var(--studio-paper);border-radius:7px}
.management .rr-product-photo h3{margin:14px 0}
.management .rr-product-photo .ms-actions{display:flex;flex-wrap:wrap}
@media(max-width:600px){.management .rr-product-photos{grid-template-columns:minmax(0,1fr)}}
'''
op('/management-theme.css',(A/'management-theme.css').read_text(),(A/'management-theme.css').read_text()+css)
s=(A/'app.mjs').read_text()
op('/app.mjs','for (const option of product.assortment.options) if (option.enabled && option.photo?.src)', 'for (const option of product.assortment?.options || []) if (option.enabled && option.photo?.src)')
op('/app.mjs','    let current = entries[0];',"    if(!entries.length)return {element:img(null,'detail-image'),viewFlavor:()=>{}};\n    let current = entries[0],ignoreClickUntil=0,countLabel=null;")
op('/app.mjs',"const main = button(large, () => openPhoto(),", "const main = button(large, () => {if(Date.now()>=ignoreClickUntil)openPhoto();},")
op('/app.mjs',"      current = entry; large.src","      if(countLabel)countLabel.textContent=(entries.indexOf(entry)+1)+' / '+entries.length;\n      current = entry; large.src")
op('/app.mjs',"    const thumbnails = [];", "    large.loading='eager';large.decoding='async';\n    const thumbnails = [];")
old="    return { element: h('div', { class: 'flight-gallery' }, main, row), viewFlavor:"
new="""    const step=delta=>choose(entries[(entries.indexOf(current)+delta+entries.length)%entries.length]);
    let start=null;
    if(entries.length>1){main.style.touchAction='pan-y';main.addEventListener('touchstart',event=>{const t=event.touches[0];start=event.touches.length===1?{x:t.clientX,y:t.clientY}:null;},{passive:true});main.addEventListener('touchend',event=>{if(!start)return;const t=event.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;start=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4){ignoreClickUntil=Date.now()+600;step(dx<0?1:-1);}},{passive:true});main.addEventListener('touchcancel',()=>start=null,{passive:true});}
    const status=countLabel=h('span',{class:'rr-gallery-count','aria-live':'polite'},'1 / '+entries.length);
    const prev=button('‹',()=>step(-1),{'aria-label':'Previous product photograph',class:'rr-gallery-arrow'}),next=button('›',()=>step(1),{'aria-label':'Next product photograph',class:'rr-gallery-arrow'});
    const container=h('div',{class:'flight-gallery','aria-label':'Product photographs'},main,entries.length>1?h('div',{class:'rr-gallery-navigation'},prev,status,next):null,entries.length>1?row:null);
    main.addEventListener('keydown',event=>{if(entries.length>1&&['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();step(event.key==='ArrowLeft'?-1:1);}});
    return { element:container, viewFlavor:"""
op('/app.mjs',old,new)
op('/app.mjs','const photoGallery = isFlight(p) ? flightPhotoGallery(p) : null;', 'const photoGallery = flightPhotoGallery(p);')
# Row is now managed by the common gallery; keep fallback branch inert to avoid redesigning detail content.
css=".rr-gallery-navigation{display:flex;align-items:center;justify-content:center;gap:16px;margin:10px 0}.rr-gallery-arrow{min-width:44px;min-height:44px;border:1px solid #c9d2bf;border-radius:7px;background:#faf7f0;color:#3e5946;font-size:28px;line-height:1;cursor:pointer}.rr-gallery-count{font-size:14px;color:#3e5946}.flight-gallery{min-width:0}.flight-photo-main{touch-action:pan-y}.flight-photo-thumbnails img{max-width:100%}"
op('/app.mjs',"  function flightPhotoGallery(product) {", "  document.head.append(h('style',{'data-product-gallery':true},"+json.dumps(css)+"));\n  function flightPhotoGallery(product) {")
op('server','if (!Array.isArray(p.images) || p.images.length > 8)\n      fail8("Use no more than eight photos per product.");','if (!Array.isArray(p.images) || p.images.length > 6)\n      fail8("Use no more than six photos per product.");')
(W/'patch.json').write_text(json.dumps(dict(owner='product-photos',operations=ops),indent=2))
