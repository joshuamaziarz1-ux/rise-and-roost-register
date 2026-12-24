import{rrWeeklySettings}from'./weekly-ordering.mjs';
import {localInstant} from './model.mjs';
import {sellingMethod} from './selling.mjs';
const rrShiftDate=(date,days)=>new Date(Date.parse(date+'T12:00:00Z')+days*86400000).toISOString().slice(0,10);
const rrDeadlineValidPart=p=>p&&Number.isInteger(p.days)&&p.days>=0&&p.days<=14&&typeof p.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time);
export function rrDeadlineSettings(ledger){
 const saved=ledger?.management?.settings?.orderingDeadlines||{};
 return {bread:rrDeadlineValidPart(saved.bread)?{days:saved.bread.days,time:saved.bread.time}:{days:2,time:'12:00'},other:rrDeadlineValidPart(saved.other)?{days:saved.other.days,time:saved.other.time}:{days:1,time:'12:00'},version:Number.isSafeInteger(saved.version)&&saved.version>=0?saved.version:0};
}
export function rrDeadlineDocument(document,ledger){return {...document,orderingDeadlines:rrDeadlineSettings(ledger),weeklyOrdering:rrWeeklySettings(ledger)};}
function rrDeadlineTime(date,time){
 // Advance skipped/repeated DST wall times to the next unique local minute.
 let wall=Date.parse(date+'T'+time+':00Z');
 for(let i=0;i<=180;i++,wall+=60000){const value=new Date(wall).toISOString(),cutoffDate=value.slice(0,10),cutoffTime=value.slice(11,16);try{return {cutoffDate,cutoffTime,cutoffAt:localInstant(cutoffDate,cutoffTime)}}catch(error){if(i===180)throw error}}
}
const rrPolicy=document=>{const saved=rrDeadlineSettings({management:{settings:{orderingDeadlines:document.orderingDeadlines}}});return {...saved,other:{...saved.bread}};};
function rrOrderingFamily(product,document={}){
 if(!product)return null;
 const category=String((document.productCategories||[]).find(c=>c.id===product.categoryId)?.name||'').trim();
 if(/^sourdough$/i.test(category))return 'bread';
 if(/cookies?|cinnamon\s+rolls?|coffee\s+cake|cakes?|pies?|brownies?|muffins?|pastr(?:y|ies)|scones?|baked\s+goods/i.test(category))return 'other';
 return sellingMethod(product)==='preorder'||product.productType==='assortment'?'other':null;
}
export function rrOrderingDays(product,document={}){const family=rrOrderingFamily(product,document);return family?rrPolicy(document)[family].days:null;}
export function rrFamilyDeadline(pickup,family,document={}){
 const policy=['bread','other'].includes(family)?rrPolicy(document)[family]:null;
 const cutoffDate=policy?rrShiftDate(pickup.date,-policy.days):pickup.cutoffDate,cutoffTime=policy?policy.time:pickup.cutoffTime;
 const deadline=policy?rrDeadlineTime(cutoffDate,cutoffTime):{cutoffDate,cutoffTime,cutoffAt:localInstant(cutoffDate,cutoffTime)};
 if(policy&&pickup.start){const startAt=localInstant(pickup.date,pickup.start);if(deadline.cutoffAt>startAt)return {cutoffDate:pickup.date,cutoffTime:pickup.start,cutoffAt:startAt};}
 return deadline;
}
export function rrProductDeadline(pickup,product,document={}){return rrFamilyDeadline(pickup,rrOrderingFamily(product,document),document);}
export function rrBasketDeadline(pickup,products,document={}){
 const deadlines=products.filter(Boolean).map(p=>rrProductDeadline(pickup,p,document));
 return deadlines.length?deadlines.reduce((a,b)=>a.cutoffAt<=b.cutoffAt?a:b):rrProductDeadline(pickup,null,document);
}
export function rrPickupOrderingOpen(pickup,document,now=Date.now()){
 return document.products.some(p=>p.active&&!p.archived&&!p.soldOut&&sellingMethod(p)!=='in-store'&&rrProductDeadline(pickup,p,document).cutoffAt>now);
}
