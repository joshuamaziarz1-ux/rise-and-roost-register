import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { productionBrowserFixture } from './production-browser-fixture.mjs';
export async function flightFixture() {
 const {default:runtime}=await import(process.env.RR_CANDIDATE_MODULE ? pathToFileURL(process.env.RR_CANDIDATE_MODULE) : new URL('../candidate.mjs', import.meta.url));
 const f=await productionBrowserFixture({runtime,schema:readFileSync(new URL('../synthetic-schema.sql', import.meta.url),'utf8'),assetRoot:new URL('../effective-assets/', import.meta.url).pathname.replace(/\/$/,'')});
 f.env.REAL_CHECKOUT_ENABLED='true';
 for(const b of Object.entries(JSON.parse(readFileSync(new URL('../test-runtime-identity.json', import.meta.url),'utf8'))).map(([name,text])=>({name,text,type:'plain_text'})))if(b.type==='plain_text'&&b.name.startsWith('ROOST_'))f.env[b.name]=b.text;
 f.env.ROOST_PASSWORD_PEPPER='isolated-only-synthetic-password-pepper';
 const refs=new Map();f.order=async(overrides={})=>{
 const site=(await f.call('/api/site')).data,p=site.document.products[0];const body={workspaceId:f.env.PUBLIC_WORKSPACE_ID,storefront:'main',revision:site.revision,requestId:crypto.randomUUID(),pickupId:site.document.pickups[0]?.id,checkoutMode:'guest',creditCents:0,customerDetails:{name:'Synthetic Customer',email:'synthetic@example.test',phone:'5550100123'},policyAccepted:true,policyVersion:'2026-11-09',total:p.price,lines:[{productId:p.id,variantId:p.variants[0].id,qty:1,unitPrice:p.price}],...overrides};
 let ref=refs.get(body.requestId);if(!ref){const token=()=>crypto.randomUUID().replace(/-/g,'')+crypto.randomUUID().replace(/-/g,'').slice(0,16);ref={id:token(),key:token()};refs.set(body.requestId,ref)}
 const path='/api/checkout/'+f.env.PUBLIC_WORKSPACE_ID+'/'+ref.id,headers={Authorization:'Bearer '+ref.key};let r=await f.call(path,{action:'prepare',method:'paypal',snapshot:body},{headers});if(r.status!==200)return r;
 if(r.data.state!=='ordered'){r=await f.call(path,{action:'start',method:'paypal',version:r.data.version},{headers});if(r.status!==200)return r;r=await f.call(path,{action:'report',method:'paypal',version:r.data.version},{headers});if(r.status!==200)return r;}
 return f.call('/api/orders',{...body,checkoutReference:ref});};return f;
}
