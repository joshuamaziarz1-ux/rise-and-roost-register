from pathlib import Path
import json,urllib.parse
W=Path(__file__).resolve().parent
paths=['<path d="m3 10 9-7 9 7M5 9v12h5v-7h4v7h5V9"/>','<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>','<path d="M5 7h14l2 14H3L5 7Z"/><path d="M8 7V6a4 4 0 0 1 8 0v1"/>','<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/>','<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>']
media='(max-width:900px), (orientation:landscape) and (max-height:500px) and (hover:none) and (pointer:coarse)'
css='''
/* Mobile navigation has its own compact typography; all other Studio type is unchanged. */
@media '''+media+''' {
 .management.management .ms-bottom{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;position:fixed;inset:auto 0 0;z-index:30;box-sizing:border-box;width:100%;border-top:1px solid #ccd6c4;background:#fafbf7;padding:5px max(5px,env(safe-area-inset-right)) calc(5px + env(safe-area-inset-bottom)) max(5px,env(safe-area-inset-left))}
 .management.management .ms-bottom button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:0;width:100%;min-height:54px;padding:6px 2px;border:0;border-radius:7px;background:transparent;font-size:12px;line-height:1.2;letter-spacing:normal;white-space:nowrap;overflow-wrap:normal;word-break:normal}
 .management.management .ms-bottom button::before{content:'';display:block;flex:none;width:22px;height:22px;background:currentColor;-webkit-mask:center/contain no-repeat var(--studio-nav-icon);mask:center/contain no-repeat var(--studio-nav-icon)}
 .management .ms-main{padding-bottom:calc(100px + env(safe-area-inset-bottom))}
 .management .ms-form-actions{bottom:calc(70px + env(safe-area-inset-bottom))}
'''
for i,body in enumerate(paths,1):
 svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>'
 css+=' .management .ms-bottom button:nth-child('+str(i)+'){--studio-nav-icon:url("data:image/svg+xml,'+urllib.parse.quote(svg,safe='')+'")}\n'
css+='''}
/* Wider phone landscape still uses bottom navigation; desktop layouts are unaffected. */
@media(min-width:901px) and (orientation:landscape) and (max-height:500px) and (hover:none) and (pointer:coarse){
 .management .ms-sidebar{display:none}
 .management .ms-workspace{margin-left:0}
}
'''
(W/'mobile-nav.css').write_text(css)
(W/'patch.json').write_text(json.dumps({'owner':'mobile-nav','operations':[{'target':'/management-theme.css','old':None,'new':None}]},indent=2))
# Append inside the existing Studio stylesheet; do not add a new asset or change markup/actions.
A=Path('/workspace/mixed-pickups/photo-release/effective-assets/management-theme.css');before=A.read_text();(W/'patch.json').write_text(json.dumps({'owner':'mobile-nav','operations':[{'target':'/management-theme.css','old':before,'new':before+css}]},indent=2))
