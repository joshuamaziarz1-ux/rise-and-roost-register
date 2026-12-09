import {bound,pathValue,setText,sourceConcat,sourceAlias,sourceString} from './visual-source.mjs';
import{rrMessage}from'./website-content.mjs';
import { rrText, rrFormat, rrSetDocument, rrFacebook } from './website-content.mjs';
import { h, button, field, notify } from './dom.mjs';
import { pickupLabel } from './model.mjs';
const drafts=new Map();
export function pickupRequest(order, submit, busy=false) {
  if(order?.pickupGroups?.length>1)return h('div',{},order.pickupGroups.map(g=>pickupRequest({...order,...g,id:order.id+':'+g.id,pickupGroups:undefined,messages:(order.messages||[]).filter(m=>m.pickupGroupId===g.id)},values=>submit({...values,pickupGroupId:g.id}),busy)));
  if (!order || order.resolution || !['pending','preparing','ready'].includes(order.status)) return null;
  const pending=order.messages?.find(m=>m.pickupRequestStatus==='pending');
  if(pending) return h('section',{class:'sub-card',role:'status'},h('h2',{},rrText("copy_e7a4bd77e662",'Your request has been sent!')),h('p',{},rrText("copy_4ec575e80580",'Danielle will review your pickup change request. Your original pickup time will remain scheduled until the change is approved.')));
  let values=drafts.get(order.id); if(!values){values={date:'',time:'',message:'',requestId:crypto.randomUUID(),open:false};drafts.set(order.id,values);}
  return h('details',{class:'sub-card',id:'pickup-request',open:values.open,ontoggle:e=>values.open=e.target.open},h('summary',{},rrText("copy_f4a5447cbcac",'Request Pickup Change')),
    h('p',{},order.orderNumber), order.pickupCustomerName ? h('p',{},order.pickupCustomerName) : null,h('p',{},rrFormat("copy_41b193e49975","Current pickup: {value1}",[pickupLabel(order.pickup)])),
    h('form',{onsubmit:async e=>{e.preventDefault(); try { if(await submit(values)){drafts.delete(order.id);notify(rrText("copy_e7a4bd77e662",'Your request has been sent!'));} } catch(err){notify(err.message,true);}}},
      field(rrText("copy_66c3e773890f",'Requested new pickup date'),values.date,v=>values.date=v,{type:'date',required:true}),
      field(rrText("copy_51cc72557ffd",'Requested new pickup time'),values.time,v=>values.time=v,{type:'time',required:true}),
      field(rrText("copy_a446869324e3",'Message (optional)'),values.message,v=>values.message=v,{type:'textarea',maxlength:2000}),
      h('p',{},rrText("copy_72ff347a42f7",'Your original pickup time remains scheduled until Danielle approves a change.')),
      h('button',{type:'submit',disabled:busy},rrText("copy_1a2710a014df",'Send Request'))));
}
