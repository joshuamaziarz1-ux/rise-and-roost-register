from pathlib import Path
import json
R=Path('/workspace/mixed-pickups');W=R/'workstreams/cash-members';A=R/'nav-release/effective-assets';ops=[]
def op(t,o,n):ops.append(dict(target=t,old=o,new=n))
message='Cash payments are available exclusively to members of The Roost. We’d love to have you join our little community!'
fields=[dict(key='copy_cash_payment_notice_'+key,page='Cash Payment Notice',section='Cash Payment Notice',label=label,text=value,source='payment-tiles.mjs',storage='contentCopy') for key,label,value in [('title','Notice title','Cash at Pickup for The Roost'),('message','Notice message',message),('join','Registration button text','Join The Roost'),('signin','Sign-in link wording','Already a member? Sign in')]]
(W/'fields.json').write_text(json.dumps(fields,indent=2))
op('server','function requireCash(ledger, memberId, excludeOrderId) {','function requireCash(ledger, memberId, excludeOrderId, legacyOwnerRestore=false) {')
op('server','  if (!state.enabled || memberId && !state.allowed)', '  if (!memberId && !legacyOwnerRestore) bad6("Sign in to The Roost to use Cash at Pickup. Your basket is saved.",401);\n  if (!state.enabled || memberId && !state.allowed)')
op('server','requireCash(ledger, o.customer?.memberId, o.id);','requireCash(ledger, o.customer?.memberId||o.cashMemberId, o.id, true);')
op('server','o.customer?.memberId === memberId && outstandingCash(o)', '(o.customer?.memberId || o.cashMemberId) === memberId && outstandingCash(o)')
old='''  const cashState = cashEligibility({ ...ledger, orders: ledger.orders.filter(o => !o.deletedAt).filter(o => o.id !== order.id) }, order.customer?.memberId);
  const eligible = !order.deletedAt && cashState.enabled && (!order.customer?.memberId || cashState.eligible);
  return { ...customerOrder(order, workspaceId, ledger.management?.settings, now), cashPickupEligible: eligible };'''
new='''  const ownerId=order.customer?.memberId||order.cashMemberId;
  const cashState = cashEligibility({ ...ledger, orders: ledger.orders.filter(o => !o.deletedAt).filter(o => o.id !== order.id) }, member?.id);
  const eligible = !!member && (!ownerId||ownerId===member.id) && !order.deletedAt && cashState.eligible;
  return { ...customerOrder(order, workspaceId, ledger.management?.settings, now), cashPickupEligible: eligible, cashMemberAuthenticated:!!member };'''
op('server',old,new)
old='''            // The validated private order key authorizes this order's payment choice.
            // Cash policy uses only the stored member identity, never customer input.
            requireCash(ledger, order.customer?.memberId, order.id);'''
new='''            if(!paymentMember) fail8("Sign in to The Roost to use Cash at Pickup. Your basket is saved.",401);
            const cashOwner=order.customer?.memberId||order.cashMemberId;
            if(cashOwner&&cashOwner!==paymentMember.id)fail8("Sign in to the Roost account for this order.",403);
            requireCash(ledger, paymentMember.id, order.id);'''
op('server',old,new)
op('server','          order.selectedPaymentMethod = input.method;', '          if(input.method===CASH_METHOD)order.cashMemberId=paymentMember.id;\n          order.selectedPaymentMethod = input.method;')
# Recheck the authenticated session atomically with the cash payment write.
old='''          "UPDATE workspaces SET ledger_json=?,ledger_version=ledger_version+1 WHERE id=? AND ledger_version=?",
          JSON.stringify(ledger),
          row.id,
          row.ledger_version
        );
        if (result.meta.changes === 1) {
          const response2 = cashOrder'''
new='''          "UPDATE workspaces SET ledger_json=?,ledger_version=ledger_version+1 WHERE id=? AND ledger_version=?"+(tracking[3]==='/payment-method'&&input.method===CASH_METHOD?' AND '+memberWriteGuard():''),
          JSON.stringify(ledger),
          row.id,
          row.ledger_version,
          ...(tracking[3]==='/payment-method'&&input.method===CASH_METHOD?memberWriteArgs(row.id,paymentMember,Date.now()):[])
        );
        if (result.meta.changes === 1) {
          const response2 = cashOrder'''
op('server',old,new)
# Legacy cash reservations already revalidate through requireCash on order submission.
# Reject forged pre-order cash fields; current checkout chooses payment after the order.
op('server','      const checkoutMember = customerExperienceEnabled && input.checkoutMode === "member" ?', '      if(input.selectedPaymentMethod===CASH_METHOD||input.paymentMethod===CASH_METHOD){await memberFor(request,db,input.workspaceId,now,true);fail8("Choose payment on your private order page after placing your order.",400);}\n      const checkoutMember = customerExperienceEnabled && input.checkoutMode === "member" ?')
op('/tracking.mjs',"error = 'Your payment-method choice was not confirmed. Keep this order page and retry after reconnecting. ' + e.message;", "error = e.status===401 ? e.message : 'Your payment-method choice was not confirmed. Keep this order page and retry after reconnecting. ' + e.message;")
op('/payment-selection.mjs',"if(!response.ok||next?.error)throw new Error(next?.error||'Unable to save your payment choice.');", "if(!response.ok||next?.error){if(method==='cash_pickup'&&response.status===401){order.cashPickupEligible=false;order.cashMemberAuthenticated=false;}throw Object.assign(new Error(next?.error||'Unable to save your payment choice.'),{status:response.status});}")
op('/website-content.mjs','export const contentCatalog=[','export const contentCatalog=['+','.join(json.dumps(e,ensure_ascii=False,separators=(',',':'))for e in fields)+',')
op('server','  async fetch(request, env, ctx) {','  async fetch(request, env, ctx) {\n    for(const entry of '+json.dumps(fields)+')if(!rrContentCatalog.some(e=>e.key===entry.key))rrContentCatalog.push(entry);')
s=(A/'payment-tiles.mjs').read_text();a=s.index('export function paymentTiles(');old=s[a:]
new=old.replace("(order.cashPickupEligible === true ? ' has-cash' : '')", "' has-cash'")
new=new.replace("    order.cashPickupEligible === true ? h('button'", "    h('button'").replace("disabled, 'aria-pressed': order.selectedPaymentMethod", "disabled:disabled||order.cashPickupEligible!==true, 'aria-pressed': order.selectedPaymentMethod")
new=new.replace("onclick: event => onChoose('cash_pickup', event)","onclick: event => {if(!disabled&&order.cashPickupEligible===true)onChoose('cash_pickup', event)}")
new=new.replace("rrText(\"copy_7c37f8f6c2b3\",'Pay when you pick up'))) : null);", "order.cashPickupEligible===true?rrText(\"copy_7c37f8f6c2b3\",'Pay when you pick up'):'Members only')),order.cashPickupEligible!==true?cashNotice(order):null);")
assert new!=old and 'cashNotice(order)'in new
helper='''function cashNotice(order){
 if(!document.querySelector('style[data-cash-notice]'))document.head.append(h('style',{'data-cash-notice':true},'.cash-member-notice{grid-column:1/-1;padding:18px;border:1px solid #c9d2bf;border-radius:9px;background:#eef2e8;color:#263b30}.cash-member-notice h3{font:22px Georgia,serif;margin:0 0 12px}.cash-member-notice p{white-space:pre-wrap;line-height:1.6}.cash-member-notice .cash-notice-actions{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.cash-member-notice a{min-height:44px;display:inline-flex;align-items:center}.payment-tile:disabled{opacity:.7;cursor:not-allowed}'));
 if(order.cashMemberAuthenticated)return h('section',{class:'cash-member-notice',role:'status'},h('p',{},'Cash at Pickup is currently unavailable for this account. Please choose another payment method.'));
 const enter=kind=>{try{sessionStorage.setItem('rr-cash-entry',kind)}catch{}};
 return h('section',{class:'cash-member-notice','aria-label':'Cash Payment Notice'},h('h3',{},rrText('copy_cash_payment_notice_title','Cash at Pickup for The Roost')),h('p',{},rrText('copy_cash_payment_notice_message',MESSAGE)),h('div',{class:'cash-notice-actions'},h('a',{href:'/roost',class:'primary-link',onclick:()=>enter('join')},rrText('copy_cash_payment_notice_join','Join The Roost')),h('a',{href:'/roost',onclick:()=>enter('signin')},rrText('copy_cash_payment_notice_signin','Already a member? Sign in'))));
}
'''.replace('MESSAGE',json.dumps(message,ensure_ascii=False))
op('/payment-tiles.mjs',old,helper+new)
# Existing SPA routes and basket persistence remain unchanged.
op('/customer.mjs','  function roost(settings = false) {','''  function roost(settings = false) {
    if(loaded&&!member){try{const intent=sessionStorage.getItem('rr-cash-entry');if(intent){sessionStorage.removeItem('rr-cash-entry');entryView=intent==='join'?(emailLoginEnabled?'email-join':passwordLoginEnabled?'password-join':'join'):(emailLoginEnabled?'email-signin':passwordLoginEnabled?'password-signin':'signin');}}catch{}}''')
# Extend the same saved/published content editor panel, using independent unique keys.
s=(A/'visual-parent.mjs').read_text();changed=s.replace("const choices=[", "const choices=[{value:'/cash-payment-notice',label:'Cash Payment Notice'},",1)
changed=changed.replace('const noticeKeys=', 'const weeklyNoticeKeys=',1)
start=changed.index(' const noticeFields=')
changed=changed[:start]+" const noticeKeys=[...weeklyNoticeKeys,..."+json.dumps([e['key']for e in fields])+"];\n"+changed[start:]
changed=changed.replace("const noticeSelected=path==='/weekly-ordering-notices';", "const noticeSelected=['/weekly-ordering-notices','/cash-payment-notice'].includes(path);const cashSelected=path==='/cash-payment-notice';noticePanel.setAttribute('aria-label',cashSelected?'Cash Payment Notice':'Weekly Ordering Notices');noticePanel.querySelector('h2').textContent=cashSelected?'Cash Payment Notice':'Weekly Ordering Notices';for(const{entry,input}of noticeControls)input.closest('.field').hidden=cashSelected?!entry.key.startsWith('copy_cash_payment_notice_'):entry.key.startsWith('copy_cash_payment_notice_');")
changed=changed.replace("type:['Popup message','Persistent Shop reminder','Checkout notice'].includes(entry.label)","type:['Popup message','Notice message','Persistent Shop reminder','Checkout notice'].includes(entry.label)")
changed=changed.replace("data.type==='rr-visual-navigate'&&path!=='/weekly-ordering-notices'", "data.type==='rr-visual-navigate'&&!['/weekly-ordering-notices','/cash-payment-notice'].includes(path)")
changed=changed.replace("for(const{entry,input}of noticeControls)input.closest('.field').hidden=cashSelected?!entry.key.startsWith('copy_cash_payment_notice_'):entry.key.startsWith('copy_cash_payment_notice_');","for(const{entry,input}of noticeControls){const group=input.closest('.field');group.hidden=cashSelected?!entry.key.startsWith('copy_cash_payment_notice_'):entry.key.startsWith('copy_cash_payment_notice_');group.style.display=group.hidden?'none':'';}")
op('/visual-parent.mjs',s,changed)
(W/'patch.json').write_text(json.dumps(dict(owner='cash-members',operations=ops),indent=2))
