import assert from 'node:assert/strict';import{randomBytes}from'node:crypto';import{paymentFixture}from './payment-fixture-base.mjs';
export async function checkoutFixture(){
 const f=await paymentFixture();
 f.ledger=()=>JSON.parse(f.sql.prepare('SELECT ledger_json FROM workspaces').get().ledger_json);
 f.updateLedger=fn=>{const l=f.ledger();fn(l);f.sql.prepare('UPDATE workspaces SET ledger_json=?,ledger_version=ledger_version+1').run(JSON.stringify(l))};
 f.body=async(mode='guest')=>{const s=(await f.call('/api/site')).data,p=s.document.products[0];return{workspaceId:f.workspace,storefront:'main',revision:s.revision,requestId:crypto.randomUUID(),pickupId:s.document.pickups[0].id,checkoutMode:mode,creditCents:0,customerDetails:{name:'Synthetic '+mode,email:mode+'@example.test',phone:'5550100123'},policyAccepted:true,policyVersion:'2026-11-09',total:p.price,lines:[{productId:p.id,variantId:p.variants[0].id,qty:1,unitPrice:p.price}]}};
 f.ref=()=>({id:randomBytes(24).toString('hex'),key:randomBytes(24).toString('hex')});
 f.pending=async(ref,action,body={},headers={})=>{if(['start','report'].includes(action)){const current=await f.call('/api/checkout/'+f.workspace+'/'+ref.id,undefined,{headers:{Authorization:'Bearer '+ref.key}});body={method:current.data.method,version:current.data.version,...body};}return f.call('/api/checkout/'+f.workspace+'/'+ref.id,action?{action,...body}:undefined,{headers:{Authorization:'Bearer '+ref.key,...headers}});};
 f.prepare=async(body,method='cash_pickup',ref=f.ref())=>{const r=await f.pending(ref,'prepare',{snapshot:body,method},body.checkoutMode==='member'?{Cookie:f.cookie}:{});assert.equal(r.status,200,JSON.stringify(r.data));return{ref,session:r.data,body}};
 f.finish=(c)=>f.call('/api/orders',{...c.body,checkoutReference:c.ref},{headers:c.body.checkoutMode==='member'?{Cookie:f.cookie}:{}});
 return f;
}
