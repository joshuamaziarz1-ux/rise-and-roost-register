  if(path==='/api/manage/pickup-complete'||path==='/api/manage/pickup-complete-undo'){
    if(actor.role!=='owner')bad5('Only a Studio owner can record collection.',403);
    m.pickupCompletionBatches||=[];
    const undo=path.endsWith('-undo'),changes=new Map(),failures=[],already=[],succeeded=[];
    const originalVersions=new Map(ledger.orders.map(o=>[o.id,o.version||1]));
    let batch;
    if(undo){batch=m.pickupCompletionBatches.find(b=>b.token===input.undoToken);if(!batch||batch.expiresAt<=now)bad5('This Undo has expired. Open the order to review its collection history.',409);}
    else{
      if(!Array.isArray(input.items)||!input.items.length||input.items.length>100)bad5('Select between 1 and 100 pickups.');
      if(input.items.some(i=>!i||typeof i.id!=='string'||i.id.length>100||!Number.isSafeInteger(i.orderVersion)||i.pickupGroupId!==undefined&&(typeof i.pickupGroupId!=='string'||!Number.isSafeInteger(i.pickupGroupVersion))))bad5('Choose current pickup records.');
      const keys=input.items.map(i=>JSON.stringify([i.id,i.pickupGroupId||'single']));if(new Set(keys).size!==keys.length)bad5('Select each pickup only once.');
      batch={token:opaque(),at,expiresAt:now+10*60000,items:[]};
    }
    const items=undo?batch.items.filter(i=>!i.undoneAt):input.items;
    for(const item of items){
      const o=ledger.orders.find(o=>o.id===item.id),key=JSON.stringify([item.id,item.pickupGroupId||'single']);
      const fail=message=>failures.push({key,id:item.id,orderNumber:o?.orderNumber||item.orderNumber||'Order',message});
      if(!o||o.deletedAt){fail('This order is no longer available.');continue;}
      const split=rrMultiPickup(o),target=split?o.pickupGroups.find(g=>g.id===item.pickupGroupId):o;
      if(!target||!split&&item.pickupGroupId){fail('The scheduled pickup changed. Refresh the list.');continue;}
      if(!undo&&target.status==='picked-up'){already.push(key);continue;}
      if(undo){
        if(target.status!=='picked-up'||originalVersions.get(o.id)!==item.completedOrderVersion||split&&(target.version||1)!==item.completedGroupVersion){fail('This order changed after collection. Review it before correcting the pickup.');continue;}
        target.status='ready';if(item.before.pickedUpAt===undefined)delete target.pickedUpAt;else target.pickedUpAt=item.before.pickedUpAt;
        if(!split){if(item.before.archivedAt===undefined)delete o.archivedAt;else o.archivedAt=item.before.archivedAt;}
        item.undoneAt=at;
      }else{
        if(o.status==='canceled'||o.resolution||target.resolution||target.status!=='ready'){fail('This pickup is no longer ready for collection.');continue;}
        if(originalVersions.get(o.id)!==item.orderVersion||split&&(target.version||1)!==item.pickupGroupVersion){fail('This order changed. Refresh and try its pickup again.');continue;}
        if(!o.paymentVerifiedAt&&o.paymentStatus!=='not_required'){fail('Verify payment or record cash received before completing this pickup.');continue;}
        const saved={id:o.id,key,orderNumber:o.orderNumber,...split?{pickupGroupId:target.id}:{},before:{pickedUpAt:target.pickedUpAt,...!split?{archivedAt:o.archivedAt}:{}}};batch.items.push(saved);
        target.status='picked-up';target.pickedUpAt=at;if(!split)o.archivedAt=at;
      }
      if(split)target.version=(target.version||1)+1;
      changes.set(o.id,o);succeeded.push(key);
      o.audit||=[];o.audit.push({action:undo?'Collection undone — pickup restored to Ready for Pickup':'Customer collection recorded',at,author:actor.name,operationId:input.operationId,...split?{pickupGroupId:target.id}:{}});
    }
    for(const o of changes.values()){
      if(rrMultiPickup(o))rrSyncPickupParent(o,now);
      o.version=(o.version||1)+1;
      // Suppress only unsent pickup-stage reminders; receipts, payment records and email settings stay intact.
      if(o.status==='picked-up')for(const n of o.notifications||[])if(['ready','preparing','forfeited'].includes(n.event)&&['queued','retry','quota_paused','failed','sending'].includes(n.status)){n.status='suppressed';n.suppressedAt=at;n.suppressionReason='Pickup collected';delete n.lease;delete n.leaseUntil;delete n.deliveryPayload;}
    }
    if(!undo&&batch.items.length){
      for(const item of batch.items){const o=changes.get(item.id);item.completedOrderVersion=o.version;if(item.pickupGroupId)item.completedGroupVersion=o.pickupGroups.find(g=>g.id===item.pickupGroupId).version;}
      m.pickupCompletionBatches=[batch,...m.pickupCompletionBatches].slice(0,50);
    }
    result={pickupCompletion:{kind:undo?'undo':'complete',succeeded,already,failures,undoToken:!undo&&batch.items.length?batch.token:null,expiresAt:batch.expiresAt}};
    description=undo?'Pickup collection correction':'Pickup collection recorded';
  }else
