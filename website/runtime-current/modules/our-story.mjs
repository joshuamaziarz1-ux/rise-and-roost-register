import {h} from './dom.mjs';
import {bound,pathValue,visualPreview} from './visual-source.mjs';
export function storySource(doc){const page=doc.pages.find(p=>p.slug==='/about');return {page,section:page?.sections.find(s=>!s.hidden)||page?.sections[0]};}
const starter=text=>/This is starter copy for Danielle|editable starter story|make it yours\./i.test(text||'');
export function storyContent(doc){
 const {page,section}=storySource(doc);if(!page||!section)return h('div',{});
 const edit=visualPreview&&document.documentElement.classList.contains('rr-edit-mode'),pageIndex=doc.pages.indexOf(page),sectionIndex=page.sections.indexOf(section);
 const photos=[{src:section.image,source:{kind:'path',path:['pages',pageIndex,'sections',sectionIndex,'image']},value:()=>bound(section,'image',section.image),alt:section.alt||''},...['storyPhoto2','storyPhoto3'].map(key=>({src:doc.contentImages?.[key],source:{kind:'path',path:['contentImages',key]},value:()=>pathValue(['contentImages',key],doc.contentImages?.[key]||''),alt:''}))];
 const text=starter(section.body)?'':section.body||'',heading=h('h1',{id:'rr-story-heading'},bound(section,'title',section.title||page.title||'Click to add your heading.'));
 const copy=h('div',{class:'rr-story-copy'},heading,...(text?text.split(/\n\s*\n/).map(paragraph=>h('p',{},bound(section,'body',paragraph))):edit?[h('p',{},bound(section,'body','Click to write your story.'))]:[]));
 const pictures=h('div',{class:'rr-story-photos'},photos.map((photo,index)=>photo.src?h('img',{class:'rr-story-photo',src:photo.value(),alt:photo.alt,loading:'lazy'}):edit?h('div',{class:'rr-story-add-photo'},h('img',{src:pathValue(photo.source.path,'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%222%22 height=%222%22/%3E'),alt:'Add story photo '+(index+1)}),h('span',{},'Add story photo '+(index+1))):null));
 return h('div',{class:'rr-story-grid'+(!edit&&!photos.some(p=>p.src)?' rr-story-text-only':'')},copy,pictures);
}
export const storyCSS=`
.site-root .site-header nav .rr-story-nav{display:inline-flex;align-items:center;justify-content:center;font:inherit;color:var(--muted);background:transparent;border:0;padding:8px 0;min-height:44px;white-space:nowrap;cursor:pointer}
.site-root .rr-story-nav:focus-visible,.site-root .rr-story-close:focus-visible{outline:3px solid var(--green);outline-offset:3px}
.rr-story-editor-backdrop{position:fixed;inset:0;background:#14251d99;z-index:1000}
.rr-story-dialog{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);margin:0;z-index:1001;padding:0;border:1px solid #d2d8cc;border-radius:var(--radius);background:var(--paper);color:var(--ink);width:min(1100px,calc(100vw - 40px));max-width:none;max-height:none;overflow:hidden;box-shadow:0 18px 60px #1c302b33}
.rr-story-dialog::backdrop{background:#14251d99}
.rr-story-scroll{min-height:min(640px,76vh);min-height:min(640px,76dvh);max-height:88vh;max-height:88dvh;overflow:auto;overscroll-behavior:contain}
.site-root .rr-story-close{position:absolute;top:12px;right:12px;z-index:2;display:grid;place-items:center;box-sizing:border-box;width:32px;height:32px;min-width:32px;min-height:32px;padding:0;border:0;background:var(--paper);color:var(--green);border-radius:var(--radius);font-family:var(--body);font-size:20px;font-weight:400;line-height:1;cursor:pointer}
.rr-story-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(230px,1fr);gap:36px;padding:48px}
.rr-story-copy{min-width:0}.rr-story-copy h1{font-size:clamp(30px,4vw,48px);margin:0 0 24px;padding-right:28px}
.rr-story-copy p{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.8;margin:0 0 18px}
.rr-story-photos{display:grid;align-content:start;gap:20px;padding-top:20px;min-width:0}
.rr-story-photo{display:block;box-sizing:border-box;width:100%;height:240px;object-fit:cover;border:7px solid white;border-radius:var(--radius);box-shadow:0 4px 15px #273c3220}
.rr-story-add-photo{position:relative;display:grid;place-items:center;padding:18px;border:1px dashed #9cab94;border-radius:var(--radius);background:transparent;color:var(--ink);min-height:120px}
.rr-story-add-photo img{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.rr-story-add-photo span{pointer-events:none}.rr-story-add-photo:focus-within{outline:2px solid #7d9472;outline-offset:3px}
.rr-story-text-only{grid-template-columns:1fr}.rr-story-text-only .rr-story-photos{display:none}
@media(max-width:760px){.site-root.experience .site-header nav{gap:clamp(10px,4vw,24px)}.site-root .site-header nav .rr-story-nav{font-size:13px}}
@media(max-width:700px){.rr-story-dialog{width:calc(100vw - 16px)}.rr-story-scroll{min-height:calc(100vh - 24px);min-height:calc(100dvh - 24px);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px)}.rr-story-grid{grid-template-columns:1fr;padding:52px 22px 26px;gap:12px}.rr-story-photos{padding-top:8px}}
`;
