from pathlib import Path
import json,shutil,hashlib
R=Path('/workspace/mixed-pickups'); W=R/'workstreams/finance-mail';out=R/'finance-mail-release';out.mkdir(exist_ok=True)
base=(R/'nav-release/candidate.mjs').read_text();marker='const postOrderAssets = ';i=base.index(marker)+len(marker);assets,n=json.JSONDecoder().raw_decode(base[i:]);prefix=base[:i];suffix=base[i+n:];ops=[]
def server(old,new):
 global prefix
 assert prefix.count(old)==1,(old[:150],prefix.count(old));prefix=prefix.replace(old,new,1);ops.append({'target':'server','old':old,'new':new})
def asset(path,body):
 old=assets.get(path);assets[path]=body;ops.append({'target':path,'old':old,'new':body})
def module(n):return (W/n).read_text().replace('export{RRF};','').replace('export{RRE};','')
new='\n'.join(module(n)for n in['finance-engine.mjs','report-api.mjs','email-engine.mjs','email-api.mjs']);server('async function managementApi(',new+'\nasync function managementApi(')
server('  if(path.startsWith("/api/manage/gift-"))','  if(path==="/api/manage/financial-report")return rrFinanceApi({db,row,actor,input,request,json:json3,env:emailEnv});\n  if(path==="/api/manage/snapshot"&&url.searchParams.get("financialOnly")==="1"){if(actor.role!=="owner")bad5("Only the owner can view reports.",403);return json3({financialOnly:true,id:row.id,ledgerVersion:row.ledger_version,key:[row.revision,row.published_revision,row.ledger_version,Math.floor(now/60000)].join(":"),now});}\n  if(path.startsWith("/api/manage/gift-"))')
server("const action=path.slice('/api/manage/gift-'.length);","const action=path.slice('/api/manage/gift-'.length);if(action.startsWith('email-'))return rrEmailApi({db,env,row,actor,input,action,request,json});")
server('return json({cards:cards.map(RG.safe),transactions,deliveries,alerts,designs:',"return json({emailTemplatesVersion:await RG.one(db,'SELECT COALESCE(sum(version),0) AS v FROM rr_gift_email_templates WHERE workspace_id=?',ws),cards:cards.map(RG.safe),transactions,deliveries,alerts,designs:")
server("const i=gifts.intents[n],details=JSON.parse(i.details_json);","const i=gifts.intents[n],details=JSON.parse(i.details_json);details.purchaserName=order.customer.name;")
# Mark only NEW gift receipts for the dedicated transactional outbox. Existing notifications are untouched.
server('order.notifications.push({ id: makeToken(), event: event2, at, status: "queued", attempts: 0 });','order.notifications.push({ id: makeToken(), event: event2, at, status: "queued", attempts: 0,...(order.giftPurchaseCents&&event2==="received"?{managedBy:"gift-templates"}:{}) });')
server('(order2.notifications || []).map((n2)', '(order2.notifications || []).filter(n=>n.managedBy!=="gift-templates").map((n2)')
# Snapshot actual category for newly submitted product lines. Historical lines are never edited.
server('      productId: product.id,\n      variantId: variant.id,','      productId: product.id,\n      categorySnapshot: (()=>{const c=(doc.productCategories||[]).find(c=>c.id===product.categoryId);return c?{id:c.id,name:c.name}:null;})(),\n      variantId: variant.id,')
# New delivery jobs get immutable template snapshots. Prior attempted jobs retain their original provider payload.
a="body:JSON.stringify({from:SENDER,to:[j.recipient],subject:'A little Rise & Roost gift for you',html:"
b="body:JSON.stringify({from:SENDER,to:[j.recipient],...((await rrEmailDelivery(db,env,j,c,secret))||{subject:'A little Rise & Roost gift for you',html:"
server(a,b)
a="(d.message||'')+'\\nOpen your private gift card: '+url})});";b="(d.message||'')+'\\nOpen your private gift card: '+url})})});";server(a,b)
old="env.REVIEW_BUILD==='true'?'simulated':'delivered',providerId,now,j.id,lease).run();"
server("last_error=NULL WHERE id=? AND lease=?\","+old,"last_error=NULL WHERE id=? AND lease=?\","+old.replace("'delivered',providerId,now","'accepted',providerId,env.REVIEW_BUILD==='true'?now:null"))
server(' }await rrGiftOwnerDrain(db,env,now);',' }await rrGiftOwnerDrain(db,env,now);await rrEmailDrain(db,env,now);')
# Physical-ready transactional email is guarded by the same atomic activation commit.
old="if(JSON.parse(c.details_json).delivery==='digital')statements.push(rrGiftMailStatement(db,row.id,c,'delivery',Date.now(),committed,ca));"
new=old+"else if(order.customer.emailOptIn&&order.customer.email){const context=rrEmailContext(order,JSON.parse(row.published_json));context.verified=true;context.amount=c.face_cents;context.url=rrEmailOrigin(env)+trackingPath(row.id,order);statements.push(await rrEmailJobStatement(db,row.id,'physical_ready',context,order.customer.email,'physical-ready:'+c.id,committed,ca,{orderId:order.id,cardId:c.id}));}"
server(old,new)
old="if(action==='activate'&&JSON.parse(c.details_json).delivery==='digital')statements.push(rrGiftMailStatement(db,ws,c,'delivery',x.now,success,successArgs));"
new=old+"if(action==='activate'&&JSON.parse(c.details_json).delivery==='physical'&&JSON.parse(c.details_json).deliveryEmail){const d=JSON.parse(c.details_json),context={purchaserName:d.senderName,recipientName:d.recipientName,amount:c.face_cents,verified:true,url:rrEmailOrigin(env)+'/gift-cards/balance'};statements.push(await rrEmailJobStatement(db,ws,'physical_ready',context,d.deliveryEmail,'physical-ready:'+c.id,success,successArgs,{cardId:c.id}));}"
server(old,new)
server("'rr_gift_outbox','rr_gift_alerts']", "'rr_gift_outbox','rr_gift_alerts','rr_gift_email_templates','rr_gift_email_versions','rr_gift_email_jobs','rr_gift_email_snapshots']")
# Sales reports stay in their existing navigation section; background probes avoid complete history downloads.
s=assets['/management.mjs'];s="import{financialDashboard}from'./financial-report.mjs';\n"+s
start=s.index('  function reports() {');end=s.index('  let giftNode=null;',start)
s=s[:start]+"  let financialNode=null;\n  function reports(){if(!financialNode)financialNode=financialDashboard({request,apiPrefix:initial.productionOwnerAccess?'/studio':''});else financialNode.refresh(data.ledgerVersion);return financialNode;}\n"+s[end:]
s=s.replace("if(view==='Gift Cards'&&giftNode&&!giftNode.canLeave())return false;", "if(view==='Gift Cards'&&giftNode&&!giftNode.canLeave())return false;\n    if(view==='Sales Reports'&&financialNode&&!financialNode.canLeave())return false;")
s=s.replace("({ view, selection, filter, search, editing } = next); error = '';", "const leavingReport=view==='Sales Reports'&&next.view!=='Sales Reports';\n    ({ view, selection, filter, search, editing } = next); error = '';\n    if(leavingReport){changeKey=null;void refresh(false);}")
s=s.replace("if(background&&!pending){", "if(view==='Sales Reports'&&data.management&&!pending)q.set('financialOnly','1');\n      if(background&&!pending){")
s=s.replace("if (next.id !== workspace || !next.management)", "if(next.financialOnly&&view==='Sales Reports'&&next.id===workspace){financialNode?.refresh(next.ledgerVersion);changeKey=next.key;connected=true;reauth=false;chrome();return;}\n      if (next.id !== workspace || !next.management)",1)
s=s.replace("if(!root.querySelector('.management'))render();","if(view==='Gift Cards'&&giftNode&&!editing&&!pending){giftNode.refresh();chrome();return;}\n      if(!root.querySelector('.management'))render();")
asset('/management.mjs',s)
s=assets['/gifts-studio.mjs'];s="import{giftEmailEditor}from'./gift-email-editor.mjs';\n"+s
s=s.replace("let data,tab='Overview'", "let emailNode=null;let data,tab='Overview'")
s=s.replace("root.canLeave=()=>!dirty||confirm('Leave without saving these gift card edits?');", "root.canLeave=()=>!busy&&(!emailNode||tab!=='Email Templates'||emailNode.canLeave())&&(!dirty||confirm('Leave without saving these gift card edits?'));")
s=s.replace("if(!force&&(dirty||root.contains(document.activeElement)))return;", "if(!force&&(dirty||root.contains(document.activeElement)))return;if(tab==='Email Templates')emailNode?.refresh();")
s=s.replace("['Overview','Cards','Pending','Create','Designs','Transactions']", "['Overview','Cards','Pending','Create','Designs','Email Templates','Transactions']")
s=s.replace("if(tab!==t&&dirty&&!confirm", "if(tab!==t&&tab==='Email Templates'&&emailNode&&!emailNode.canLeave())return;if(tab!==t&&dirty&&!confirm")
s=s.replace("tab==='Overview'?overview():", "tab==='Email Templates'?(emailNode||(emailNode=giftEmailEditor({request,upload,act}))):tab==='Overview'?overview():")
asset('/gifts-studio.mjs',s)
s=assets.get('/orders.mjs',(R/'nav-release/effective-assets/orders.mjs').read_text());s=s.replace('export const notificationLabels = {',"export const notificationLabels = {\n  get delivered(){return rrText('gift_email_delivery_confirmed','Email service confirmed delivery');},\n  get simulated(){return rrText('gift_email_beta_simulation','Beta email simulation; no customer email was sent');},\n  get review(){return rrText('gift_email_delivery_review','Email delivery needs review; use your order page for updates');},");asset('/orders.mjs',s)
for name,file in[('/financial-report.mjs','report-ui.mjs'),('/financial-report.css','report.css'),('/gift-email-editor.mjs','email-ui.mjs')]:asset(name,(W/file).read_text())
candidate=prefix+json.dumps(assets)+suffix;(out/'candidate.mjs').write_text(candidate);shutil.copytree(R/'nav-release/effective-assets',out/'effective-assets',dirs_exist_ok=True)
for path,body in assets.items():(out/'effective-assets'/path.lstrip('/')).write_text(body)
(W/'patch.json').write_text(json.dumps({'owner':'finance-mail','operations':ops},indent=2));(out/'manifest.json').write_text(json.dumps({'sha256':hashlib.sha256(candidate.encode()).hexdigest(),'modules':[op['target']for op in ops if op['target']!='server']},indent=2));print('Prepared targeted finance/mail candidate')
