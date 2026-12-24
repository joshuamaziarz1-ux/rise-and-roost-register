import{localInstant}from'./model.mjs';
import{sellingMethod}from'./selling.mjs';
const rrWeeklyZone='America/Indiana/Indianapolis';
export const rrWeeklyDays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export function rrWeeklyValid(v){return v&&[v.open,v.close].every(p=>p&&Number.isInteger(p.day)&&p.day>=0&&p.day<=6&&typeof p.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time))&&(v.open.day!==v.close.day||v.open.time!==v.close.time);}
export function rrWeeklySettings(ledger){const saved=ledger?.management?.settings?.weeklyOrdering;return rrWeeklyValid(saved)?{open:{...saved.open},close:{...saved.close},version:Number.isSafeInteger(saved.version)?saved.version:0}:{open:{day:0,time:'00:00'},close:{day:3,time:'12:00'},version:0};}
export function rrWeeklyBaked(p,doc={}){if(!p)return false;const category=(doc.productCategories||[]).find(c=>c.id===p.categoryId)?.name||'';return /sourdough|bread|cookies?|cinnamon\s*rolls?|cakes?|pies?|brownies?|muffins?|pastr(?:y|ies)|scones?|baked\s*goods|bakery/i.test(category)||sellingMethod(p)==='preorder'||!category&&p.productType==='assortment';}
const rrWeeklyDate=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
function rrWeeklyInstant(date,time){let wall=Date.parse(date+'T'+time+':00Z');for(let i=0;i<=180;i++,wall+=60000){const s=new Date(wall).toISOString();try{return localInstant(s.slice(0,10),s.slice(11,16))}catch(e){if(i===180)throw e}}}
export function rrWeeklyState(schedule,now=Date.now()){
 const policy=rrWeeklySettings({management:{settings:{weeklyOrdering:schedule}}}),date=new Intl.DateTimeFormat('en-CA',{timeZone:rrWeeklyZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
 const weekday=new Date(date+'T12:00:00Z').getUTCDay(),events=[];
 for(let n=-8;n<=8;n++){const day=(weekday+n+14)%7,d=rrWeeklyDate(date,n);for(const kind of['open','close'])if(policy[kind].day===day)events.push({kind,at:rrWeeklyInstant(d,policy[kind].time)})}
 events.sort((a,b)=>a.at-b.at);const prior=events.filter(e=>e.at<=now).at(-1),next=events.find(e=>e.at>now),nextOpen=events.find(e=>e.kind==='open'&&e.at>now);
 const time=policy.open.time==='00:00'?'':new Intl.DateTimeFormat('en-US',{timeZone:rrWeeklyZone,hour:'numeric',minute:'2-digit'}).format(new Date(nextOpen?.at||rrWeeklyInstant(date,policy.open.time)));
 return {open:prior?.kind==='open',nextChangeAt:next?.at,nextOpenAt:nextOpen?.at,reopening:rrWeeklyDays[policy.open.day]+(time?' at '+time:'')};
}
export function rrWeeklyRestricted(doc,lines,now=Date.now()){return !rrWeeklyState(doc.weeklyOrdering,now).open&&(lines||[]).some(l=>rrWeeklyBaked(doc.products?.find(p=>p.id===l.productId),doc));}
export function rrWeeklyWording(text,schedule,now){return String(text).replaceAll('{reopening}',rrWeeklyState(schedule,now).reopening);}
