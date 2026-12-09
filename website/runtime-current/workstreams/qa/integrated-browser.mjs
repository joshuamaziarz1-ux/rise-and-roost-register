import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {qaFixture,okay} from './fixture.mjs';
import {configs} from '../../browser-config.mjs';
const results=process.env.ONLY_BROWSER?JSON.parse(readFileSync(new URL('integrated-browser-results.json',import.meta.url))).filter(r=>!r.name.startsWith(process.env.ONLY_BROWSER)):[];
for(const [name,engine,launch,opts]of configs.filter(([n])=>n!=='desktop-webkit'&&(!process.env.ONLY_BROWSER||n===process.env.ONLY_BROWSER))){
 let f,browser;
 try{
  f=await qaFixture();f.env.PICKUP_REQUESTS_ENABLED='true';const t=await f.splitTime(),site=t.site,b=await f.bodyFor(['bread','cookies']);
  browser=await engine.launch({...launch,headless:true});const context=await browser.newContext(opts);
  await context.route('**/*',r=>new URL(r.request().url()).origin===f.origin?r.continue():r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
  await page.goto(f.origin+'/shop');await page.evaluate(b=>localStorage.setItem('rr-beta-cart:',JSON.stringify({lines:b.lines.map(({productId,variantId,qty})=>({productId,variantId,qty})),requestId:b.requestId,checkoutDetails:{profile:b.customerDetails,policyAccepted:true,mode:'guest'}})),b);
  await page.goto(f.origin+'/cart',{waitUntil:'networkidle'});await page.getByRole('button',{name:'Pick up items as they become available',exact:true}).click();
  for(const group of await page.locator('[data-checkout-pickup-group]').all())await group.locator('[data-pickup-id]').first().click();
  assert(await page.getByRole('button',{name:'Place Order',exact:true}).isEnabled());assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole('button',{name:'Place Order',exact:true}).click();await page.getByRole('heading',{name:'Thank you for your order!',exact:true}).waitFor();
  let order=f.ledger().orders[0];assert.equal(f.orderCount(),1);assert.equal(order.pickupGroups.length,2);assert.equal(await page.locator('.payment-tile').count(),4);assert.equal(await page.locator('[data-pickup-group]').count(),2);
  await page.getByRole('button',{name:'Cash at Pickup',exact:true}).click();await page.getByText('Cash at Pickup selected. Please pay when you pick up your order.',{exact:true}).waitFor();assert.equal(f.ledger().orders[0].paymentStatus,'awaiting_cash');
  const track=okay(await f.call('/api/orders',{...b,requestId:order.requestId}));
  await page.goto(f.origin+track.trackingPath,{waitUntil:'networkidle'});await page.getByRole('heading',{name:'Your order',exact:true}).waitFor();assert.equal(await page.getByRole('region',{name:'Scheduled pickups'}).count(),0);assert.equal(await page.locator('[aria-label="Scheduled pickups"] section').count(),2);
  const details=page.locator('details').filter({has:page.getByText('Request Pickup Change',{exact:true})});assert.equal(await details.count(),2);
  await details.first().locator('summary').click();await details.first().getByLabel('Requested new pickup date',{exact:true}).fill(order.pickupGroups[1].pickup.date);await details.first().getByLabel('Requested new pickup time',{exact:true}).fill('16:00');await details.first().getByRole('button',{name:'Send Request',exact:true}).click();await page.getByRole('heading',{name:'Your request has been sent!',exact:true}).waitFor();
  assert(f.ledger().orders[0].messages.some(m=>m.pickupGroupId));assert.deepEqual(errors,[]);results.push({name:name+' actual split checkout, guest cash, tracking and child request',status:'PASS'});
  const owner=await browser.newContext({...opts,extraHTTPHeaders:{'x-synthetic-owner':'a'}});await owner.route('**/*',r=>new URL(r.request().url()).origin===f.origin?r.continue():r.abort());const p=await owner.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));await p.goto(f.origin+'/studio#Orders',{waitUntil:'networkidle'});
  if(name==='iphone-webkit')await p.locator('.ms-order-card').filter({hasText:order.orderNumber}).click();else await p.getByRole('button',{name:order.customer.name,exact:true}).click();await p.getByRole('heading',{name:'Scheduled pickups',exact:true}).waitFor();
  assert.equal(await p.getByRole('button',{name:'Mark Ready for Pickup',exact:true}).count(),2);assert.equal(await p.getByRole('button',{name:'Change this pickup',exact:true}).count(),2);
  const response=p.waitForResponse(r=>r.url().endsWith('/pickup-group')&&r.request().method()==='POST');await p.getByRole('button',{name:'Mark Ready for Pickup',exact:true}).first().click();assert.equal((await response).status(),200);
  order=f.ledger().orders[0];assert.equal(order.pickupGroups.filter(g=>g.status==='ready').length,1);assert.equal(order.pickupGroups.filter(g=>g.status==='pending').length,1);assert.deepEqual(errors,[]);results.push({name:name+' actual Studio child controls and independent preparation',status:'PASS'});
 }catch(e){results.push({name:name+' integrated browser',status:'FAIL',evidence:e.stack});console.log('FAIL',name,e.message)}finally{await browser?.close();await f?.close();}
}
writeFileSync(new URL('integrated-browser-results.json',import.meta.url),JSON.stringify(results,null,2));console.log(JSON.stringify(results));if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
