  if(path==='/api/manage/kitchen-check'){
    if(request.method!=='POST')bad5('This checklist action requires a save.',405);
    if(actor.role!=='owner')bad5('Only an owner can update the Kitchen Checklist.',403);
    if(!/^[a-f0-9-]{32,48}$/.test(input.operationId||'')||typeof input.key!=='string'||typeof input.signature!=='string'||typeof input.complete!=='boolean'||!Number.isSafeInteger(input.version)||input.version<0)bad5('Choose a current kitchen checklist item.');
    const fingerprint=await digest2(canonical({key:input.key,signature:input.signature,complete:input.complete}));
    for(let attempt=0;attempt<3;attempt++){
      const source=await current(),ledger=JSON.parse(source.ledger_json);
      const state=ledger.management?.kitchenChecklist||{items:{},operations:[]};
      const prior=state.operations.find(o=>o.id===input.operationId);
      if(prior){if(prior.fingerprint!==fingerprint)bad5('This checklist retry belongs to a different change.',409);return json3({...await snapshot(source),duplicate:true,result:prior.result});}
      const item=rrKitchenItems(ledger.orders,state.items).find(r=>r.key===input.key);
      if(!item||item.signature!==input.signature)bad5('This item or its scheduled pickup changed. Refresh the checklist before checking it.',409);
      if(item.version!==input.version)bad5('This kitchen item changed on another device. Refresh and review its checkmark.',409);
      const result={key:item.key,complete:input.complete,version:item.version+1};
      state.items[item.key]={signature:item.signature,complete:input.complete,version:item.version+1,updatedAt:at};
      state.operations=[{id:input.operationId,fingerprint,result},...state.operations].slice(0,100);
      ledger.management||={};ledger.management.kitchenChecklist=state;
      const encoded=JSON.stringify(ledger);if(new TextEncoder().encode(encoded).length>12e5)bad5('The saved ledger is approaching its storage limit. No checklist or order was changed.',409);
      const saved=await db.prepare('UPDATE workspaces SET ledger_json=?,ledger_version=ledger_version+1 WHERE id=? AND ledger_version=?').bind(encoded,row.id,source.ledger_version).run();
      if(saved.meta.changes===1)return json3({...await snapshot(await current()),result});
    }
    bad5('New changes arrived while saving. Refresh and retry this checklist item.',409);
  }
