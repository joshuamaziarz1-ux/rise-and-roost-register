export function rrReadyEntries(orders=[]){
 return orders.flatMap(order=>{
  if(order.deletedAt||order.resolution||['canceled','picked-up'].includes(order.status))return [];
  const split=Array.isArray(order.pickupGroups)&&order.pickupGroups.length>1;
  const targets=split?order.pickupGroups:[{status:order.status,pickup:order.pickup,resolution:order.resolution}];
  return targets.filter(g=>g.status==='ready'&&!g.resolution).map(g=>({key:JSON.stringify([order.id,split?g.id:'single']),id:order.id,orderVersion:order.version||1,...split?{pickupGroupId:g.id,pickupGroupVersion:g.version||1}:{},orderNumber:order.orderNumber||'RR-'+order.id.slice(0,16).toUpperCase(),customer:order.customer?.name||'Guest customer',pickup:g.pickup,lines:split?(g.lineIndexes||[]).map(i=>order.lines[i]).filter(Boolean):order.lines,total:order.total,canCollect:!!order.paymentVerifiedAt||order.paymentStatus==='not_required',split}));
 });
}
