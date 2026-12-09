import assert from'node:assert/strict';import{checkoutFixture}from'../../checkout-fixture.mjs';
export const okay=r=>{assert([200,201].includes(r.status),JSON.stringify(r.data));return r.data};
export async function qaFixture(){const f=await checkoutFixture();const row=f.sql.prepare('SELECT * FROM workspaces').get(),doc=JSON.parse(row.published_json),base=doc.products[0];
 doc.products=[{...structuredClone(base),id:'bread',name:'Traditional Sourdough',sellingMethod:'online',inventoryMode:'physical',stock:100,capacity:100},{...structuredClone(base),id:'cookies',name:'Chocolate Chip Cookies',sellingMethod:'preorder',inventoryMode:'production',stock:100,capacity:100},{...structuredClone(base),id:'rolls',name:'Cinnamon Rolls',sellingMethod:'preorder',inventoryMode:'production',stock:100,capacity:100},{...structuredClone(base),id:'regular',name:'Strawberry Jam',sellingMethod:'online',inventoryMode:'physical',stock:100,capacity:100}];
 for(const p of doc.pickups){p.capacity=100;p.dailyCapacity=100;p.productionLimits={}}
 f.sql.prepare('UPDATE workspaces SET draft_json=?,published_json=?').run(JSON.stringify(doc),JSON.stringify(doc));f.doc=doc;
 f.site=async()=>okay(await f.call('/api/site'));f.raw=()=>f.sql.prepare('SELECT * FROM workspaces').get();
 f.bodyFor=async(ids=['bread'],mode='guest')=>{const b=await f.body(mode);b.lines=ids.map(id=>{const product=doc.products.find(p=>p.id===id);return{productId:id,variantId:product.variants[0].id,qty:1,unitPrice:product.price}});b.total=b.lines.reduce((n,l)=>n+l.qty*l.unitPrice,0);return b};
 f.orderCount=()=>f.ledger().orders.length;f.orderFor=id=>f.ledger().orders.find(o=>o.id===id);
 const realNow=Date.now;f.restoreClock=()=>Date.now=realNow;
 f.splitTime=async()=>{const site=await f.site(),first=site.document.pickups[0],at=first.productOrderingDeadlines.bread.cutoffAt+1;Date.now=()=>at;const token=await f.auth.mint({expiresAt:Math.floor(at/1000)+3600});f.qaOwnerToken=token;f.setOwnerToken('a',token);f.ownerChange=(action,body={})=>f.change(action,body,token);return{at,early:first.id,earlyDate:first.date,site:await f.site()}};
 const close=f.close;f.close=async()=>{f.restoreClock();await close()};return f;
}
