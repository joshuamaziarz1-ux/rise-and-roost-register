import json,pathlib
R=pathlib.Path('/workspace/mixed-pickups');G=R/'workstreams/gifts';ops=[]
def op(target,old,new):ops.append(dict(target=target,old=old,new=new))
def server(old,new):op('server',old,new)
api=(G/'api.mjs').read_text().replace('input,member,now){','input,member,now,request){').replace("new Request(input.__giftRequestUrl,{headers:input.__giftHeaders})","request")
server('async function managementApi(', (G/'kernel.mjs').read_text()+api+(G/'admin.mjs').read_text()+(G/'cancel.mjs').read_text()+(G/'lifecycle.mjs').read_text()+'\nasync function managementApi(')
server('  const current = /* @__PURE__ */ __name(async () => first6("SELECT * FROM workspaces WHERE id=?", row.id), "current");','  if(path.startsWith("/api/manage/gift-"))return rrGiftAdmin({db,env:emailEnv,row,actor,input,path,request,json:json3});\n  const current = /* @__PURE__ */ __name(async () => first6("SELECT * FROM workspaces WHERE id=?", row.id), "current");')
server('var publicApi2 = /* @__PURE__ */ __name((path, method) =>', 'var publicApi2 = /* @__PURE__ */ __name((path, method) => /^\\/api\\/gifts\\/(catalog|purchase|balance|reserve|release|view)$/.test(path)&&["GET","POST"].includes(method) ||')
server('var publicApi = /* @__PURE__ */ __name((path, method) =>', 'var publicApi = /* @__PURE__ */ __name((path, method) => /^\\/api\\/gifts\\/(catalog|purchase|balance|reserve|release|view)$/.test(path)&&["GET","POST"].includes(method) ||')
server('    if (path === "/api/orders" && request.method === "POST") {','    if(path.startsWith("/api/gifts/"))return await rrGiftPublic({request,db,env:contactLoginEnv,input,path,workspaceId:publicWorkspaceId,rateLimit,json});\n    if (path === "/api/orders" && request.method === "POST") {')
server('        const quoted = pending?.externalStartedAt ? copy2(pending.quote) : quote(JSON.parse(row.published_json), rrInventory(ledger,now,pending?.id), input, now, { recurring: studioManagementEnabled });','        const giftContext=await rrGiftCheckout(db,contactLoginEnv,row,input,checkoutMember,now,request);\n        if(giftContext&&pending)fail8("Finish or release your previous payment checkout before using gift cards.",409);\n        const quoted = giftContext?.quoted || (pending?.externalStartedAt ? copy2(pending.quote) : quote(JSON.parse(row.published_json), rrInventory(ledger,now,pending?.id), input, now, { recurring: studioManagementEnabled }));')
server('        order.orderNumber = "RR-" + nextOrderNumber;','        order.orderNumber = "RR-" + nextOrderNumber;\n        const giftEffects=await rrGiftOrderEffects(db,contactLoginEnv,row,input,order,giftContext,ledger,RG.id());')
server('          order.pickupDeadline = pickupDeadline(order.pickup, order.policyAcceptance.calendar);','          if(!order.giftOnly)order.pickupDeadline = pickupDeadline(order.pickup, order.policyAcceptance.calendar);')
old='''        const result = await run2(
          "UPDATE workspaces SET ledger_json=?,ledger_version=ledger_version+1 WHERE id=? AND ledger_version=? AND published_revision=?" + (checkoutMember ? " AND " + memberWriteGuard() : ""),
          JSON.stringify(ledger),
          row.id,
          row.ledger_version,
          row.published_revision,
          ...(checkoutMember ? memberWriteArgs(row.id, checkoutMember, now) : [])
        );'''
new='''        const giftStatement=db.prepare("UPDATE workspaces SET ledger_json=?,ledger_version=ledger_version+1 WHERE id=? AND ledger_version=? AND published_revision=?"+(checkoutMember?" AND "+memberWriteGuard():"")+giftEffects.guards).bind(JSON.stringify(ledger),row.id,row.ledger_version,row.published_revision,...(checkoutMember?memberWriteArgs(row.id,checkoutMember,now):[]),...giftEffects.args);
        const result=giftEffects.statements.length?(await db.batch([giftStatement,...giftEffects.statements]))[0]:await giftStatement.run();'''
server(old,new)
server('  const serialized = JSON.stringify(ledger);','  const giftManagementEffects=await rrGiftActivation(db,emailEnv,row,ledger,path,input,actor,RG.id());const giftCorrection=await rrGiftVerificationCorrections(db,emailEnv,row,ledger,RG.id());giftManagementEffects.guards+=giftCorrection.guards;giftManagementEffects.args.push(...giftCorrection.args);giftManagementEffects.statements.push(...giftCorrection.statements);const giftCancellation=await rrGiftCancel(db,emailEnv,row,ledger,RG.id());giftManagementEffects.guards+=giftCancellation.guards;giftManagementEffects.args.push(...giftCancellation.args);giftManagementEffects.statements.push(...giftCancellation.statements);\n  const serialized = JSON.stringify(ledger);')
s=' + (commentChange ? " AND (SELECT count(*) FROM customer_comments c JOIN json_each(?) i ON c.id=json_extract(i.value,\'$.id\') AND c.version=json_extract(i.value,\'$.version\') WHERE c.workspace_id=?)=?" : "")).bind('
server(s,s.replace(' : "")).bind(', ' : "")+giftManagementEffects.guards).bind('))
server('...commentChange ? [JSON.stringify(commentChange.items),row.id,commentChange.items.length] : []);','...(commentChange ? [JSON.stringify(commentChange.items),row.id,commentChange.items.length] : []),...giftManagementEffects.args);')
server('  const written=commentChange?', '  const written=giftManagementEffects.statements.length?(await db.batch([statement,...giftManagementEffects.statements]))[0]:commentChange?')
server('  const eligible = !!member && (!ownerId||ownerId===member.id) && !order.deletedAt && cashState.eligible;','  const eligible = order.giftOnly===true&&!order.deletedAt || !!member && (!ownerId||ownerId===member.id) && !order.deletedAt && cashState.eligible;')
server('    "creditApplied",','    "giftOnly", "giftPurchaseCents", "giftAppliedCents", "giftCardNumber", "giftRestoredCents",\n    "creditApplied",')
server('if(!paymentMember) fail8("Sign in to The Roost to use Cash at Pickup. Your basket is saved.",401);','if(!paymentMember&&!order.giftOnly) fail8("Sign in to The Roost to use Cash at Pickup. Your basket is saved.",401);')
server('            requireCash(ledger, paymentMember.id, order.id);','            if(!order.giftOnly)requireCash(ledger, paymentMember.id, order.id);')
server('          if(input.method===CASH_METHOD)order.cashMemberId=paymentMember.id;','          if(input.method===CASH_METHOD&&paymentMember)order.cashMemberId=paymentMember.id;')
server("tracking[3]==='/payment-method'&&input.method===CASH_METHOD?' AND '","tracking[3]==='/payment-method'&&input.method===CASH_METHOD&&!order.giftOnly?' AND '")
server("tracking[3]==='/payment-method'&&input.method===CASH_METHOD?memberWriteArgs", "tracking[3]==='/payment-method'&&input.method===CASH_METHOD&&!order.giftOnly?memberWriteArgs")
server('        order.version = (order.version || 1) + 1;\n        if (new TextEncoder().encode(JSON.stringify(ledger)).length > 12e5)', '        const giftCancel=await rrGiftCancel(db,contactLoginEnv,row,ledger,RG.id());\n        order.version = (order.version || 1) + 1;\n        if (new TextEncoder().encode(JSON.stringify(ledger)).length > 12e5)')
server('        const result = await run2(\n          "UPDATE workspaces SET ledger_json=?,ledger_version=ledger_version+1 WHERE id=? AND ledger_version=?"+(tracking[3]===\'/payment-method\'&&input.method===CASH_METHOD&&!order.giftOnly?\' AND \'+memberWriteGuard():\'\'),\n          JSON.stringify(ledger),\n          row.id,\n          row.ledger_version,\n          ...(tracking[3]===\'/payment-method\'&&input.method===CASH_METHOD&&!order.giftOnly?memberWriteArgs(row.id,paymentMember,Date.now()):[])\n        );','        const giftTrackingStatement=db.prepare("UPDATE workspaces SET ledger_json=?,ledger_version=ledger_version+1 WHERE id=? AND ledger_version=?"+(tracking[3]===\'/payment-method\'&&input.method===CASH_METHOD&&!order.giftOnly?\' AND \'+memberWriteGuard():\'\')+giftCancel.guards).bind(JSON.stringify(ledger),row.id,row.ledger_version,...(tracking[3]===\'/payment-method\'&&input.method===CASH_METHOD&&!order.giftOnly?memberWriteArgs(row.id,paymentMember,Date.now()):[]),...giftCancel.args);\n        const result=giftCancel.statements.length?(await db.batch([giftTrackingStatement,...giftCancel.statements]))[0]:await giftTrackingStatement.run();')
server('function rrPickupOrders(ledger) {','function rrPickupOrders(ledger) {\n ledger={...ledger,orders:ledger.orders.filter(o=>!o.giftOnly)};')
server('function pickupLabel(p) {\n','function pickupLabel(p) {\n  if(p.giftCard)return "Gift card delivery / contact Danielle for physical pickup";\n')
op('/model.mjs',None,(R/'comments-release/effective-assets/model.mjs').read_text().replace('export function pickupLabel(p) {','export function pickupLabel(p) {\n  if(p.giftCard)return "Gift card delivery / contact Danielle for physical pickup";'))
op('/payment-selection.mjs',"cash ? 'Cash at Pickup selected. Please pay when you pick up your order.'", "cash ? order.giftOnly?'Cash arrangement selected. Contact Danielle to arrange payment. Your gift card remains inactive until payment is verified.':'Cash at Pickup selected. Please pay when you pick up your order.'")
op('/payment-selection.mjs','  if (order.deletedAt) return null;',"  if (order.deletedAt) return null;\n  if(order.giftAppliedCents&&order.total===0)return h('section',{class:'sub-card'},h('h2',{},'Paid with Gift Card'),h('p',{},money(order.giftAppliedCents)+' applied from '+order.giftCardNumber+'. No further payment is due.'));")
op('/payment-selection.mjs',"    paymentTiles(order, onChoose, busy),", "    order.giftAppliedCents?h('p',{},'Gift card applied: '+money(order.giftAppliedCents)+' from '+order.giftCardNumber):null,\n    paymentTiles(order, onChoose, busy),")
server('      format: "rise-roost-business-backup-v1",','      giftCards: await rrGiftBackup(db,row.id),\n      format: "rise-roost-business-backup-v1",')
server('    const refunded = (o.refunds || []).reduce((n, r) => n + r.amount, 0);', '    if(o.giftPurchaseCents&&input.amount>o.total-o.giftPurchaseCents-(o.refunds||[]).filter(r=>!r.giftLiability).reduce((n,r)=>n+r.amount,0))bad5("Record refunds of unused gift card value in Gift Cards. This order action records product-payment refunds only.");\n    const refunded = (o.refunds || []).reduce((n, r) => n + r.amount, 0);')
op('/app.mjs','[money(receipt.total)]))),','[money(receipt.giftAppliedCents?receipt.subtotal:receipt.total)]))),')
op('/tracking.mjs','[money(order.total)]))));','[money(order.giftAppliedCents?order.subtotal:order.total)]))));')
op('/management.mjs',"o.creditApplied ? h('p', {}, 'Order subtotal: '", "o.giftAppliedCents?h('p',{},'Order total: '+money(o.subtotal)+' · Gift card: '+money(o.giftAppliedCents)+' from '+o.giftCardNumber+(o.giftRestoredCents?' · Restored: '+money(o.giftRestoredCents):'')):null, o.creditApplied ? h('p', {}, 'Order subtotal: '")
server('order.creditApplied ? "Remaining amount: " + money(order.total) : ""].filter(Boolean);','order.creditApplied||order.giftAppliedCents ? "Remaining amount: " + money(order.total) : "",order.giftAppliedCents?"Gift card applied: "+money(order.giftAppliedCents)+" from "+order.giftCardNumber:""].filter(Boolean);')
op('/management.mjs',"'Order total: '+money(o.total)","'Order total: '+money(o.giftAppliedCents?o.subtotal:o.total)")
server('lines:split?(g.lineIndexes||[]).map(i=>order.lines[i]).filter(Boolean):order.lines,total:order.total,','lines:split?(g.lineIndexes||[]).map(i=>order.lines[i]).filter(Boolean):order.lines,total:order.giftAppliedCents?order.subtotal:order.total,')
# Gift-only cards have their own delivery / collection workflow and no food forfeiture.
server('function orderAttention(order, now = Date.now()) {\n','function orderAttention(order, now = Date.now()) {\n  if(order.giftOnly)return {customerContacted:!!order.contact?.unresolved,overdue:false,history:!!order.paymentVerifiedAt,needsAttention:!!order.contact?.unresolved};')
server('function rrReadyEntries(orders=[]){\n return orders.flatMap(order=>{','function rrReadyEntries(orders=[]){\n return orders.flatMap(order=>{\n  if(order.giftOnly)return [];')
server('function rrSchedulingLedger(ledger,now=Date.now(),exclude) {','function rrSchedulingLedger(ledger,now=Date.now(),exclude) {\n ledger={...ledger,orders:ledger.orders.filter(o=>!o.giftOnly)};')
# Kitchen ignores stored-value items while retaining all normal order lines.
source=(R/'gift-server-baseline.mjs').read_text();a=source.index('function rrKitchenItems(');b=source.index('function rrKitchenGroups(',a);k=source[a:b];kn=k.replace('for(const order of orders||[]){','for(const order of orders||[]){\n  if(order.giftOnly)continue;').replace('const line=order.lines?.[index];','const line=order.lines?.[index];if(line.giftCard)continue;');assert kn!=k;server(k,kn)
# Report gift issue liabilities separately; product sales include value redeemed, once.
a=source.index('function financialReport(');b=source.index('__name(financialReport',a);s=source[a:b];n=s.replace('for (const { order: o } of verified) for (const l of o.lines)', 'for (const o of [...new Map(verified.map(v=>[v.order.id,v.order])).values()]) for (const l of o.lines.filter(l=>!l.giftCard))').replace('const verifiedSales = verified.reduce((n, payment) => n + payment.amount, 0);','const verifiedSales = verified.reduce((n,payment)=>n+Math.max(0,payment.amount-(payment.order.giftPurchaseCents||0)),0)+orders.filter(o=>o.giftAppliedCents&&!o.giftCancelRestored&&inside(o.at)).reduce((n,o)=>n+o.giftAppliedCents-(o.giftRestoredCents||0),0);').replace('n + (o.subtotal ?? o.total)', 'n + (o.subtotal ?? o.total) - (o.giftPurchaseCents||0)');n=n.replace('(o.refunds || []).map((r)', '(o.refunds || []).filter(r=>!r.giftLiability).map((r)');server(s,n)
server('    ctx.waitUntil(drainNotifications(env.DB, env));','    ctx.waitUntil(Promise.all([drainNotifications(env.DB, env),rrGiftDrain(env.DB,env)]));')
server('      ctx?.waitUntil?.(drainNotifications(env.DB, env));','      ctx?.waitUntil?.(Promise.all([drainNotifications(env.DB, env),rrGiftDrain(env.DB,env)]));')
op('/comment-challenge.mjs',"action:'customer_comment'","action:this.settings.action||'customer_comment'")
# Customer surfaces; virtual gift products exist only in a saved basket, never persisted catalog.
op('/app.mjs','  let marketingSignupEnabled=false;', '  let marketingSignupEnabled=false,giftPageNode,giftViewNode;')
op('/app.mjs',"import{rrWeeklyState,", "import{giftPage,giftView,giftProducts,giftCheckout}from'./gifts-public.mjs';\nimport{rrWeeklyState,")
op('/app.mjs','    if (!doc) return; storyScroll=',"    if (!doc) return; giftProducts(doc,path==='/cart'?cart:{lines:[]}); storyScroll=")
op('/app.mjs','    const checkoutProducts=checkoutHasPayment',"    const giftOnly=cart.lines.length>0&&cart.lines.every(l=>l.productId.startsWith('gift-'));\n    let giftPanel;\n    const checkoutProducts=checkoutHasPayment")
op('/app.mjs','const pickupOptions=rrPickupOptions(doc,cart.lines,calendarNow());',"const pickupOptions=rrPickupOptions(doc,cart.lines.filter(l=>!l.productId.startsWith('gift-')),calendarNow());")
op('/app.mjs','const scheduleReady=separatePickups?', 'const scheduleReady=giftOnly|| (separatePickups?')
op('/app.mjs','!!chosen&&!pickupClosed(chosen);','!!chosen&&!pickupClosed(chosen));')
op('/app.mjs','const remainingDue = total - appliedCredit;','const remainingDue = total - appliedCredit - (cart.giftReservation?.amountCents||0);')
op('/app.mjs','unitPrice:flightPrice(l.p,l.v),...(isFlight(l.p)?',"unitPrice:flightPrice(l.p,l.v),...(l.p.giftCard?{giftReference:{key:cart.giftItems?.[l.productId]?.key}}:{}),...(isFlight(l.p)?")
op('/app.mjs','      ...(commerceEnabled?{policyAccepted,policyVersion:rrPolicy(doc).version}:{}),','      ...(cart.giftReservation?{giftReservation:cart.giftReservation}:{}),...(cart.lines.some(l=>l.productId.startsWith("gift-"))?{giftTurnstileToken:giftPanel?.token()||""}:{}),\n      ...(commerceEnabled?{policyAccepted,policyVersion:rrPolicy(doc).version}:{}),')
op('/app.mjs','    let paymentPanel;',"    giftPanel=giftCheckout({cart,body:checkoutBody,siteKey:window.__rrGiftSiteKey||'',changed:()=>{saveCart();render();}});\n    let paymentPanel;")
op('/app.mjs',"h('section', { class: 'checkout-pickup', 'aria-label':", "h('section', { hidden:giftOnly, class: 'checkout-pickup', 'aria-label':")
op('/app.mjs',"              h('div', { class: 'checkout-products' },", "              giftOnly?h('p',{class:'rg-gift-notice'},'Gift cards: delivery or pickup arrangements are confirmed after payment verification.'):null,\n              h('div', { class: 'checkout-products' },")
# Find unique payment action insertion via exact surrounding source.
app=(R/'comments-release/effective-assets/app.mjs').read_text()
# insert before Place Order control in summary, not before its definition
for needle in ['              action,','              paymentPanel?.node,','              weeklyNotice,']:
 if app.count(needle)==1: print('summary candidate',needle)
op('/app.mjs','              action,',"              giftPanel,\n              cart.giftReservation?h('p',{},'Remaining amount due: '+money(remainingDue)):null,\n              action,")
# known summary footer
idx=app.index('Your order\'') if False else 0
op('/app.mjs','["/comments", rrText("copy_52fece3d30ad","Comments")]]','["/comments", rrText("copy_52fece3d30ad","Comments")],["/gift-cards","Gift Cards"]]')
op('/app.mjs','    else if (path === "/cart") site.append(renderCart());', '''    else if(path==='/gift-cards')site.append(giftPageNode||=giftPage({workspace,onAdd:async intent=>{if(cart.giftReservation){await request('/api/gifts/release',cart.giftReservation);delete cart.giftReservation;}cart.giftItems||={};const productId='gift-'+intent.id;cart.giftItems[productId]=intent;cart.lines.push({productId,variantId:'gift',qty:1});cart.requestId=crypto.randomUUID();saveCart();const badge=document.querySelector('.basket-count');if(badge)badge.textContent=cart.lines.reduce((n,l)=>n+l.qty,0);}}));
    else if(path.startsWith('/gift-cards/view/'))site.append(giftViewNode||=giftView({id:path.split('/')[3]}));
    else if (path === "/cart") site.append(renderCart());''')
op('/app.mjs',"    await refreshCheckout();\n    render();", "    if(!force&&(path==='/gift-cards'||path.startsWith('/gift-cards/view/')))return;\n    await refreshCheckout();\n    render();")
op('/app.mjs',"const appliedCredit = checkoutMode", "const appliedCredit = !lines.some(l=>l.p.giftCard)&&checkoutMode")
op('/app.mjs',"!checkoutEnabled || doc.orderingPaused&&!checkoutLocked", "!checkoutEnabled || doc.orderingPaused&&!checkoutLocked&&!giftOnly")
# Bypass gift-only pickup availability, never change baked checks.
op('/app.mjs','const soldOut = (p) =>','const soldOut = (p) =>') if False else None
# modify arrow helper at its exact text
line=next(l for l in app.splitlines() if 'const pickupUnavailable=' in l or 'const pickupUnavailable =' in l);op('/app.mjs',line,line.replace('=>','=> p.giftCard?false:',1))
# gift quantity fixed at 1; existing remove stays available
op('/app.mjs','max: l.p.stock,','max: l.p.stock,') if False else None
op('/management.mjs',"import{rrReadyEntries}","import{giftStudio}from'./gifts-studio.mjs';\nimport{rrReadyEntries}")
op('/management.mjs',"'Customer Comments', 'Sales Reports'","'Customer Comments', 'Gift Cards', 'Sales Reports'")
op('/management.mjs',"  let libraryNode=null;",'''  let giftNode=null;
  function gifts(){if(!giftNode)giftNode=giftStudio({request,workspace,upload:async file=>{if(!['image/jpeg','image/png'].includes(file.type))throw Error('Choose a PNG or JPG template.');const optimized=await optimizeStudioPhoto(file);const image=await createImageBitmap(new Blob([Uint8Array.from(atob(optimized.data),c=>c.charCodeAt(0))],{type:optimized.mime})),canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;canvas.getContext('2d').fillStyle='#faf7f0';canvas.getContext('2d').fillRect(0,0,canvas.width,canvas.height);canvas.getContext('2d').drawImage(image,0,0);const uploaded=await request('/api/upload',{mime:'image/jpeg',data:canvas.toDataURL('image/jpeg',0.9).split(',')[1]});image.close();return{src:uploaded.src,width:canvas.width,height:canvas.height};}});else giftNode.refresh();return giftNode;}
  let libraryNode=null;''')
op('/management.mjs',"view === 'My Library' ? library() :", "view === 'Gift Cards' ? gifts() : view === 'My Library' ? library() :")
op('/management.mjs',"    if(view==='My Library'&&libraryNode&&!libraryNode.canLeave())return false;", "    if(view==='Gift Cards'&&giftNode&&!giftNode.canLeave())return false;\n    if(view==='My Library'&&libraryNode&&!libraryNode.canLeave())return false;")
op('/app.mjs','    workspace = result.id || workspace;',"    workspace = result.id || workspace;\n    if(!window.__rrGiftSiteKey)try{window.__rrGiftSiteKey=(await request('/api/gifts/catalog')).siteKey;}catch{}")
op('/app.mjs','doc.products.map(p=>p.orderingAvailability)','doc.products.filter(p=>!p.giftCard).map(p=>p.orderingAvailability)')

for path,name in [('/gifts-public.mjs','public.mjs'),('/gifts-studio.mjs','studio.mjs'),('/gifts.css','gifts.css')]:op(path,None,(G/name).read_text())
(G/'patch.json').write_text(json.dumps({'owner':'gifts','operations':ops},indent=2))
