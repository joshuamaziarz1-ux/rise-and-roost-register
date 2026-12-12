from pathlib import Path
import json
R=Path('/workspace/mixed-pickups');W=R/'workstreams/stability';A=R/'weekly-release/effective-assets';ops=[]
def op(t,o,n):ops.append(dict(target=t,old=o,new=n))
op('/studio-stability.mjs',None,(W/'studio-stability.mjs').read_text())
op('server','  if (path === "/api/manage/snapshot" && request.method === "GET")', '''  if(path==='/api/manage/changes'&&request.method==='GET'){
    const library=url.searchParams.get('library')==='1'?await first6('SELECT version FROM studio_library WHERE workspace_id=?',row.id):null;
    return json3({id:row.id,key:[row.revision,row.published_revision,row.ledger_version,Math.floor(now/60000)].join(':'),libraryVersion:library?.version||0,serverNow:now},200,{'Cache-Control':'private, no-store'});
  }
  if (path === "/api/manage/snapshot" && request.method === "GET")''')
op('/management.mjs',"import{rrWeeklySettings,rrWeeklyDays}","import{studioStability,STUDIO_ACTIVE_POLL_MS,STUDIO_IDLE_POLL_MS}from'./studio-stability.mjs';\nimport{rrWeeklySettings,rrWeeklyDays}")
op('/management.mjs',"  let data = initial,", "  const stability=studioStability(root);\n  let backgroundPaint=false,queuedPaint=false,lastProbe=0,changeKey='',pollTimer;\n  const snapshotKey=value=>[value.revision,value.publishedRevision,value.ledgerVersion,Math.floor(Date.parse(value.now)/60000)].join(':');\n  let data = initial,")
op('/management.mjs',"  async function refresh(rerender = true) {", "  async function refresh(rerender = true, background = false) {")
op('/management.mjs',"    checking = true;\n    const refreshEpoch", "    if(background&&Date.now()-lastProbe<3000)return;\n    lastProbe=Date.now();checking = true;\n    const refreshEpoch")
op('/management.mjs',"      const next = await request('/api/manage/snapshot?' + q);", """      if(background&&!pending){
        const changes=await request('/api/manage/changes'+(view==='My Library'?'?library=1':''));
        if(refreshEpoch!==connectionEpoch||busy)return;
        if(changes.id!==workspace||typeof changes.key!=='string')throw new Error('Studio could not confirm saved updates. Your work is kept.');
        connected=true;reauth=false;if(error===connectionError)error='';connectionError='';
        if(view==='My Library')await libraryNode?.refreshBackground(changes.libraryVersion);
        if(changes.key===(changeKey||snapshotKey(data))){
          if(queuedPaint)paintUpdates();else chrome();return;
        }
      }
      const next = await request('/api/manage/snapshot?' + q);""")
op('/management.mjs',"      data = next; connected = true; reauth = false;", "      const changed=JSON.stringify({...data,now:undefined,result:undefined,duplicate:undefined})!==JSON.stringify({...next,now:undefined,result:undefined,duplicate:undefined});\n      data = next;changeKey=snapshotKey(next); connected = true; reauth = false;")
old="      if (!root.querySelector('.management') || rerender && !editing && view!=='My Library' && !orderDrag && !root.querySelector('.ms-main input[type=search]:focus') && !(view === 'Settings/Email' && root.querySelector('.ms-main input:focus')) && !(view === 'Settings/Help' && root.querySelector('.ms-help')?.contains(document.activeElement))) render(); else chrome();"
op('/management.mjs',old,"      if(!root.querySelector('.management'))render();else if(rerender&&(changed||queuedPaint))paintUpdates();else chrome();")
anchor="  function connectionFailure(problem) {"
op('/management.mjs',anchor,"""  function paintUpdates(){
    if(editing||view==='My Library'||view==='Settings/Help'||orderDrag||view==='Calendar'&&deadlineDirty()||view==='Marketing'&&marketingDraft||view==='Settings/Email'&&emailDraft||view==='Settings'&&settingsDirty()||stability.protected()){
      queuedPaint=true;chrome();return;
    }
    queuedPaint=false;backgroundPaint=true;try{render()}finally{backgroundPaint=false}chrome();
  }
  root.addEventListener('focusout',()=>{if(queuedPaint)setTimeout(()=>{if(!busy&&!checking)paintUpdates()},0)});
"""+anchor)
op('/management.mjs',"    const orderSave = root.querySelector('#save-product-order');", "    const updates=root.querySelector('#management-updates');if(updates)updates.hidden=!queuedPaint;\n    const orderSave = root.querySelector('#save-product-order');")
op('/management.mjs',"button('Check connection', () => refresh(), { class: 'ms-text' })", "h('span',{id:'management-updates',role:'status',hidden:!queuedPaint,style:{fontSize:'13px'}},'New updates received. Your work is kept.'),button('Check connection', () => refresh(), { class: 'ms-text' })")
op('/management.mjs',"  function render() {","  function render() {\n    if(!backgroundPaint)queuedPaint=false;")
op('/management.mjs',"  function canLeave() {", "  function canLeave() {\n    if(!editing&&(stability.dirty()||view==='Settings'&&settingsDirty())){if(!confirm('Leave this section and discard its unsaved fields?'))return false;if(view==='Settings')settingsDraft={};}")
op('/management.mjs',"      data = result;", "      data = result;changeKey=snapshotKey(result);")
op('/management.mjs',"button('Apply dates', () => refresh(),","button('Apply dates', async () => {await refresh(false);render()},")
op('/management.mjs',"if (deadlineDirty() || pending || editing &&","if (stability.dirty() || view==='Settings'&&settingsDirty() || deadlineDirty() || pending || editing &&")
op('/management.mjs',"return h('article', { class: 'ms-panel' }, h('div', { class: 'ms-row' }, h('strong', {}, pickupLabel(p))","return h('article', { class: 'ms-panel','data-studio-key':'pickup:'+p.id }, h('div', { class: 'ms-row' }, h('strong', {}, pickupLabel(p))")
op('/management.mjs',"{ class: 'ms-panel ms-product' }","{ class: 'ms-panel ms-product','data-studio-key':'product:'+p.id }")
op('/management.mjs',"    root.replaceChildren(h('div', { class: 'management' },","    if(page instanceof Element)page.dataset.studioKey='view:'+view+'|'+selection;\n    root.replaceChildren(h('div', { class: 'management' },")
op('/management.mjs',"through ||= from; } await refresh();","through ||= from; } await refresh(false);render();")
op('/management.mjs',"  let weeklyContentPath='';", "  let settingsDraft={};\n  const settingsDirty=()=>settingsDraft.facebook!==undefined&&settingsDraft.facebook!==(data.published.business.facebookUrl||'https://www.facebook.com/share/19KVTp3sPG/?mibextid=wwXIfr')||settingsDraft.preferences&&JSON.stringify(settingsDraft.preferences)!==JSON.stringify(data.management.notifications.preferences)||!!settingsDraft.code;\n  let weeklyContentPath='';")
op('/management.mjs',"    let code = '';", "    let code = settingsDraft.code||'';")
op('/management.mjs',"let facebookUrl = data.published.business.facebookUrl || 'https://www.facebook.com/share/19KVTp3sPG/?mibextid=wwXIfr';", "let facebookUrl = settingsDraft.facebook ?? (data.published.business.facebookUrl || 'https://www.facebook.com/share/19KVTp3sPG/?mibextid=wwXIfr');")
op('/management.mjs',"const preferences = clone(data.management.notifications.preferences);", "const preferences = clone(settingsDraft.preferences||data.management.notifications.preferences);")
op('/management.mjs',"value => facebookUrl = value", "value => {facebookUrl=value;settingsDraft.facebook=value}")
op('/management.mjs',"() => send('facebook-settings', {revision:data.revision,url:facebookUrl}, {successMessage:'Facebook link saved. All website Facebook links now use this address.'})", "async () => {if(await send('facebook-settings', {revision:data.revision,url:facebookUrl}, {successMessage:'Facebook link saved. All website Facebook links now use this address.'}))delete settingsDraft.facebook}")
op('/management.mjs',"v => code = v, { maxlength: 20", "v => {code=v;settingsDraft.code=v}, { maxlength: 20")
op('/management.mjs',".map(([key, label]) => check(label, preferences, key))", ".map(([key, label]) => field(label,preferences[key],value=>{preferences[key]=value;settingsDraft.preferences=clone(preferences)},{type:'checkbox'}))")
op('/management.mjs',"() => send('notifications', { preferences })", "async () => {if(await send('notifications', { preferences }))delete settingsDraft.preferences}")
# Main render keeps its original behavior for explicit user navigation/saves; background uses stable containers.
op('/management.mjs',"    root.replaceChildren(h('div', { class: 'management' },", "    stability.paint(h('div', { class: 'management' },")
op('/management.mjs',"? 'page' : undefined })))));", "? 'page' : undefined })))),{view:view+'|'+selection,background:backgroundPaint});")
# Orders must be read at a glance: no disclosure control, show unit and line prices.
s=(A/'management.mjs').read_text();a=s.index("      h('details', { class: 'ms-panel' }, h('summary', {}, 'Order details')");b=s.index("      panel('Customer messages",a)
old=s[a:b];new="""      h('section',{class:'ms-panel','aria-label':'Order details'},h('h2',{},'Order details'),o.lines.map(l=>h('div',{class:'ms-row ms-line',style:{gap:'14px',alignItems:'start',padding:'12px 0'}},h('div',{},h('strong',{},l.qty+' × '+l.name),l.variant&&l.variant!=='Standard'?h('p',{style:{margin:'5px 0'}},l.variant):null,h('p',{style:{margin:'5px 0',fontSize:'14px'}},money(l.unitPrice)+' each')),h('strong',{},money(l.qty*l.unitPrice)))),h('div',{class:'ms-row',style:{paddingTop:'14px',borderTop:'1px solid #d6ddcf'}},h('strong',{},'Total'),h('strong',{},money(o.total)))),
"""
op('/management.mjs',old,new)
# Stable resource identities prevent inserts from reusing another customer's card.
op('/management.mjs',"{ class: 'ms-order-card' }", "{ class: 'ms-order-card','data-studio-key':'order:'+o.id }")
op('/management.mjs',"items.map(o => h('tr', {},", "items.map(o => h('tr', {'data-studio-key':'order-row:'+o.id},")
# Foreground resume bursts are coalesced; the single-flight scheduler stops while hidden.
for event in ['online','pageshow','focus']:
 op('/management.mjs',f"window.addEventListener('{event}', () => refresh());",f"window.addEventListener('{event}', () => schedulePoll(150));")
op('/management.mjs',"document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });", "document.addEventListener('visibilitychange',()=>{clearTimeout(pollTimer);if(!document.hidden)schedulePoll(150)});")
op('/management.mjs',"  render(); await refresh();\n  setInterval(() => { if (!document.hidden && !busy && !disposed) void refresh(); }, 5000);", """  function schedulePoll(delay=stability.idle()?STUDIO_IDLE_POLL_MS:STUDIO_ACTIVE_POLL_MS){
    clearTimeout(pollTimer);if(disposed||document.hidden)return;
    pollTimer=setTimeout(async()=>{if(!disposed&&!document.hidden&&!busy)await refresh(true,true);schedulePoll()},delay);
  }
  window.addEventListener('pagehide',()=>clearTimeout(pollTimer));
  render(); await refresh();schedulePoll();""")
# Library has a separate private version; keep forms/filters outside the refreshed list.
op('/my-library.mjs',"root.refresh=()=>{", """let backgroundLoading=false;
 root.refreshBackground=async version=>{
  if(busy||backgroundLoading||dirty()||draft||categoryDraft||version===data.version)return;
  backgroundLoading=true;try{const next=await request('/api/manage/library');if(next.version!==data.version){data=next;if(!dirty()&&!draft&&!categoryDraft){const x=scrollX,y=scrollY;renderList();window.scrollTo(x,y)}}}catch(e){error=e.message;status.textContent=error;throw e}finally{backgroundLoading=false}
 };
 root.refresh=()=>{""")
(W/'patch.json').write_text(json.dumps(dict(owner='stability',operations=ops),indent=2))
