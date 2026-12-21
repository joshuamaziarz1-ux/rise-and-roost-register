import{orderGiftPayment,orderGiftBusy}from'./order-gift-payment.mjs';
import{savedPaymentOptions}from'./payment-tiles.mjs';
import{rrHasDigitalGift}from'./gift-payment-rules.mjs';
import {bound,pathValue,setText,sourceConcat,sourceAlias,sourceString} from './visual-source.mjs';
import{rrMessage}from'./website-content.mjs';
import { rrText, rrFormat, rrSetDocument, rrFacebook } from './website-content.mjs';
import { h, button } from './dom.mjs';
import { money } from './model.mjs';
import { providers } from './commerce.mjs';
import { privateOrderUrl } from './order-confirmation.mjs';
import { paymentTiles } from './payment-tiles.mjs?v=combined-20261110';

export function paymentSelection(order, onChoose, busy = false, error = "", onUpdated=()=>{}) {
  if (!document.querySelector('link[href="/tracking.css?v=combined-20261110"]')) document.head.append(h('link', { rel: 'stylesheet', href: '/tracking.css?v=combined-20261110' }));
  if (order.deletedAt) return null;
  if(order.giftAppliedCents&&order.total===0)return h('section',{class:'sub-card'},h('h2',{},'Paid with Gift Card'),h('p',{},money(order.giftAppliedCents)+' applied from '+order.giftCardNumber+'. No further payment is due.'));
  if (order.paymentVerifiedAt || order.paidReceipt || ["verified","refunded","partially_refunded"].includes(order.paymentStatus)) return h('section', { class: 'sub-card', 'aria-label': rrText("copy_35fcd45318c2",'Payment status') },
    h('h2', {}, rrText("copy_8e8450cd5fd7",'Paid')), h('p', {}, rrText("copy_6a611a2fbd2f",'Danielle confirmed your payment. No further payment is due.')));
  if((order.paymentOpenedAt||order.paymentReportedAt||order.paymentStatus==='reported'))return h('section',{class:'sub-card','aria-label':'Payment status'},h('h2',{},'Payment pending verification'),h('p',{role:'status'},order.paymentReportedAt||order.paymentStatus==='reported'?'You reported payment. Awaiting Danielle’s verification. Do not send another payment.':'Your previous payment session may already have started. Check your payment app before paying again.'),
    !order.paymentReportedAt&&order.paymentStatus!=='reported'?button('I confirmed no payment was sent',async()=>{if(!confirm('Check your payment app first. Continue only if you independently confirmed NO payment was sent. Reopen payment options?'))return;try{await savePaymentChoice(order,order.selectedPaymentMethod,{confirmUnpaid:true});location.assign(privateOrderUrl(order,location.origin));}catch(e){alert(e.message);}}):null);
  if (order.total === 0) return h('p', {}, 'No payment is required for this order.');
  if (order.status === 'canceled' || order.resolution) return null;
  if(rrHasDigitalGift(order)&&order.selectedPaymentMethod==='cash_pickup')order={...order,selectedPaymentMethod:undefined,cashPickupEligible:false};
  const cash = order.selectedPaymentMethod === 'cash_pickup';
  return h('section', { class: 'sub-card', 'aria-label': rrText("copy_d5ad0c86ad70",'Payment options') },
    h('h2', { style: { fontSize: '1.5rem' } }, rrText("copy_1088a623c603",'Choose how to pay')), h('strong', {}, rrFormat("copy_017eeef5f573","Amount due: {value1}",[money(order.total)])),
    h('p', {role:'status','aria-live':'polite','data-payment-feedback':true}, busy ? 'Saving payment choice…' : cash ? order.giftOnly?'Cash arrangement selected. Contact Danielle to arrange payment. Your gift card remains inactive until payment is verified.':'Cash at Pickup selected. Please pay when you pick up your order.' :
      order.selectedPaymentMethod ? providers[order.selectedPaymentMethod] + ' selected. Awaiting payment verification.' : 'Unpaid — choose a payment method.'),
    error ? h('p',{role:'alert',class:'deadline','data-payment-error':true},error) : null,
    order.giftAppliedCents?h('p',{},'Gift card applied: '+money(order.giftAppliedCents)+' from '+order.giftCardNumber):null,
    paymentTiles(order,(method,event)=>{if(orderGiftBusy(order)){event.preventDefault();return;}onChoose(method,event);},busy),
    orderGiftPayment(order,onUpdated),
    !cash ? h('p',{class:'small-note'},'For app payments, use '+order.orderNumber+' as your payment note.') : null);
}

export function revealPaymentFeedback(root){
  const node=root.querySelector('[data-payment-error]')||root.querySelector('[role="alert"]')||root.querySelector('[data-payment-feedback]');
  if(!node)return;const rect=node.getBoundingClientRect(),header=root.querySelector('.site-header')?.getBoundingClientRect();
  if(rect.top<(header?.bottom||0)||rect.bottom>innerHeight)node.scrollIntoView({block:'center',behavior:'auto'});
}

// A private order key authorizes only this order; never retry a write automatically.
export async function savePaymentChoice(order,method,{timeoutMs=15000,confirmUnpaid=false,openPayment=false}={}){
  const url=new URL(privateOrderUrl(order,location.origin));
  const controller=new AbortController();let timer;
  const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{reject(new Error('The request timed out. Reconnect and check View & Manage Order before retrying.'));controller.abort();},timeoutMs);});
  const work=async()=>{
    const response=await fetch(url.pathname.replace('/orders/','/api/order-tracking/')+'/payment-method',{method:'POST',cache:'no-store',credentials:'same-origin',keepalive:true,signal:controller.signal,headers:{Authorization:'Bearer '+new URLSearchParams(url.hash.slice(1)).get('access'),'Content-Type':'application/json'},body:JSON.stringify({method,...openPayment?{openPayment:true}:{},...confirmUnpaid?{confirmUnpaid:true}:{}})});
    const next=await response.json().catch(()=>{throw new Error('The server did not confirm your payment choice. Please retry.');});
    if(!response.ok||next?.error){if(method==='cash_pickup'&&response.status===401){order.cashPickupEligible=false;order.cashMemberAuthenticated=false;}throw Object.assign(new Error(next?.error||'Unable to save your payment choice.'),{status:response.status});}
    if(next?.id!==order.id||!Number.isSafeInteger(next.version)||next.version<(order.version||1)||next.selectedPaymentMethod!==method||method==='cash_pickup'&&next.paymentStatus!=='awaiting_cash')throw new Error('The server did not confirm the selected payment method. Please check your order and retry.');
    return next;
  };
  try{return await Promise.race([work(),deadline]);}finally{clearTimeout(timer);}
}

export const confirmedPaymentLink=(order,method)=>savedPaymentOptions(order).find(p=>p.provider===method)?.url;
