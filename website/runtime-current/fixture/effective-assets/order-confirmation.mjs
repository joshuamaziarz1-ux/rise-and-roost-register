import {bound,pathValue,setText,sourceConcat,sourceAlias,sourceString} from './visual-source.mjs';
import{rrMessage}from'./website-content.mjs';
import { rrText, rrFormat, rrSetDocument, rrFacebook, rrPolicy } from './website-content.mjs';
import { POLICY_TITLE, POLICY } from './commerce.mjs?v=no-refund-20261109';
import { h, button, guard, notify } from './dom.mjs';
import { money, pickupLabel, customerTimestamp } from './model.mjs';
import { paymentLabels, fulfillmentLabels } from './orders.mjs';

export function privateOrderUrl(order, origin) {
  const base = new URL(origin);
  const url = new URL(order.trackingPath || '', base.origin);
  if (url.origin !== base.origin || url.username || url.password || url.pathname.split('/').at(-1) !== order.id || !/^\/orders\/[a-f0-9]{48}\/[a-f0-9]{48}$/.test(url.pathname) || !/^#access=[a-f0-9]{48}$/.test(url.hash)) throw new Error('Open the complete private tracking link to save this confirmation.');
  return url.href;
}
export function confirmationText(order, origin, savedAt = new Date()) {
  const number = order.orderNumber || 'RR-' + order.id.slice(0, 16).toUpperCase();
  return [
    'RISE & ROOST — ORDER CONFIRMATION', 'Order number: ' + number,
    'Order received: ' + customerTimestamp(order.at),
    'Order status: ' + (fulfillmentLabels[order.status] || 'Order Received'),
    'Payment status: ' + (paymentLabels[order.paymentStatus] || 'Awaiting Payment Verification'),
    'This confirmation does not by itself confirm payment.', '', 'YOUR ITEMS',
    ...(order.lines || []).map(line => `${line.qty} × ${line.name}${line.variant ? ' (' + line.variant + ')' : ''} · ${money(line.qty * line.unitPrice)}`),
    ...(order.creditApplied ? ['Subtotal: ' + money(order.subtotal), 'Return credit: ' + money(order.creditApplied)] : []),
    'Order total: ' + money(order.total), '', 'PICKUP',
    order.pickupChange && !order.pickupChange.replacement ? 'Awaiting makeup date. Check your order page for the latest arrangement.' : pickupLabel(order.pickup),
    ...(order.pickupAddress ? [order.pickupAddress.name, order.pickupAddress.street, order.pickupAddress.city].filter(Boolean) : []),
    '', 'YOUR PRIVATE ORDER LINK', privateOrderUrl(order, origin),
    'Keep this link private. It provides access to your order and messages.',
    'Signed-in orders are also available under My Orders in The Roost.',
    '', rrPolicy(undefined,order).title, ...rrPolicy(undefined,order).paragraphs, 'Store policies: ' + new URL('/terms#order-policy', origin).href,
    '', 'Saved: ' + savedAt.toISOString(), 'This is a saved snapshot. Open your private order link for the latest status.'
  ].join('\n');
}
export function confirmationTools(order) {
  const origin = location.origin, url = privateOrderUrl(order, origin);
  const text = confirmationText(order, origin);
  const download = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const address = URL.createObjectURL(blob);
    const a = h('a', { href: address, download: ((order.orderNumber || 'order-confirmation').replace(/[^a-z0-9_-]/gi, '_')) + '.txt' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(address), 1000);
  };
  const print = () => {
    document.body.setAttribute('data-print-order-confirmation', 'true');
    const cleanup = () => document.body.removeAttribute('data-print-order-confirmation');
    window.addEventListener('afterprint', cleanup, { once: true });
    try { window.print(); } catch (e) { cleanup(); throw e; }
  };
  return h('section', { class: 'confirmation-tools', 'aria-label': rrText("copy_190f44265bbf",'Save your order confirmation') },
    h('h2', {}, rrText("copy_c8517903d03b",'Keep your confirmation')),
    h('p', {}, h('a', { href: '/terms#order-policy' }, rrText("copy_170ec63a60e2",'Sales, cancellation & pickup policy (including no-refund terms)'))),
    h('p', {}, rrText("copy_8d993e5f3fe6",'Save your order number and private link so you can find this order again. Keep the link private.')),
    h('label', { class: 'field' }, rrText("copy_36b2bcc2eb9a",'Private order link'), h('input', { type: 'text', readonly: true, value: url, 'aria-label': rrText("copy_36b2bcc2eb9a",'Private order link'), onfocus: e => e.currentTarget.select() })),
    h('div', { class: 'confirmation-actions' },
      button(rrText("copy_0cf77c78774b",'Save Confirmation'), guard(download), { class: 'secondary-button' }),
      button(rrText("copy_979c889aa5cc",'Print / Save as PDF'), guard(print), { class: 'secondary-button' }),
      button(rrText("copy_e65c52054838",'Copy Order Link'), guard(async () => { if (!navigator.clipboard?.writeText) throw new Error('Select the private link above to copy it.'); await navigator.clipboard.writeText(url); notify(rrText("copy_0225082d4e0d",'Private order link copied. Keep it safe.')); }), { class: 'text-button' })),
    h('section', { class: 'order-confirmation-print', 'aria-hidden': 'true' }, h('pre', {}, text)));
}

export function confirmationEmailStatus(order){
 const notification=order.notifications?.find(n=>n.event==='received');
 const messages={queued:'Email confirmation queued.',sending:'Email confirmation is being submitted.',retry:'Email confirmation will retry.',accepted:'Email confirmation accepted by the email service; delivery is not confirmed.',delivered:'Email confirmation delivered.',failed:'Email confirmation could not be sent. View & Manage Order for updates.',quota_paused:'Email confirmation is temporarily paused. View & Manage Order for updates.',bounced:'Email confirmation could not be delivered. View & Manage Order for updates.',invalid:'Email confirmation could not be sent to the provided address.',suppressed:'Email confirmation is not scheduled.',expired:'Email submission was not confirmed. View & Manage Order for updates.'};
 return notification?messages[notification.status]||'Email confirmation status is unavailable. View & Manage Order for updates.':'Email confirmation is not queued. View & Manage Order for updates.';
}
