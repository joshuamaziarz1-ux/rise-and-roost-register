import assert from'node:assert/strict';import{createHash,randomBytes}from'node:crypto';import{flightFixture}from'./fixture/tests/flight-fixture.mjs';
export async function paymentFixture(){
 const f=await flightFixture();for(const[provider,url]of[['paypal','https://www.paypal.com/ncp/payment/SYNTHETIC_ONLY'],['venmo','https://venmo.com/u/SyntheticFarm'],['cashapp','https://cash.app/$SyntheticFarm']]){const r=await f.configure(provider,url);assert.equal(r.status,200,JSON.stringify(r.data))}
 assert.equal((await f.change('cash-settings',{enabled:true})).status,200);
 let s=await f.snapshot();const week=s.management.pickupBooking.weeks[1];assert.equal((await f.change('pickup-week',{week:week.start,status:'approved'})).status,200);
 const row=f.sql.prepare('SELECT * FROM workspaces').get();for(const field of['draft_json','published_json']){const d=JSON.parse(row[field]);d.products[0].stock=100;d.products[0].capacity=100;d.products[0].ingredients='Synthetic ingredients';for(const p of d.pickups){p.capacity=100;p.dailyCapacity=100}f.sql.prepare('UPDATE workspaces SET '+field+'=?').run(JSON.stringify(d))}
 const memberId=randomBytes(24).toString('hex'),session=randomBytes(24).toString('hex'),hash=createHash('sha256').update(session).digest('hex'),now=Date.now(),workspace=row.id;
 f.sql.prepare('INSERT INTO roost_members VALUES(?,?,?,?,?)').run(memberId,workspace,JSON.stringify({name:'Synthetic Member',email:'member@example.test',phone:'5550100123'}),randomBytes(32).toString('hex'),now);
 f.sql.prepare('INSERT INTO roost_sessions VALUES(?,?,?,?)').run(hash,workspace,memberId,now+30*86400000);
 f.sql.prepare('INSERT INTO roost_session_details VALUES(?,?,?,?,?,?,?)').run(hash,randomBytes(24).toString('hex'),now,now,now+90*86400000,now,'Isolated synthetic browser');
 const cookieName='rr_roost_'+workspace,cookie=cookieName+'='+session;
 async function create(mode='guest',requestId=crypto.randomUUID()){
  const site=(await f.call('/api/site')).data,p=site.document.products[0];const body={workspaceId:workspace,storefront:'main',revision:site.revision,requestId,pickupId:site.document.pickups[0].id,checkoutMode:mode,customerDetails:{name:mode==='member'?'Synthetic Member':'Synthetic Guest',email:mode+'@example.test',phone:'5550100123'},policyAccepted:true,policyVersion:'2026-11-09',total:p.price,lines:[{productId:p.id,variantId:p.variants[0].id,qty:1,unitPrice:p.price}]};
  const r=await f.call('/api/orders',body,{headers:mode==='member'?{Cookie:cookie}:{}});assert([200,201].includes(r.status),JSON.stringify(r.data));return{order:r.data,body,status:r.status};
 }
 return{...f,memberId,cookie,cookieName,session,workspace,create};
}
