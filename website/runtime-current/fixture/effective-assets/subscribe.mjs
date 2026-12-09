import {bound,pathValue,setText,sourceConcat,sourceAlias,sourceString} from './visual-source.mjs';
import{rrMessage}from'./website-content.mjs';
import { rrText, rrFormat, rrSetDocument, rrFacebook } from './website-content.mjs';
import { h, field, request } from './dom.mjs';
const signupDraft={email:'',consent:false};
export function subscriptionForm() {
 const v=signupDraft;const status=h('p',{role:'status'});
 return h('section',{class:'section-inner sub-card', 'aria-label':rrText("copy_236ff21f9b55",'Fresh from the Roost')},h('h2',{},rrText("copy_236ff21f9b55",'Fresh from the Roost')),h('p',{},rrText("copy_5ba5e95c6008",'Be the first to hear about fresh baked goods, upcoming preorder dates, and seasonal favorites.')),
  h('form',{onsubmit:async e=>{e.preventDefault();const submit=e.currentTarget.querySelector('button');submit.disabled=true;try {const r=await request('/api/marketing/signup',v);setText(status,rrMessage(r.message));}catch(err){setText(status,rrMessage(err.message));}finally{submit.disabled=false;}}},field(rrText("copy_4115049a659e",'Email Address'),v.email,x=>v.email=x,{type:'email',required:true,autocomplete:'email'}),field(rrText("copy_dd538bb64d5d",'I agree to receive bakery updates from Rise & Roost.'),v.consent,x=>v.consent=x,{type:'checkbox',required:true}),h('button',{type:'submit'},rrText("copy_9ce2d5e4fb71",'Sign Me Up'))),status);
}
export function subscriptionAction() {
 const params=new URLSearchParams(location.hash.slice(1)),kind=params.has('confirm')?'confirm':params.has('unsubscribe')?'unsubscribe':null,token=kind&&params.get(kind);
 if(!kind)return null;
 history.replaceState(null,'',location.pathname);
 const status=h('p',{role:'status'});
 return h('section',{class:'section-inner sub-card'},h('h1',{},kind==='confirm'?rrText("copy_f2b3db2fd597",'Confirm your subscription'):rrText("copy_a9d9f5f7025d",'Unsubscribe')),h('button',{type:'button',onclick:async e=>{e.target.disabled=true;try{setText(status,rrMessage((await request('/api/marketing/'+kind,{token})).message));}catch(err){setText(status,rrMessage(err.message));e.target.disabled=false;}}},kind==='confirm'?rrText("copy_d6556a3961f6",'Confirm My Subscription'):rrText("copy_a9d9f5f7025d",'Unsubscribe')),status);
}
