// Shared, read-only projection of existing parent orders and their assigned pickups.
const rrKitchenCanonical=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
export function rrKitchenItems(orders,progress={}){
 const rows=[];
 for(const order of orders||[]){
  if(order.deletedAt||order.status==='canceled'||order.resolution?.kind==='forfeited')continue;
  const groups=order.pickupGroups?.length>1?order.pickupGroups:[{id:order.pickupGroups?.[0]?.id||'single',pickup:order.pickup,status:order.status,resolution:order.resolution,pickupChange:order.pickupChange,lineIndexes:(order.lines||[]).map((_,i)=>i)}];
  const seen=new Set();
  for(const group of groups){
   if(['canceled','picked-up'].includes(group.status)||group.resolution?.kind==='forfeited'||!group.pickup?.date||group.pickupChange&&!group.pickupChange.replacement)continue;
   for(const index of group.lineIndexes||[]){
    if(seen.has(index))continue;seen.add(index);const line=order.lines?.[index];if(!line||!Number.isInteger(line.qty)||line.qty<=0)continue;
    const key=JSON.stringify([order.id,group.id,index]);
    const signature=rrKitchenCanonical({productId:line.productId,variantId:line.variantId,name:line.name,variant:line.variant,qty:line.qty,options:line.options,assortment:line.assortment,pickup:{date:group.pickup.date,start:group.pickup.start,end:group.pickup.end}});
    const saved=Object.hasOwn(progress,key)?progress[key]:null;
    const notes=[order.notes,order.note,line.notes,...(order.messages||[]).filter(m=>m.sender==='customer'&&(!m.pickupGroupId||m.pickupGroupId===group.id)).map(m=>m.body)].filter(v=>typeof v==='string'&&v.trim());
    rows.push({key,signature,version:saved?.version||0,complete:saved?.signature===signature&&saved.complete===true,orderId:order.id,orderNumber:order.orderNumber||'RR-'+order.id.slice(0,16).toUpperCase(),customer:order.customer?.name||'Guest customer',date:group.pickup.date,pickup:group.pickup,productId:line.productId,name:line.name,variantId:line.variantId,variant:line.variant,qty:line.qty,options:line.options,assortment:line.assortment,notes:[...new Set(notes)],verified:!!order.paymentVerifiedAt});
   }
  }
 }
 return rows;
}
export function rrKitchenGroups(rows){
 const map=new Map();
 for(const row of rows){const key=JSON.stringify([row.productId,row.variantId,row.name,row.variant]);if(!map.has(key))map.set(key,{key,name:row.name,variant:row.variant,total:0,rows:[]});const group=map.get(key);group.total+=row.qty;group.rows.push(row);}
 return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name)||String(a.variant||'').localeCompare(String(b.variant||'')));
}
