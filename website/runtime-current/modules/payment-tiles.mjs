import{rrHasDigitalGift}from'./gift-payment-rules.mjs';
import {bound,pathValue,setText,sourceConcat,sourceAlias,sourceString} from './visual-source.mjs';
import{rrMessage}from'./website-content.mjs';
import { rrText, rrFormat, rrSetDocument, rrFacebook } from './website-content.mjs';
import qrcode from './vendor/qrcode-generator.mjs';
import { paymentDestination, providers } from './commerce.mjs';
import { h } from './dom.mjs';

const matrices = new Map();
export function paymentQR(provider, destination) {
  const url = paymentDestination(provider, destination);
  if (!matrices.has(url)) {
    if (matrices.size >= 6) matrices.delete(matrices.keys().next().value);
    const code = qrcode(0, 'M'); code.addData(url, 'Byte'); code.make();
    const count = code.getModuleCount();
    matrices.set(url, Array.from({ length: count }, (_, row) => Array.from({ length: count }, (_, column) => code.isDark(row, column))));
  }
  return { url, modules: matrices.get(url) };
}
export function savedPaymentOptions(order) {
  if (!/^[a-f0-9]{48}$/.test(order?.id || '') || !order.orderNumber ||
      !new RegExp('^/orders/[a-f0-9]{48}/' + order.id + '#access=[a-f0-9]{48}$').test(order.trackingPath || '')) return [];
  return Object.entries(providers).flatMap(([provider, label]) => {
    try { return order.paymentDestinations?.[provider] ? [{ provider, label, ...paymentQR(provider, order.paymentDestinations[provider].url) }] : []; }
    catch { return []; } // An invalid/unavailable destination never becomes a link.
  });
}
export function qrImage(modules) {
  const namespace = 'http://www.w3.org/2000/svg', size = modules.length + 8;
  const svg = document.createElementNS(namespace, 'svg');
  for (const [name, value] of Object.entries({ xmlns: namespace, viewBox: `0 0 ${size} ${size}`, width: 120, height: 120, class: 'payment-qr', 'aria-hidden': 'true', focusable: 'false', 'shape-rendering': 'crispEdges' })) svg.setAttribute(name, value);
  const background = document.createElementNS(namespace, 'rect');
  for (const [key, value] of Object.entries({ width: size, height: size, fill: '#fff' })) background.setAttribute(key, value);
  const path = document.createElementNS(namespace, 'path'), commands = [];
  modules.forEach((row, y) => row.forEach((dark, x) => { if (dark) commands.push(`M${x + 4},${y + 4}h1v1h-1z`); }));
  path.setAttribute('d', commands.join('')); path.setAttribute('fill', '#000');
  svg.append(background, path); return svg;
}
function cashNotice(order){
 if(!document.querySelector('style[data-cash-notice]'))document.head.append(h('style',{'data-cash-notice':true},'.cash-member-notice{grid-column:1/-1;padding:18px;border:1px solid #c9d2bf;border-radius:9px;background:#eef2e8;color:#263b30}.cash-member-notice h3{font:22px Georgia,serif;margin:0 0 12px}.cash-member-notice p{white-space:pre-wrap;line-height:1.6}.cash-member-notice .cash-notice-actions{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.cash-member-notice a{min-height:44px;display:inline-flex;align-items:center}.payment-tile:disabled{opacity:.7;cursor:not-allowed}'));
 if(rrHasDigitalGift(order))return h('section',{class:'cash-member-notice',role:'status'},h('p',{},"Digital gift cards require electronic payment. Please choose PayPal, Venmo or Cash App."));
 if(order.cashMemberAuthenticated)return h('section',{class:'cash-member-notice',role:'status'},h('p',{},'Cash at Pickup is currently unavailable for this account. Please choose another payment method.'));
 const enter=kind=>{try{sessionStorage.setItem('rr-cash-entry',kind)}catch{}};
 return h('section',{class:'cash-member-notice','aria-label':'Cash Payment Notice'},h('h3',{},rrText('copy_cash_payment_notice_title','Cash at Pickup for The Roost')),h('p',{},rrText('copy_cash_payment_notice_message',"Cash payments are available exclusively to members of The Roost. We’d love to have you join our little community!")),h('div',{class:'cash-notice-actions'},h('a',{href:'/roost',class:'primary-link',onclick:()=>enter('join')},rrText('copy_cash_payment_notice_join','Join The Roost')),h('a',{href:'/roost',onclick:()=>enter('signin')},rrText('copy_cash_payment_notice_signin','Already a member? Sign in'))));
}
export function paymentTiles(order, onChoose, disabled = false) {
  return h('div', { class: 'payment-tiles' + ' has-cash' }, savedPaymentOptions(order).map(({ provider, label, url, modules }) =>
    h('a', { class: 'payment-tile', href: url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': rrFormat("copy_87351a722760","Open {value1}",[label]), 'aria-disabled': disabled, 'data-selected':String(order.selectedPaymentMethod===provider),'aria-current':order.selectedPaymentMethod===provider?'true':undefined,
      onclick: event => { if (disabled) { event.preventDefault(); return; } onChoose(provider, event); } },
    qrImage(modules), h('strong', {}, label))),
    h('button', { type: 'button', class: 'payment-tile', 'aria-label': rrText("copy_1e1fa65fab5e",'Cash at Pickup'), disabled:disabled||rrHasDigitalGift(order)||order.cashPickupEligible!==true, 'aria-pressed': !rrHasDigitalGift(order)&&order.selectedPaymentMethod === 'cash_pickup', 'data-selected':String(!rrHasDigitalGift(order)&&order.selectedPaymentMethod==='cash_pickup'), onclick: event => {if(!disabled&&!rrHasDigitalGift(order)&&order.cashPickupEligible===true)onChoose('cash_pickup', event)} }, h('strong', {}, rrText("copy_1e1fa65fab5e",'Cash at Pickup')), h('span', {}, rrHasDigitalGift(order)?'Electronic payment required':order.selectedPaymentMethod==='cash_pickup'?'Selected':order.cashPickupEligible===true?rrText("copy_7c37f8f6c2b3",'Pay when you pick up'):'Members only')),rrHasDigitalGift(order)||order.cashPickupEligible!==true?cashNotice(order):null);
}
