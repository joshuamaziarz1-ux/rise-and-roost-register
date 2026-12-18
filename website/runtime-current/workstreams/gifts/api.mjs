async function rrGiftPublic({request,db,env,input,path,workspaceId,rateLimit,json}){
 const ws=workspaceId;if(!/^[a-f0-9]{48}$/.test(ws||''))RG.fail('Gift cards are unavailable.',404);await RG.ready(db,env);
 const row=await RG.one(db,'SELECT * FROM workspaces WHERE id=?',ws);if(!row)RG.fail('Gift cards are unavailable.',404);
 const ledger=JSON.parse(row.ledger_json),doc=JSON.parse(row.published_json),policy=await RG.policy(db,ws),kind=path.slice('/api/gifts/'.length);
 if(kind==='catalog'&&request.method==='GET')return json({designs:await RG.designs(db,ws,true),purchasesSuspended:!!policy.purchases_suspended,redemptionsSuspended:!!policy.redemptions_suspended,siteKey:env.TURNSTILE_SITE_KEY||'',currency:'USD',maximumCents:10000});
 if(request.method!=='POST')RG.fail('Not found.',404);
 if(kind==='release'){
  const r=await RG.one(db,"SELECT * FROM rr_gift_reservations WHERE id=? AND workspace_id=?",input.id||'',ws);if(!r||await RG.digest(env,'reservation',input.key||'')!==r.cap_digest)RG.fail();
  await db.batch([RG.q(db,"UPDATE rr_gift_cards SET reserved_cents=reserved_cents-?,version=version+1 WHERE workspace_id=? AND id=? AND EXISTS(SELECT 1 FROM rr_gift_reservations WHERE id=? AND state='reserved')",r.amount_cents,ws,r.card_id,r.id),RG.q(db,"UPDATE rr_gift_reservations SET state='released' WHERE id=? AND state='reserved'",r.id)]);return json({released:true});
 }
 if(!['purchase','balance','reserve','view'].includes(kind))RG.fail('Not found.',404);
 await RG.rate(db,env,request,ws,kind,rateLimit,input.number?await RG.digest(env,'lookup-rate',String(input.number).replace(/\s/g,'')):'');await RG.verify(request,env,input.turnstileToken,'gift_'+(kind==='reserve'?'redeem':kind));
 if(kind==='purchase'){
  if(policy.purchases_suspended)RG.fail('Gift card purchases are temporarily paused.',409);
  if(!RG.integer(input.amountCents,100,10000))RG.fail('Choose a value from $1 to $100.');
  if(!['digital','physical'].includes(input.delivery))RG.fail('Choose digital delivery or physical pickup.');
  const details={delivery:input.delivery,recipientName:RG.text(input.recipientName||'',80),senderName:RG.text(input.senderName||'',80),message:RG.text(input.message||'',400),deliveryTarget:input.delivery==='digital'&&input.deliveryTarget==='recipient'?'recipient':'purchaser',recipientEmail:input.delivery==='digital'&&input.deliveryTarget==='recipient'?RG.email(input.recipientEmail):'',scheduledAt:null};
  if(input.delivery==='digital'&&input.scheduledLocal){if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input.scheduledLocal))RG.fail('Choose a valid delivery date and time.');const[d,t]=input.scheduledLocal.split('T'),when=localInstant(d,t);if(!Number.isFinite(when)||when<Date.now()||when>Date.now()+366*86400000)RG.fail('Choose a future delivery within one year.');details.scheduledAt=when;}
  const design=(await RG.designs(db,ws,true)).find(d=>d.id===input.designId);if(!design)RG.fail('Choose an available gift card design.');
  if(details.recipientEmail)await RG.limited(db,env,'recipient:'+ws+':'+details.recipientEmail,8);
  const id=RG.id(),key=RG.id();await RG.q(db,"INSERT INTO rr_gift_intents(id,workspace_id,cap_digest,amount_cents,details_json,design_json,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?)",id,ws,await RG.digest(env,'intent',key),input.amountCents,JSON.stringify(details),JSON.stringify(design),Date.now(),Date.now()+30*86400000).run();
  return json({id,key,amountCents:input.amountCents,details,design},201);
 }
 if(kind==='view'){
  const c=await RG.one(db,'SELECT * FROM rr_gift_cards WHERE workspace_id=? AND id=?',ws,input.id||'');if(!c||c.status!=='active'||!c.payment_verified_at)RG.fail();const secret=await RG.open(env,ws,c.id,c.secret_cipher);if(await RG.digest(env,'view',input.key||'')!==await RG.digest(env,'view',secret.viewKey))RG.fail();return json({card:RG.safe(c),number:RG.format(secret.number)});
 }
 if(policy.redemptions_suspended)RG.fail('Gift card redemption is temporarily paused. Your balance is safe.',409);
 const c=await RG.findCard(db,env,ws,input.number);
 if(kind==='balance'||kind==='reserve'&&input.checkOnly===true)return json({balanceCents:c.balance_cents,availableCents:c.balance_cents-c.reserved_cents,number:RG.mask(c.last_four)});
 const body=input.checkout;if(!body||!Array.isArray(body.lines)||body.lines.some(l=>String(l.productId).startsWith('gift-')))RG.fail('Gift cards cannot be used to purchase gift cards.');
 if(!/^[a-f0-9-]{20,60}$/.test(body.requestId||''))RG.fail('Use a valid checkout reference.');
 if(ledger.orders.some(o=>o.requestId===body.requestId))RG.fail('This checkout has already been ordered.',409);
 const quoted=quote(doc,rrInventory(ledger,Date.now()),body,Date.now(),{recurring:true});
 if(body.creditCents)RG.fail('Use either gift card balance or return credit for this order.');
 const amount=Math.min(c.balance_cents-c.reserved_cents,quoted.total);if(!RG.integer(amount,1,1000000))RG.fail('No available balance remains.');
 const prior=await RG.one(db,"SELECT id FROM rr_gift_reservations WHERE workspace_id=? AND request_id=? AND state='reserved' AND expires_at>?",ws,body.requestId,Date.now());if(prior)RG.fail('Remove the applied gift card before applying it again.',409);
 const id=RG.id(),key=RG.id(),claim=RG.id(),now=Date.now(),cap=await RG.digest(env,'reservation',key),snap=await rrGiftSnapshot(env,body,quoted.total),guard="EXISTS(SELECT 1 FROM workspaces WHERE id=? AND ledger_version=?) AND version=? AND status='active' AND balance_cents-reserved_cents>=? AND NOT EXISTS(SELECT 1 FROM rr_gift_reservations WHERE workspace_id=? AND request_id=? AND state='reserved' AND expires_at>?) AND NOT EXISTS(SELECT 1 FROM rr_gift_settings WHERE workspace_id=? AND redemptions_suspended=1)";
 await db.batch([RG.q(db,'UPDATE rr_gift_cards SET reserved_cents=reserved_cents+?,version=version+1,last_op=? WHERE workspace_id=? AND id=? AND '+guard,amount,claim,ws,c.id,ws,row.ledger_version,c.version,amount,ws,body.requestId,now,ws),RG.q(db,"INSERT INTO rr_gift_reservations(id,workspace_id,card_id,cap_digest,request_id,snapshot_digest,amount_cents,state,expires_at,created_at) SELECT ?,?,?,?,?,?,?,'reserved',?,? WHERE EXISTS(SELECT 1 FROM rr_gift_cards WHERE id=? AND last_op=?)",id,ws,c.id,cap,body.requestId,snap,amount,now+600000,now,c.id,claim)]);
 if(!await RG.one(db,'SELECT id FROM rr_gift_reservations WHERE id=?',id))RG.fail('Balance changed. Please try again.',409);
 return json({id,key,amountCents:amount,number:RG.mask(c.last_four),expiresAt:now+600000});
}
async function rrGiftSnapshot(env,input,total){return RG.digest(env,'checkout',JSON.stringify({requestId:input.requestId,lines:input.lines,pickupId:input.pickupId,pickupMode:input.pickupMode||'together',creditCents:input.creditCents||0,total}));}
async function rrGiftCheckout(db,env,row,input,member,now){
 const giftLines=(input.lines||[]).filter(l=>String(l.productId).startsWith('gift-')),reservation=input.giftReservation;
 if(!giftLines.length&&!reservation)return null;await RG.ready(db,env);const ws=row.id,settings=await RG.policy(db,ws),doc=JSON.parse(row.published_json),ledger=JSON.parse(row.ledger_json),regular=(input.lines||[]).filter(l=>!String(l.productId).startsWith('gift-'));
 if(giftLines.length&&settings.purchases_suspended)RG.fail('Gift card purchases are temporarily paused.',409);
 if(giftLines.length&&reservation)RG.fail('Gift cards cannot purchase gift cards.');
 if(giftLines.length&&input.creditCents)RG.fail('Gift cards require payment independently verified by Danielle; return credit cannot purchase gift cards.');
 if(giftLines.length>6)RG.fail('Purchase up to six gift cards per order.');
 if(giftLines.length)await RG.verify(new Request(input.__giftRequestUrl,{headers:input.__giftHeaders}),env,input.giftTurnstileToken,'gift_purchase');
 const intents=[],seen=new Set();for(const l of giftLines){if(l.qty!==1||l.variantId!=='gift'||seen.has(l.productId))RG.fail('Each gift card is a separate item.');seen.add(l.productId);const intent=await RG.one(db,"SELECT * FROM rr_gift_intents WHERE workspace_id=? AND id=? AND state='created' AND expires_at>?",ws,l.productId.slice(5),now);if(!intent||await RG.digest(env,'intent',l.giftReference?.key||'')!==intent.cap_digest||l.unitPrice!==intent.amount_cents)RG.fail('Re-add this gift card to your basket.');intents.push(intent);}
 let quoted;if(regular.length)quoted=quote(doc,rrInventory(ledger,now),{...input,lines:regular,total:regular.reduce((n,l)=>n+l.qty*l.unitPrice,0)},now,{recurring:true});else quoted={lines:[],total:0,pickupId:'gift',pickup:{giftCard:true,date:new Intl.DateTimeFormat('en-CA',{timeZone:'America/Indiana/Indianapolis'}).format(now),start:'00:00',end:'00:00',label:'Gift card delivery / arrangement',cutoffDate:'2099-01-01',cutoffTime:'12:00'},status:'pending',paymentStatus:'not_collected'};
 const start=quoted.lines.length;quoted.lines.push(...intents.map(i=>({productId:'gift-'+i.id,variantId:'gift',name:'Rise & Roost Gift Card',variant:'Gift Card',qty:1,unitPrice:i.amount_cents,total:i.amount_cents,giftCard:true,giftIntentId:i.id,delivery:JSON.parse(i.details_json).delivery})));quoted.total+=intents.reduce((n,i)=>n+i.amount_cents,0);delete quoted.pickupGroups;
 if(!RG.integer(input.total,0,10000000)||input.total!==quoted.total)RG.fail('Prices changed. Review your basket.',409);
 let spend=null;if(reservation){if(settings.redemptions_suspended)RG.fail('Gift card redemption is temporarily paused.',409);if(input.creditCents)RG.fail('Use either gift card balance or return credit.');const r=await RG.one(db,"SELECT * FROM rr_gift_reservations WHERE id=? AND workspace_id=? AND state='reserved' AND expires_at>?",reservation.id||'',ws,now);if(!r||await RG.digest(env,'reservation',reservation.key||'')!==r.cap_digest||r.request_id!==input.requestId||r.snapshot_digest!==await rrGiftSnapshot(env,input,quoted.total))RG.fail('The applied gift card expired or your basket changed. Remove it and apply it again.',409);const c=await RG.one(db,"SELECT * FROM rr_gift_cards WHERE id=? AND workspace_id=? AND status='active'",r.card_id,ws);if(!c||c.reserved_cents<r.amount_cents||c.balance_cents<r.amount_cents)RG.fail('Your applied gift card needs to be refreshed.',409);spend={r,c};}
 return {quoted,intents,spend,giftOnly:regular.length===0,start};
}
async function rrGiftOrderEffects(db,env,row,input,order,gifts,ledger,claim){
 if(!gifts)return{guards:'',args:[],statements:[]};const ws=row.id,statements=[],args=[],guards=[];
 if(gifts.intents.length){guards.push('NOT EXISTS(SELECT 1 FROM rr_gift_settings WHERE workspace_id=? AND purchases_suspended=1)');args.push(ws);}
 const committed="EXISTS(SELECT 1 FROM workspaces WHERE id=? AND json_extract(ledger_json,'$.lastGiftCheckout')=?)",committedArgs=[ws,claim];ledger.lastGiftCheckout=claim;
 order.giftOnly=gifts.giftOnly;order.giftPurchaseCents=gifts.intents.reduce((n,i)=>n+i.amount_cents,0);
 for(let n=0;n<gifts.intents.length;n++){const i=gifts.intents[n],details=JSON.parse(i.details_json);if(details.deliveryTarget==='purchaser')details.deliveryEmail=order.customer.email;else details.deliveryEmail=details.recipientEmail;const c=await RG.uniqueCard(db,env,ws,i.amount_cents,details,JSON.parse(i.design_json),{order_id:order.id,line_key:i.id,order_number:order.orderNumber,last_op:claim});guards.push("EXISTS(SELECT 1 FROM rr_gift_intents WHERE id=? AND workspace_id=? AND state='created' AND expires_at>?)");args.push(i.id,ws,Date.now());statements.push(RG.insertCard(db,c,committed,committedArgs),RG.q(db,"UPDATE rr_gift_intents SET state='ordered',order_id=? WHERE id=? AND "+committed,order.id,i.id,...committedArgs));}
 if(gifts.spend){const {r,c}=gifts.spend,amount=r.amount_cents;guards.push("EXISTS(SELECT 1 FROM rr_gift_reservations WHERE id=? AND state='reserved' AND expires_at>?) AND EXISTS(SELECT 1 FROM rr_gift_cards WHERE id=? AND version=? AND status='active' AND balance_cents>=? AND reserved_cents>=?) AND NOT EXISTS(SELECT 1 FROM rr_gift_settings WHERE workspace_id=? AND redemptions_suspended=1)");args.push(r.id,Date.now(),c.id,c.version,amount,amount,ws);order.subtotal=order.total;order.giftAppliedCents=amount;order.giftCardId=c.id;order.giftCardNumber=RG.mask(c.last_four);order.giftReservationId=r.id;order.total-=amount;
  if(order.total===0){order.paymentStatus='verified';order.paymentVerifiedAt=new Date().toISOString();order.verifications=[{id:RG.id(),at:order.paymentVerifiedAt,amount:0,actor:{kind:'verified-gift-balance'},method:'gift_card'}];}
  statements.push(RG.q(db,'UPDATE rr_gift_cards SET balance_cents=balance_cents-?,reserved_cents=reserved_cents-?,version=version+1,last_op=? WHERE id=? AND '+committed,amount,amount,claim,c.id,...committedArgs),RG.q(db,"UPDATE rr_gift_reservations SET state='redeemed',order_id=? WHERE id=? AND "+committed,order.id,r.id,...committedArgs),RG.transaction(db,ws,c,'online_redemption',amount,-amount,-amount,'Customer checkout',{kind:'customer'},'checkout-'+order.id,claim,committed,committedArgs,{orderId:order.id}));
 }
 if(gifts.intents.length)statements.push(rrGiftAlertWrite(db,ws,'purchases',committed,committedArgs),rrGiftAlertWrite(db,ws,'pending',committed,committedArgs));if(gifts.spend)statements.push(rrGiftAlertWrite(db,ws,'redemptions',committed,committedArgs));
 return {guards:guards.length?' AND '+guards.join(' AND '):'',args,statements};
}
