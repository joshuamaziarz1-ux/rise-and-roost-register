from pathlib import Path
import json
R=Path('/workspace/mixed-pickups');W=R/'workstreams/weekly';A=R/'kitchen-release/effective-assets';ops=[]
def op(t,o,n):ops.append(dict(target=t,old=o,new=n))
fields=[dict(key='copy_weekly_ordering_'+k,page='Weekly Ordering Notices',label=l,text=v,source='app.mjs',section='Weekly Ordering Notices',storage='contentCopy')for k,l,v in json.loads((W/'fields.json').read_text())]
shared=(W/'weekly-ordering.mjs').read_text();op('/weekly-ordering.mjs',None,shared)
server='\n'.join(s for s in shared.splitlines() if not s.startswith('import')).replace('export ','')
op('server','async function managementApi(',server+'\nasync function managementApi(')
op('server','return {...document,orderingDeadlines:rrDeadlineSettings(ledger)};', 'return {...document,orderingDeadlines:rrDeadlineSettings(ledger),weeklyOrdering:rrWeeklySettings(ledger)};')
op('/ordering-deadlines.mjs',"import {localInstant}","import{rrWeeklySettings}from'./weekly-ordering.mjs';\nimport {localInstant}")
op('/ordering-deadlines.mjs','return {...document,orderingDeadlines:rrDeadlineSettings(ledger)};', 'return {...document,orderingDeadlines:rrDeadlineSettings(ledger),weeklyOrdering:rrWeeklySettings(ledger)};')
# Ordering window is unified; retained per-family days remain preparation lead times only.
for t in ['server','/ordering-deadlines.mjs']:
 op(t,'policy=family?rrPolicy(document)[family]:null;',"policy=family?{...rrPolicy(document)[family],time:rrPolicy(document).bread.time}:null;")
op('server',' doc=rrDeadlineDocument(doc,ledger);\n if(!Array.isArray(input.lines)'," doc=rrDeadlineDocument(doc,ledger);\n if(!options.capacityParentId&&rrWeeklyRestricted(doc,input.lines,now))fail8('Baked goods ordering reopens '+rrWeeklyState(doc.weeklyOrdering,now).reopening+'. Your basket is saved.',409);\n if(!options.capacityParentId&&input.pickupMode==='separate')fail8('Choose one pickup date for this order.',409);\n if(!Array.isArray(input.lines)")
op('server',"          if(input.action==='start'){", "          if(input.action==='start'){\n            if(rrWeeklyRestricted(rrDeadlineDocument(doc,ledger),c.input.lines,now))fail8('Baked goods ordering is closed. No payment was started.',409);")
op('server','        const quoted = pending?.externalStartedAt ?',"        if(rrWeeklyRestricted(rrDeadlineDocument(JSON.parse(row.published_json),ledger),input.lines,now))fail8('Baked goods ordering reopens '+rrWeeklyState(rrWeeklySettings(ledger),now).reopening+'. Your basket is saved.',409);\n        if(input.pickupMode==='separate')fail8('Choose one pickup date for this order.',409);\n        const quoted = pending?.externalStartedAt ?")
op('server','  if(path==="/api/manage/ordering-deadlines"){',(W/'settings-branch.mjs').read_text()+'  if(path==="/api/manage/ordering-deadlines"){')
op('server','orderingDeadlines:rrDeadlineSettings(ledger2), websiteVisibility:', 'orderingDeadlines:rrDeadlineSettings(ledger2),weeklyOrdering:rrWeeklySettings(ledger2), websiteVisibility:')
entries=','.join(json.dumps(e,ensure_ascii=False,separators=(',',':'))for e in fields)
op('/website-content.mjs','export const contentCatalog=[','export const contentCatalog=['+entries+',')
op('server','  async fetch(request, env, ctx) {','  async fetch(request, env, ctx) {\n    for(const e of '+json.dumps(fields)+')if(!rrContentCatalog.some(c=>c.key===e.key))rrContentCatalog.push(e);')
# Template guards are enforced at both Studio draft-save and publish validation sites.
helper="function rrWeeklyValidate(doc){for(const key of ['message','reminder','checkout','disabled']){const value=doc.contentCopy?.['copy_weekly_ordering_'+key];if(value!==undefined&&!value.includes('{reopening}'))bad5('Keep {reopening} in the weekly ordering '+key+'.');}}\n"
op('server','async function managementApi(',helper+'async function managementApi(')
op('server','rrValidateContent(next); await rrSetPolicyVersion', 'rrWeeklyValidate(next);rrValidateContent(next); await rrSetPolicyVersion')
op('server','rrValidateContent(draft);rrValidateContent(published);','rrWeeklyValidate(draft);rrWeeklyValidate(published);rrValidateContent(draft);rrValidateContent(published);')
# Client browse/save is independent of pickup eligibility; submitting stays fully validated.
op('/app.mjs',"import {storyContent", "import{rrWeeklyState,rrWeeklyBaked,rrWeeklyRestricted,rrWeeklyWording}from'./weekly-ordering.mjs';\nimport {storyContent")
op('/app.mjs',"  const pickupUnavailable=(p,qty=1)=>!!p?.orderingAvailability", "  const weeklyState=()=>rrWeeklyState(doc.weeklyOrdering,calendarNow());\n  const weeklyText=(key,fallback)=>rrWeeklyWording(rrText('copy_weekly_ordering_'+key,fallback),doc.weeklyOrdering,calendarNow());\n  const pickupUnavailable=(p,qty=1)=>!(rrWeeklyBaked(p,doc)&&!weeklyState().open)&&!!p?.orderingAvailability")
s=(A/'app.mjs').read_text();start=s.index('  const breadDeadlinePassed=');end=s.index('  function kitchenNote',start);op('/app.mjs',s[start:end],'  const breadDeadlinePassed=p=>false;\n')
for key,old in [('title','copy_ordering_deadline_notice_title'),('message','copy_ordering_deadline_notice_message'),('button','copy_ordering_deadline_notice_button')]:
 # Replace each whole rrText call, keeping user-entered notice data isolated from the retired notice.
 start=s.index('rrText("'+old+'"');end=start;depth=0;quoted=False;escape=False
 for i in range(start+6,len(s)):
  c=s[i]
  if quoted:
   if escape:escape=False
   elif c=='\\':escape=True
   elif c=='"':quoted=False
  elif c=='"':quoted=True
  elif c=='(':depth+=1
  elif c==')':
   depth-=1
   if depth==0:end=i+1;break
 # Find via balanced simpler JSON string decoding for arguments.
 import re
 match=re.search(r'rrText\("'+old+r'",("(?:\\.|[^"\\])*")\)',s);assert match,old
 default=next(e['text']for e in fields if e['key']=='copy_weekly_ordering_'+key);op('/app.mjs',match[0],"weeklyText("+json.dumps(key)+','+json.dumps(default)+')')
op('/app.mjs',"()=>{dialog.close();if(path!=='/shop')navigate('/shop');}","()=>{dialog.close();}")
op('/app.mjs',"    if(breadDeadlinePassed(product)){kitchenNote();return;}\n",'')
op('/app.mjs',"    if(pickupUnavailable(product,quantity)){notify('No eligible pickup is currently available for this item and quantity. Your basket is unchanged.',true);return;}\n",'')
op('/app.mjs',"  const soldOut = (p) => p.soldOut === true || p.stock === 0;", "  const soldOut = (p) => p.soldOut === true || !rrWeeklyBaked(p,doc)&&p.stock === 0;")
op('/app.mjs',"    const canSeparate=!checkoutLocked&&!cart.checkout?.ref&&pickupOptions.canSeparate;",'    const canSeparate=false;')
op('/app.mjs',"    const invalidBasket =", "    const weeklyBlocked=rrWeeklyRestricted(doc,cart.lines,calendarNow());\n    const invalidBasket =")
op('/app.mjs'," > l.p.stock));", " > l.p.stock&&!(weeklyBlocked&&rrWeeklyBaked(l.p,doc))));")
op('/app.mjs','const checkoutBaseInvalid = () => orderSubmitting ||','const checkoutBaseInvalid = () => weeklyBlocked || orderSubmitting ||')
op('/app.mjs',"action.textContent = orderSubmitting ?", "action.textContent = weeklyBlocked ? weeklyText('disabled',"+json.dumps(fields[5]['text'])+") : orderSubmitting ?")
op('/app.mjs','      orderSubmitting ? rrText("copy_eedd6c258aaa"',"      weeklyBlocked ? weeklyText('disabled',"+json.dumps(fields[5]['text'])+") : orderSubmitting ? rrText(\"copy_eedd6c258aaa\"")
op('/app.mjs',"        if (orderSubmitting) return;\n        if (invalidBasket)","        if (orderSubmitting) return;\n        if(rrWeeklyRestricted(doc,cart.lines,calendarNow()))throw new Error(weeklyText('checkout',"+json.dumps(fields[4]['text'])+"));\n        if (invalidBasket)")
op('/app.mjs','              paymentPanel?.node,\n              action,',"              weeklyBlocked?h('p',{class:'small-note',role:'status','data-weekly-checkout':true},weeklyText('checkout',"+json.dumps(fields[4]['text'])+")):null,\n              weeklyBlocked?null:paymentPanel?.node,\n              action,")
op('/app.mjs','    const main = site.querySelector("main");',"    const main = site.querySelector(\"main\");\n    if(shopRoute()&&!weeklyState().open&&!isPreview&&!editing)main.prepend(h('p',{role:'status','data-weekly-reminder':true,style:{background:'#eef2e8',color:'#3e5946',padding:'12px 16px',borderRadius:'7px',fontSize:'15px'}},weeklyText('reminder',"+json.dumps(fields[3]['text'])+")));")
op('/app.mjs','    else root.replaceChildren(betaNotice, site);',"    else root.replaceChildren(betaNotice, site);\n    if(shopRoute()&&!weeklyState().open&&!isPreview&&!editing)queueMicrotask(()=>{if(!shopRoute()||weeklyState().open)return;const key='rr-weekly-notice:'+workspace+':'+weeklyState().nextOpenAt;try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1')}catch{if(window.rrWeeklySeen===key)return;window.rrWeeklySeen=key}kitchenNote();});")
op('/app.mjs',"const next = Math.min(...doc.pickups.flatMap", "const next = Math.min(rrWeeklyState(doc.weeklyOrdering,calendarNow()).nextChangeAt,...doc.pickups.flatMap")
# Link settings to the same six Website Content fields, with existing Draft and Publish semantics.
op('/management.mjs',"import{kitchenChecklist}","import{rrWeeklySettings,rrWeeklyDays}from'./weekly-ordering.mjs';\nimport{kitchenChecklist}")
op('/management.mjs',"  let kitchenDate='',kitchenUnverified=false;", "  let weeklyContentPath='';\n  let kitchenDate='',kitchenUnverified=false;")
op('/management.mjs',"menu('Payments', 'Settings/Payments'),", "panel('Weekly Ordering Schedule',h('p',{},'America/Indiana/Indianapolis · '+rrWeeklyDays[rrWeeklySettings({management:{settings:data.management.settings}}).open.day]+' '+rrWeeklySettings({management:{settings:data.management.settings}}).open.time+' through '+rrWeeklyDays[rrWeeklySettings({management:{settings:data.management.settings}}).close.day]+' '+rrWeeklySettings({management:{settings:data.management.settings}}).close.time),button('Edit weekly schedule',()=>edit('weekly-schedule',clone(rrWeeklySettings({management:{settings:data.management.settings}}))),{class:'ms-secondary'}),button('Edit ordering notices',()=>{weeklyContentPath='/weekly-ordering-notices';go('Website Content')},{class:'ms-secondary'})),menu('Payments', 'Settings/Payments'),")
op('/management.mjs',"  function editForm() {\n    const e = editing, v = e.values;", "  function editForm() {\n    const e = editing, v = e.values;\n    if(e.type==='weekly-schedule')return form('Weekly Ordering Schedule',[h('p',{},'America/Indiana/Indianapolis. Opening is inclusive; closing is exclusive. Preparation lead times, approved pickup dates and capacity still apply.'),f('Opening day',v.open,'day',{choices:rrWeeklyDays.map((label,value)=>({label,value:String(value)}))}),f('Opening time',v.open,'time',{type:'time'}),f('Closing day',v.close,'day',{choices:rrWeeklyDays.map((label,value)=>({label,value:String(value)}))}),f('Closing time',v.close,'time',{type:'time'})],()=>send('weekly-ordering',{ledgerVersion:e.ledgerVersion,scheduleVersion:v.version,schedule:{open:{day:Number(v.open.day),time:v.open.time},close:{day:Number(v.close.day),time:v.close.time}}}),'Save weekly schedule');")
op('/management.mjs',"      orderingDeadlines(),", "      h('p',{class:'ms-note'},'New baked goods orders follow the Weekly Ordering Schedule in Settings. Existing preparation lead times still determine eligible pickups.'),")
op('/management.mjs',"visualEditor({draft:e.values,published:data.published", "visualEditor({initialPath:weeklyContentPath||'/',draft:e.values,published:data.published")
op('/visual-parent.mjs','export function visualEditor({draft,','export function visualEditor({initialPath=\'/\',draft,')
op('/visual-parent.mjs',"path='/',state=''","path=initialPath,state=''")
op('/visual-parent.mjs',"field('Page','/'", "field('Page',initialPath")
# Dedicated editor section replaces the retired add-to-basket notice section without touching its saved content.
for old,new in [('/ordering-deadline-notice','/weekly-ordering-notices'),('Ordering Deadline Notice','Weekly Ordering Notices')]:
 s=(A/'visual-parent.mjs').read_text()
 # Multiple contexts are updated as one exact module transformation below.
visual=(A/'visual-parent.mjs').read_text()
# Apply existing visual operations to a working copy, then one final operation for the section-specific edits.
for x in [o for o in ops if o['target']=='/visual-parent.mjs']:
 assert visual.count(x['old'])==1,x['old'];visual=visual.replace(x['old'],x['new'],1)
changed=visual.replace('/ordering-deadline-notice','/weekly-ordering-notices').replace('Ordering Deadline Notice','Weekly Ordering Notices')
a='const noticeKeys='+json.dumps(['copy_ordering_deadline_notice_'+k for k in ['title','message','button']],separators=(',',':'))+';'
# Existing source uses spaces in this JSON array.
import re
changed=re.sub(r'const noticeKeys=\[[^;]+;', 'const noticeKeys='+json.dumps([e['key']for e in fields])+';',changed,count=1)
changed=changed.replace("type:entry.label==='Popup message'?'textarea':'text'", "type:['Popup message','Persistent Shop reminder','Checkout notice'].includes(entry.label)?'textarea':'text'")
changed=changed.replace("const noticePanel=h('section'", "const noticePanel=h('section'")
changed=changed.replace("noticePanel.append(control);return", "if(['message','reminder','checkout','disabled'].some(k=>entry.key==='copy_weekly_ordering_'+k))control.append(h('small',{},'Keep {reopening}; it follows the configured opening day and time.'));noticePanel.append(control);return")
changed=changed.replace("noticeFields.some(e=>!String(get({kind:'copy',key:e.key})).trim())", "noticeFields.some(e=>{const value=String(get({kind:'copy',key:e.key}));return !value.trim()||['message','reminder','checkout','disabled'].some(k=>e.key==='copy_weekly_ordering_'+k)&&!value.includes('{reopening}')})")
op('/visual-parent.mjs',visual,changed)
(W/'patch.json').write_text(json.dumps(dict(owner='weekly',operations=ops),indent=2))
