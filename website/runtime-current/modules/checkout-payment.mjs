import {h,button} from './dom.mjs';
import {paymentQR,qrImage} from './payment-tiles.mjs';
let leaving=false;window.addEventListener('pagehide',()=>{leaving=true});window.addEventListener('pageshow',()=>{leaving=false});
const labels={paypal:'PayPal',venmo:'Venmo',cashapp:'Cash App',cash_pickup:'Cash at Pickup'};
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
export async function checkoutFetch(path,data,headers={}){
 if(leaving)throw new Error('Checkout is saved. Return to this tab to continue.');
 const controller=new AbortController();let timer;const hide=()=>controller.abort();window.addEventListener('pagehide',hide,{once:true});
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{reject(new Error('The request timed out. Your checkout is saved. Return to checkout to check its status before retrying.'));controller.abort();},15000)});
 const work=async()=>{const r=await fetch(path,{method:data===undefined?'GET':'POST',cache:'no-store',credentials:'same-origin',signal:controller.signal,headers:{'Content-Type':'application/json',...headers},...data===undefined?{}:{body:JSON.stringify(data)}});let result;try{result=await r.json()}catch{throw new Error('Checkout was not confirmed. Your details are saved; please retry.')}if(!r.ok||result.error)throw Object.assign(new Error(result.error||'Checkout could not be saved.'),{status:r.status});return result};
 try{return await Promise.race([work(),timeout])}finally{clearTimeout(timer);window.removeEventListener('pagehide',hide)}
}
export const checkoutHasPayment=state=>!!(state?.server?.externalStartedAt&&state.server.state==='pending');
export function checkoutHeaders(cart){return cart.checkout?.ref?{Authorization:'Bearer '+cart.checkout.ref.key,'X-RR-Checkout':cart.checkout.ref.id}:{}}
export async function checkoutCall(state,workspace,action,extra={}){
 if(!state.ref)state.ref={id:token(),key:token()};
 return checkoutFetch('/api/checkout/'+workspace+'/'+state.ref.id,action?{action,...extra}:undefined,{Authorization:'Bearer '+state.ref.key});
}
export function checkoutPaymentPanel({state,workspace,onChange,onRecovered,onCompleted}){
 async function recover(){
  if(state.busy)return;state.busy=true;state.error='';onChange(true);
  try{
   const current=await checkoutCall(state,workspace);
   if(current.state==='ordered'){await onCompleted(current);return;}
   if(current.externalStartedAt&&!confirm('A payment may already have been sent. Only release this checkout if you independently confirmed NO payment was sent. Otherwise finish your original order and do not pay again. Confirm NO payment was sent?'))return;
   const next=await checkoutCall(state,workspace,'cancel',{confirmUnpaid:true});
   if(next.state==='ordered'){await onCompleted(next);return;}
   if(next.state!=='canceled')throw new Error('Release was not confirmed. Keep this reference and retry.');
   delete state.ref;delete state.server;delete state.providerOpened;await onRecovered();
  }catch(e){state.error=e.message;}finally{state.busy=false;onChange(true);}
 }
 const recoveryNode=h('section',{class:'small-note','aria-label':'Saved checkout recovery'},
  h('p',{},state.server?.externalStartedAt?'Your previous payment session is saved. Finish this original order without sending another payment. Danielle will verify payment.':'Your previous checkout is saved. Place your original order, or release it to edit your basket.'),
  state.server?.reference?h('p',{},'Checkout reference: '+state.server.reference):null,
  state.error?h('p',{role:'alert'},state.error):null,
  button(state.busy?'Checking saved checkout…':'Edit basket safely',()=>void recover(),{disabled:state.busy}));
 return {recoveryNode,update(){}};
}
