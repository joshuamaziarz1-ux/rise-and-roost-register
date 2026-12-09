import {localInstant} from './model.mjs';
import {rrOrderingDays,rrProductDeadline} from './ordering-deadlines.mjs';
import {sellingMethod} from './selling.mjs';
export function rrPickupGroupKey(product,document={}) {
 const days=rrOrderingDays(product,document);
 if(days===null)return 'regular';
 const deadline=rrProductDeadline({date:'2030-01-15',start:'23:59'},product,document);
 return 'prep-'+days+'-'+deadline.cutoffTime.replace(':','');
}
export function rrBasketGroups(lines,document={}) {
 const groups=new Map();
 for(const [index,line] of lines.entries()) {
  const product=document.products?.find(p=>p.id===line.productId);
  if(!product)continue;
  const id=rrPickupGroupKey(product,document);
  if(!groups.has(id))groups.set(id,{id,label:id==='regular'?'Regular-stock items':'Preorder items',lineIndexes:[],productIds:[]});
  const group=groups.get(id);group.lineIndexes.push(index);if(!group.productIds.includes(product.id))group.productIds.push(product.id);
 }
 return [...groups.values()].sort((a,b)=>a.id.localeCompare(b.id));
}
export function rrPickupOptions(document,lines,now=Date.now()) {
 const eligible=indexes=>(document.pickups||[]).filter(p=>{
  if(p.closed||!(p.capacity>0)||localInstant(p.date,p.start)<=now)return false;
  const quantities=new Map();
  for(const index of indexes){const line=lines[index],product=document.products.find(p=>p.id===line.productId);if(!product||!product.active||product.archived||product.soldOut||!['online','preorder'].includes(sellingMethod(product))||rrProductDeadline(p,product,document).cutoffAt<=now)return false;quantities.set(product.id,(quantities.get(product.id)||0)+line.qty);}
  return [...quantities].every(([id,qty])=>document.products.find(p=>p.id===id).stock>=qty&&(p.productionRemaining?.[id]===undefined||p.productionRemaining[id]>=qty));
 }).sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start)||a.id.localeCompare(b.id));
 const groups=rrBasketGroups(lines,document).map(g=>({...g,pickups:eligible(g.lineIndexes)}));
 const together=eligible(lines.map((_,i)=>i));
 const first=together[0],earlier=p=>!first||p.date<first.date||p.date===first.date&&p.start<first.start;
 const canSeparate=groups.length>1&&groups.every(g=>g.pickups.length)&&groups.some(g=>g.pickups.some(earlier));
 return {groups,together,canSeparate};
}
