import {bound,pathValue,setText,sourceConcat,sourceAlias,sourceString} from './visual-source.mjs';
import{rrMessage}from'./website-content.mjs';
import { rrText, rrFormat, rrSetDocument, rrFacebook, rrPolicy } from './website-content.mjs';
import { pickupRequest } from './pickup-request.mjs';
import {scheduledPickups,splitPickups} from './scheduled-pickups.mjs';

import { pickupNotice } from './pickup-notice.mjs';
import { requestedPickupLabel, POLICY_TITLE, POLICY } from './commerce.mjs?v=no-refund-20261109';
import { h, button, guard, field } from "./dom.mjs";
import { money, pickupLabel, orderByLabel, customerTime, customerTimestamp, seed } from "./model.mjs";
import { paymentLabels, fulfillmentLabels, stages, notificationLabels, eventLabels } from "./orders.mjs";
import { pickupLocation } from "./pickup-location.mjs";
import { paymentSelection, savePaymentChoice, revealPaymentFeedback } from './payment-selection.mjs?v=post-order-20261110';

export async function start(root, preview = null) {
  const match = /^\/orders\/([a-f0-9]{48})\/([a-f0-9]{48})\/?$/.exec(location.pathname);
  const key = new URLSearchParams(location.hash.slice(1)).get("access");
  const endpoint = match && `/api/order-tracking/${match[1]}/${match[2]}`;
  let order, busy = false, error = "", refreshed = "", refreshSequence = 0, appliedSequence = 0;
  let doc = seed();
  const emptyDraft = () => ({ body: '', topic: 'pickup', pickupGroupId:'', requestedDate: '', requestedTime: '', website: '' });
  let messaging = false, draft = emptyDraft(), messageId = crypto.randomUUID(), pendingMessage = null, recoveryUnavailable = false;
  // Bind ephemeral recovery to this exact order capability; never store the key.
  const capabilityHash = key ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))].map(v => v.toString(16).padStart(2,'0')).join('') : '';
  const draftKey = endpoint && capabilityHash ? 'rr-order-message:' + endpoint + ':' + capabilityHash : '';
  const validDraft = value => value && typeof value.body === 'string' && value.body.length <= 2000 && ['pickup','order'].includes(value.topic) && typeof value.requestedDate === 'string' && value.requestedDate.length <= 10 && typeof value.requestedTime === 'string' && value.requestedTime.length <= 5;
  try {
    const raw = draftKey && sessionStorage.getItem(draftKey), saved = raw && raw.length <= 8000 && JSON.parse(raw);
    if (validDraft(saved?.draft) && /^[a-f0-9-]{32,48}$/.test(saved.messageId || '')) {
      draft = { ...emptyDraft(), ...saved.draft, website: '' }; messageId = saved.messageId;
      if (validDraft(saved.pending) && saved.pending.requestId === messageId) pendingMessage = { ...draft, ...saved.pending, website: '' };
      messaging = !!saved.open || !!pendingMessage;
    }
  } catch { recoveryUnavailable = true; }
  const rememberMessage = () => {
    if (!draftKey) return;
    try {
      if (draft.body || draft.requestedDate || draft.requestedTime || pendingMessage) sessionStorage.setItem(draftKey, JSON.stringify({ draft, messageId, pending: pendingMessage, open: messaging }));
      else sessionStorage.removeItem(draftKey);
      recoveryUnavailable = false;
    } catch { recoveryUnavailable = true; }
    const note = root.querySelector('#contact-recovery-note'); if (note) note.hidden = !recoveryUnavailable;
  };
  const changeDraft = (name, value) => { draft[name] = value; rememberMessage(); };
  let experience = false, productionMode = false, primarySite = false, paymentMethodPending = false;
  const robots = h("meta", { name: "robots", content: "noindex,nofollow,noarchive" });
  document.head.append(robots);
  document.head.append(h("link", { rel: "stylesheet", href: "/tracking.css" }));
  async function call(action = '', body, options = {}) {
    if (!endpoint || !/^[a-f0-9]{48}$/.test(key || '')) throw new Error('Open the complete private tracking link from your order confirmation, including the part after #.');
    const response = await fetch(endpoint + action, { method: body ? 'POST' : 'GET', cache: 'no-store', ...options,
      headers: { Authorization: 'Bearer ' + key, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const result = await response.json().catch(() => ({ error: 'Your order status is temporarily unavailable. Please retry.' }));
    if (!response.ok || result?.error) throw Object.assign(new Error(result?.error || 'Unable to save. Please retry.'), { status: response.ok ? 0 : response.status });
    if (result?.id !== match[2] || !Number.isSafeInteger(result.version) || result.version < 1) throw new Error('The server did not confirm this order. Please retry.');
    if (action === '/message') {
      const confirmation = result.messageConfirmation;
      if (confirmation?.requestId !== body.requestId || !Array.isArray(result.messages) || !result.messages.some(m => m.id === confirmation.messageId && m.sender === 'customer' && m.body === body.body.trim() && (m.topic || '') === (body.topic || '') && (m.requestedDate || '') === (body.requestedDate || '') && (m.requestedTime || '') === (body.requestedTime || ''))) throw new Error('The server did not confirm this message. Your draft is kept; please retry.');
      delete result.messageConfirmation;
    }
    return result;
  }
  async function save(action, payload) {
    if (busy) return false;
    busy = true; error = ''; render();
    try { const result = await call(action,payload); if (!order || result.version >= order.version) order = result; return true; }
    catch (e) {
      if (action === '/message' && e.status >= 400 && e.status < 500) {
        pendingMessage = null; messageId = crypto.randomUUID(); rememberMessage();
      }
      error = e.message + ' Your changes are not confirmed. Retry the same request.'; return false;
    }
    finally { busy = false; render(); }
  }
  function choosePayment(method, event) {
    if (paymentMethodPending || busy) { event.preventDefault(); return; }
    paymentMethodPending = true; error = '';
    if(method==='cash_pickup')render();else setTimeout(()=>{if(paymentMethodPending)render();},0);
    // Leave the ordinary link's native app handoff intact. Start the private
    // metadata save without replacing the clicked link before its activation.
    // The original order tab/link remains open; this never verifies payment.
    void (async () => {
      try {
        const result = await savePaymentChoice(order, method);
        if (!order || result.version >= order.version) order = result;
        error = '';
      } catch (e) { error = e.status===401 ? e.message : 'Your payment-method choice was not confirmed. Keep this order page and retry after reconnecting. ' + e.message; }
      finally { paymentMethodPending = false; render(); requestAnimationFrame(()=>revealPaymentFeedback(root)); }
    })();
  }
  async function refresh() {
    const sequence = ++refreshSequence;
    const before = JSON.stringify(order), previousError = error;
    try {
      const result = await call();
      if (!order || result.version > order.version || (result.version === order.version && sequence >= appliedSequence)) {
        order = result;
        appliedSequence = sequence;
        error = "";
        refreshed = customerTime(Date.now(), true);
      }
    } catch (e) { if (sequence >= appliedSequence) error = e.message; }
    if (before !== JSON.stringify(order) || previousError !== error || !order) render();
    else {
      const checked = root.querySelector("#order-last-checked");
      if (checked) checked.textContent = "Last checked: " + refreshed + ". This page checks for changes every five seconds.";
    }
  }
  const stamp = (at) => at ? customerTimestamp(at) : rrText("copy_e6adff74b288","Not yet recorded");
  const stageNote = (label, at, index) => {
    if (at) return stamp(at);
    if (index === 2 && ["ready", "picked-up"].includes(order.status)) return rrText("copy_c796fe99cd84","Preparation was not recorded");
    return order.status === "canceled" ? rrText("copy_235c9052aef8","Not recorded before cancellation") : rrText("copy_e6adff74b288","Not yet recorded");
  };
  function render() { rrSetDocument(doc);
    const focused = document.activeElement?.id;
    const cursor = document.activeElement?.selectionStart;

    document.title = (order?.orderNumber || "Order tracking") + " · " + doc.business.name;
    const t = doc.theme;
    const site = h("div", { class: "site-root", style: {
      "--paper": t.background, "--surface": t.surface, "--ink": t.ink,
      "--green": t.primary, "--accent": t.accent, "--muted": t.muted,
      "--heading": `"${t.font}",serif`, "--body": `"${t.bodyFont}",sans-serif`,
      "--width": t.width + "px", "--radius": t.radius + "px",
      "--button-radius": t.buttonRadius + "px", fontSize: t.fontSize + "px",
    } });
    // Tracking/payment disclosures remain outside editable custom CSS.
    const notice = order && order.simulated !== false && !productionMode ? h("div", { class: "demo-bar" }, "WEBSITE BETA · No payment processed by this website") : null;
    const shop = primarySite || productionMode || order?.simulated === false ? '/shop' : match ? "/demo/" + match[1] + "/shop" : "/shop";
    site.append(h("a", { class: "skip-link", href: "#main-content" }, rrText("copy_fd164ecde709","Skip to content")),
      h("header", { class: "site-header section-inner" },
        h("a", { href: shop, class: "brand" }, h("img", { src: bound(doc.business,"logo",doc.business.logo), alt: doc.business.logoAlt }), h("span", {}, bound(doc.business,"name",doc.business.name))),
        h("a", { href: shop }, rrText("copy_2b8cf967f163","Back to the shop"))));
    const main = h("main", { id: "main-content", tabindex: "-1", class: "section-inner cart-page tracking-page" + (order?.paidReceipt ? " has-paid-receipt" : "") },
      pickupRequest(order, payload => save('/pickup-request', payload), busy),
      pickupNotice(order || {}, payload => save('/pickup-response', payload), busy),
      h("span", { class: "eyebrow" }, rrText("copy_6cdbe26f6569","YOUR PRIVATE ORDER STATUS")),
      h("h1", { style: { fontSize: "clamp(1.25rem, 5vw, 2rem)" } }, order?.orderNumber || rrText("copy_861f565a0253","Order tracking")),
      h("p", { class: "small-note" }, rrText("copy_57ed4a033aeb","Keep this link private. It lets you view this order and contact Danielle. Payment is verified only by an owner.")),
      error ? h("p", { role: "alert", class: "deadline" }, rrMessage(error)) : null);
    const appendMain = (...nodes) => main.append(...nodes.filter(node => node !== null && node !== undefined && node !== false));
    if (!order) appendMain(button(rrText("copy_bcc37e408b3f","Retry loading order"), () => refresh(), { class: "secondary-button" }));
    else if (order.deletedAt) appendMain(h('section', { class: 'sub-card', role: 'status' }, h('h2', {}, rrText("copy_4dddc60bbea1",'Order deleted from active orders')), h('p', {}, rrText("copy_f27c16ac48b0",'This order is archived. Danielle must restore it before payment or other changes can be made.'))));
    else {
      appendMain(h('p',{class:'small-note'},h('a',{href:'/terms#order-policy'},'Sales, cancellation & pickup policy')));
      if (order.status === 'pending' && !order.resolution && !order.paymentVerifiedAt && !order.paidReceipt && !order.paymentReportedAt && ['not_collected', 'awaiting_cash'].includes(order.paymentStatus)) {
        appendMain(button(rrText("copy_7c1efa58d5c9",'Cancel Order'), async () => {
          if (busy || paymentMethodPending) return;
          if (!window.confirm('Cancel this order? This releases your reserved items and cannot be undone here. Confirm only if you have NOT sent payment. If you have paid, contact Danielle instead.')) return;
          await save('/cancel', { confirmCancellation: true, confirmUnpaid: true });
        }, { class: 'secondary-button', disabled: busy || paymentMethodPending }));
      }
      appendMain(h("div", { class: "order-summary", "aria-live": "polite", "aria-label": rrText("copy_b9168d6b4d3d","Current order status") },
        h("h2", {}, (order.status === "picked-up" ? "Historical order" : fulfillmentLabels[order.status]) || rrText("copy_4d7391a5dfc3","Order Received")),
        h("p", {}, paymentLabels[order.paymentStatus] || rrText("copy_94c3e6b1a106","Awaiting Payment Verification")),
        order.paymentCorrectedAt ? h('p', {}, rrText("copy_850bd882aab7",'An owner corrected a mistaken payment-verification record. Payment is awaiting independent verification; the previous receipt is no longer valid.')) : null,
        order.selectedPaymentMethod === 'cash_pickup' ? h('div', {}, h('strong', {}, rrText("copy_be76754c194b",'Payment: Cash at Pickup')), h('p', {}, rrFormat("copy_094aa56244cf","Cash Due: {value1}",[money(order.paymentVerifiedAt || order.status === 'canceled' || order.resolution ? 0 : order.total)])), h('p', {}, order.paymentVerifiedAt ? rrText("copy_07aded073f60",'Danielle confirmed your cash payment.') : order.status === 'canceled' || order.resolution ? rrText("copy_6661c9decdfa",'This cash order is closed.') : rrText("copy_3260a1ce6a71",'Please bring your payment when you pick up your order.'))) : order.total === 0 ? h('p', {}, 'No payment is required for this order.') : !order.paymentVerifiedAt ? h('p', {}, rrText("copy_3e98b5c929d0",'Danielle will check her payment account and confirm receipt. You do not need to report that you paid.')) : h('p', {}, rrText("copy_fd58304abe89",'Danielle independently verified your payment.')),
        order.status === 'canceled' ? h('p', {}, rrText("copy_fed09c6d5dd2",'This order was canceled. Contact Danielle about any payment or refund.')) : null));
      appendMain(paymentSelection(order, choosePayment, busy || paymentMethodPending));
      appendMain(button(rrText("copy_9cdf89f8f210",'Contact Danielle'), () => { messaging = !messaging; rememberMessage(); render(); root.querySelector('#contact-message')?.focus(); }, { class: 'primary-link' }),
        order.attention?.customerContacted ? h('p', { role: 'status' }, rrText("copy_b68c86b12e72",'Customer Contacted — awaiting owner review. Your current pickup time stays unchanged until Danielle approves an arrangement.')) : null,
        order.attention?.extensionApproved ? h('p', { role: 'status' }, rrText("copy_213a76cb545f",'Extension Approved — new arrangement confirmed')) : null,
        order.attention?.overdue ? h('p', {}, rrText("copy_576bf265afe6",'Pickup Overdue — please contact Danielle for owner review.')) : null,
        order.attention?.resolved ? h('p', {}, rrText("copy_aac1cd2eb06c",'Resolved — your request has been handled.')) : null,
        order.resolution ? h('p', {}, order.resolution.kind === 'forfeited' ? rrText("copy_2286b7671df5",'An owner reviewed and recorded this order as forfeited. Contact Danielle about any questions.') : rrText("copy_81abe66b57f0",'Danielle reviewed and resolved this pickup.')) : null);
      if (messaging) appendMain(h('form', { class: 'sub-card', 'aria-label': rrText("copy_387427117a60",'Message Danielle'), onsubmit: async e => {
        e.preventDefault(); pendingMessage ||= { ...draft, requestId: messageId }; rememberMessage();
        const ok = await save('/message', pendingMessage);
        if (ok) { draft = emptyDraft(); messageId = crypto.randomUUID(); pendingMessage = null; messaging = false; rememberMessage(); render(); }
      } }, h('h2', {}, rrText("copy_387427117a60",'Message Danielle')),
        pendingMessage ? h('p', { role: 'status' }, rrFormat("copy_2e3107b27665","Your last message is awaiting confirmation. Retry it here; it will not be sent twice. {value1}",[recoveryUnavailable ? 'Leave this tab open for a safe retry.' : 'Your original message is kept through refresh.'])) : null,
        h('p', { id: 'contact-recovery-note', hidden: !recoveryUnavailable }, rrText("copy_3a2b753df991",'This browser could not keep your draft through refresh. Leave this tab open until your message is confirmed.')),
        field(rrText("copy_cb78482b923c",'What can Danielle help with?'), draft.topic, v => changeDraft('topic',v), { id: 'contact-topic', choices: [{ value: 'pickup', label: 'Pickup delay or more time' }, { value: 'order', label: 'Order question' }], disabled: busy || !!pendingMessage }),
        field(rrText("copy_140ae1cba5c8",'Your message'), draft.body, v => changeDraft('body',v), { id: 'contact-message', type: 'textarea', required: true, minlength: 3, maxlength: 2000, disabled: busy || !!pendingMessage }),
        splitPickups(order)&&draft.topic==='pickup'?field('Scheduled pickup',draft.pickupGroupId,v=>changeDraft('pickupGroupId',v),{choices:[{value:'',label:'Choose a pickup'},...order.pickupGroups.map(g=>({value:g.id,label:pickupLabel(g.pickup)}))],required:true,disabled:busy||!!pendingMessage}):null,
        field(rrText("copy_55650c1ecf18",'Requested alternative pickup date (optional)'), draft.requestedDate, v => changeDraft('requestedDate',v), { id: 'requested-date', type: 'date', disabled: busy || !!pendingMessage }),
        field(rrText("copy_2fd758db87ad",'Requested alternative pickup time (optional)'), draft.requestedTime, v => changeDraft('requestedTime',v), { id: 'requested-time', type: 'time', disabled: busy || !!pendingMessage }),
        h('input', { name: 'website', tabindex: '-1', autocomplete: 'off', hidden: true, oninput: e => draft.website = e.target.value }),
        h('p', {}, rrText("copy_f2afef772dfd",'A request does not approve an extension. Danielle will review it and reply here.')),
        h('button', { type: 'submit', class: 'primary-link', disabled: busy }, busy ? rrText("copy_d7e593772694",'Sending…') : pendingMessage ? rrText("copy_dbd1d08e7bd5",'Retry message') : rrText("copy_5d9ff433b53e",'Send message'))));
      if (order.messages?.length) appendMain(h('section', { class: 'sub-card', 'aria-label': rrText("copy_f009dc59164c",'Conversation with Danielle') }, h('h2', {}, rrText("copy_f009dc59164c",'Conversation with Danielle')), order.messages.map(m => h('article', {}, h('strong', {}, m.sender === 'owner' ? rrText("copy_853c633c78e5",'Danielle') : rrText("copy_6d7815918932",'You')), h('p', {}, bound(m,"body",m.body)), h('small', {}, stamp(m.at)), (m.requestedDate || m.requestedTime) ? h('p', {}, rrFormat("copy_e5532265cf28","Requested: {value1}",[requestedPickupLabel(m)])) : m.topic === 'pickup' ? h('p', {}, rrText("copy_987a7ad930ac",'Pickup delay or more time requested; alternative date/time not specified.')) : null))));
      appendMain(h("h2", {}, rrText("copy_2c086622da6a","Order progress")),
        h("p", {}, rrText("copy_8f9652721574","Payment and preparation are tracked separately. A stage is complete only when its own event is recorded.")),
        h("ol", { "aria-label": rrText("copy_0d28a84759b6","Order stages") }, stages(order).map(([label, at],index) =>
          h("li", { class: "sub-card" }, h("strong", {}, label), h("p", {}, stageNote(label, at,index))))),
        h("h2", {}, rrText("copy_7024b205950b","Pickup details")), splitPickups(order)?scheduledPickups(order):h("p", {}, order.pickupChange && !order.pickupChange.replacement ? rrText("copy_9cd5c8035d3b","Awaiting makeup date — the original pickup has changed.") : pickupLabel(order.pickup)),
        experience ? pickupLocation({ pickupAddress: order.pickupAddress }) : null,
        order.pickupDeadline && !order.pickupChange ? h('p', {}, h('strong', {}, rrFormat("copy_6d03a6d512fb","Pickup deadline: {value1}",[stamp(order.pickupDeadline)]))) : null,
        order.originalPickup && order.extension ? h('p', {}, rrFormat("copy_d57beb6cb6aa","Original pickup: {value1}",[pickupLabel(order.originalPickup)])) : null,
        h('details', {}, h('summary', {}, bound(rrPolicy(doc,order),"title",rrPolicy(doc,order).title)), rrPolicy(doc,order).paragraphs.map((paragraph,i) => h('p', {}, i === 2 ? h('strong', {}, paragraph) : paragraph))),
        h("h2", {}, rrText("copy_ec4f92fdcb5b","Your order")),
        h("div", { role: "group", "aria-label": rrText("copy_737f55a01bf4","Order items") }, order.lines.map((line) => h("p", {}, `${line.qty} × ${line.name} (${line.variant}) · ${money(line.qty * line.unitPrice)}`))),
        order.creditApplied ? h('div', {}, h('p', {}, rrFormat("copy_52369e93395a","Order subtotal: {value1}",[money(order.subtotal)])), h('p', {}, rrFormat("copy_060da0125d80","Return credit: −{value1} · {value2}",[money(order.creditApplied),order.returnCredit.status])), order.total === 0 ? h('p', {}, rrText("copy_4a9a7c52a1e4",'Covered by return credit. No external payment is needed.')) : null) : null,
        h("p", {}, h("strong", {}, rrFormat("copy_1ea641ddeb41","Total: {value1}",[money(order.giftAppliedCents?order.subtotal:order.total)]))));
      if (order.paidReceipt) {
        const receipt = order.paidReceipt;
        appendMain(h("section", { class: "sub-card paid-receipt", "aria-label": rrText("copy_aefb20a82d13","Paid receipt") },
          h("span", { class: "eyebrow" }, receipt.beta ? "BETA · PAID RECEIPT" : rrText("copy_119649f53e17","PAID RECEIPT")),
          h("h2", {}, receipt.number),
          h("p", {}, receipt.merchant?.name || rrText("copy_2ba617cc2f33","Rise & Roost")),
          receipt.merchant?.address ? h("p", {}, bound(receipt.merchant,"address",receipt.merchant.address)) : null,
          h("p", {}, rrFormat("copy_8ff5202d4e0f","Order: {value1}",[receipt.orderNumber])),
          h("p", {}, rrFormat("copy_bfbed9ed9979","Issued: {value1}",[stamp(receipt.issuedAt)])),
          h("p", {}, receipt.verification),
          receipt.lines.map((line) => h("p", {}, `${line.qty} × ${line.name} (${line.variant}) · ${money(line.qty * line.unitPrice)}`)),
          h("strong", {}, rrFormat("copy_4cb5f0bf5d04","Paid total: {value1}",[money(receipt.total)])),
          h("p", {}, receipt.beta ? "This beta receipt records Danielle's independent verification. No payment was processed by this website or its Square integration." : rrText("copy_fd882c32934c","This receipt records Danielle's independent verification of your external payment. The website did not process the payment.")),
          button(rrText("copy_69340edca8e3","Print or save receipt as PDF"), () => window.print(), { class: "secondary-button" })));
      }
      if (order.refunds?.length) appendMain(h('section', { class: 'sub-card', 'aria-label': rrText("copy_69180e9c6b72",'Recorded refunds') }, h('h2', {}, rrText("copy_69180e9c6b72",'Recorded refunds')), order.refunds.map(r => h('p', {}, [money(r.amount),' · ',stamp(r.at)])), h('p', {}, rrText("copy_cfdaee970788",'An owner checked independent refund records. This website did not process these refunds. The original paid receipt remains part of the order history.'))));
      appendMain(h("h2", {}, rrText("copy_bec0be99b215","Email updates")),
        order.emailOptIn ? h("div", {}, order.notifications.map((n) => h("p", {}, [sourceString(eventLabels[n.event]),": ",sourceString(notificationLabels[n.status] || "Submission not confirmed")])))
          : h("p", {}, rrText("copy_ee013df852ed","Email updates were not requested. This page updates automatically; keep its private link.")),
        h("p", { class: "small-note" }, rrText("copy_11f27842ffc8","Provider acceptance does not confirm inbox delivery. Your status page is the source of current order information.")),
        button(rrText("copy_cbcc4c43e568","Refresh order status"), () => refresh(), { class: "secondary-button" }),
        h("p", { class: "small-note", id: "order-last-checked" }, [rrFormat("copy_6e0977f37479","Last checked: {value1}",[refreshed]),rrText("copy_4ac0ef3b9823",". This page checks for changes every five seconds.")]));
    }
    site.append(main);
    if (notice) root.replaceChildren(notice, site); else root.replaceChildren(site);
    if (focused) { const node = document.getElementById(focused); if (node) { node.focus(); try { node.setSelectionRange(cursor,cursor); } catch {} } }
  }
  if(preview){doc=preview.document;order=preview.order;experience=true;productionMode=true;primarySite=true;render();return;}
  render();
  if (match) {
    try {
      const r = await fetch("/api/site?workspace=" + match[1], { cache: "no-store" });
      if (r.ok) {
        const site = await r.json();
        doc = site.document;
        experience = !!site.customerExperienceEnabled;
        productionMode = site.productionMode === true;
        primarySite = site.isPrimary === true;
      }
    } catch { /* Order access still works when storefront content is unavailable. */ }
  }
  await refresh();
  let checking = false;
  const check = async () => {
    if (document.hidden || busy || checking || !order) return;
    checking = true;
    try { await refresh(); } finally { checking = false; }
  };
  setInterval(check, 5000);
  window.addEventListener("focus", check);
  window.addEventListener("online", check);
  document.addEventListener("visibilitychange", check);
}
