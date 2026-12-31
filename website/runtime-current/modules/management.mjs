import{shiftDate,calendarWeekStart,weekView,calendarAttention}from'./calendar-week.mjs';
import{websiteAnalyticsDashboard}from'./studio/analytics.mjs';
import{orderPaymentLabel,orderPaymentStatus,orderPaymentSummary}from'./order-payment-label.mjs';
import{financialDashboard}from'./financial-report.mjs';
import{giftStudio}from'./gifts-studio.mjs';
import{rrReadyEntries}from'./ready-data.mjs';
import{readyPickups}from'./ready-pickups.mjs';
import{studioStability,STUDIO_ACTIVE_POLL_MS,STUDIO_IDLE_POLL_MS}from'./studio-stability.mjs';
import{rrWeeklySettings,rrWeeklyDays}from'./weekly-ordering.mjs';
import{kitchenChecklist}from'./kitchen.mjs';
import{createMyLibrary}from'./my-library.mjs';
import{visualEditor}from'./visual-parent.mjs';
import { contentCatalog, rrEffectiveCopy } from './website-content.mjs';
import { POLICY_TITLE, POLICY } from './commerce.mjs';
import { optimizeStudioPhoto, studioPhotoAccept } from './photo-optimizer.mjs?v=studio-upload-1';
import { dollarsToCents, centsToDollars } from './credit-money.mjs';
import { requestedPickupLabel, providers, defaultCalendar, paymentDestination, configuredPayments } from './commerce.mjs';
import { h, button, field, notify } from './dom.mjs';
import { studioRequest as apiRequest, authenticationRequired } from './studio-request.mjs';
import { clone, money, pickupLabel, orderByLabel, customerTimestamp, customerTime, localInstant, isOrderingPickup } from './model.mjs';
import { paymentLabels, fulfillmentLabels, notificationLabels } from './orders.mjs';
import { studioHistory } from './studio-history.mjs';
import { createHelpGuide } from './help.mjs';
import { sellingMethod, inventoryMode } from './selling.mjs';
import {rrDeadlineDocument,rrDeadlineSettings,rrFamilyDeadline,rrProductDeadline,rrPickupOrderingOpen} from './ordering-deadlines.mjs';

const primary = ['Home', 'Orders', 'Products', 'Calendar', 'More'];
const secondary = ['Website Analytics', 'My Library', 'Marketing', 'The Roost', 'Website Content', 'Customer Comments', 'Gift Cards', 'Sales Reports', 'Settings'];
const id = () => crypto.randomUUID();
const navigationIcon = kind => {
  const namespace = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(namespace, 'svg');
  for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', width: '18', height: '18', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' })) icon.setAttribute(key, value);
  const path = document.createElementNS(namespace, 'path');
  path.setAttribute('d', kind === 'gift' ? 'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8H8.5A2.5 2.5 0 1 1 11 5.5L12 8Zm0 0h3.5A2.5 2.5 0 1 0 13 5.5L12 8Z' : kind === 'home' ? 'M3 10.5 12 3l9 7.5M5.5 9v11h13V9M9 20v-6h6v6' : 'M19 12H5m6 6-6-6 6-6');
  icon.append(path);if(kind==='gift'){icon.style.marginRight='8px';icon.style.verticalAlign='middle';} return icon;
};
const pickupArrangement = o => o.pickupGroups?.length>1?o.pickupGroups.map(g=>pickupLabel(g.pickup)+' ('+(g.resolution?.kind||fulfillmentLabels[g.status]||g.status)+')').join(' · '): o.pickupChange && !o.pickupChange.replacement ? 'Awaiting makeup date · original ' + o.pickupChange.originalDate : pickupLabel(o.pickup);
const price = value => Math.round(Number(value) * 100);
const download = (name, data, type = 'application/json') => {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = h('a', { href: url, download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const csv = rows => rows.map(row => row.map(v => {
  let s = String(v ?? ''); if (/^\s*[=+@\-]|^[\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}).join(',')).join('\r\n');

export async function start(root, initial, newAccessKey) {
  if (!document.querySelector('link[data-management]')) document.head.append(h('link', { rel: 'stylesheet', href: '/management.css', 'data-management': true }));
  // HTML supplies Studio icons before JavaScript. Repair older cached entry metadata too.
  if (!document.querySelector('link[rel="manifest"][href="/manifests/studio.webmanifest"]')) {
    document.querySelectorAll('link[rel="manifest"],link[rel="icon"],link[rel="shortcut icon"],link[rel="apple-touch-icon"]').forEach(node => node.remove());
    for (const attrs of [{"rel": "icon", "href": "/icons/studio/favicon.ico", "sizes": "any", "data-rr-app": "studio"}, {"rel": "icon", "href": "/icons/studio/favicon-32.png", "sizes": "32x32", "type": "image/png", "data-rr-app": "studio"}, {"rel": "icon", "href": "/icons/studio/favicon-16.png", "sizes": "16x16", "type": "image/png", "data-rr-app": "studio"}, {"rel": "apple-touch-icon", "sizes": "152x152", "href": "/icons/studio/apple-touch-icon-152.png", "data-rr-app": "studio"}, {"rel": "apple-touch-icon", "sizes": "167x167", "href": "/icons/studio/apple-touch-icon-167.png", "data-rr-app": "studio"}, {"rel": "apple-touch-icon", "sizes": "180x180", "href": "/icons/studio/apple-touch-icon.png", "data-rr-app": "studio"}, {"rel": "manifest", "href": "/manifests/studio.webmanifest", "data-rr-app": "studio"}]) document.head.append(h('link', attrs));
  }
  for (const [name, content] of [['apple-mobile-web-app-capable', 'yes'], ['mobile-web-app-capable', 'yes'], ['apple-mobile-web-app-title', 'Website Studio']]) {
    const meta = document.head.querySelector('meta[name="' + name + '"]');
    if (meta) meta.content = content; else document.head.append(h('meta', { name, content }));
  }
  if (!document.querySelector('style[data-product-order]')) document.head.append(h('style', { 'data-product-order': true }, "\n.ms-sidebar nav .ms-subnav{padding-left:32px;font-size:14px}.ms-order-actions{display:flex;gap:12px;flex-wrap:wrap;margin:16px 0}.ms-rearrange .ms-note{max-width:760px}.ms-order-status{min-height:24px;font-size:14px;color:#405c49}.ms-order-section{margin-top:22px}.ms-order-section h2{font-size:21px;margin:0 0 10px}.ms-order-list{list-style:none;padding:0;margin:0;border:1px solid #d5dacd;border-radius:9px;overflow:hidden;background:#fffdf7}.ms-order-item{display:grid;grid-template-columns:36px 36px minmax(0,1fr) 52px 40px 40px;gap:10px;align-items:center;min-height:52px;padding:3px 10px;border-bottom:1px solid #e5e7dd}.ms-order-item:last-child{border-bottom:0}.ms-order-item img{width:36px;height:36px;object-fit:cover;border-radius:5px}.ms-order-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px}.ms-order-hidden{font-size:12px;color:#66705f}.ms-order-handle,.ms-order-arrow{display:flex;align-items:center;justify-content:center;min-height:40px;min-width:36px;padding:0;border:1px solid #d5dacd;border-radius:6px;background:#f7f7ef;color:#3e5948;font-size:22px}.ms-order-handle{cursor:grab;border-color:transparent;background:transparent;touch-action:pan-y}.ms-order-handle:active{cursor:grabbing}.ms-order-arrow:disabled{opacity:.35}.ms-order-over{box-shadow:inset 0 3px #66806b;background:#eef2e8}.ms-order-handle:focus-visible,.ms-order-arrow:focus-visible{outline:3px solid #789374;outline-offset:1px}@media(max-width:600px){.ms-order-item{grid-template-columns:28px 32px minmax(0,1fr) 44px 44px;gap:6px;padding:3px 6px;min-height:54px}.ms-order-item img{width:32px;height:32px}.ms-order-hidden{display:none}.ms-order-arrow{min-width:44px;min-height:44px}.ms-order-handle{min-width:28px}.ms-order-name{font-size:14px}.ms-order-actions .ms-primary{flex:1}.ms-order-section h2{font-size:20px}}\n"));
  if (!document.querySelector('style[data-custom-categories]')) document.head.append(h('style', { 'data-custom-categories': true }, ".ms-rearrange .ms-order-item{grid-template-columns:36px 36px minmax(0,1fr) minmax(110px,170px) 40px 40px}.ms-order-name small{font-size:12px;color:#66705f}.ms-order-category{min-width:0;width:100%;font-size:13px;min-height:36px;padding:4px 6px;background:#fffdf7;border:1px solid #d5dacd;border-radius:5px}.ms-category-heading{display:flex;align-items:center;gap:8px;margin-bottom:8px;min-width:0}.ms-order-section .ms-category-heading h2{flex:1;min-width:0;margin:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.ms-category-heading .ms-order-arrow{flex:none;width:36px}.ms-category-text{font-size:13px;min-height:40px;padding:4px}.ms-category-empty{margin:0;padding:12px;font-size:14px;color:#66705f;border:1px dashed #c9d2c0;border-radius:6px}.ms-order-section.ms-order-over{box-shadow:inset 0 3px #66806b;border-radius:6px}.ms-category-text:disabled{opacity:.4}.ms-rearrange .ms-order-section{margin-top:20px}@media(max-width:600px){.ms-rearrange .ms-order-item{grid-template-columns:28px 32px minmax(0,1fr) 44px 44px;row-gap:2px;padding-top:4px;padding-bottom:6px}.ms-order-category{grid-row:2;grid-column:3/6;min-height:36px}.ms-product-up{grid-row:1;grid-column:4}.ms-product-down{grid-row:1;grid-column:5}.ms-category-heading{flex-wrap:wrap;gap:5px}.ms-order-section .ms-category-heading h2{flex-basis:calc(100% - 45px)}.ms-category-heading .ms-order-arrow,.ms-category-text{min-width:44px;min-height:44px}.ms-category-text{padding:4px 8px}}\n\n@media(max-width:600px){.ms-category-heading{display:grid;grid-template-columns:36px minmax(0,1fr) 58px 52px;gap:5px}.ms-order-section .ms-category-heading h2{grid-column:2/-1;grid-row:1;flex-basis:auto}.ms-category-heading>.ms-order-handle{grid-column:1;grid-row:1}.ms-category-heading>[data-category-action=up]{grid-column:1;grid-row:2}.ms-category-heading>[data-category-action=down]{grid-column:2;grid-row:2;width:44px}.ms-category-heading>.ms-category-text{grid-row:2}.ms-category-heading h2:only-child{grid-column:1/-1}}\n"));
  if (!document.querySelector('style[data-flight-config]')) document.head.append(h('style', { 'data-flight-config': true }, ".ms-flight-config{border:1px solid #ccd5c5;border-radius:9px;padding:16px;margin:12px 0}.ms-flight-config legend{font-weight:600;color:#3e5946}.ms-flight-option{display:grid;grid-template-columns:minmax(150px,1fr) 100px 44px 44px 70px;gap:8px;align-items:end;margin:8px 0}.ms-flight-option .field{margin:0}.ms-flight-option button{min-height:44px;padding:4px}.ms-flight-option label{min-width:0}@media(max-width:600px){.ms-flight-option{grid-template-columns:1fr 44px 44px 70px}.ms-flight-option>.field:first-child{grid-column:1/-1}.ms-flight-option input{min-width:0}}"));
  document.head.append(h('style', { 'data-flight-photos': true }, ".ms-flight-config{min-inline-size:0;min-width:0;max-width:100%;box-sizing:border-box}.ms-flight-name-photo{display:flex;gap:8px;align-items:end;min-width:0}.ms-flight-name-photo>.field{flex:1;min-width:0}.ms-flight-name-photo input{min-width:0}.ms-flight-photo-preview{width:52px;height:52px;object-fit:cover;border-radius:6px;flex:none}.ms-flight-photo-actions{grid-column:1/-1;display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.ms-flight-photo-actions label{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:0;max-width:100%;box-sizing:border-box;font-size:13px}.ms-flight-photo-actions input{width:100%;min-width:0;max-width:100%}.ms-flight-photo-actions button{min-height:44px}@media(max-width:600px){.ms-flight-config .ms-two{grid-template-columns:minmax(0,1fr)}.ms-flight-config .field,.ms-flight-config input{min-width:0}.ms-flight-option{grid-template-columns:minmax(0,1fr) 44px 44px 70px}.ms-flight-name-photo{grid-column:1/-1}}"));
  document.head.append(h('style', {}, ".ms-content-editor details{margin:16px 0;border-top:1px solid #d6ddcf;padding-top:14px}.ms-content-editor summary{font-size:18px;cursor:pointer;color:#3e5946}.ms-content-editor [data-content-field]{margin:16px 0}.ms-content-editor [hidden]{display:none!important}.ms-content-editor .ms-content-photo{display:block;max-width:240px;max-height:180px;object-fit:contain;margin:12px 0}.ms-content-editor input[type=file]{max-width:100%;display:block;margin:8px 0}.ms-content-preview{width:min(1100px,95vw);max-width:95vw;border:1px solid #becab5;border-radius:12px;background:#faf7f0}.ms-content-preview::backdrop{background:#152a1ab3}"));
  document.head.append(h('style',{},".rr-visual-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:end;padding:12px;background:#f8f6ee;position:sticky;top:0;z-index:4;border:1px solid #d2dacb;border-radius:8px}.rr-visual-toolbar [hidden]{display:none!important}.rr-visual-toolbar .field{margin:0;max-width:260px;flex:1 1 210px}.rr-visual-toolbar button{min-height:44px;font-size:13px;padding:8px 12px;border:1px solid #a8b59d;border-radius:6px;color:#314d3a;background:#fbf9f2}.rr-visual-toolbar button[aria-pressed=true]{background:#dfe8d9}.rr-visual-toolbar .ms-primary{background:#3e5946;color:white}.rr-context-panel{position:fixed;bottom:16px;right:16px;width:min(460px,calc(100vw - 32px));max-height:45vh;overflow:auto;box-sizing:border-box;z-index:1000;background:#faf8ef;border:2px solid #8b9c7c;border-radius:10px;padding:16px;box-shadow:0 -6px 20px #263f2d22}.rr-context-panel[hidden]{display:none}.rr-context-panel h3{margin:0 0 12px}.rr-context-panel textarea{width:100%;min-height:100px}.rr-context-panel button{min-height:44px;margin:6px}.rr-context-panel input[type=file]{display:block;max-width:100%;margin:10px 0}.rr-visual-viewport{background:#edece5;padding:8px;max-width:100%;overflow:auto}.rr-visual-editor{min-width:0}.rr-visual-editor iframe{display:block;flex:none;min-width:0}@media(max-width:600px){.rr-visual-toolbar{position:static}.rr-visual-toolbar button{flex:1 1 110px}.rr-visual-viewport{padding:0}.rr-context-panel{max-height:45dvh}}"));
  if(!document.querySelector('link[data-studio-design]'))document.head.append(h('link',{rel:'stylesheet',href:'/management-theme.css', 'data-studio-design':true}));
  document.title = 'Rise & Roost Website Studio';
  const stability=studioStability(root);
  let backgroundPaint=false,queuedPaint=false,lastProbe=0,changeKey='',pollTimer;
  const snapshotKey=value=>[value.revision,value.publishedRevision,value.ledgerVersion,Math.floor(Date.parse(value.now)/60000)].join(':');
  let data = initial, view = 'Home', selection = '', filter = 'all', search = '', period = 'today', from = '', through = '';
  let settingsDraft={};
  const settingsDirty=()=>settingsDraft.facebook!==undefined&&settingsDraft.facebook!==(data.published.business.facebookUrl||'https://www.facebook.com/share/19KVTp3sPG/?mibextid=wwXIfr')||settingsDraft.preferences&&JSON.stringify(settingsDraft.preferences)!==JSON.stringify(data.management.notifications.preferences)||!!settingsDraft.code||settingsDraft.commentModeration&&["enabled","requireApproval","spamProtection","flagLinksPhones","membersOnly"].some(k=>settingsDraft.commentModeration[k]!==data.management.settings.commentModeration?.[k]);
  const rrReadyClient=()=>rrReadyEntries(data.orders);
  const pickupSelection=new Set();let pickupNotice=null;
  async function completePickups(rows){pickupNotice={kind:'saving'};const result=await send('pickup-complete',{items:rows.map(r=>({id:r.id,orderVersion:r.orderVersion,...r.pickupGroupId?{pickupGroupId:r.pickupGroupId,pickupGroupVersion:r.pickupGroupVersion}:{}}))},{successMessage:'Pickup results saved.'});if(result){pickupNotice=result.result.pickupCompletion;for(const key of [...(pickupNotice.succeeded||[]),...(pickupNotice.already||[])])pickupSelection.delete(key);render()}else{pickupNotice={kind:pending?'unconfirmed':'failed'};render()}}
  async function undoPickups(undoToken){pickupNotice={kind:'saving'};const result=await send('pickup-complete-undo',{undoToken},{successMessage:'Pickup correction saved.'});if(result){pickupNotice=result.result.pickupCompletion;render()}else{pickupNotice={kind:pending?'unconfirmed':'failed'};render()}}
  const readyList=()=>readyPickups({data,selected:pickupSelection,busy:busy||!!pending,notice:pickupNotice,toggle:(key,value)=>{if(value)pickupSelection.add(key);else pickupSelection.delete(key);render()},selectAll:value=>{pickupSelection.clear();if(value)for(const r of rrReadyClient())if(r.canCollect)pickupSelection.add(r.key);render()},complete:completePickups,undo:undoPickups,history:()=>go('Orders','','history'),openOrder:id=>go('Orders',id)});
  let weeklyContentPath='';
  let kitchenDate='',kitchenUnverified=false;
  const kitchen=()=>kitchenChecklist({data,date:kitchenDate,setDate:date=>{kitchenDate=date;render()},unverified:kitchenUnverified,setUnverified:value=>{kitchenUnverified=value;render()},busy:busy||!!pending,onCheck:(item,complete)=>send('kitchen-check',{key:item.key,signature:item.signature,version:item.version,complete},{successMessage:'Checklist saved.'}),openOrder:id=>go('Orders',id)});
  let emailDraft = null, marketingDraft = null, marketingProcessing = false;
  let editing = null, busy = false, pending = null, error = '', connected = navigator.onLine, checking = false, disposed = false, reauth = false;
  let connectionEpoch = 0, connectionError = '';
  const bindings = new WeakMap();
  const workspace = initial.id, storageKey = 'rr-studio-draft:' + workspace;
  const pendingKey = 'rr-studio-pending:' + workspace;
  const testChecks = new Map();
  const paymentsVersion = () => data.management.settings?.paymentsVersion || 0;
  const paymentFields = provider => { const p = data.management.settings?.payments?.[provider] || {}; return { provider, url: p.url || '', enabled: p.enabled === true, businessConfirmed: p.businessConfirmed === true }; };
  const formChanged = () => editing && (editing.type === 'payment-settings' ? editing.paymentsVersion !== paymentsVersion() : editing.revision !== data.revision || editing.ledgerVersion !== data.ledgerVersion);
  const request = (path, body) => apiRequest((initial.productionOwnerAccess ? '/studio' : '') + path, body, { workspaceId: workspace });
  const pushSlot=h('div',{'data-studio-key':'push-enable'});let pushControl=null;
  if(initial.productionOwnerAccess)import('./studio/push-client.mjs').then(({studioPush})=>{pushControl=studioPush({request,workspace,onOrder:id=>go('Orders',id)});pushSlot.replaceChildren(pushControl.root)}).catch(()=>{});
  const stamp = at => at ? customerTimestamp(at) : 'Not recorded';
  const marked = () => { if (editing && ['product', 'calendar', 'content', 'payment-settings', 'fresh-announcement'].includes(editing.type)) try { sessionStorage.setItem(storageKey, JSON.stringify(editing)); } catch {} };
  const f = (label, object, key, options = {}) => {
    const set = v => { object[key] = options.type === 'number' ? Number(v) : v; marked(); };
    const node = field(label, object[key] ?? '', set, options), input = node.querySelector('input,textarea,select');
    bindings.set(input, () => set(options.type === 'checkbox' ? input.checked : input.value)); return node;
  };
  const check = (label, object, key) => f(label, object, key, { type: 'checkbox' });
  const helpGuide = createHelpGuide();
  let navigation;
  const route = () => ({ view, selection, filter, search, editing });
  const homeRoute = () => ({ view: 'Home', selection: '', filter: 'all', search: '', editing: null });
  function canLeave() {
    if(!editing&&view!=='Website Analytics'&&view!=='Gift Cards'&&(stability.dirty()||view==='Settings'&&settingsDirty())){if(!confirm('Leave this section and discard its unsaved fields?'))return false;if(view==='Settings')settingsDraft={};}
    if(view==='Gift Cards'&&giftNode&&!giftNode.canLeave())return false;
    if(view==='Sales Reports'&&financialNode&&!financialNode.canLeave())return false;
    if(view==='My Library'&&libraryNode&&!libraryNode.canLeave())return false;
    if (busy || pending) return false;
    if(deadlineDirty()&&!confirm('Leave Calendar? Unsaved ordering deadlines are kept in this tab.'))return false;
    if(editing?.type==='content'&&editing.visualBusy){error='Please wait for the current photo or save to finish.';chrome();return false;}
    if(editing?.type==='content'&&JSON.stringify(editing.values)===JSON.stringify(editing.original)){sessionStorage.removeItem(storageKey);navigation.forgetForm(editing);editing=null;return true;}
    if (editing?.type === 'product-order') {
      if (!confirm('Leave Rearrange Products? Your unsaved arrangement will be discarded.')) return false;
      navigation.forgetForm(editing); editing = null; orderNotice = ''; return true;
    }
    return !editing || confirm('Leave this form? The latest unfinished product, calendar, content, announcement or payment link form is kept in this tab until you save, cancel, or replace it with another form.');
  }
  function applyRoute(next) {
    const focusHelpHeading = next.view === 'Settings/Help' || view === 'Settings/Help';
    const leavingReport=view==='Sales Reports'&&next.view!=='Sales Reports';
    ({ view, selection, filter, search, editing } = next); error = '';
    if(leavingReport){changeKey=null;void refresh(false);}
    render(); window.scrollTo(0, 0);
    if (focusHelpHeading) { const heading = root.querySelector('.ms-main h1'); heading?.setAttribute('tabindex', '-1'); heading?.focus(); }
  }
  function go(next, selected = '', nextFilter = 'all') {
    navigation.navigate({ view: next, selection: selected, filter: nextFilter, search: '', editing: null });
  }
  function edit(type, values, inPlace = false) {
    const form = { type, values: clone(values), original: clone(values), revision: data.revision, ledgerVersion: data.ledgerVersion, paymentsVersion: paymentsVersion() };
    if(inPlace){editing=form;marked();render();}else{navigation.push({ ...route(), editing: form }); marked();}
  }
  const merge = (base, local, remote) => {
    if (JSON.stringify(base) === JSON.stringify(local)) return remote === undefined ? undefined : clone(remote);
    if (local && base && remote && !Array.isArray(local) && typeof local === 'object' && typeof base === 'object' && typeof remote === 'object') {
      const result = clone(remote); for (const key of Object.keys(local)) result[key] = merge(base[key], local[key], remote[key]); return result;
    }
    return local === undefined ? undefined : clone(local);
  };
  function rebase() {
    if (!editing || pending) return;
    if (!confirm('Review and keep your edited fields on the latest saved version? Fields you did not edit will use the other device’s saved values.')) return;
    const e = editing, v = e.values;
    if (e.type === 'product') {
      const current = data.management.products.find(p => p.id === v.product.id);
      if (!current) { error = 'This product no longer exists. Save it as a new product instead.'; chrome(); return; }
      const remote = { ...v, product: { ...current, inventoryMode: current.inventoryMode || 'legacy', archived: !!current.archived, soldOut: !!current.soldOut, lowStockThreshold: current.lowStockThreshold ?? 3 }, dollars: (current.price / 100).toFixed(2), available: current.available };
      const originalIds = new Set((e.original?.categories || []).map(c => c.id));
      const categories = clone(data.published.productCategories || []);
      for (const c of v.categories || []) if (!originalIds.has(c.id) && !categories.some(remote => remote.id === c.id)) categories.push(clone(c));
      remote.categories = clone(data.published.productCategories || []);
      e.values = merge(e.original || v, v, remote); e.values.categories = categories; e.original = clone(remote);
    } else if (e.type === 'fresh-announcement') { const remote = { announcement: data.published.freshAnnouncement || '' }; e.values = merge(e.original || v, v, remote); e.original = clone(remote); } else if (e.type === 'content') { e.values = merge(e.original || v, v, data.draft); e.original = clone(data.draft); }
    else if (e.type === 'calendar') {
      const current = data.published.pickups.find(p => p.id === v.pickup.id);
      if (current) { const remote = { ...v, pickup: current }; e.values = merge(e.original || v, v, remote); e.original = clone(remote); }
    } else if (e.type === 'payment-settings') { const remote = paymentFields(v.provider); e.values = merge(e.original || v, v, remote); e.original = clone(remote); e.paymentsVersion = paymentsVersion(); } else if (v.orderId) { const current = data.orders.find(o => o.id === v.orderId); if (current) v.orderVersion = current.version; }
    e.revision = data.revision; e.ledgerVersion = data.ledgerVersion; error = ''; marked(); render();
  }
  async function cancel() {
    if (busy) return;
    const discardDraft = ['product', 'calendar', 'content', 'payment-settings', 'fresh-announcement'].includes(editing?.type) || ['product', 'calendar', 'content', 'payment-settings', 'fresh-announcement'].includes(pending?.form?.type);
    if (pending) {
      busy = true; error = ''; render();
      try {
        const resolved = await request('/api/manage/abandon-operation', { operationId: pending.id });
        data = resolved; notify(resolved.result?.abandoned ? 'The unconfirmed request is canceled.' : 'The server confirms the previous save.');
      } catch (e) { error = 'The previous result is still unconfirmed. Reconnect before starting another action. ' + e.message; busy = false; render(); return; }
      busy = false;
    }
    navigation.forgetForm(editing); editing = null; pending = null; error = ''; if (discardDraft) sessionStorage.removeItem(storageKey); sessionStorage.removeItem(pendingKey); render();
  }
  async function refresh(rerender = true, background = false) {
    if (checking || disposed || busy) return;
    if(background&&Date.now()-lastProbe<3000)return;
    lastProbe=Date.now();checking = true;
    const refreshEpoch = connectionEpoch;
    try {
      const q = new URLSearchParams({ period }); if (period === 'custom') { q.set('start', from); q.set('end', through); }
      if(view==='Sales Reports'&&data.management&&!pending)q.set('financialOnly','1');
      if(background&&!pending){
        const pushQuery=pushControl?.probeSuffix()||'';const changeQuery=[view==='My Library'?'library=1':'',pushQuery].filter(Boolean).join('&');
        const changes=await request('/api/manage/changes'+(changeQuery?'?'+changeQuery:''));
        if(refreshEpoch!==connectionEpoch||busy)return;
        if(changes.id!==workspace||typeof changes.key!=='string')throw new Error('Studio could not confirm saved updates. Your work is kept.');
        connected=true;reauth=false;if(error===connectionError)error='';connectionError='';
        if(view==='My Library')await libraryNode?.refreshBackground(changes.libraryVersion);
        if(changes.key===(changeKey||snapshotKey(data))){
          if(queuedPaint)paintUpdates();else chrome();return;
        }
      }
      const next = await request('/api/manage/snapshot?' + q);
      if (refreshEpoch !== connectionEpoch || busy) return;
      if(next.financialOnly&&view==='Sales Reports'&&next.id===workspace){financialNode?.refresh(next.ledgerVersion);changeKey=next.key;connected=true;reauth=false;chrome();return;}
      if (next.id !== workspace || !next.management) throw new Error('Studio did not confirm this workspace. Your unsaved changes are kept.');
      if (next.revision < data.revision || next.ledgerVersion < data.ledgerVersion) return;
      const changed=JSON.stringify({...data,now:undefined,result:undefined,duplicate:undefined})!==JSON.stringify({...next,now:undefined,result:undefined,duplicate:undefined});
      data = next;changeKey=snapshotKey(next); connected = true; reauth = false;
      if (error === connectionError) error = '';
      connectionError = '';
      if (pending && !busy) {
        const resolving = pending;
        const status = await request('/api/manage/operation?operationId=' + resolving.id);
        if (status.found && pending === resolving && !busy) {
          const confirmed = await request('/api/manage/snapshot?' + q);
          if (refreshEpoch !== connectionEpoch || busy) return;
          if (confirmed.id !== workspace || !confirmed.management) throw new Error('Studio did not confirm the saved workspace. Your unsaved changes are kept.');
          data = confirmed;if(status.result?.pickupCompletion)pickupNotice=status.result.pickupCompletion;
          if (pending === resolving && !busy) {
            pending = null; if (!resolving.keepForm && !status.result?.abandoned && editing === resolving.form && resolving.formFingerprint === JSON.stringify(editing?.values ?? null)) { if (['product', 'calendar', 'content', 'payment-settings', 'fresh-announcement'].includes(editing?.type)) sessionStorage.removeItem(storageKey); navigation.forgetForm(editing); editing = null; }
            error = ''; sessionStorage.removeItem(pendingKey); notify(status.result?.abandoned ? 'The previous request was canceled.' : 'The server confirms your previous save.');
          }
        }
      }
      if(view==='Gift Cards'&&giftNode&&!editing&&!pending){giftNode.refresh();chrome();return;}
      if(!root.querySelector('.management'))render();else if(rerender&&(changed||queuedPaint))paintUpdates();else chrome();
    } catch (e) { if (refreshEpoch === connectionEpoch && !busy) { connectionFailure(e); chrome(); } }
    finally { checking = false; }
  }
  function paintUpdates(){
    if(editing||view==='Website Analytics'||view==='My Library'||view==='Settings/Help'||orderDrag||view==='Calendar'&&deadlineDirty()||view==='Marketing'&&marketingDraft||view==='Settings/Email'&&emailDraft||view==='Settings'&&settingsDirty()||stability.protected()){
      queuedPaint=true;chrome();return;
    }
    queuedPaint=false;backgroundPaint=true;try{render()}finally{backgroundPaint=false}chrome();
  }
  root.addEventListener('focusout',()=>{if(queuedPaint)setTimeout(()=>{if(!busy&&!checking)paintUpdates()},0)});
  function connectionFailure(problem) {
    connected = false; reauth = authenticationRequired(problem);
    error = problem.message; connectionError = error; marked();
  }
  const connectionLabel = () => reauth ? 'Sign-in required' : connected ? 'Connected' : 'Offline / reconnecting';
  function chrome() {
    const status = root.querySelector('#management-connection');
    if (status) { status.textContent = connectionLabel(); status.classList.toggle('offline', !connected); }
    const notice = root.querySelector('#management-error'); if (notice) { notice.textContent = error; notice.hidden = !error; }
    const reopen = root.querySelector('#management-reopen'); if (reopen) { reopen.hidden = connected; reopen.textContent = reauth ? 'Sign in to Studio' : 'Reopen Studio'; }
    const updates=root.querySelector('#management-updates');if(updates)updates.hidden=!queuedPaint;
    const orderSave = root.querySelector('#save-product-order'); if (orderSave) orderSave.disabled = busy || !!pending || editing?.type !== 'product-order' || !!formChanged();
    const conflict = root.querySelector('#management-conflict'); if (conflict) conflict.hidden = !formChanged();
  }
  async function send(path, payload, { keepForm = false, successMessage = 'Saved.' } = {}) {
    if (busy) return;
    if (reauth) { error = 'Sign in to Studio in another tab, then check connection. Your unsaved fields are kept.'; chrome(); return; }
    if (!navigator.onLine) { connected = false; error = 'You’re offline. Your fields are unsaved. Reconnect, then retry.'; chrome(); return; }
    const logical = JSON.stringify({ path, payload });
    if (pending && pending.logical !== logical) { error = 'Confirm the previous save before starting a different change. Use Check connection, then retry the same action.'; chrome(); return; }
    pending ||= { id: id(), logical, form: editing, formFingerprint: JSON.stringify(editing?.values ?? null), keepForm }; marked(); try { sessionStorage.setItem(pendingKey, JSON.stringify({ id: pending.id, formFingerprint: pending.formFingerprint, keepForm: pending.keepForm })); } catch {} connectionEpoch++; busy = true; error = ''; render();
    try {
      const result = await request('/api/manage/' + path, { ...payload, operationId: pending.id });
      if (!result.management || result.id !== workspace || result.result === undefined && result.duplicate !== true) throw new Error('The server did not confirm this save. Your fields are kept; check the connection before retrying.');
      data = result;changeKey=snapshotKey(result);
      pending = null; sessionStorage.removeItem(pendingKey); if (!keepForm) { if (['product', 'calendar', 'content', 'payment-settings', 'fresh-announcement'].includes(editing?.type)) sessionStorage.removeItem(storageKey); navigation.forgetForm(editing); editing = null; }
      connected = true; reauth = false; connectionError = ''; notify(successMessage); return result;
    } catch (e) {
      error = e.message; if (authenticationRequired(e) || e.status >= 400 && e.status < 500 && ![408, 429].includes(e.status)) { pending = null; sessionStorage.removeItem(pendingKey); }
      reauth = authenticationRequired(e); if (reauth) marked();
      if (!e.status || e.status >= 500) error += ' The result is unconfirmed. Check connection or retry this same action; it will not be applied twice.';
      connected = !reauth && !e.invalidResponse && !!e.status && e.status < 500;
      if (!connected) connectionError = error;
    } finally { busy = false; render(); }
  }
  async function upload(file, onDone, successMessage) {
    if (!file || busy) return;
    busy = true; error = ''; contentUploadStatus = 'Preparing your photo… Your original file is unchanged.'; render();
    try {
      const optimized = await optimizeStudioPhoto(file);
      contentUploadStatus = 'Uploading optimized photo…'; render();
      const photo = await request('/api/upload', { mime: optimized.mime, data: optimized.data });
      if (typeof photo?.src !== 'string' || !/^\/api\/assets\/[a-f0-9]{48}$/.test(photo.src)) throw new Error('The server did not confirm the new photo. Your existing photo is unchanged.');
      onDone(photo.src); marked(); contentUploadStatus = successMessage || 'Photo uploaded. Save draft to keep it, then Preview or Publish changes to update the website.'; notify(contentUploadStatus);
    } catch (e) { if (authenticationRequired(e)) connectionFailure(e); error = e.message + ' Your existing photo is unchanged.'; contentUploadStatus = ''; } finally { busy = false; render(); }
  }
  function actions(save, label = 'Save') {
    return h('div', { class: 'ms-form-actions' }, h('button', { type: 'submit', class: 'ms-primary', disabled: busy }, busy ? 'Saving…' : label), button('Cancel', cancel, { class: 'ms-secondary', disabled: busy }));
  }
  function form(title, children, save, label) {
    const changedElsewhere = formChanged();
    return h('form', { class: 'ms-panel ms-edit', onsubmit: async e => { e.preventDefault(); for (const input of e.currentTarget.elements) bindings.get(input)?.(); try { await save(); } catch (problem) { error = problem.message; render(); } } }, h('h2', {}, title), h('div', { id: 'management-conflict', class: 'ms-warning', hidden: !changedElsewhere }, h('p', {}, 'New changes were saved while this form was open. Your unsaved fields are still here.'), button('Review latest and keep my edits', rebase, { class: 'ms-secondary', disabled: !!pending })), children, actions(save, label));
  }
  const panel = (title, ...children) => h('section', { class: 'ms-panel' }, h('h2', {}, title), children);
  const empty = message => h('p', { class: 'ms-empty' }, message);
  const pill = text => h('span', { class: 'ms-pill' }, text);
  const menu = (label, target, count, targetFilter = 'all') => button([h('span', {}, label), count !== undefined ? h('strong', {}, count) : null, h('span', { 'aria-hidden': true }, '›')], () => go(target, '', targetFilter), { class: 'ms-menu' });
  function rangeControls() {
    return h('div', { class: 'ms-ranges', 'aria-label': 'Report period' },
      [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This Week'], ['month', 'This Month'], ['year', 'This Year'], ['custom', 'Custom Date Range']].map(([value, label]) => button(label, async () => {
        period = value; if (value === 'custom') { from ||= data.management.today.range.start; through ||= from; } await refresh(false);render();
      }, { 'aria-pressed': period === value })),
      period === 'custom' ? h('div', { class: 'ms-two' }, field('From', from, v => from = v, { type: 'date' }), field('Through', through, v => through = v, { type: 'date' }), button('Apply dates', async () => {await refresh(false);render()}, { class: 'ms-secondary' })) : null);
  }
  function home() {
    const m = data.management, a = m.attention, t = m.today;
    const pref = m.notifications.preferences, gift=m.giftCards, giftAttention=gift?.attention||[];
    const metric = (label, value, dest, filter) => button([h('span', {}, label), h('strong', {}, value)], () => go(dest, '', filter), { class: 'ms-metric' });
    return h('div', {}, h('div', { class: 'ms-welcome' }, h('h1', {}, 'Hi, Danielle!'), h('p', {}, 'Here’s what’s happening at Rise & Roost.')),
      button([h('span', {}, 'Today’s Verified Sales'), h('strong', {}, money(t.verifiedSales)), h('small', {}, 'Payments independently verified today')], () => { period = 'today'; go('Sales Reports'); void refresh(); }, { class: 'ms-sales' }),
      h('div', { class: 'ms-metrics' }, metric('Today’s order value', money(t.orderValue), 'Orders', 'today'), metric('Awaiting verification', a.payments, 'Orders', 'unverified'), metric('New orders', a.newOrders, 'Orders', 'pending'), metric('Preparing', a.preparing, 'Orders', 'preparing'), metric('Ready for Pickup', a.ready, 'Orders/Ready', 'ready'), metric('Customer Contacted', a.contacted, 'Orders', 'contacted'), metric('Pickup Extension Requests', a.extensions, 'Orders', 'extensions'), metric('Pickup Overdue', a.overdue, 'Orders', 'overdue'), metric('Other Attention Items', a.other, 'Orders', 'disputes'), metric('Upcoming pickups', a.upcoming, 'Orders', 'upcoming'), metric('Low-stock products', a.lowStock, 'Products', 'low'), metric('New comments', a.comments, 'Customer Comments', 'pending')),
      gift?panel('Gift Cards',h('div',{class:'ms-metrics'},
        button([h('span',{},'Gift Cards Sold Today'),h('strong',{},money(gift.soldTodayCents))],()=>openGifts('active'),{class:'ms-metric'}),
        button([h('span',{},'Awaiting Payment'),h('strong',{},gift.awaitingPayment)],()=>openGifts('pending'),{class:'ms-metric'}),
        button([h('span',{},'Active Gift Cards'),h('strong',{},gift.activeCards)],()=>openGifts('active'),{class:'ms-metric'})),button('Manage Gift Cards',()=>openGifts('all'),{class:'ms-secondary'})):null,
      panel('Needs Your Attention',
        giftAttention.map(item=>button([h('span',{},(item.kind==='payment'?'Verify gift card payment':item.kind==='delivery'?'Review gift card delivery':item.pickupStatus==='ready'?'Arrange physical gift card pickup':'Prepare physical gift card')+' — '+item.name+(item.orderNumber?' · '+item.orderNumber:'')),item.kind==='payment'?h('strong',{},money(item.amountCents)):null,h('span',{'aria-hidden':true},'›')],()=>item.kind==='payment'&&item.orderId?go('Orders',item.orderId):openGifts(item.kind==='payment'?'pending':'active',item.cardId),{class:'ms-menu'})),
        a.pickupArrangements ? menu('Review pickup arrangement requests', 'Calendar/Changes', a.pickupArrangements) : null,
        a.contacted ? menu('Customer Contacted — review messages', 'Orders', a.contacted, 'contacted') : null,
        a.extensions ? menu('Review pickup extension requests', 'Orders', a.extensions, 'extensions') : null,
        a.overdue ? menu('Review overdue pickups', 'Orders', a.overdue, 'overdue') : null,
        a.other ? menu('Review disputes', 'Orders', a.other, 'disputes') : null,
        pref.payments && a.payments ? menu('Verify payments', 'Orders', a.payments, 'reported') : null,
        pref.orders && a.newOrders ? menu('Review new orders', 'Orders', a.newOrders, 'pending') : null,
        pref.stock && a.lowStock ? menu('Check low inventory', 'Products', a.lowStock, 'low') : null,
        pref.pickups && a.upcoming ? menu('Prepare upcoming pickups', 'Orders', a.upcoming, 'upcoming') : null,
        pref.comments && a.comments ? menu('Review comments', 'Customer Comments', a.comments, 'all') : null,
        !giftAttention.length&&!Object.values(a).some(Boolean) ? empty('You’re all caught up.') : !giftAttention.length&&![['payments', 'payments'], ['orders', 'newOrders'], ['stock', 'lowStock'], ['pickups', 'upcoming'], ['comments', 'comments']].some(([key, count]) => pref[key] && a[count]) ? empty('Your summary cards show current activity. Attention alerts are off in Settings.') : null),
      pickupReminder(), menu('Pickup Schedule Changes', 'Calendar/Changes'), freshAnnouncementPanel(), menu('Open the pickup calendar & production lists', 'Calendar'));
  }
  function deletedOrders() {
    return h('div', {}, h('h1', {}, 'Deleted Orders'), button('Back to active orders', () => go('Orders'), { class: 'ms-secondary' }),
      h('p', {}, 'Payment and audit history are preserved. Restore an order before making changes.'),
      (data.deletedOrders || []).length ? data.deletedOrders.map(o => panel(o.orderNumber,
        h('p', {}, 'Deleted ' + stamp(o.deletedAt)), h('p', {}, o.customer?.name || 'Guest customer'),
        h('p', {}, 'Total: ' + money(o.total) + ' · ' + (paymentLabels[o.paymentStatus] || o.paymentStatus)),
        button('Restore ' + o.orderNumber, () => send('order-restore', { id: o.id, orderVersion: o.version }), { class: 'ms-secondary', disabled: busy }),
        h('details', {}, h('summary', {}, 'Order history'), (o.audit || []).map(e => h('p', {}, e.action + ' · ' + stamp(e.at)))))) : empty('No deleted orders.'));
  }
  function orders() {
    if(!selection&&filter==='ready')return readyList();
    if (selection && !/^\d{4}-\d{2}-\d{2}$/.test(selection)) return orderDetail(data.orders.find(o => o.id === selection));
    const day = data.management.today.range.start;
    const matches = o => {
      if (filter === 'all' && o.attention?.history) return false;
      if (filter === 'history' && !o.attention?.history) return false;
      if (['pending','preparing','ready'].includes(filter) && (o.attention?.history || o.resolution)) return false;
      if (filter === 'unverified' && (o.paymentVerifiedAt || o.status === 'canceled' || o.resolution)) return false;
      if (filter === 'disputes' && !o.dispute?.open) return false;
      if (filter === 'attention' && !o.attention?.needsAttention) return false;
      if (filter === 'contacted' && !o.attention?.customerContacted) return false;
      if (filter === 'extensions' && !o.attention?.extensionRequested) return false;
      if (filter === 'overdue' && !o.attention?.overdue) return false;
      if (filter === 'today' && o.businessDate !== day) return false;
      if(filter==='upcoming'&&!(o.pickupGroups||[o]).some(g=>!g.resolution&&!['canceled','picked-up'].includes(g.status)&&localInstant(g.pickup.date,g.pickup.end)>Date.parse(data.now)&&localInstant(g.pickup.date,g.pickup.start)<Date.parse(data.now)+2*86400000))return false;
      if (!['all', 'today', 'upcoming', 'history', 'unverified', 'attention', 'contacted', 'extensions', 'overdue', 'disputes'].includes(filter) && o.status !== filter && o.paymentStatus !== filter) return false;
      return !search || [o.orderNumber, o.customer?.name, o.customer?.email, o.customer?.phone, ...o.lines.map(l => l.name)].join(' ').toLowerCase().includes(search.toLowerCase());
    };
    const selected = data.orders.filter(matches);
    return h('div', {}, h('div', { class: 'ms-heading' }, h('h1', {}, 'Orders'),button('Kitchen Checklist',()=>go('Orders/Kitchen'),{class:'ms-secondary'}), button('Export orders', exportOrders, { class: 'ms-secondary' })),
      button('Deleted Orders', () => go('Deleted Orders'), { class: 'ms-text' }),
      data.management.pendingCheckouts?.length?h('details',{class:'ms-panel'},h('summary',{},'Pending checkout reservations ('+data.management.pendingCheckouts.length+')'),h('p',{},'These are not orders and no order confirmation has been sent. Check payment records before releasing capacity.'),data.management.pendingCheckouts.map(c=>h('div',{class:'ms-panel'},h('strong',{},c.reference),h('p',{},c.customer.name+' · '+(c.method==='cash_pickup'?'Cash at Pickup':providers[c.method])+' · '+money(c.amount)),h('p',{},pickupLabel(c.pickup)),h('p',{},c.paymentSubmittedAt?'Customer reports payment sent; not verified.':c.externalStartedAt?'Payment app opened; submission not confirmed.':'Payment not started.'),button('Release unpaid reservation',()=>{if(confirm('Independently check payment records first. Confirm NO payment was received for '+c.reference+'. This releases pickup capacity without creating an order.'))void send('checkout-release',{ledgerVersion:data.ledgerVersion,checkoutId:c.id,checkoutVersion:c.version,confirmedUnpaid:true});},{class:'ms-secondary'})))):null,

      field('Search orders or customers', search, value => { search = value; renderList(); }, { type: 'search' }),
      h('div', { class: 'ms-chips' }, [['all', 'Active'], ['pending', 'New'], ['preparing', 'Preparing'], ['ready', 'Ready for Pickup'], ['attention', 'Needs Attention'], ['unverified', 'Awaiting Verification'], ['history', 'History']].map(([value, label]) => button(label, () => {if(value==='ready'){go('Orders/Ready');return;} filter = value; render(); }, { 'aria-pressed': value === filter }))),
      h('div', { id: 'ms-order-list' }, orderCards(selected)));
    function renderList() {
      const box = root.querySelector('#ms-order-list');
      box?.replaceChildren(...orderCards(data.orders.filter(matches)));
    }
  }
  function orderCards(items) {
    if(!items.length)return [empty('No matching orders.')];
    return [h('div',{class:'ms-order-cards'},items.map(o=>h('article',{class:'ms-order-card rr-studio-card','data-studio-key':'order:'+o.id},
      h('div',{class:'rr-studio-order-heading'},h('h2',{},o.customer?.name||'Guest customer'),pill(fulfillmentLabels[o.status])),
      h('div',{class:'rr-studio-order-meta'},h('a',{class:'rr-studio-order-number',href:'#Orders',onclick:e=>{e.preventDefault();go('Orders',o.id)}},o.orderNumber),h('span',{class:'rr-studio-order-pickup'},pickupArrangement(o))),attentionPills(o),
      h('ul',{class:'rr-studio-order-products'},o.lines.map(l=>h('li',{},l.qty+' × '+l.name+(l.variant&&l.variant!=='Standard'?' · '+l.variant:'')))),
      h('div',{class:'rr-studio-order-footer'},h('span',{class:'ms-note'},(o.selectedPaymentMethod?'Payment: '+orderPaymentLabel(o)+' · '+orderPaymentStatus(o):orderPaymentStatus(o))),h('strong',{class:'rr-studio-total'},'Order total: '+money(o.giftAppliedCents?o.subtotal:o.total)),button('Open order',()=>go('Orders',o.id),{class:'ms-secondary','aria-label':'Open '+(o.customer?.name||'customer')+' order '+o.orderNumber}))
    )))];
  }
  function attentionPills(o) {
    const a = o.attention || {};
    return h('div', { class: 'ms-row' },!o.selectedPaymentMethod&&o.total>0&&!o.paymentVerifiedAt?pill('Awaiting Payment Selection'):null, o.pickupChange ? pill(!o.pickupChange.replacement ? 'Awaiting makeup date' : o.pickupChange.acknowledgement?.response === 'alternate' ? 'Different arrangement requested' : o.pickupChange.acknowledgement ? 'New pickup confirmed' : 'Pickup changed · awaiting response') : null, a.customerContacted ? pill('Customer Contacted') : null, a.extensionRequested ? pill('Pickup Extension Request') : null, a.extensionApproved ? pill('Extension Approved') : null, a.overdue ? pill('Pickup Overdue') : null, a.resolved ? pill('Resolved') : null, o.dispute?.open ? pill('Payment Dispute') : null, o.resolution ? pill('Owner Reviewed') : null);
  }
  function pickupGroupControls(o){return panel('Scheduled pickups',!['canceled','picked-up'].includes(o.status)&&!o.resolution?button('Cancel remaining pickups',()=>edit('status',{orderId:o.id,orderVersion:o.version,status:'canceled',reason:'',confirmCorrection:false,releaseInventory:false}),{disabled:busy,class:'ms-secondary'}):null,o.pickupGroups.map(g=>{const terminal=g.resolution||['picked-up','canceled'].includes(g.status),payload={id:o.id,orderVersion:o.version,ledgerVersion:data.ledgerVersion,pickupGroupId:g.id,pickupGroupVersion:g.version||1,confirmed:true};const run=(action,extra={})=>send('pickup-group',{...payload,action,...extra});return h('section',{class:'ms-panel'},h('h3',{},pickupLabel(g.pickup)),pill(g.resolution?.kind||fulfillmentLabels[g.status]),g.lineIndexes.map(i=>h('p',{},o.lines[i].qty+' × '+o.lines[i].name)),g.pickupDeadline?h('p',{},'Pickup deadline: '+stamp(g.pickupDeadline)):null,
 !terminal?h('div',{class:'ms-actions'},g.status==='pending'?button('Start Preparing',()=>run('stage',{status:'preparing'}),{disabled:busy}):null,['pending','preparing'].includes(g.status)?button('Mark Ready for Pickup',()=>run('stage',{status:'ready'}),{disabled:busy}):null,g.status==='ready'?button('Record collection',()=>{if(confirm('Record only this scheduled pickup as collected?'))run('collect');},{disabled:busy,class:'ms-primary'}):null,button('Change this pickup',()=>edit('pickup-group-change',{...payload,action:'move',pickupId:g.pickupId,reason:'',requestId:'',confirmed:false}),{disabled:busy}),button('Review this pickup',()=>edit('pickup-group-resolution',{...payload,action:'resolve',reason:'',resolution:'reviewed',confirmed:false}),{disabled:busy}),g.contact?.unresolved?button('Resolve this pickup conversation',()=>edit('pickup-group-resolution',{...payload,action:'resolve-contact',reason:'',confirmed:false}),{disabled:busy}):null):null,
 (o.messages||[]).filter(m=>m.pickupGroupId===g.id&&m.pickupRequestStatus==='pending').map(m=>h('div',{},h('p',{},'Requested: '+requestedPickupLabel(m)),button('Approve requested pickup',()=>edit('pickup-group-change',{...payload,action:'move',pickupId:'',reason:'Customer requested pickup change',requestId:m.id,requestedDate:m.requestedDate,requestedTime:m.requestedTime,confirmed:false}),{disabled:busy}),button('Decline request',()=>{if(confirm('Decline only this pickup request?'))run('decline',{requestId:m.id});},{disabled:busy}))));}));}
  function orderDetail(o) {
    if (!o) return empty('This order is not available.');
    return h('div', {},
      button('Delete Order', () => edit('order-delete-first', { orderId: o.id, orderVersion: o.version, orderNumber: o.orderNumber, paid: !!(o.paymentVerifiedAt || o.paidReceipt || o.paymentReportedAt || o.verifications?.some(v => !v.voidedAt)) }), { class: 'ms-secondary', disabled: busy }),
      h('div', { class: 'ms-heading' }, h('h1', {}, o.orderNumber), pill(fulfillmentLabels[o.status])),
      o.pickupChange ? panel('Pickup schedule change',h('p',{},o.pickupChange.message),h('p',{},o.pickupChange.replacement?pickupLabel(o.pickupChange.replacement):'Awaiting makeup date'),h('p',{},o.pickupChange.acknowledgement?.response||'Not responded'),button('Review schedule changes',()=>go('Calendar/Changes'),{class:'ms-secondary'}),h('details',{},h('summary',{},'Earlier pickup notices and responses'),(o.pickupChangeHistory||[]).map(c=>h('p',{},'Notice '+c.version+' · '+(c.replacement?pickupLabel(c.replacement):'Date To Be Announced')+' · '+c.message+' · '+(c.acknowledgement?.response||'No response'))))) : null,
      attentionPills(o),
      h('p',{class:'ms-note'},'Payment method: '+orderPaymentLabel(o)),!o.paymentVerifiedAt&&!o.paidReceipt&&o.total>0&&!o.resolution&&o.status!=='canceled'?button('Correct payment method',()=>edit('order-payment-method',{orderId:o.id,orderVersion:o.version,method:o.selectedPaymentMethod||''}),{class:'ms-secondary'}):null,
      panel('Payment', h('h3', {}, o.customer?.name || 'Guest customer'), o.checkoutReference?h('p',{},'Payment reference: '+o.checkoutReference):null, o.selectedPaymentMethod === 'cash_pickup' ? h('p', {}, 'Cash Due: ' + money(o.paymentVerifiedAt || o.status === 'canceled' || o.resolution ? 0 : o.total)) : null, h('strong', {}, (o.selectedPaymentMethod === 'cash_pickup' ? 'Cash amount: ' : 'Remaining payment: ') + money(o.total)), o.giftAppliedCents?h('p',{},'Order total: '+money(o.subtotal)+' · Gift card: '+money(o.giftAppliedCents)+' from '+o.giftCardNumber+(o.giftRestoredCents?' · Restored: '+money(o.giftRestoredCents):'')):null, o.creditApplied ? h('p', {}, 'Order subtotal: ' + money(o.subtotal) + ' · Return credit: ' + money(o.creditApplied) + ' (' + o.returnCredit.status + ')') : null, pill(orderPaymentStatus(o)), h('p', {}, 'Selected method: ' + (o.selectedPaymentMethod === 'cash_pickup' ? 'Cash at Pickup' : providers[o.selectedPaymentMethod] || providers[o.verification?.method] || o.verification?.method || 'Not chosen yet')),
        o.total > 0 && !o.paymentVerifiedAt && o.status !== 'canceled' && !o.resolution ? button('Verify payment', () => edit('payment', { orderId: o.id, orderVersion: o.version, amount: o.total, method: o.selectedPaymentMethod === 'cash_pickup' ? 'cash_record' : o.selectedPaymentMethod || 'paypal', evidence: '', independentlyVerified: false }), { class: 'ms-primary' }) : null,
        o.paymentVerifiedAt ? h('p', {}, 'Verified ' + stamp(o.paymentVerifiedAt)) : null,
        o.paymentVerifiedAt ? button('Correct a mistaken verification', () => edit('payment-correction', { orderId: o.id, orderVersion: o.version, reason: '', independentlyChecked: false }), { class: 'ms-text' }) : null,
        (o.refunds || []).map(r => h('p', {}, 'Recorded refund: ' + money(r.amount) + ' · ' + stamp(r.at))),
        o.paymentVerifiedAt ? button('Record an external refund', () => edit('refund', { orderId: o.id, orderVersion: o.version, amount: '', evidence: '', reason: '', independentlyVerified: false }), { class: 'ms-secondary' }) : null),
      o.pickupGroups?.length>1?pickupGroupControls(o):panel('Preparation & pickup',
        !o.resolution && ['pending','preparing'].includes(o.status) ? button(o.status === 'pending' ? 'Start Preparing' : 'Mark Ready for Pickup', () => send('fulfillment', { id: o.id, orderVersion: o.version, status: o.status === 'pending' ? 'preparing' : 'ready' }), { class: 'ms-primary', disabled: busy }) : null,
        o.status === 'ready' ? h('p', {}, 'Ready for Pickup. No further normal action is required.') : null,
        !o.resolution && o.status !== 'picked-up' ? h('details', {}, h('summary', {}, 'Corrections & cancellation'),
          button('Cancel order', () => edit('status', { orderId: o.id, orderVersion: o.version, status: 'canceled', reason: '', confirmCorrection: false, releaseInventory: false }), { class: 'ms-secondary' }),
          button('Correct a status mistake', () => edit('status', { orderId: o.id, orderVersion: o.version, status: 'pending', reason: '', confirmCorrection: true, releaseInventory: false }), { class: 'ms-text' })) : null,
        o.status === 'canceled' && o.keepInventory ? button('Release canceled reservation', () => edit('status', { orderId: o.id, orderVersion: o.version, status: 'canceled', reason: '', confirmCorrection: false, releaseInventory: true }), { class: 'ms-secondary' }) : null),
      panel('Customer & pickup', h('h3', {}, o.customer?.name || 'Guest customer'), h('p', {}, o.customer?.memberId ? 'The Roost member: ' + (data.management.members.find(m => m.id === o.customer.memberId)?.profile.name || o.customer.memberId) : 'Guest checkout'),
        o.customer?.email ? h('p', {}, h('a', { href: 'mailto:' + o.customer.email }, o.customer.email)) : null,
        o.customer?.phone ? h('p', {}, h('a', { href: 'tel:' + o.customer.phone }, o.customer.phone)) : null,
        h('p', {}, pickupArrangement(o)), o.pickupDeadline ? h('p', {}, 'Pickup deadline: ' + stamp(o.pickupDeadline)) : h('p', {}, 'Historical order: no new policy deadline applied'), o.originalPickup && o.extension ? h('p', {}, 'Original pickup: ' + pickupLabel(o.originalPickup)) : null),
      h('section',{class:'ms-panel','aria-label':'Order details'},h('h2',{},'Order details'),o.lines.map(l=>h('div',{class:'ms-row ms-line',style:{gap:'14px',alignItems:'start',padding:'12px 0'}},h('div',{},h('strong',{},l.qty+' × '+l.name),l.variant&&l.variant!=='Standard'?h('p',{style:{margin:'5px 0'}},l.variant):null,h('p',{style:{margin:'5px 0',fontSize:'14px'}},money(l.unitPrice)+' each')),h('strong',{},money(l.qty*l.unitPrice)))),h('div',{class:'ms-row',style:{paddingTop:'14px',borderTop:'1px solid #d6ddcf'}},h('strong',{},'Total'),h('strong',{},money(o.total)))),
      panel('Customer messages & pickup arrangements',
        o.contact?.unresolved ? h('p', {}, 'Customer Contacted — awaiting owner review. A request does not approve an extension.') : null,
        (o.messages || []).map(m => h('article', { class: 'ms-audit' }, h('strong', {}, m.sender === 'owner' ? 'Danielle' : o.customer?.name || 'Customer'), h('p', {}, m.body), h('small', {}, stamp(m.at)), (m.requestedDate || m.requestedTime) ? h('p', {}, 'Requested: ' + requestedPickupLabel(m)) : m.topic === 'pickup' ? h('p', {}, 'Pickup delay or more time requested; alternative date/time not specified.') : null)),
        (o.messages || []).filter(m=>m.pickupRequestStatus).map(m=>h('article',{class:'ms-audit'},h('h3',{},'Pickup change request · '+m.pickupRequestStatus), h('p',{},'Original: '+pickupLabel(m.originalPickup)), h('p',{},'Requested: '+requestedPickupLabel(m)), h('p',{},m.body), m.pickupRequestStatus==='pending'&&!m.pickupGroupId ? h('div',{},button('Approve',()=>{if(confirm('Approve this requested pickup schedule?')) send('approve-extension',{id:o.id,orderVersion:o.version,date:m.requestedDate,time:m.requestedTime,requestId:m.id,confirmed:true});},{class:'ms-primary'}),button('Decline',()=>{if(confirm('Decline this request and preserve the original pickup?')) send('decline-pickup-request',{id:o.id,orderVersion:o.version,requestId:m.id,confirmed:true});},{class:'ms-secondary'})) : null)),
        button('Reply to customer', () => edit('reply', { orderId: o.id, orderVersion: o.version, body: '' }), { class: 'ms-secondary' }),
        !(o.pickupGroups?.length>1) && !['canceled','picked-up'].includes(o.status) && !o.resolution ? button('Approve New Pickup Time', () => edit('extension', { orderId: o.id, orderVersion: o.version, date: o.pickup.date, time: o.pickup.start, confirmed: false }), { class: 'ms-primary' }) : null,
        (!(o.pickupGroups?.length>1)||o.contact?.orderWideUnresolved) && o.contact?.unresolved ? button('Resolve conversation', () => edit('contact-resolution', { orderId: o.id, orderVersion: o.version, reason: '', confirmed: false }), { class: 'ms-secondary' }) : null),
      panel('Owner review',
        !(o.pickupGroups?.length>1) && o.selectedPaymentMethod === 'cash_pickup' && !o.paymentVerifiedAt && !o.resolution && o.status !== 'canceled' ? button('Close as Unpaid / Not Picked Up', () => edit('cash-unpaid', { orderId: o.id, orderVersion: o.version, amount: o.total, reason: '', confirmed: false }), { class: 'ms-secondary' }) : null, o.resolution ? h('p', {}, o.resolution.kind + ': ' + o.resolution.reason) : null,
        !(o.pickupGroups?.length>1) && !o.resolution && !['canceled','picked-up'].includes(o.status) ? button('Review pickup resolution', () => edit('pickup-resolution', { orderId: o.id, orderVersion: o.version, reason: '', resolution: 'reviewed', confirmed: false }), { class: 'ms-secondary' }) : null,
        button(o.dispute?.open ? 'Resolve payment dispute' : 'Record payment dispute', () => edit('dispute', { orderId: o.id, orderVersion: o.version, reason: '', open: !o.dispute?.open, confirmed: false }), { class: 'ms-text' })),
      h('details', { class: 'ms-panel' }, h('summary', {}, 'Order history'), (o.audit || []).map(e => h('div', { class: 'ms-audit' }, h('strong', {}, e.action), h('span', {}, stamp(e.at)), h('small', {}, e.author || 'Customer / system')))),
      o.trackingPath ? h('a', { href: o.trackingPath, target: '_blank', rel: 'noopener noreferrer', class: 'ms-secondary private-link' }, 'Open customer tracking') : null);
  }
  function exportOrders() {
    const rows = [['Order', 'Placed', 'Customer', 'Email', 'Phone', 'Pickup', 'Total cents', 'Payment', 'Fulfillment', 'Verified at', 'Refund cents']];
    for (const o of data.orders) rows.push([o.orderNumber, stamp(o.at), o.customer?.name, o.customer?.email, o.customer?.phone, pickupArrangement(o), o.total, o.paymentStatus, o.status, o.paymentVerifiedAt ? stamp(o.paymentVerifiedAt) : '', (o.refunds || []).reduce((n, r) => n + r.amount, 0)]);
    download('rise-roost-orders.csv', csv(rows), 'text/csv');
  }
  const methodLabels = { online: 'Online Ordering', preorder: 'Preorder', 'in-store': 'In-Store Only' };
  const hiddenProduct = p => p.archived || !p.active;
  function freshAnnouncementPanel() {
    return panel('Fresh at The Roost!', h('p', {}, data.published.freshAnnouncement || 'No daily announcement is displayed.'),
      button('Edit daily announcement', () => edit('fresh-announcement', { announcement: data.published.freshAnnouncement || '' }), { class: 'ms-secondary' }));
  }
  async function setProductVisibility(p, hidden) {
    if (!confirm(hidden ? 'Hide ' + p.name + ' from the website? Existing orders, product details and photos will be kept.' : 'Show ' + p.name + ' on the website again? Its selling method and saved quantities will apply.')) return;
    return send('product-visibility', { id: p.id, hidden, confirmed: true, revision: data.revision, ledgerVersion: data.ledgerVersion }, { successMessage: hidden ? 'Product hidden. Existing orders are kept.' : 'Product is visible again.' });
  }
  let orderDrag = null, orderNotice = '';
  const cleanCategoryName = name => name.trim().replace(/\s+/g, ' ');
  const categoryKey = name => cleanCategoryName(name).normalize('NFKC').toLocaleLowerCase('en-US');
  function categoryName(categories, current = null) {
    const answer = prompt(current ? 'Rename category' : 'New category name', current?.name || '');
    if (answer === null) return null;
    const name = cleanCategoryName(answer);
    if (!name || name.length > 100) { notify('Enter a category name of 1 to 100 characters.', true); return null; }
    if (categories.some(c => c.id !== current?.id && categoryKey(c.name) === categoryKey(name))) { notify('That category already exists. Capitalization and extra spaces do not make a new category.', true); return null; }
    return { id: current?.id || 'category-' + id(), name };
  }
  const savedArrangement = () => {
    const categories = clone(data.published.productCategories || []), known = new Set(categories.map(c => c.id));
    return { categories, products: data.management.products.map(p => ({ id: p.id, categoryId: known.has(p.categoryId) ? p.categoryId : '' })) };
  };
  function changeArrangement(change, message, focusSelector) {
    if (busy || pending || formChanged()) return;
    const values = clone(editing?.type === 'product-order' ? editing.values : savedArrangement());
    if (change(values) === false) return;
    orderNotice = message + ' Save Arrangement to publish.';
    if (!editing) {
      navigation.push({ ...route(), editing: { type: 'product-order', values, original: savedArrangement(), revision: data.revision, ledgerVersion: data.ledgerVersion } });
    } else { editing.values = values; render(); }
    if (focusSelector) root.querySelector(focusSelector)?.focus({ preventScroll: true });
  }
  const productFocus = (id, action = 'handle') => '[data-order-id="' + CSS.escape(id) + '"] [data-order-action="' + action + '"]';
  const categoryFocus = (id, action = 'handle') => '[data-category-id="' + CSS.escape(id) + '"] > .ms-category-heading [data-category-action="' + action + '"]';
  function moveProduct(productId, categoryId, targetId = null, after = false, focusAction = 'handle') {
    if (productId === targetId) return;
    changeArrangement(values => {
      const index = values.products.findIndex(p => p.id === productId);
      if (index < 0 || categoryId && !values.categories.some(c => c.id === categoryId)) return false;
      const [product] = values.products.splice(index, 1); product.categoryId = categoryId;
      const target = targetId ? values.products.findIndex(p => p.id === targetId && p.categoryId === categoryId) : -1;
      if (target >= 0) values.products.splice(target + (after ? 1 : 0), 0, product);
      else values.products.push(product);
    }, 'Product moved.', productFocus(productId, focusAction));
  }
  function moveCategory(categoryId, targetId, after = false, focusAction = 'handle') {
    if (categoryId === targetId) return;
    changeArrangement(values => {
      const index = values.categories.findIndex(c => c.id === categoryId);
      if (index < 0 || !values.categories.some(c => c.id === targetId)) return false;
      const [category] = values.categories.splice(index, 1), target = values.categories.findIndex(c => c.id === targetId);
      values.categories.splice(target + (after ? 1 : 0), 0, category);
    }, 'Category moved.', categoryFocus(categoryId, focusAction));
  }
  function rearrangeProducts() {
    const draft = editing?.type === 'product-order' ? editing : null, arrangement = draft ? draft.values : savedArrangement();
    const products = new Map(data.management.products.map(p => [p.id, p]));
    const blocked = busy || !!pending || !!formChanged();
    const productStep = (item, delta, action) => {
      const peers = arrangement.products.filter(p => p.categoryId === item.categoryId), target = peers[peers.findIndex(p => p.id === item.id) + delta];
      if (target) moveProduct(item.id, item.categoryId, target.id, delta > 0, action);
    };
    const categoryStep = (category, delta, action) => {
      const target = arrangement.categories[arrangement.categories.findIndex(c => c.id === category.id) + delta];
      if (target) moveCategory(category.id, target.id, delta > 0, action);
    };
    const reload = () => { if (!draft || confirm('Discard your unsaved arrangement and reload the saved arrangement?')) { orderNotice = ''; void cancel(); } };
    const clearDrag = () => { orderDrag = null; root.querySelectorAll('.ms-order-over').forEach(node => node.classList.remove('ms-order-over')); };
    const startDrag = (event, kind, id) => { if (blocked) { event.preventDefault(); return; } orderDrag = { kind, id }; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', kind + ':' + id); };
    const sections = [...arrangement.categories, { id: '', name: 'Products without a category' }];
    return h('section', { class: 'ms-rearrange' },
      h('div', { class: 'ms-heading' }, h('h1', {}, 'Rearrange Products')),
      h('p', { class: 'ms-note' }, 'Drag category handles to arrange categories. Drag products within or between categories, or use the arrows and Category menus. Hidden products keep their place. Changes go live only when you save.'),
      h('div', { class: 'ms-order-actions' },
        button(busy ? 'Saving…' : 'Save Arrangement', () => send('product-arrangement', { categories: draft.values.categories, products: draft.values.products, revision: draft.revision, ledgerVersion: draft.ledgerVersion }, { successMessage: 'Arrangement saved.' }), { id: 'save-product-order', class: 'ms-primary', disabled: !draft || blocked }),
        button('+ Add Category', () => { const category = categoryName(arrangement.categories); if (category) changeArrangement(values => values.categories.push(category), 'Category added.', categoryFocus(category.id)); }, { class: 'ms-secondary', disabled: blocked }),
        button('Discard changes', reload, { class: 'ms-secondary', disabled: !draft || busy || !!pending })),
      h('div', { id: 'management-conflict', class: 'ms-warning', hidden: !formChanged() }, h('p', {}, 'Products or orders changed while you were arranging. Reload the saved arrangement before trying again.'), button('Reload saved arrangement', reload, { class: 'ms-secondary', disabled: busy || !!pending })),
      h('p', { class: 'ms-order-status', role: 'status', 'aria-live': 'polite' }, draft ? orderNotice || 'Unsaved arrangement.' : 'Showing the saved arrangement.'),
      !arrangement.categories.length ? h('p', { class: 'ms-note' }, 'No custom categories yet. Add only the categories you want. Previous category text is kept with each product.') : null,
      sections.map((category, categoryIndex) => {
        const peers = arrangement.products.filter(p => p.categoryId === category.id && products.has(p.id));
        return h('section', { class: 'ms-order-section', 'data-category-id': category.id, 'aria-label': category.name,
          ondragover: event => { if (!blocked && orderDrag && (orderDrag.kind === 'product' || category.id)) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; event.currentTarget.classList.add('ms-order-over'); } },
          ondragleave: event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.classList.remove('ms-order-over'); },
          ondrop: event => { event.preventDefault(); const dragged = orderDrag, header = event.currentTarget.querySelector('.ms-category-heading').getBoundingClientRect(); clearDrag(); if (blocked || !dragged) return; if (dragged.kind === 'product') moveProduct(dragged.id, category.id); else if (category.id) moveCategory(dragged.id, category.id, event.clientY > header.top + header.height / 2); }
        },
          h('div', { class: 'ms-category-heading' },
            category.id ? button('⠿', () => {}, { class: 'ms-order-handle', 'data-category-action': 'handle', draggable: blocked ? 'false' : 'true', disabled: blocked, 'aria-label': 'Drag category ' + category.name + '. Use Alt plus Up or Down to move.', ondragstart: event => startDrag(event, 'category', category.id), ondragend: clearDrag, onkeydown: event => { if (event.altKey && ['ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); categoryStep(category, event.key === 'ArrowUp' ? -1 : 1, 'handle'); } } }) : null,
            h('h2', { title: category.name }, category.name),
            category.id ? [
              button('↑', () => categoryStep(category, -1, 'up'), { class: 'ms-order-arrow', 'data-category-action': 'up', 'aria-label': 'Move category ' + category.name + ' up', disabled: blocked || categoryIndex === 0 }),
              button('↓', () => categoryStep(category, 1, 'down'), { class: 'ms-order-arrow', 'data-category-action': 'down', 'aria-label': 'Move category ' + category.name + ' down', disabled: blocked || categoryIndex === arrangement.categories.length - 1 }),
              button('Rename', () => { const renamed = categoryName(arrangement.categories, category); if (renamed) changeArrangement(values => { values.categories[values.categories.findIndex(c => c.id === category.id)] = renamed; }, 'Category renamed.', categoryFocus(category.id)); }, { class: 'ms-text ms-category-text', 'aria-label': 'Rename category ' + category.name, disabled: blocked }),
              button('Delete', () => { if (!peers.length && confirm('Delete the empty category “' + category.name + '”? Products are kept.')) changeArrangement(values => { values.categories = values.categories.filter(c => c.id !== category.id); }, 'Empty category removed.'); }, { class: 'ms-text ms-category-text', 'aria-label': 'Delete category ' + category.name, disabled: blocked || peers.length > 0, title: peers.length ? 'Move all products out before deleting this category, including hidden products.' : 'Delete empty category' })
            ] : null),
          h('ol', { class: 'ms-order-list' }, peers.map((item, index) => {
            const p = products.get(item.id);
            return h('li', { class: 'ms-order-item', 'data-order-id': item.id,
              ondragover: event => { if (!blocked && orderDrag?.kind === 'product') { event.stopPropagation(); event.preventDefault(); event.dataTransfer.dropEffect = 'move'; event.currentTarget.classList.add('ms-order-over'); } },
              ondragleave: event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.classList.remove('ms-order-over'); },
              ondrop: event => { if (orderDrag?.kind !== 'product') return; event.preventDefault(); event.stopPropagation(); const moving = orderDrag.id, box = event.currentTarget.getBoundingClientRect(); clearDrag(); if (!blocked) moveProduct(moving, category.id, item.id, event.clientY > box.top + box.height / 2); }
            },
              button('⠿', () => {}, { class: 'ms-order-handle', 'data-order-action': 'handle', draggable: blocked ? 'false' : 'true', disabled: blocked, 'aria-label': 'Drag ' + p.name + '. Use Alt plus Up or Down to move.', ondragstart: event => startDrag(event, 'product', item.id), ondragend: clearDrag, onkeydown: event => { if (event.altKey && ['ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); productStep(item, event.key === 'ArrowUp' ? -1 : 1, 'handle'); } } }),
              h('img', { src: p.images[0]?.src || '/assets/bread.svg', alt: '', draggable: 'false', width: 36, height: 36 }),
              h('span', { class: 'ms-order-name', title: p.name + (hiddenProduct(p) ? ' · Hidden' : '') }, p.name, hiddenProduct(p) ? h('small', {}, ' · Hidden') : null),
              h('select', { class: 'ms-order-category', 'data-order-action': 'category', 'aria-label': 'Category for ' + p.name, disabled: blocked, onchange: event => moveProduct(item.id, event.target.value, null, false, 'category') },
                [h('option', { value: '', selected: item.categoryId === '' }, 'No category'), ...arrangement.categories.map(c => h('option', { value: c.id, selected: item.categoryId === c.id }, c.name))]),
              button('↑', () => productStep(item, -1, 'up'), { class: 'ms-order-arrow ms-product-up', 'data-order-action': 'up', 'aria-label': 'Move ' + p.name + ' up', disabled: blocked || index === 0 }),
              button('↓', () => productStep(item, 1, 'down'), { class: 'ms-order-arrow ms-product-down', 'data-order-action': 'down', 'aria-label': 'Move ' + p.name + ' down', disabled: blocked || index === peers.length - 1 })
            );
          })), !peers.length ? h('p', { class: 'ms-category-empty' }, category.id ? 'No products. Drop a product here or choose this category in its menu.' : 'No unassigned products.') : null);
      })
    );
  }

  function products() {
    const products = data.management.products.filter(p => (filter === 'hidden' ? hiddenProduct(p) : !hiddenProduct(p)) && (filter !== 'low' || inventoryMode(p) !== 'production' && p.available <= (p.lowStockThreshold ?? 3)));
    return h('div', {}, h('div', { class: 'ms-heading' }, h('h1', {}, 'Products'), button('Rearrange', () => go('Products/Rearrange'), { class: 'ms-secondary' }), button('Add product', () => editProduct(), { class: 'ms-primary' })),
      h('div', { class: 'ms-chips' }, button('Active', () => { filter = 'all'; render(); }, { 'aria-pressed': filter === 'all' }), button('Low stock', () => { filter = 'low'; render(); }, { 'aria-pressed': filter === 'low' }), button('Hidden', () => { filter = 'hidden'; render(); }, { 'aria-pressed': filter === 'hidden' })),
      h('div', { class: 'ms-product-grid' }, products.map(p => h('article', { class: 'ms-panel ms-product','data-studio-key':'product:'+p.id },
        h('img', { src: p.images[0]?.src, alt: p.images[0]?.alt || p.name }),
        h('h2', {}, p.name), h('div', { class: 'ms-row' }, h('strong', {}, money(p.price)), pill(hiddenProduct(p) ? 'Hidden' : p.soldOut || (sellingMethod(p) === 'preorder' ? (p.availableToOrder ?? p.capacity) <= 0 : p.available <= 0) ? 'Sold Out' : 'Visible')),
        h('p', {}, methodLabels[sellingMethod(p)]), h('p', {}, sellingMethod(p) === 'preorder' ? p.capacity + ' can be made for each pickup date' : p.available + (sellingMethod(p) === 'in-store' ? ' in the store' : ' available')),
        h('div', { class: 'ms-actions' }, button('Edit product', () => editProduct(p), { class: 'ms-primary' }), button('Duplicate', () => editProduct(p, true), { class: 'ms-secondary' }), button(hiddenProduct(p) ? 'Show Product' : 'Hide Product', () => setProductVisibility(p, !hiddenProduct(p)), { class: 'ms-secondary', disabled: busy }))))), !products.length ? empty('No products in this view.') : null,
      freshAnnouncementPanel());
  }
  function productPhotos(p) {
    const move=(from,to)=>{if(busy||to<0||to>=p.images.length)return;const [photo]=p.images.splice(from,1);p.images.splice(to,0,photo);marked();render();};
    const add=async files=>{const chosen=Array.from(files||[]);if(!chosen.length||busy)return;if(chosen.length>6-p.images.length){error='Choose no more than '+(6-p.images.length)+' additional photographs (six per product).';render();return;}for(const file of chosen){const count=p.images.length;await upload(file,src=>p.images.push({src,alt:p.name||'',x:50,y:50}),'Photograph uploaded. Save product live to keep your changes.');if(p.images.length===count)break;}};
    return panel('Product photographs',h('p',{class:'ms-note'},'Up to six photographs. The main photograph appears in the Shop. Changes are kept when you save this product.'),
      h('div',{class:'rr-product-photos'},p.images.map((photo,index)=>h('section',{class:'rr-product-photo rr-studio-card','aria-label':'Product photograph '+(index+1),'data-studio-key':'product-photo:'+index},
        h('img',{src:photo.src,alt:photo.alt||p.name,loading:'lazy',class:'rr-product-photo-thumb'}),h('h3',{},index===0?'Main photograph':'Photograph '+(index+1)),
        f('Photo description '+(index+1),photo,'alt',{maxlength:300}),
        h('div',{class:'ms-actions'},button('Make main',()=>move(index,0),{class:'ms-secondary',disabled:busy||index===0,'aria-label':'Make photograph '+(index+1)+' main'}),button('Move earlier',()=>move(index,index-1),{class:'ms-secondary',disabled:busy||index===0,'aria-label':'Move photograph '+(index+1)+' earlier'}),button('Move later',()=>move(index,index+1),{class:'ms-secondary',disabled:busy||index===p.images.length-1,'aria-label':'Move photograph '+(index+1)+' later'})),
        h('label',{class:'field'},'Replace photograph',h('input',{type:'file',accept:studioPhotoAccept,disabled:busy,'aria-label':'Replace photograph '+(index+1),onchange:event=>upload(event.target.files[0],src=>photo.src=src,'Photograph uploaded. Save product live to keep your changes.')})),
        button('Remove photograph',()=>{if(busy)return;p.images.splice(index,1);marked();render();},{class:'ms-text',disabled:busy,'aria-label':'Remove photograph '+(index+1)})
      ))),
      p.images.length<6?h('label',{class:'field'},'Add photographs',h('input',{type:'file',accept:studioPhotoAccept,multiple:true,disabled:busy,'aria-label':'Add product photographs',onchange:event=>add(event.target.files)})):h('p',{class:'ms-note',role:'status'},'All six photograph spaces are in use. Replace or remove a photograph to add another.'));
  }
  function flightConfiguration(p) {
    const c = p.assortment; c.maxPerFlavor ??= 3;
    const move = (index, delta) => { const target = index + delta; if (target < 0 || target >= c.options.length) return; [c.options[index], c.options[target]] = [c.options[target], c.options[index]]; marked(); render(); root.querySelector('[data-flight-option="' + CSS.escape(c.options[target].id) + '"] input')?.focus(); };
    return h('fieldset', { class: 'ms-flight-config' }, h('legend', {}, 'Customizable flight / assortment'),
      f('Total items per flight', c, 'requiredCount', { type: 'number', min: 1, max: 50, required: true }),
      f('Maximum items per flavor', c, 'maxPerFlavor', { type: 'number', min: 1, max: c.requiredCount, required: true }),
      h('div', { class: 'ms-two' }, f('Selection label (singular)', c, 'unitSingular', { required: true, maxlength: 30 }), f('Selection label (plural)', c, 'unitPlural', { required: true, maxlength: 30 })),
      h('p', { class: 'ms-note' }, 'Photos are optional. Flavor order also sets thumbnail order. Availability is counted in complete flights. Disabled flavors stay saved for future menus. Existing orders keep the names and quantities originally purchased.'),
      c.options.map((option, index) => h('div', { class: 'ms-flight-option', 'data-flight-option': option.id },
        h('div', { class: 'ms-flight-name-photo' }, option.photo?.src ? h('img', { class: 'ms-flight-photo-preview', src: option.photo.src, alt: 'Photo for ' + (option.name || 'flavor ' + (index + 1)) }) : null, h('div', { style: { flex: '1', minWidth: '0' } }, f('Flavor ' + (index + 1), option, 'name', { required: true, maxlength: 80 }), f('Ingredients for flavor ' + (index + 1) + ' (optional)', option, 'ingredients', { type: 'textarea', maxlength: 6000 }))), check('Available', option, 'enabled'),
        button('↑', () => move(index, -1), { class: 'ms-secondary', 'aria-label': 'Move flavor ' + (index + 1) + ' up', disabled: index === 0 }),
        button('↓', () => move(index, 1), { class: 'ms-secondary', 'aria-label': 'Move flavor ' + (index + 1) + ' down', disabled: index === c.options.length - 1 }),
        button('Remove', () => { c.options.splice(index, 1); marked(); render(); }, { class: 'ms-text', 'aria-label': 'Remove flavor ' + (index + 1), disabled: busy }),
        h('div', { class: 'ms-flight-photo-actions' }, h('label', { class: 'ms-secondary' }, option.photo?.src ? 'Replace flavor photo' : 'Add flavor photo (optional)', h('input', { type: 'file', accept: studioPhotoAccept, 'aria-label': 'Photo for flavor ' + (index + 1), disabled: busy, onchange: event => upload(event.target.files[0], src => { option.photo = { src }; }) })), option.photo?.src ? button('Remove photo', () => { delete option.photo; marked(); render(); }, { class: 'ms-text', 'aria-label': 'Remove photo for flavor ' + (index + 1), disabled: busy }) : null))),
      button('+ Add flavor', () => { if (c.options.length >= 40) return; c.options.push({ id: 'flavor-' + id(), name: '', enabled: true }); marked(); render(); root.querySelector('.ms-flight-option:last-of-type input')?.focus(); }, { class: 'ms-secondary', disabled: c.options.length >= 40 }));
  }

  function editProduct(product, duplicate = false) {
    const p = product ? clone(product) : { id: 'product-' + id(), name: '', description: '', price: 0, stock: 10, capacity: 10, category: '', channel: 'preorder', active: true, images: [{ src: '/assets/bread.svg', alt: '', x: 50, y: 50 }], variants: [{ id: 'standard', name: 'Standard', extra: 0 }], inventoryMode: 'physical', sellingMethod: 'online' };
    if (duplicate) { p.id = 'product-' + id(); p.name += ' copy'; p.archived = false; p.active = true; }
    p.archived = !!p.archived; p.soldOut = !!p.soldOut; p.lowStockThreshold ??= 3;
    p.inventoryMode ||= 'legacy';
    edit('product', { categories: clone(data.published.productCategories || []), product: p, dollars: (p.price / 100).toFixed(2), available: duplicate ? 0 : product?.available ?? p.stock });
  }
  function clockField(label, object, key) {
    const [hour, minute] = String(object[key] || '15:00').split(':').map(Number);
    let hours = hour % 12 || 12, minutes = minute, meridiem = hour >= 12 ? 'PM' : 'AM';
    const write = () => { object[key] = String(hours % 12 + (meridiem === 'PM' ? 12 : 0)).padStart(2, '0') + ':' + String(minutes).padStart(2, '0'); marked(); };
    return h('fieldset', { class: 'ms-clock' }, h('legend', {}, label),
      field(label + ' hour', hours, v => { hours = +v; write(); }, { choices: Array.from({ length: 12 }, (_, i) => i + 1) }),
      field(label + ' minute', String(minutes).padStart(2, '0'), v => { minutes = +v; write(); }, { choices: Array.from({ length: 60 }, (_, i) => ({ value: String(i).padStart(2, '0'), label: String(i).padStart(2, '0') })) }),
      field(label + ' AM/PM', meridiem, v => { meridiem = v; write(); }, { choices: ['AM', 'PM'] }));
  }
  function pickupOrders(p) { return (data.management.scheduledOrders||data.orders).filter(o => o.pickupId === p.id || o.pickup?.id === p.id || o.originalPickup?.id === p.id); }
  const futurePickup = p => localInstant(p.date, p.end) > Date.parse(data.now);
  async function deletePickup(p) {
    if(!confirm('Delete this pickup? You can restore unused dates from Deleted Pickup Days. If orders or payment holds use it, it will close to new orders and keep all existing pickup arrangements.'))return;
    return send('pickup-delete',{id:p.id,confirm:true,revision:data.revision,ledgerVersion:data.ledgerVersion});
  }
  async function removePickup(p) {
    const count = data.orders.filter(o => (o.originalPickup || o.pickup).date === p.date).length;
    if (!confirm(count ? 'Remove this pickup from new ordering? ' + count + ' existing order' + (count === 1 ? '' : 's') + ' will keep the original pickup details. Contact each customer through Orders if a new arrangement is needed.' : 'Skip this pickup date? It will close to new orders. Other weeks continue automatically.')) return;
    return send('calendar-date', { revision: data.revision, ledgerVersion: data.ledgerVersion, pickup: { ...p, closed: true }, closeDate: true, confirmExistingOrders: count > 0 });
  }
  let calendarWeek='',calendarListsOpen=false,calendarAdvancedOpen=false;
  function reviewWeek(week){calendarWeek=week;go('Calendar');}
  function pickupReminder(){const notice=calendarAttention(data);if(!notice.week&&!notice.warning)return null;return h('section',{class:'ms-panel rr-calendar-reminder','data-studio-key':'calendar-reminder'},notice.warning?h('p',{class:'ms-warning',role:'status'},'Ordering is open, but no eligible approved pickup dates remain.'):null,notice.week?h('p',{},'Pickup week of '+notice.week+' needs approval.'):null,button('Review Calendar',()=>reviewWeek(notice.week||calendarWeekStart(data.management.today.range.start)),{class:'ms-secondary'}));}
  function pickupWeeks(){return calendar();}
  function openPickupLists(date){calendarListsOpen=true;calendarWeek=calendarWeekStart(date);go('Calendar',date);queueMicrotask(()=>{const node=root.querySelector('[data-calendar-lists]');if(node){node.open=true;node.scrollIntoView({block:'start',behavior:'smooth'});}});}
  const pickupChangeDefault = "Something unexpected has come up, and we need to reschedule your pickup. We're sorry for the inconvenience and appreciate your understanding.";
  async function previewPickup(date) {
    try { const p=await request('/api/manage/pickup-preview?date='+encodeURIComponent(date)); edit('pickup-change', {...p, mode:'makeup', reason:'unexpected', message:pickupChangeDefault, replacementDate:'', start:'15:00', end:'18:00', confirmed:false}); } catch(e) { error=e.message; render(); }
  }
  function scheduleChanges() {
    const selectedDate=selection || data.management.today.range.start;
    return h('div', {}, h('h1', {}, 'Pickup Schedule Changes'), field('Original pickup date',selectedDate,v=>{selection=v;}, {type:'date'}),button('Preview affected orders',()=>previewPickup(selection || selectedDate),{class:'ms-primary',disabled:busy}),
      (data.management.pickupChanges || []).map(event=>{
        const orders=data.orders.filter(o=>o.pickupChange?.eventId===event.id), count=response=>orders.filter(o=>o.pickupChange.acknowledgement?.response===response).length;
        return panel('Pickup change · '+event.originalDate, h('p', {}, event.replacement ? pickupLabel(event.replacement) : 'Date To Be Announced'),h('p', {},event.message),h('p', {},orders.length+' orders · '+count('confirmed')+' confirmed · '+count('alternate')+' need another arrangement · '+orders.filter(o=>!o.pickupChange.acknowledgement).length+' not responded'),
          h('p', {},event.contacts.filter(c=>c.contactedVersion!==event.version).length+' customers need direct contact. No email or text delivery is claimed.'),
          button('Update makeup date / message',()=>edit('pickup-change-update',{eventId:event.id,eventVersion:event.version,date:event.originalDate,orders,orderCount:orders.length,customerCount:event.contacts.length,mode:event.replacement?'makeup':'pending',replacementDate:event.replacement?.date||'',start:event.replacement?.start||'15:00',end:event.replacement?.end||'18:00',message:event.message,reason:event.reason,confirmed:false}),{class:'ms-secondary'}),
          event.contacts.map(c=>{const o=data.orders.find(o=>c.orderIds.includes(o.id)), contact={method:'phone'};return h('article',{class:'ms-audit'},h('strong',{},o?.customer?.name||'Guest customer'),h('p',{},[o?.customer?.email,o?.customer?.phone].filter(Boolean).join(' · ')||'No direct contact details saved'),h('p',{},c.orderIds.map(id=>data.orders.find(o=>o.id===id)?.orderNumber).join(', ')),h('p',{},c.orderIds.map(id=>{const o=data.orders.find(o=>o.id===id);return o?.pickupChange?.acknowledgement?.response||'Not responded';}).join(' · ')),h('textarea',{readonly:true,'aria-label':'Copyable customer message'},event.message+' '+(event.replacement?'Your proposed pickup: '+pickupLabel(event.replacement):'A makeup date will be announced.')),field('Contact method',contact.method,v=>{contact.method=v;},{choices:['phone','email','text','in-person','other']}),button('Mark customer contacted',()=>send('pickup-contact',{eventId:event.id,eventVersion:event.version,customerKey:c.key,method:contact.method,ledgerVersion:data.ledgerVersion}),{disabled:busy,class:'ms-secondary'}),h('p',{},c.contactedVersion===event.version?'Contact recorded for this notice.':'Needs direct contact'),c.history.map(v=>h('p',{},v.method+' · '+stamp(v.at)+' · notice '+v.version)));}),
          h('details',{},h('summary',{},'Schedule-change history'),event.revisions.map(r=>h('p',{},'Notice '+r.version+' · '+stamp(r.at)+' · '+(r.replacement?pickupLabel(r.replacement):'Date To Be Announced')+' · '+r.message))));
      }));
  }
  let deadlineDraft=null;
  const deadlinePolicy=()=>rrDeadlineSettings({management:{settings:data.management.settings}});
  const deadlineDirty=()=>deadlineDraft&&JSON.stringify(deadlineDraft)!==JSON.stringify(deadlinePolicy());
  function orderingDeadlines(week){
    const policy=deadlineDraft||deadlinePolicy();
    const update=(kind,key,value)=>{deadlineDraft ||= clone(policy);deadlineDraft[kind][key]=value;};
    const controls=(kind,title)=>{
      const p=policy[kind],hour=Number(p.time.slice(0,2)),minute=p.time.slice(3),period=hour>=12?'PM':'AM';
      let clock={hour:String(hour%12||12),minute,period};
      const setClock=(key,value)=>{clock[key]=value;update(kind,'time',String(Number(clock.hour)%12+(clock.period==='PM'?12:0)).padStart(2,'0')+':'+clock.minute);};
      return h('div',{},h('h3',{},title),field('Preparation days',String(p.days),v=>update(kind,'days',Number(v)),{choices:Array.from({length:15},(_,i)=>({value:String(i),label:i+' calendar day'+(i===1?'':'s')+' before pickup'})),disabled:busy||!!pending}),h('div',{class:'ms-row','aria-label':title+' ordering cutoff time'},field('Cutoff hour',clock.hour,v=>setClock('hour',v),{choices:Array.from({length:12},(_,i)=>String(i+1)),disabled:busy||!!pending}),field('Cutoff minute',minute,v=>setClock('minute',v),{choices:Array.from({length:60},(_,i)=>String(i).padStart(2,'0')),disabled:busy||!!pending}),field('AM / PM',period,v=>setClock('period',v),{choices:['AM','PM'],disabled:busy||!!pending})));
    };
    const saved=deadlinePolicy(),weekday=date=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Indiana/Indianapolis',weekday:'long'}).format(new Date(date+'T12:00:00Z')),time=saved.bread.time==='12:00'?'noon':(()=>{const[h,m]=saved.bread.time.split(':').map(Number);return(h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')})();
    const reference=h('dl',{class:'rr-deadline-reference','aria-label':'Weekly pickup ordering deadlines'},[2,3,4].map(offset=>{const date=shiftDate(week.start,offset),cutoff=rrFamilyDeadline({date},'bread',data.published);return h('div',{},h('dt',{},weekday(date)+' pickup'),h('dd',{},weekday(cutoff.cutoffDate)+' at '+time));}));
    return panel('Ordering Deadlines',h('style',{},'.rr-deadline-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.rr-deadline-controls>div,.rr-deadline-controls .field{min-width:0}.rr-deadline-controls .ms-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.rr-deadline-controls select{min-width:0;width:100%}@media(max-width:700px){.rr-deadline-controls{grid-template-columns:minmax(0,1fr)}}'),reference,h('p',{class:'ms-note'},'All preorders · Eastern time'),h('details',{'data-studio-key':'calendar-deadline-advanced'},h('summary',{},'Advanced deadline settings'),h('p',{class:'ms-note'},'All preorder products share this advance-ordering requirement. Legacy other-product settings are retained without changing the effective rule. Auburn, Indiana time, including daylight saving time. Weekly ordering hours and pickup dates are unchanged. At daylight saving clock changes, cutoffs use the next valid local time.'),h('div',{class:'rr-deadline-controls'},controls('bread','All preorder products')),button('Save ordering deadlines',async()=>{const current=deadlineDraft||deadlinePolicy();const saved=await send('ordering-deadlines',{policy:{bread:current.bread,other:current.other},deadlinesVersion:current.version,ledgerVersion:data.ledgerVersion},{successMessage:'Ordering deadlines saved.'});if(saved){deadlineDraft=null;render();}},{class:'ms-primary',disabled:busy}),deadlineDraft&&policy.version!==deadlinePolicy().version?h('p',{role:'alert'},'Deadlines changed on another device. Your edits are kept. Reload the saved deadlines before editing again.'):null,deadlineDraft?button('Reload saved deadlines',()=>{if(confirm('Discard these unsaved deadline changes and load saved deadlines?')){deadlineDraft=null;render();}},{class:'ms-secondary',disabled:busy||!!pending}):null));
  }
  function calendar() {
    data.published=rrDeadlineDocument(data.published,{management:{settings:data.management.settings}});
    const date = selection || data.management.today.range.start, list = data.management.pickups.slice().sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
    const upcoming = list.filter(p => futurePickup(p) && isOrderingPickup(p));
    const olderRecords = list.filter(p => futurePickup(p) && !isOrderingPickup(p));
    const orders = (data.management.scheduledOrders||data.orders).filter(o => o.pickup.date === date && !o.resolution && !['canceled', 'picked-up'].includes(o.status));
    const totals = new Map(); for (const o of orders) for (const l of o.lines) { const k = l.productId + ':' + l.variantId + (l.assortment ? ':' + l.variant : ''); const v = totals.get(k) || { name: l.name, variant: l.variant, qty: 0 }; v.qty += l.qty; totals.set(k, v); }
    const card = p => {
      const associated = pickupOrders(p), future = futurePickup(p);
      return h('article', { class: 'ms-panel','data-studio-key':'pickup:'+p.id }, h('div', { class: 'ms-row' }, h('strong', {}, pickupLabel(p)), pill(!future ? 'Past pickup' : p.closed || data.management.pickupClosedDates?.[p.date] ? 'Closed to new orders' : !isOrderingPickup(p) ? 'Legacy date — existing orders only' : !rrPickupOrderingOpen(p,data.published,Date.parse(data.now)) ? 'Ordering deadline passed' : data.management.pickupVisibility?.[p.date] === false ? 'Hidden at checkout' : data.management.pickupBooking?.weeks.find(w=>w.start<=p.date && w.end>=p.date)?.status !== 'approved' ? 'Week awaiting approval' : p.event || 'Open')), h('p', {}, 'All preorder products: ' + orderByLabel({...p,...rrFamilyDeadline(p,'bread',data.published)})), h('p', {}, p.capacity + ' order limit'),
        p.event ? h('p', {}, p.event) : null,
        future ? h('p',{}, 'Show at Checkout: ', button(data.management.pickupVisibility?.[p.date] === false ? 'No' : 'Yes',()=>send('pickup-visibility',{date:p.date,visible:data.management.pickupVisibility?.[p.date]===false,ledgerVersion:data.ledgerVersion}),{class:'ms-secondary',disabled:busy}), data.management.pickupClosedDates?.[p.date] ? ' · Closed by schedule change' : ' · Requires an approved week') : null,
        associated.length ? h('p', { class: 'ms-note' }, associated.length + ' scheduled order' + (associated.length === 1 ? '' : 's') + '. Saved customer commitments are kept.') : null,
        h('div', { class: 'ms-actions rr-pickup-actions' }, future ? button('Edit pickup', () => editPickup(p), { class: 'ms-secondary' }) : null, button('Copy', () => editPickup(p, true), { class: 'ms-secondary' }), button('Delete', () => deletePickup(p), {class:'ms-secondary',disabled:busy}), future && (!p.closed || !associated.length) ? button('Skip / close date', () => removePickup(p), { class: 'ms-secondary', disabled: busy }) : null, button('Pickup & baking lists', () => openPickupLists(p.date), { class: 'ms-secondary' })),
        associated.length ? h('details', {}, h('summary', {}, 'View scheduled orders'), associated.map(o => button([h('strong', {}, o.orderNumber), h('span', {}, o.customer?.name || 'Guest customer'), h('span', {}, pickupArrangement(o)),h('span',{},orderPaymentSummary(o)), pill(fulfillmentLabels[o.status])], () => go('Orders', o.id), { class: 'ms-menu' }))) : null);
    };
    calendarWeek ||= calendarWeekStart(/^\d{4}-\d{2}-\d{2}$/.test(selection)?selection:data.management.today.range.start);
    const week=weekView(data,calendarWeek),attention=calendarAttention(data),last=data.management.pickupBooking?.weeks.at(-1)?.start||week.first;
    const earliest=[week.first,...list.map(p=>calendarWeekStart(p.date))].sort()[0],format=d=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Indiana/Indianapolis',month:'short',day:'numeric',year:'numeric'}).format(new Date(d+'T12:00:00Z'));
    const clock=t=>{const[hours,minutes]=t.split(':').map(Number);return(hours%12||12)+':'+String(minutes).padStart(2,'0')+(hours<12?' AM':' PM')};
    const changeWeek=amount=>{calendarWeek=shiftDate(calendarWeek,amount*7);render()};
    const dayCard=day=>h('article',{class:'ms-panel rr-week-day','data-studio-key':'week-day:'+day.date},h('h2',{},new Intl.DateTimeFormat('en-US',{timeZone:'America/Indiana/Indianapolis',weekday:'long',month:'short',day:'numeric'}).format(new Date(day.date+'T12:00:00Z'))),
      h('label',{class:'rr-day-switch'},h('input',{type:'checkbox',role:'switch','aria-label':'Pickup day '+day.date,checked:day.on,disabled:busy||!!pending||day.past||day.closed||day.removed,onchange:event=>send('pickup-visibility',{date:day.date,visible:event.target.checked,ledgerVersion:data.ledgerVersion},{successMessage:'Pickup day saved. Existing orders are unchanged.'})}),day.on?'On':'Off'),
      day.windows.map(p=>h('p',{'data-studio-key':'week-window:'+p.id},clock(p.start)+' – '+clock(p.end)+' · '+p.capacity+' order limit'+(Number.isInteger(p.dailyCapacity)&&(day.windows.length>1||p.dailyCapacity!==p.capacity)?' · '+p.dailyCapacity+' daily limit':'')+(p.closed?' · Closed window':''))),
      day.closed?h('p',{class:'ms-note'},'Manually closed. Review Advanced pickup settings to reopen.'):day.removed?h('p',{class:'ms-note'},'No scheduled pickup. Deleted records remain in Advanced pickup settings.'):null,
      day.windows.length?h('p',{class:'ms-note'},'All preorders: '+orderByLabel({...day.windows[0],...rrFamilyDeadline(day.windows[0],'bread',data.published)})):null,
      (data.management.scheduledOrders||data.orders).some(o=>o.pickup?.date===day.date)?h('p',{class:'ms-note'},'Saved customer pickup commitments are protected.'):null,
      button('Pickup & Baking Lists',()=>openPickupLists(day.date),{class:'ms-secondary'}));
    return h('div',{class:'rr-week-calendar'},h('style',{},".management .rr-week-nav,.management .rr-week-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:16px 0}.management .rr-week-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.management .rr-week-day{margin:0;min-width:0}.management .rr-week-day h2{font-size:24px}.management .rr-week-day p{font-size:17px}.management .rr-day-switch{display:flex;gap:12px;align-items:center;min-height:48px;font-size:19px;font-weight:600}.management .rr-day-switch input{width:28px;height:28px;accent-color:#3e5946}.management .rr-week-actions>.ms-primary{min-height:52px}.management .rr-week-calendar summary{font-size:20px;min-height:44px;cursor:pointer}.management .rr-week-calendar details>summary{padding:8px 0}.management .rr-pickup-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px}.management .rr-pickup-actions>button{min-height:48px;word-break:normal;overflow-wrap:normal;white-space:normal}.management .rr-week-calendar button{word-break:normal;overflow-wrap:normal}.management .rr-week-nav strong{font-size:21px}@media(max-width:850px){.management .rr-week-grid{grid-template-columns:minmax(0,1fr)}.management .rr-week-nav strong{flex-basis:100%;order:-1}.management .rr-week-nav button{flex:1}.management .rr-week-actions>.ms-primary{width:100%}}"),
      h('style',{},".management.management .rr-week-calendar{min-width:0}.management.management .rr-week-calendar :is(button,summary,h1,h2,h3,p,label,dt,dd,strong){word-break:normal;overflow-wrap:normal;hyphens:none}.management.management .rr-week-calendar button{min-width:0;white-space:normal}.management.management .rr-week-calendar :is(.ms-panel,.ms-field,.field,details,.ms-row){min-width:0}.management.management .rr-week-calendar :is(input,select,textarea){min-width:0;max-width:100%;box-sizing:border-box}.management.management .rr-schedule-controls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.management.management .rr-schedule-controls>button{width:100%;min-height:64px;height:100%;padding:12px 10px;font-size:16px}.management .rr-deadline-reference{margin:12px 0}.management .rr-deadline-reference>div{display:flex;justify-content:space-between;gap:16px;padding:8px 0;border-bottom:1px solid var(--studio-border,#c9d2bf)}.management .rr-deadline-reference dt{font-weight:600}.management .rr-deadline-reference dd{margin:0;text-align:right}.management .rr-deadline-reference :is(dt,dd){font-size:17px}.management.management .rr-week-calendar .rr-deadline-controls{grid-template-columns:minmax(0,1fr)}@media(max-width:850px){.management.management .rr-schedule-controls,.management.management .rr-pickup-actions{grid-template-columns:repeat(2,minmax(0,1fr))}.management.management .rr-schedule-controls>button,.management.management .rr-pickup-actions>button{min-height:72px;padding:12px 8px}.management .rr-week-calendar .ms-row{flex-wrap:wrap}.management .rr-week-calendar .rr-deadline-controls .ms-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:359px){.management.management .rr-schedule-controls,.management.management .rr-pickup-actions{grid-template-columns:minmax(0,1fr)}.management .rr-deadline-reference>div{flex-wrap:wrap;gap:4px 12px}.management .rr-deadline-reference dd{text-align:left}}"),
      h('h1',{},'Calendar'),h('div',{class:'rr-week-nav'},button('Previous Week',()=>changeWeek(-1),{class:'ms-secondary',disabled:busy||!!pending||calendarWeek<=earliest}),h('strong',{'data-week-range':true},format(week.start)+' – '+format(week.end)),button('Next Week',()=>changeWeek(1),{class:'ms-secondary',disabled:busy||!!pending||calendarWeek>=last})),
      h('p',{role:'status','data-week-status':true},'Week status: '+({approved:'Approved',closed:'Closed to new bookings',unapproved:'Awaiting approval',history:'Historical week'}[week.status]||'Awaiting approval')),
      attention.warning?h('p',{role:'status',class:'ms-warning','data-calendar-warning':true},'Ordering is open, but no eligible approved pickup dates remain. Review days, approval and order limits.'):null,
      data.published.orderingPaused?h('p',{class:'ms-warning'},'New ordering is paused. Existing orders are protected.'):null,
      h('div',{class:'rr-week-actions'},button('Approve This Week',()=>send('pickup-week',{week:week.start,status:'approved',ledgerVersion:data.ledgerVersion},{successMessage:'Week approved. Days, deadlines and limits still apply.'}),{class:'ms-primary',disabled:busy||!!pending||week.past||!week.known||week.status==='approved'}),button('Copy Previous Week',()=>send('pickup-week-copy',{week:week.start,ledgerVersion:data.ledgerVersion},{successMessage:'Previous on/off choices copied to unconfigured days. Approval remains separate.'}),{class:'ms-secondary',disabled:busy||!!pending||week.past||!week.known||week.status==='approved'})),
      h('p',{class:'ms-note'},'Wednesday, Thursday and Friday only. Copy keeps existing times, limits and closures; it does not approve the week.'),
      h('div',{class:'rr-week-grid','aria-label':'Regular weekly pickup days'},week.days.map(dayCard)),
      orderingDeadlines(week),
      h('details',{class:'ms-panel','data-studio-key':'calendar-lists','data-calendar-lists':true,open:calendarListsOpen,ontoggle:event=>{if(event.target.isConnected)calendarListsOpen=event.target.open}},h('summary',{},'Pickup & Baking Lists'),field('List date', date, v => { selection=v;render(); }, {type:'date'}),
        h('div',{class:'ms-print-list'},h('h3',{},date),h('h3',{},'Production totals'),[...totals.values()].map(v=>h('p',{},v.qty+' × '+v.name+' · '+v.variant)),h('h3',{},'Pickup list'),orders.map(o=>h('div',{class:'ms-audit'},h('strong',{},o.customer?.name||'Guest'),button(o.orderNumber,()=>go('Orders',o.id),{class:'ms-text'}),h('span',{},pickupArrangement(o)),h('span',{},o.lines.map(l=>l.qty+' × '+l.name+' ('+l.variant+')').join(', ')))),!orders.length?empty('No outstanding pickups on this day.'):null,button('Print pickup & production lists',()=>window.print(),{class:'ms-primary'}))),
      h('details',{class:'ms-panel','data-studio-key':'calendar-advanced',open:calendarAdvancedOpen,ontoggle:event=>{if(event.target.isConnected)calendarAdvancedOpen=event.target.open}},h('summary',{},'Advanced pickup settings'),h('p',{class:'ms-note'},'Exceptional and historical records are preserved. These controls do not add regular pickup days.'),
        h('div',{class:'ms-actions rr-schedule-controls'},button('Extra Pickup',()=>editPickup(),{class:'ms-secondary'}),button('Schedule Changes',()=>go('Calendar/Changes'),{class:'ms-secondary'}),button(data.published.orderingPaused?'Resume Orders':'Pause Orders',()=>{if(confirm(data.published.orderingPaused?'Resume new website orders?':'Pause new orders? Existing orders stay unchanged.'))send('calendar',{revision:data.revision,ledgerVersion:data.ledgerVersion,pickups:data.published.pickups,paused:!data.published.orderingPaused,confirmExistingOrders:true})},{class:'ms-secondary'}),button('Close Week',()=>{if(confirm('Close this week to new bookings? Existing customer orders and pickup arrangements stay unchanged.'))send('pickup-week',{week:week.start,status:'closed',confirmExistingOrders:true,ledgerVersion:data.ledgerVersion})},{class:'ms-secondary',disabled:busy||week.past||week.status==='closed'})),
        h('h2',{},'Saved pickup windows for this week'),week.records.map(card),!week.records.length?empty('No saved pickup records for this week.'):null,
        h('details',{'data-studio-key':'calendar-deleted'},h('summary',{},'Deleted Pickup Days'),(data.management.deletedPickupDays||[]).map(record=>h('div',{class:'ms-audit'},h('strong',{},pickupLabel(record.pickup)),button('Restore',()=>send('pickup-restore',{id:record.pickup.id,revision:data.revision,ledgerVersion:data.ledgerVersion}),{class:'ms-secondary',disabled:busy}))),!(data.management.deletedPickupDays||[]).length?h('p',{},'No deleted pickup days.'):null)));
  }
  function editPickup(pickup, copy = false) {
    const today = data.management.today.range.start;
    const defaultDay = new Date(Date.parse(today + 'T12:00:00Z') + 3 * 86400000).toISOString().slice(0, 10);
    const p = pickup ? clone(pickup) : { id: 'pickup-' + id(), date: defaultDay, ...clone(data.management.pickupSchedule), closed: false, productionLimits: {} };
    if (copy) { p.id = 'pickup-' + id(); p.closed = false; }
    p.event ||= ''; p.productionLimits ||= {};
    edit('calendar', { pickup: p, existing: !!pickup && !copy, visible:data.management.pickupVisibility?.[p.date]!==false, confirmExistingOrders: false });
  }
  function members() {
    const members = data.management.members.filter(m => [m.profile.name, m.profile.email, m.profile.phone].join(' ').toLowerCase().includes(search.toLowerCase()));
    const selected = data.management.members.find(m => m.id === selection);
    if (selected) {
      return h('div', {}, h('h1', {}, selected.profile.name), panel('Contact details', h('p', {}, selected.profile.email || 'No email saved'), h('p', {}, selected.profile.phone || 'No phone saved'), h('p', {}, 'Joined ' + stamp(selected.createdAt))),
        panel('Cash at Pickup', h('strong', {}, selected.cashPrivilege?.allowed === false ? 'Disabled' : 'Allowed'), h('p', {}, selected.cashPrivilege?.reason || 'No internal restriction note.'), button(selected.cashPrivilege?.allowed === false ? 'Restore cash privileges' : 'Disable cash privileges', () => edit('cash-privilege', { memberId: selected.id, allowed: selected.cashPrivilege?.allowed === false, reason: selected.cashPrivilege?.reason || '' }), { class: 'ms-secondary' }), h('h3', {}, 'Outstanding and previous cash orders'), orderCards(data.orders.filter(o => o.customer?.memberId === selected.id && o.selectedPaymentMethod === 'cash_pickup'))),
        panel('Return Credits', h('strong', {}, money(selected.credits.available) + ' available'), h('p', {}, money(selected.credits.reserved) + ' reserved'), button('Manage return credits', () => go('The Roost/Return Credits', selected.id), { class: 'ms-primary' }), selected.benefits.length ? h('details', {}, h('summary', {}, 'Legacy recorded returns and credits'), selected.benefits.map(b => h('p', {}, b.kind + ' · ' + b.amount + ' · ' + b.reason))) : null),
        panel('Order history', orderCards(data.orders.filter(o => o.customer?.memberId === selected.id))));
    }
    return h('div', {}, h('h1', {}, 'The Roost'), h('p', {}, 'Optional customer memberships at Rise & Roost.'), button('Return Credits', () => go('The Roost/Return Credits'), { class: 'ms-primary' }), field('Search members', search, v => { search = v; renderMemberRows(); }, { type: 'search' }), h('div', { id: 'ms-members' }, members.map(memberCard)));
    function memberCard(m) { return button([h('strong', {}, m.profile.name), h('span', {}, m.profile.email || m.profile.phone || 'No contact saved'), pill(m.orderCount + ' orders')], () => go('The Roost', m.id), { class: 'ms-menu' }); }
    function renderMemberRows() { root.querySelector('#ms-members')?.replaceChildren(...data.management.members.filter(m => [m.profile.name, m.profile.email, m.profile.phone].join(' ').toLowerCase().includes(search.toLowerCase())).map(memberCard)); }
  }
  function returnCredits() {
    const program = data.management.returnCredits;
    const selected = data.management.members.find(m => m.id === selection);
    const transactions = selected ? program.transactions.filter(t => t.memberId === selected.id) : [];
    const memberButtons = query => data.management.members.filter(m => [m.profile.name, m.profile.email, m.profile.phone].join(' ').toLowerCase().includes(query.toLowerCase())).map(m => button(m.profile.name + ' · ' + (m.profile.email || m.profile.phone || m.id.slice(0, 8)), () => go('The Roost/Return Credits', m.id), { class: 'ms-menu' }));
    return h('div', {}, h('h1', {}, 'Return Credits'), h('p', {}, 'The Roost → Return Credits'),
      panel('Return program', h('strong', {}, program.enabled ? 'Enabled' : 'Paused'), h('p', {}, 'Dollar credits only. No items are eligible until you add and enable them. Existing balances never expire automatically.'),
        !program.enabled ? h('p', {}, 'Before activation, review applicable store-credit, unclaimed-property, tax and accounting requirements with your adviser. No legal policy has been assumed for you.') : null,
        button('Review program settings', () => edit('credit-settings', { enabled: program.enabled, termsReviewed: false, confirmed: false }), { class: 'ms-secondary' })),
      panel('Returnable items', button('Add return item', () => edit('credit-item', { name: '', dollars: '', status: 'active', confirmed: false }), { class: 'ms-primary' }),
        ['active', 'inactive', 'retired'].map(status => h('section', {}, h('h3', {}, status.charAt(0).toUpperCase() + status.slice(1)),
          program.items.filter(i => i.status === status).map(i => h('div', { class: 'ms-audit' }, h('strong', {}, i.name + ' · ' + money(i.cents)), button('Edit ' + i.name, () => edit('credit-item', { ...i, dollars: centsToDollars(i.cents), confirmed: false }), { class: 'ms-secondary' }))),
          !program.items.some(i => i.status === status) ? h('p', {}, 'No ' + status + ' items.') : null))),
      panel('Find a customer', field('Search Roost accounts', '', value => root.querySelector('#credit-members')?.replaceChildren(...memberButtons(value)), { type: 'search' }), h('div', { id: 'credit-members' }, memberButtons(''))),
      selected ? panel(selected.profile.name + ' — Return Credits', h('strong', {}, money(selected.credits.available) + ' available'), h('p', {}, money(selected.credits.reserved) + ' reserved for pending orders'),
        button('Record customer return', () => edit('credit-return', { memberId: selected.id, customerName: selected.profile.name, lines: program.items.filter(i => i.status === 'active').map(i => ({ id: i.id, version: i.version, name: i.name, cents: i.cents, qty: 0 })), confirmed: false }), { class: 'ms-primary', disabled: !program.enabled || !program.items.some(i => i.status === 'active' && i.cents > 0) }),
        button('Correct balance', () => edit('credit-adjust', { memberId: selected.id, direction: 'add', dollars: '', reason: '', confirmed: false }), { class: 'ms-secondary' }),
        [...transactions].reverse().map(t => h('article', { class: 'ms-audit' }, h('strong', {}, t.kind + ' · ' + money(t.amount)), h('p', {}, t.description), h('p', {}, stamp(t.at) + ' · ' + (t.actor?.name || 'Order checkout')),
          ['earned', 'adjusted'].includes(t.kind) && !program.transactions.some(r => r.reversalOf === t.id) ? button('Reverse this transaction', () => edit('credit-reverse', { memberId: selected.id, transactionId: t.id, reason: '', confirmed: false }), { class: 'ms-secondary' }) : null)),
        data.orders.filter(o => o.customer?.memberId === selected.id && o.returnCredit?.status === 'reserved').map(o => h('div', {}, h('p', {}, o.orderNumber + ' · ' + money(o.creditApplied) + ' reserved · pickup deadline ' + stamp(o.pickupDeadline)),
          Date.parse(o.pickupDeadline) < Date.parse(data.now) ? button('Review expired reservation', () => edit('credit-expire', { orderId: o.id, orderVersion: o.version, reason: '', confirmed: false }), { class: 'ms-secondary' }) : h('p', {}, 'To cancel an abandoned order, use Orders → Update fulfillment → Canceled.')))) : null);
  }
  const commentSelection=new Set();
  function comments() {
    const all=data.management.comments;for(const id of commentSelection)if(!all.some(c=>c.id===id))commentSelection.delete(id);
    const items=all.filter(c=>(filter==='all'||c.status===filter)&&[c.name,c.body].join(' ').toLowerCase().includes(search.toLowerCase()));
    const selected=()=>all.filter(c=>commentSelection.has(c.id));
    const update=()=>{const n=document.querySelector('[data-comment-selection]');if(n)n.textContent=selected().length+' selected';};
    return h('div',{},h('h1',{},'Customer Comments'),h('div',{class:'ms-chips'},['all','pending','approved','hidden','spam'].map(v=>button((v==='all'?'All':v[0].toUpperCase()+v.slice(1))+' ('+all.filter(c=>v==='all'||c.status===v).length+')',()=>{filter=v;render();},{'aria-pressed':filter===v}))),
      h('form',{onsubmit:e=>{e.preventDefault();render();}},field('Search comments',search,v=>search=v,{type:'search'}),h('button',{type:'submit',class:'ms-secondary'},'Search')),
      h('div',{class:'ms-actions'},h('label',{class:'field'},h('input',{type:'checkbox','aria-label':'Select all visible comments',checked:items.length>0&&items.every(c=>commentSelection.has(c.id)),onchange:e=>{for(const c of items)e.target.checked?commentSelection.add(c.id):commentSelection.delete(c.id);render();}}),'Select All'),h('span',{'data-comment-selection':true,role:'status'},selected().length+' selected'),button('Mark Selected as Spam',()=>moderateComments(selected(),'spam'),{class:'ms-secondary',disabled:busy}),button('Delete Selected',()=>moderateComments(selected(),'delete'),{class:'ms-secondary',disabled:busy})),
      items.map(c=>h('article',{class:'ms-panel rr-studio-card',style:{overflowWrap:'anywhere'},'data-studio-key':'comment:'+c.id},h('label',{class:'field'},h('input',{type:'checkbox','aria-label':'Select comment by '+c.name,'data-studio-key':'comment-select:'+c.id,checked:commentSelection.has(c.id),onchange:e=>{e.target.checked?commentSelection.add(c.id):commentSelection.delete(c.id);update();}}),h('span',{style:{fontFamily:'var(--studio-serif,Georgia,serif)',fontSize:'var(--studio-title,22px)'}},c.name)),pill(c.status==='pending'?'Pending':c.status),h('p',{},c.body),h('p',{class:'ms-note'},stamp(c.created_at)),h('div',{class:'ms-actions'},button('Approve comment',()=>moderateComments([c],'approved'),{class:'ms-primary',disabled:busy||c.status==='approved'}),button('Hide comment',()=>moderateComments([c],'hidden'),{class:'ms-secondary',disabled:busy||c.status==='hidden'}),button('Mark as Spam',()=>moderateComments([c],'spam'),{class:'ms-secondary',disabled:busy||c.status==='spam'}),button('Restore to Pending',()=>moderateComments([c],'pending'),{class:'ms-secondary',disabled:busy||c.status==='pending'}),button('Delete Comment',()=>moderateComments([c],'delete'),{class:'ms-secondary',disabled:busy})))),!items.length?empty('No matching comments.'):null);
  }
  async function moderateComments(items,status){
    if(!items.length){notify('Select at least one comment.');return;}
    if(status==='delete'&&!confirm('Permanently delete '+items.length+' comment'+(items.length===1?'':'s')+'? This cannot be undone.'))return;
    const body={items:items.map(c=>({id:c.id,version:c.version})),...status==='delete'?{action:'delete',confirmDelete:true}:{status}};
    if(await send('comment',body)){for(const c of items)commentSelection.delete(c.id);render();notify(status==='delete'?'Comments deleted.':'Comments updated.');}
  }
  function commentSettingsPanel(){
    const saved=data.management.settings.commentModeration||{enabled:true,requireApproval:true,spamProtection:true,flagLinksPhones:true,membersOnly:false,version:0,protectionReady:false},values=settingsDraft.commentModeration||clone(saved);
    const section=panel('Comment Moderation',check('Enable customer comments',values,'enabled'),check('Require approval before publishing',values,'requireApproval'),check('Enable automatic spam protection',values,'spamProtection'),check('Flag comments containing links or phone numbers',values,'flagLinksPhones'),check('Restrict comments to authenticated members of The Roost',values,'membersOnly'),h('p',{class:'ms-note'},saved.protectionReady?'Turnstile is configured.': 'Turnstile credentials are not configured. Protected submissions remain unavailable until the operator adds the site key and Worker secret.'),button('Save comment settings',async()=>{if(await send('comment-settings',{settings:values,settingsVersion:saved.version,ledgerVersion:data.ledgerVersion})){delete settingsDraft.commentModeration;render();}},{class:'ms-primary',disabled:busy}));section.addEventListener('change',()=>{settingsDraft.commentModeration=values;});return section;
  }
  let analyticsNode=null;
  function analyticsPage(){if(analyticsNode){analyticsNode.refresh();return analyticsNode}return analyticsNode=websiteAnalyticsDashboard({request});}
  let financialNode=null;
  function reports(){if(!financialNode)financialNode=financialDashboard({request,apiPrefix:initial.productionOwnerAccess?'/studio':''});else financialNode.refresh(data.ledgerVersion);return financialNode;}
  let giftNode=null,giftTarget=null;
  function openGifts(filter='all',cardId=''){giftTarget={filter,cardId};go('Gift Cards');}

  function gifts(){if(!giftNode)giftNode=giftStudio({request,workspace,openOrder:id=>go('Orders',id),openContent:()=>{weeklyContentPath='/gift-cards-content';go('Website Content')},openReports:()=>go('Sales Reports'),upload:async file=>{if(!['image/jpeg','image/png'].includes(file.type))throw Error('Choose a PNG or JPG template.');const optimized=await optimizeStudioPhoto(file);const image=await createImageBitmap(new Blob([Uint8Array.from(atob(optimized.data),c=>c.charCodeAt(0))],{type:optimized.mime})),canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;canvas.getContext('2d').fillStyle='#faf7f0';canvas.getContext('2d').fillRect(0,0,canvas.width,canvas.height);canvas.getContext('2d').drawImage(image,0,0);const uploaded=await request('/api/upload',{mime:'image/jpeg',data:canvas.toDataURL('image/jpeg',0.9).split(',')[1]});image.close();return{src:uploaded.src,width:canvas.width,height:canvas.height};}});else giftNode.refresh();if(giftTarget){const target=giftTarget;giftTarget=null;giftNode.openView(target);}return giftNode;}
  let libraryNode=null;
  function library(){if(!libraryNode)libraryNode=createMyLibrary({request});else libraryNode.refresh();return libraryNode;}
  function content() {
    queueMicrotask(()=>{if(!editing&&view==='Website Content')edit('content',clone(data.draft),true);});
    return h('div',{},h('h1',{},'Website Content'),h('p',{role:'status'},'Opening your website editor…'));
  }
  function settings() {
    let code = settingsDraft.code||'';
    let facebookUrl = settingsDraft.facebook ?? (data.published.business.facebookUrl || 'https://www.facebook.com/share/19KVTp3sPG/?mibextid=wwXIfr');
    const business = data.management.settings || { calendar: defaultCalendar(), payments: {} };
    const preferences = clone(settingsDraft.preferences||data.management.notifications.preferences);
    return h('div', {}, h('h1', {}, 'Settings'), panel('Weekly Ordering Schedule',h('p',{},'America/Indiana/Indianapolis · '+rrWeeklyDays[rrWeeklySettings({management:{settings:data.management.settings}}).open.day]+' '+rrWeeklySettings({management:{settings:data.management.settings}}).open.time+' through '+rrWeeklyDays[rrWeeklySettings({management:{settings:data.management.settings}}).close.day]+' '+rrWeeklySettings({management:{settings:data.management.settings}}).close.time),button('Edit weekly schedule',()=>edit('weekly-schedule',clone(rrWeeklySettings({management:{settings:data.management.settings}}))),{class:'ms-secondary'}),button('Edit ordering notices',()=>{weeklyContentPath='/weekly-ordering-notices';go('Website Content')},{class:'ms-secondary'})),menu('Payments', 'Settings/Payments'), menu('Studio Help Guide', 'Settings/Help'), menu('Customer Email', 'Settings/Email'), panel('Facebook', field('Facebook Page URL', facebookUrl, value => {facebookUrl=value;settingsDraft.facebook=value}, {type:'url',maxlength:2048}), button('Save Facebook link', async () => {if(await send('facebook-settings', {revision:data.revision,url:facebookUrl}, {successMessage:'Facebook link saved. All website Facebook links now use this address.'}))delete settingsDraft.facebook}, {class:'ms-primary',disabled:busy})),
      data.productionOwnerAccess ? panel('Owner access', h('p', {}, 'Signed in as ' + data.owner + '.'), h('p', {}, 'Use your own Cloudflare Access sign-in on each device. Contact the other owner or account administrator for account recovery.'), h('p', {}, 'Session ends ' + stamp(data.sessionExpiresAt) + '.')) : data.previewPinAccess ? panel('Studio access', h('p', {}, 'This device is remembered for up to 30 days. Use Lock Studio whenever you want the PIN required again on this device.'), h('p', {}, 'This shared testing PIN is temporary. Individual owner accounts can replace it before launch.')) : data.previewDirectAccess ? panel('Testing access', h('p', {}, 'Cloudflare Access remembers this browser. No separate Studio sign-in is needed.'), h('p', {}, 'Approved tester: ' + data.previewTesterEmail), h('p', {}, 'Testing session ends ' + stamp(data.previewAccessExpiresAt) + '. Re-verification is needed after expiry, logout, or clearing cookies.'), h('a', { onclick:async event=>{event.preventDefault();await pushControl?.disable();location.assign('/cdn-cgi/access/logout')}, href: '/cdn-cgi/access/logout', class: 'ms-secondary' }, 'Sign out of testing access')) : panel('Owner access', h('p', {}, 'Current sign-in: secure workspace access. Individual Descope owner accounts are not connected yet. The existing authentication has not been replaced.'), h('p', {}, 'Both owner accounts must be tested and approved before activation. Do not share private access keys in chat.'),
        h('a', { href: data.studioPath, class: 'ms-secondary' }, 'Studio link for this saved website'),
        field('Connection code from your other device', code, v => {code=v;settingsDraft.code=v}, { maxlength: 20, autocomplete: 'off' }), button('Review device connection', async () => {
          try { const r = await request('/api/device-review', { code }); if (confirm('Approve the browser showing this exact code for this saved website? Only approve a request you started.')) { await request('/api/device-approve', { code, requestId: r.requestId, confirmed: true }); notify('Device request approved. Finish connecting on that device.'); } }
          catch (e) { error = e.message; chrome(); }
        }, { class: 'ms-primary' })),
      panel('Business days', h('p', {}, 'Set business weekdays and closures for pickup deadlines. Existing orders keep their recorded deadlines.'), button('Edit business days', () => edit('business-settings', { calendar: clone(business.calendar || defaultCalendar()), closuresText: (business.calendar?.closures || []).join('\n') }), { class: 'ms-primary' })),
      commentSettingsPanel(),
      panel('Backup & data protection', h('p', {}, 'Download an owner-only business backup containing website revisions, orders, members, comments, and photos. It excludes sign-in credentials and recovery secrets. Keep downloads private.'),
        button('Download business backup', async () => { try { const backup = await request('/api/manage/export'); download('rise-roost-business-backup.json', JSON.stringify(backup)); notify('Business backup downloaded.'); } catch (e) { error = e.message; chrome(); } }, { class: 'ms-primary' }),
        h('p', { class: 'ms-note' }, 'Saved records are never removed automatically.')), 
      panel('Notifications', h('p', {}, 'Choose which in-app alerts appear in Needs Your Attention. Customer email has its own section in Settings. Save failures always remain visible.'),
        [['orders', 'New orders'], ['payments', 'Awaiting payment verification'], ['stock', 'Low stock'], ['pickups', 'Upcoming pickups'], ['comments', 'New comments'], ['errors', 'System alerts']].map(([key, label]) => field(label,preferences[key],value=>{preferences[key]=value;settingsDraft.preferences=clone(preferences)},{type:'checkbox'})),
        button('Save alert preferences', async () => {if(await send('notifications', { preferences }))delete settingsDraft.preferences}, { class: 'ms-primary' })),
      data.productionOwnerAccess ? h('a', { onclick:async event=>{event.preventDefault();await pushControl?.disable();location.assign('/cdn-cgi/access/logout')}, href: '/cdn-cgi/access/logout', class: 'ms-secondary' }, 'Sign out') : !data.previewDirectAccess ? button('Sign out', async () => { if (editing && !confirm('Sign out and discard the unsaved form?')) return; try { await request('/api/logout', {}); disposed = true; sessionStorage.removeItem(storageKey); location.reload(); } catch (e) { error = e.message; chrome(); } }, { class: 'ms-secondary' }) : null);
  }
  function emailSettings() {
    const ledgerVersion = data.ledgerVersion;
    const email = data.management.email, draft = emailDraft || { values: { enabled: email.enabled }, types: clone(email.types), ledgerVersion }, { values, types } = draft;
    const emailCheck = (label, object, key) => field(label, object[key], value => { object[key] = value; emailDraft = draft; }, { type: 'checkbox' });
    const labels = { received:'Order Received', verified:'Payment Confirmed', preparing:'Preparing', ready:'Ready for Pickup', canceled:'Order Canceled', forfeited:'Pickup Forfeited', test:'Studio test' };
    return h('div', {}, h('h1', {}, 'Customer Email'),
      panel('Resend connection', h('p', {}, email.configured ? 'Resend is configured. A test can check service acceptance.' : 'Resend is not configured. Ask the website operator to check the secure connection.'), h('p', {}, 'Sender: ' + email.sender), h('p', {}, email.active ? 'Customer notifications are available to customers who request them at checkout.' : 'Customer sending is disabled. Checkout and ordering have their own separate controls.'),
        !email.releaseEnabled ? h('p', { class:'ms-note' }, 'Initial release safety lock is on. After Danielle approves activation, the website operator must release this lock once. You can then manage notifications here.') : null,
        !email.freePlanConfirmed || !email.deliveryVerified ? h('p', { class:'ms-note' }, 'Before customer activation, the operator must confirm the free-plan allowance and an owner’s successful inbox test.') : null,
        h('p', {}, 'Service acceptance does not confirm inbox delivery. For questions, customers use Contact Danielle on the website; the sending address is not a monitored inbox.')),
      panel('Customer notifications', emailCheck('Enable customer email notifications', values, 'enabled'), Object.keys(types).map(k=>emailCheck(labels[k],types,k)),
        emailDraft && draft.ledgerVersion !== ledgerVersion ? h('p',{class:'ms-note'},'Email activity changed while you were choosing settings. Reload saved email choices and review them before saving.') : null,
        button('Save email settings', async ()=>{ const saved = await send('email-settings',{ ledgerVersion:draft.ledgerVersion, enabled:values.enabled, types }); if (saved) { emailDraft = null; render(); } }, { class:'ms-primary' }), button('Reload saved email choices', ()=>{ emailDraft = null; render(); },{class:'ms-secondary'}), h('p', { class:'ms-note' }, 'Only customers who explicitly request email updates receive them. Turning a type off cancels its waiting messages. Turning it back on applies to future events.')),
      panel('Send a test email', h('p', {}, email.testRecipient ? 'Tests go only to your signed-in owner address: ' + email.testRecipient : 'Sign in with your individual owner account to test.'),
        button('Send test to my owner address', ()=>{ if(confirm('Send one Studio test email to your own authorized owner address? Customer sending stays under its separate controls.')) send('email-test',{ledgerVersion,confirmed:true},{successMessage:'Owner test queued. Refresh delivery history to see the result, then check your inbox and spam folder.'}); },{class:'ms-primary',disabled:!email.configured || !email.testRecipient}), h('p',{class:'ms-note'},'One test per minute, up to five per hour. A test does not enable customer emails.')),
      panel('Recent email attempts', button('Refresh email history', ()=>refresh(),{class:'ms-secondary'}), email.attempts.length ? email.attempts.map(n=>h('div',{class:'ms-audit'},h('strong',{},(n.orderNumber || 'Owner test')+' · '+labels[n.event]),h('p',{},notificationLabels[n.status] || n.status),h('small',{},stamp(n.at)+' · '+n.attempts+' attempt(s)'+(n.errorCode ? ' · '+n.errorCode : '')),
        n.retryAt && ['failed','retry','quota_paused'].includes(n.status) ? h('p',{},'Retry after '+stamp(new Date(n.retryAt).toISOString())) : null,
        n.retryable ? button('Retry failed email',()=>{if(confirm('Retry this original notification? The same identifier and message are reused to prevent duplicates.'))send('email-retry',{ledgerVersion,notificationId:n.id,...(n.orderId?{orderId:n.orderId}:{}),confirmed:true});},{class:'ms-secondary'}) : null)) : empty('No emails have been attempted yet.'), h('p',{class:'ms-note'},'Temporary failures retry automatically while the message is safe to send. Accepted messages are never resent. Messages older than 23 hours need direct contact. Delivery is not automatically confirmed.')));
  }
  async function testPaymentLink(provider) {
    const popup = window.open('about:blank', '_blank'); if (popup) popup.opener = null;
    const response = await send('payment-test-start', { provider, paymentsVersion: paymentsVersion() }, { successMessage: 'Link test started. Check the recipient, then confirm here. Do not send money.' });
    if (!response) { popup?.close(); return; }
    const url = paymentDestination(provider, response.result.url);
    if (popup) { try { popup.location.replace(url); } catch { popup.close(); } }
  }
  function payments() {
    const saved = data.management.settings?.payments || {}, active = configuredPayments(data.management.settings);
    return h('div', {}, h('h1', {}, 'Payments'),
      panel('Cash at Pickup', h('label', { class: 'field' }, h('input', { type: 'checkbox', role: 'switch', 'aria-label': 'Allow Cash at Pickup', checked: data.management.settings?.cashPickupEnabled === true, disabled: busy, onchange: event => send('cash-settings', { enabled: event.target.checked, ledgerVersion: data.ledgerVersion }) }), 'Allow Cash at Pickup'), h('p', {}, 'Guests can select cash through their private order link. Member cash restrictions and the one-unresolved-cash-order limit still apply. Existing cash orders remain manageable when disabled. This does not activate online ordering.')),
      panel('Customer ordering', h('p', { role: 'status' }, data.productionOwnerAccess && (!data.checkoutEnabled || data.published.orderingPaused) ? 'Ordering remains paused. Payment links can be prepared before launch approval.' : Object.keys(active).length ? 'Ready — an enabled payment link has an owner-confirmed test.' : data.management.settings?.cashPickupEnabled === true ? 'Cash at Pickup is enabled. Customers choose it securely on their saved order.' : 'Ordering paused — save, enable and test at least one payment link.'), h('p', {}, 'Studio stays available while payment links are being set up. Payments are always verified manually by Danielle.')),
      Object.entries(providers).map(([provider,label]) => {
        const p = saved[provider] || {}, ready = !!active[provider], test = p.pendingTest;
        return panel(label, pill(!p.url ? 'Not configured' : !p.enabled ? 'Disabled' : ready ? 'Ready' : 'Test required'),
          p.url ? h('p', { style: { overflowWrap: 'anywhere' } }, p.url) : h('p', {}, 'No payment link saved.'),
          button(p.url ? 'Edit ' + label + ' link' : 'Add ' + label + ' link', () => edit('payment-settings', paymentFields(provider)), { class: 'ms-primary' }),
          p.url ? button((p.enabled ? 'Disable ' : 'Enable ') + label, () => send('payment-destination', { ...paymentFields(provider), enabled: !p.enabled, paymentsVersion: paymentsVersion() }), { class: 'ms-secondary', disabled: busy }) : null,
          button('Test ' + label + ' Link', () => testPaymentLink(provider), { class: 'ms-secondary', disabled: busy || !p.url }),
          p.tested?.at ? h('p', { class: 'ms-note' }, 'Last owner-confirmed test: ' + stamp(p.tested.at)) : null,
          test && test.url === p.url ? h('form', { onsubmit: e => { e.preventDefault(); return send('payment-test-confirm', { provider, testId: test.id, confirmed: testChecks.get(test.id) === true, paymentsVersion: paymentsVersion() }, { successMessage: 'Link test confirmed. No payment was sent or verified.' }); } },
            h('p', {}, 'Check the saved destination and correct business recipient. Do not send money for this test.'),
            h('a', { href: p.url, target: '_blank', rel: 'noopener noreferrer', class: 'ms-text' }, 'Open saved ' + label + ' test link'),
            field('I opened the ' + label + ' link and confirmed the correct business recipient', testChecks.get(test.id) || false, value => testChecks.set(test.id,value), { type: 'checkbox', required: true }),
            h('button', { type: 'submit', class: 'ms-primary', disabled: busy }, 'Confirm ' + label + ' Link Test')) : null);
      }), h('p', { class: 'ms-note' }, 'Use payment destinations approved for business sales. Link tests are owner confirmations of the destination, not proof of payment. Editing a link requires a new test.'));
  }
  function editForm() {
    const e = editing, v = e.values;
    if(e.type==='weekly-schedule')return form('Weekly Ordering Schedule',[h('p',{},'America/Indiana/Indianapolis. Opening is inclusive; closing is exclusive. Preparation lead times, approved pickup dates and capacity still apply.'),f('Opening day',v.open,'day',{choices:rrWeeklyDays.map((label,value)=>({label,value:String(value)}))}),f('Opening time',v.open,'time',{type:'time'}),f('Closing day',v.close,'day',{choices:rrWeeklyDays.map((label,value)=>({label,value:String(value)}))}),f('Closing time',v.close,'time',{type:'time'})],()=>send('weekly-ordering',{ledgerVersion:e.ledgerVersion,scheduleVersion:v.version,schedule:{open:{day:Number(v.open.day),time:v.open.time},close:{day:Number(v.close.day),time:v.close.time}}}),'Save weekly schedule');
    if (e.type === 'order-delete-first' || e.type === 'order-delete-final') {
      const final = e.type === 'order-delete-final';
      return form(final ? 'Final confirmation: Delete Order ' + v.orderNumber + '? This will remove the order from your active order list.' : 'Are you sure you want to delete Order ' + v.orderNumber + '?', [
        v.paid ? h('p', { class: 'ms-warning' }, 'This order has a recorded payment. Deleting it does not issue a refund. Payment and audit history will be preserved.') : null,
        h('p', {}, 'This is a soft deletion. The order can be restored from Deleted Orders.')
      ], async () => {
        if (!final) {
          const response = await send('order-delete-prepare', { id: v.orderId, orderVersion: v.orderVersion, confirmed: true }, { keepForm: true });
          if (response) edit('order-delete-final', { ...v, confirmationToken: response.result.confirmationToken });
        } else {
          const response = await send('order-delete', { id: v.orderId, orderVersion: v.orderVersion, confirmationToken: v.confirmationToken, confirmed: true, paymentAcknowledged: v.paid });
          if (response) go('Orders');
        }
      }, final ? 'Yes, Delete Order' : 'Continue');
    }

    if (['pickup-change','pickup-change-update'].includes(e.type)) {
      const review=()=>send(e.type,{date:v.date,eventId:v.eventId,eventVersion:v.eventVersion,orderIds:v.orders.map(o=>o.id),mode:v.mode,replacementDate:v.replacementDate,start:v.start,end:v.end,message:v.message,reason:v.reason,confirmed:v.confirmed,ledgerVersion:e.ledgerVersion});
      return form('Review Pickup Schedule Change', [h('p',{},'Original date: '+v.date+' · '+v.orderCount+' affected orders · '+v.customerCount+' customers'),h('p',{},v.openForBookings?'Original date currently allows new bookings.':'Original date is not currently open for new bookings.'),v.orders.map(o=>h('p',{},o.orderNumber+' · '+(o.customer?.name||'Guest')+' · '+fulfillmentLabels[o.status]+' · '+pickupArrangement(o))),v.manualReview?.length?h('p',{class:'ms-warning'},v.manualReview.length+' orders have existing communications or disputes requiring manual review.'):null,
        f('Internal reason',v,'reason',{choices:[{value:'unexpected',label:'Something unexpected came up.'},{value:'illness-family',label:'Illness or family emergency.'},{value:'other',label:'Other.'}]}),
        f('Pickup arrangement',v,'mode',{choices:[{value:'makeup',label:'Set a Makeup Date'},{value:'pending',label:'Date To Be Announced'}]}),f('Makeup pickup date (for Set a Makeup Date)',v,'replacementDate',{type:'date'}),f('Pickup start time',v,'start',{type:'time'}),f('Pickup end time',v,'end',{type:'time'}),f('Customer message',v,'message',{type:'textarea',required:true,maxlength:2000}),h('p',{},'Notifications: secure order pages and The Roost. No automated email or text service is enabled. Review the event contact list after saving.'),h('p',{},'The original date will close to new bookings. Makeup appointments do not open new customer bookings. Updating a notice preserves earlier responses in history and requires a new acknowledgement.'),check('I reviewed these orders, pickup arrangement and customer message and confirm the change',v,'confirmed')],review,'Confirm pickup schedule change');
    }
    if (e.type === 'cash-privilege') return form(v.allowed ? 'Restore cash privileges' : 'Disable cash privileges', [h('p', {}, 'This changes only Cash at Pickup. The member account, other payments and return credits remain available.'), f('Internal reason (optional)', v, 'reason', { maxlength: 500 })], () => send('cash-privilege', { ...v, ledgerVersion: e.ledgerVersion }), 'Save cash privilege');
    if (['cash-received', 'cash-unpaid'].includes(e.type)) return form(e.type === 'cash-received' ? 'Mark Cash Received' : 'Close as Unpaid / Not Picked Up', [h('strong', {}, 'Cash amount: ' + money(v.amount)), h('p', {}, e.type === 'cash-received' ? 'Confirm only after receiving the full cash amount shown. Reserved return credit will be finalized.' : 'Review the passed pickup deadline and resolve customer communications first. Reserved return credit will be released. This does not charge a fee or restrict the member.'), e.type === 'cash-unpaid' ? f('Review reason', v, 'reason', { required: true, minlength: 5, maxlength: 500 }) : null, check(e.type === 'cash-received' ? 'I received the full cash amount shown' : 'I confirm this unpaid pickup resolution', v, 'confirmed')], () => send(e.type, { id: v.orderId, orderVersion: v.orderVersion, amount: v.amount, reason: v.reason, confirmed: v.confirmed }), e.type === 'cash-received' ? 'Confirm Cash Received' : 'Confirm Close as Unpaid');
    if (e.type === 'credit-settings') return form('Return program settings', [
      h('p', {}, 'Enabling this program permits confirmed returns and member checkout redemption. It does not activate ordering. No credit expiration, cash redemption, transfer or automatic forfeiture policy is introduced.'),
      check('Enable return credits', v, 'enabled'), check('I reviewed applicable legal and accounting requirements for this program', v, 'termsReviewed'), check('I confirm this program change', v, 'confirmed')
    ], () => send('credit-settings', { ...v, ledgerVersion: e.ledgerVersion }), 'Save return program');
    if (e.type === 'credit-item') return form(v.id ? 'Edit return item' : 'Add return item', [
      f('Return item name', v, 'name', { required: true, maxlength: 80 }), f('Credit value ($)', v, 'dollars', { inputmode: 'decimal', required: true }),
      f('Eligibility', v, 'status', { choices: [{ value: 'active', label: 'Active — currently eligible' }, { value: 'inactive', label: 'Inactive — temporarily disabled' }, { value: 'retired', label: 'Retired — kept in history' }] }),
      h('p', {}, 'Values apply to future returns only. Choose Active to reactivate an inactive or retired item. Historical returns are always kept.'), check('I confirm the name, value and eligibility', v, 'confirmed')
    ], () => send('credit-item', { id: v.id, itemVersion: v.version, name: v.name, cents: dollarsToCents(v.dollars), status: v.status, confirmed: v.confirmed, ledgerVersion: e.ledgerVersion }), 'Save return item');
    if (e.type === 'credit-return') {
      const total = () => v.lines.reduce((sum, l) => sum + l.cents * (Number.isSafeInteger(l.qty) ? l.qty : 0), 0);
      const controls = v.lines.map(l => { const node = f(l.name + ' — ' + money(l.cents) + ' each', l, 'qty', { type: 'number', min: 0, max: 100, step: 1 }); node.querySelector('input').addEventListener('input', () => { const review = root.querySelector('#return-review-total'); if (review) review.textContent = 'Credit to add: ' + money(total()); }); return node; });
      return form('Record customer return', [h('h2', {}, v.customerName), controls, h('strong', { id: 'return-review-total' }, 'Credit to add: ' + money(total())), h('p', {}, 'Review the customer, accepted containers, quantities and total before confirming.'), check('I accepted these items and confirm this credit', v, 'confirmed')],
        () => send('credit-return', { memberId: v.memberId, lines: v.lines.filter(l => l.qty > 0).map(({ id, version, qty }) => ({ id, version, qty })), confirmed: v.confirmed, ledgerVersion: e.ledgerVersion }), 'Confirm return credit');
    }
    if (['credit-adjust', 'credit-reverse', 'credit-expire'].includes(e.type)) return form(e.type === 'credit-expire' ? 'Review expired reservation' : e.type === 'credit-reverse' ? 'Reverse return-credit transaction' : 'Correct return-credit balance', [
      h('p', {}, e.type === 'credit-expire' ? 'Check independent payment records and customer communications first. Confirmation cancels this expired unpaid order, releases its credit and inventory, and records your reason. It does not issue an external refund.' : 'Original transactions are retained. Corrections cannot reduce the available balance below zero or consume reserved credit.'),
      e.type === 'credit-adjust' ? [f('Correction direction', v, 'direction', { choices: [{ value: 'add', label: 'Add credit' }, { value: 'subtract', label: 'Reduce credit' }] }), f('Correction amount ($)', v, 'dollars', { inputmode: 'decimal', required: true })] : null,
      f('Recorded reason', v, 'reason', { required: true, minlength: 5, maxlength: 500 }), check('I reviewed the records and confirm this correction', v, 'confirmed')
    ], () => send(e.type, { memberId: v.memberId, transactionId: v.transactionId, id: v.orderId, orderVersion: v.orderVersion, ...(e.type === 'credit-adjust' ? { delta: dollarsToCents(v.dollars) * (v.direction === 'subtract' ? -1 : 1) } : {}), reason: v.reason, confirmed: v.confirmed, ledgerVersion: e.ledgerVersion }), 'Confirm correction');
    if (e.type === 'product-order') return rearrangeProducts();
    if (e.type === 'product') {
      const p = v.product, method = sellingMethod(p), dualLimits = inventoryMode(p) === 'legacy';
      v.categories ||= clone(data.published.productCategories || []);
      const setType = value => { p.productType = value; if (value === 'assortment') p.assortment ||= { requiredCount: 6, maxPerFlavor: 3, unitSingular: 'cookie', unitPlural: 'cookies', options: [] }; marked(); render(); };
      const setMethod = value => { p.sellingMethod = value; p.inventoryMode = value === 'preorder' ? 'production' : 'physical'; p.channel = value === 'in-store' ? 'store' : 'preorder'; p.soldOut = false; marked(); render(); };
      return form(p.name ? 'Edit product' : 'Add product', [f('Product name', p, 'name', { required: true, maxlength: 120 }), field('Product Type', p.productType || 'standard', setType, { choices: [{ value: 'standard', label: 'Standard Product' }, { value: 'assortment', label: 'Flight' }] }), f('Price ($)', v, 'dollars', { type: 'number', min: 0, max: 10000, step: '.01', required: true }),
        p.productType === 'assortment' ? flightConfiguration(p) : null,
        field('Selling method', method, setMethod, { choices: Object.entries(methodLabels).map(([value, label]) => ({ value, label })) }),
        method === 'preorder' ? f(dualLimits ? 'How many can I make per pickup?' : 'How many can I make?', p, 'capacity', { type: 'number', min: 0, max: 10000 }) : null,
        method !== 'preorder' || dualLimits ? f(method === 'in-store' ? 'How many are in the store?' : dualLimits ? 'How many are available in total?' : 'How many are available?', v, 'available', { type: 'number', min: 0, max: 10000 }) : null,
        h('p', { class: 'ms-note' }, 'Existing orders are already reserved. A quantity of zero shows Sold Out and keeps the product visible.'),
        method === 'preorder' ? panel('Which pickup dates are available?',
          data.management.pickups.filter(p => futurePickup(p) && isOrderingPickup(p) && !p.closed && localInstant(p.cutoffDate, p.cutoffTime) > Date.parse(data.now)).map(pickup => h('p', {}, pickupLabel(pickup))),
          !data.management.pickups.some(p => futurePickup(p) && isOrderingPickup(p) && !p.closed && localInstant(p.cutoffDate, p.cutoffTime) > Date.parse(data.now)) ? h('p', {}, 'No open pickup dates. Review closures and capacity in Calendar.') : null,
          h('p', {}, 'Pickup dates repeat automatically. Use Calendar for closures, special dates and quantity limits.'), button('Open pickup calendar', () => go('Calendar'), { class: 'ms-secondary' })) : null,
        hiddenProduct(p) ? h('p', { class: 'ms-warning' }, 'This product is hidden. Save changes, then use Show Product to display it again.') : null,
        productPhotos(p),
        f('Description', p, 'description', { type: 'textarea', maxlength: 6000 }),
        f('Ingredients (optional)', p, 'ingredients', { type: 'textarea', maxlength: 6000 }),
        f('Category', p, 'categoryId', { choices: [{ value: '', label: 'No category' }, ...v.categories.map(c => ({ value: c.id, label: c.name }))] }),
        button('+ Add Category', () => { const category = categoryName(v.categories); if (category) { v.categories.push(category); p.categoryId = category.id; marked(); render(); } }, { class: 'ms-secondary', disabled: busy }),
        p.category ? h('p', { class: 'ms-note' }, 'Previous category text (retained): ' + p.category) : null,
        h('p', { class: 'ms-note' }, 'New categories save with this product. Rename, remove or arrange categories in Products → Rearrange.'),
        method !== 'preorder' ? f('Low-stock warning at', p, 'lowStockThreshold', { type: 'number', min: 0, max: 10000 }) : null,
        p.productType !== 'assortment' ? [
        h('h3', {}, 'Varieties'), p.variants.map((variant, i) => h('div', { class: 'ms-two' }, f('Variety ' + (i + 1), variant, 'name', { required: true }), field('Additional price ' + (i + 1) + ' ($)', (variant.extra / 100).toFixed(2), value => { variant.extra = price(value); marked(); }, { type: 'number', min: 0, max: 10000, step: '.01' }), h('div', { style: { gridColumn: '1 / -1' } }, f('Ingredients for variety ' + (i + 1) + ' (optional)', variant, 'ingredients', { type: 'textarea', maxlength: 6000 })))),
        button('Add variety', () => { p.variants.push({ id: 'variety-' + id(), name: '', extra: 0 }); marked(); render(); }, { class: 'ms-secondary' })
        ] : null,
      ], () => { p.price = price(v.dollars); const availabilityEdited = v.available !== e.original.available || p.capacity !== e.original.product.capacity || sellingMethod(p) !== sellingMethod(e.original.product); p.soldOut = availabilityEdited ? false : !!e.original.product.soldOut; return send('product', { revision: e.revision, ledgerVersion: e.ledgerVersion, productCategories: v.categories, product: p, available: method === 'preorder' && !dualLimits ? undefined : v.available, confirmArchive: p.archived }); }, 'Save product live');
    }
    if (e.type === 'fresh-announcement') return form('Fresh at The Roost!', [
      f('Daily announcement', v, 'announcement', { type: 'textarea', maxlength: 240, placeholder: 'Fresh cookies available today!' }),
      h('p', { class: 'ms-note' }, 'Shown on the homepage and Shop. Leave it empty to remove the announcement.'),
      button('Clear announcement', () => { v.announcement = ''; marked(); render(); }, { class: 'ms-secondary' }),
    ], () => send('fresh-announcement', { announcement: v.announcement, revision: e.revision, ledgerVersion: e.ledgerVersion }), 'Save announcement live');
    if (e.type === 'calendar') {
      const p = v.pickup, associated = pickupOrders(p); p.dailyCapacity ??= p.capacity;
      return form('Pickup date', [associated.length ? h('div', { class: 'ms-warning', role: 'note' }, h('strong', {}, associated.length + ' existing order' + (associated.length === 1 ? '' : 's') + ' use this pickup.'), h('p', {}, 'Changes apply to new orders. Existing orders keep their original pickup details and pickup deadline. If the date or time changes, the original pickup closes to new orders and a new date is created. Contact customers through Orders to approve any new arrangement.'), associated.map(o => h('p', {}, o.orderNumber + ' · ' + (o.customer?.name || 'Guest customer') + ' · ' + pickupArrangement(o)))) : null,
        f('Pickup date', p, 'date', { type: 'date', min: data.management.today.range.start, required: true, disabled: v.existing }), clockField('Pickup start', p, 'start'), clockField('Pickup end', p, 'end'), h('p', { class: 'ms-note' }, 'Ordering follows the Ordering Deadlines settings in Calendar, in Indiana time.'), f('Pickup window order limit', p, 'capacity', { type: 'number', min: 0, max: 10000 }), f('Daily combined order limit', p, 'dailyCapacity', { type: 'number', min: 0, max: 10000 }), f('Special event name (optional)', p, 'event', { maxlength: 120 }), check('Show at Checkout (requires an approved week)', v, 'visible'), check('Close this pickup to new orders', p, 'closed'),
        h('h3', {}, 'How many can I make for this date?'), data.published.products.filter(p => !hiddenProduct(p) && sellingMethod(p) === 'preorder').map(product => field(product.name + ' units', p.productionLimits[product.id] ?? product.capacity, value => { p.productionLimits[product.id] = +value; marked(); }, { type: 'number', min: 0, max: 10000 })),
        associated.length ? check('I understand existing orders keep their original pickup details', v, 'confirmExistingOrders') : null,
      ], () => send('calendar-date', { revision: e.revision, ledgerVersion: e.ledgerVersion, pickup: p, visible:v.visible, confirmExistingOrders: v.confirmExistingOrders }), 'Save pickup live');
    }
    if(e.type==='pickup-group-change')return form('Change scheduled pickup',[h('p',{},'Only this pickup changes. Other scheduled pickups stay in place.'),v.requestedDate?h('p',{},'Requested: '+v.requestedDate+' '+v.requestedTime):null,f('Approved pickup window',v,'pickupId',{choices:[{value:'',label:'Choose a pickup'},...data.management.pickups.filter(p=>!p.closed&&futurePickup(p)).map(p=>({value:p.id,label:pickupLabel(p)}))],required:true}),f('Reason',v,'reason',{required:true,minlength:5,maxlength:500}),check('I confirm this scheduled pickup change',v,'confirmed')],()=>send('pickup-group',v),'Save scheduled pickup');
    if(e.type==='pickup-group-resolution')return form(v.action==='resolve-contact'?'Resolve pickup conversation':'Review scheduled pickup',[v.action==='resolve'?f('Resolution',v,'resolution',{choices:[{value:'reviewed',label:'Owner reviewed and resolved'},{value:'forfeited',label:'Owner reviewed forfeiture'}]}):null,f('Owner review and reason',v,'reason',{type:'textarea',required:true,minlength:5,maxlength:500}),check('I confirm this individual pickup decision',v,'confirmed')],()=>send('pickup-group',v),'Confirm pickup decision');
    if(e.type==='order-payment-method')return form('Correct payment method',[h('p',{},'This updates the recorded payment method only. It does not verify payment or send a customer email.'),f('Payment method',v,'method',{choices:[{value:'',label:'Select a payment method'},...Object.entries(providers).map(([value,label])=>({value,label})),{value:'cash_pickup',label:'Cash at Pickup'}]})],()=>send('order-payment-method',{id:v.orderId,orderVersion:v.orderVersion,method:v.method}),'Save payment method');
    if (e.type === 'payment') return form('Verify payment', [h('strong', {},'Full payment amount: '+money(v.amount)),h('p', {}, 'Confirm only after independently checking that you received the full order total. For Cash, confirm that you physically received the cash.'), f('Payment method', v, 'method', { choices: [...Object.entries(providers).map(([value,label]) => ({ value,label })), { value: 'cash_record', label: 'Cash' }] }), f('Transaction reference (optional)', v, 'evidence', { maxlength: 500 }), check('I independently confirmed receipt of the full payment', v, 'independentlyVerified')], () => send('verify-payment', { id: v.orderId, orderVersion: v.orderVersion, amount:v.amount, method: v.method, evidence: v.evidence, independentlyVerified: v.independentlyVerified }), 'Confirm Verify Payment');
    if (e.type === 'refund') return form('Record an external refund', [h('p', {}, 'Record a refund only after checking that it happened outside this website. This does not send money or change Square.'), f('Refund amount ($)', v, 'amount', { type: 'number', min: '.01', max: 10000, step: '.01', required: true }), f('Independent refund reference', v, 'evidence', { required: true, minlength: 5, maxlength: 500 }), f('Refund reason', v, 'reason', { required: true, maxlength: 500 }), check('I independently verified this refund', v, 'independentlyVerified')], () => send('refund', { id: v.orderId, orderVersion: v.orderVersion, amount: price(v.amount), evidence: v.evidence, reason: v.reason, independentlyVerified: v.independentlyVerified }), 'Record refund');
    if (e.type === 'payment-correction') return form('Correct a mistaken verification', [h('p', {}, 'Use only if the payment was marked verified by mistake. The original verification and receipt stay in the private audit history as voided records. This does not issue a refund or move money.'), f('Correction reason', v, 'reason', { required: true, minlength: 5, maxlength: 500 }), check('I checked independent records and confirm the verification was a mistake', v, 'independentlyChecked')], () => send('payment-correction', { id: v.orderId, orderVersion: v.orderVersion, reason: v.reason, independentlyChecked: v.independentlyChecked }), 'Void mistaken verification');
    if (e.type === 'status') return form('Update fulfillment', [f('Fulfillment status', v, 'status', { choices: [['pending', 'New'], ['preparing', 'Preparing'], ['ready', 'Ready for Pickup'], ['canceled', 'Canceled']].map(([value, label]) => ({ value, label })) }), f('Reason for cancellation / correction', v, 'reason', { maxlength: 500 }), check('I confirm this correction if the order is moving backward', v, 'confirmCorrection'), check('I confirm cancellation if Canceled is selected; no refund is processed', v, 'confirmCancellation'), check('Release this canceled order’s items back to available inventory', v, 'releaseInventory')], () => send('fulfillment', { id: v.orderId, orderVersion: v.orderVersion, status: v.status, reason: v.reason, confirmCorrection: v.confirmCorrection, confirmCancellation: v.confirmCancellation === true, releaseInventory: v.releaseInventory }), 'Save order status');
    if (e.type === 'reply') return form('Reply to customer', [f('Your reply', v, 'body', { type: 'textarea', required: true, maxlength: 2000 })], () => send('reply', { id: v.orderId, orderVersion: v.orderVersion, body: v.body }), 'Send reply');
    if (e.type === 'extension') return form('Approve New Pickup Time', [h('p', {}, 'Only an owner can approve this arrangement. The original schedule and customer request are retained.'), f('Approved pickup date', v, 'date', { type: 'date', required: true }), clockField('Approved pickup time', v, 'time'), check('I confirm this new pickup arrangement', v, 'confirmed')], () => send('approve-extension', { id: v.orderId, orderVersion: v.orderVersion, date: v.date, time: v.time, confirmed: v.confirmed }), 'Approve New Pickup Time');
    if (['contact-resolution','pickup-resolution','dispute'].includes(e.type)) return form(e.type === 'contact-resolution' ? 'Resolve conversation' : e.type === 'dispute' ? 'Payment dispute review' : 'Review pickup resolution', [h('p', {}, 'No money is transferred or refunded by this action. Forfeiture requires a passed deadline with no unresolved communication or dispute.'), e.type === 'pickup-resolution' ? f('Resolution', v, 'resolution', { choices: [{ value: 'reviewed', label: 'Owner reviewed and resolved' }, { value: 'forfeited', label: 'Owner reviewed forfeiture' }] }) : null, f('Owner review and reason', v, 'reason', { type: 'textarea', required: true, maxlength: 500 }), check('I confirm this owner-reviewed decision', v, 'confirmed')], () => send(e.type === 'contact-resolution' ? 'resolve-contact' : e.type === 'dispute' ? 'dispute' : 'resolve-pickup', { id: v.orderId, orderVersion: v.orderVersion, reason: v.reason, confirmed: v.confirmed, resolution: v.resolution, open: v.open }), 'Confirm decision');
    if (e.type === 'payment-settings') return form(providers[v.provider] + ' payment link', [
      f(providers[v.provider] + ' payment URL', v, 'url', { type: 'url', maxlength: 500, placeholder: 'Paste your business payment link' }),
      check('Enabled for customer payments', v, 'enabled'), check('This destination is approved for my business sales', v, 'businessConfirmed'),
      h('p', {}, 'Save the link, then use Test Link and confirm the correct recipient. An edited link needs a new test before checkout can use it.'),
    ], () => send('payment-destination', { ...v, paymentsVersion: e.paymentsVersion }), 'Save payment link');
    if (e.type === 'business-settings') return form('Business days', [
      h('h3', {}, 'Business days for pickup deadlines'), ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((name,day) => field(name, v.calendar.days.includes(day), checked => { v.calendar.days = checked ? [...v.calendar.days,day] : v.calendar.days.filter(d => d !== day); }, { type: 'checkbox' })),
      f('Closures (one YYYY-MM-DD date per line)', v, 'closuresText', { type: 'textarea', maxlength: 5000 }),
    ], () => send('settings', { ledgerVersion: e.ledgerVersion, calendar: { ...v.calendar, closures: v.closuresText.split(/\s+/).filter(Boolean) } }), 'Save business days');
    if (e.type === 'benefit') return form('Record return / credit', [f('Adjustment type', v, 'kind', { choices: [{ value: 'bottle_return', label: 'Bottles returned' }, { value: 'credit', label: 'Credit added (dollars)' }, { value: 'debit', label: 'Credit reduced (dollars)' }] }), f('Bottle quantity or credit dollars', v, 'amount', { type: 'number', min: '.01', step: '.01', required: true }), f('Reason / reference', v, 'reason', { required: true, maxlength: 500 })], () => send('benefit', { memberId: v.memberId, kind: v.kind, amount: v.kind === 'bottle_return' ? Number(v.amount) : price(v.amount), reason: v.reason }), 'Save member adjustment');
    if (e.type === 'content') return contentForm(e);
    return empty('Choose an existing form.');
  }
  let contentUploadStatus='';
  function contentForm(e){
    if(e.visualNode)return e.visualNode;e.visualBusy=false;
    const container=h('div',{},h('h1',{},'Website Content'),h('p',{role:'status'},'Opening the actual website…'));Object.defineProperty(e,'visualNode',{value:container,writable:true,configurable:true,enumerable:false});
    void(async()=>{try{const preview=await request('/api/preview',{revision:e.revision});const source=await request('/api/preview/'+preview.path.split('/').at(-1));const site=await request('/api/site');
      const editor=visualEditor({initialPath:weeklyContentPath||'/',draft:e.values,published:data.published,revision:e.revision,previewPath:preview.path,visibility:data.management.settings.websiteVisibility||{ourStory:false,version:0},onVisibilityChange:async(ourStory,visibilityVersion)=>{const result=await send('website-visibility',{ourStory,visibilityVersion},{keepForm:true,successMessage:'Our Story visibility saved. Story content is unchanged.'});if(!result)throw new Error(error||'Visibility save was not confirmed.');e.revision=result.revision;e.ledgerVersion=result.ledgerVersion;return result.management.settings.websiteVisibility;},settings:{...source.visualSettings,notificationsEnabled:site.notificationsEnabled,paymentDestinations:site.paymentDestinations},
        onDirty:(doc,dirty,working)=>{e.values=doc;e.visualBusy=working;marked();},onNotice:(message,problem)=>{if(problem){error=message;chrome();}else notify(message);},
        onSave:async(document,revision)=>{const result=await send('content',{revision,document,visualProductContent:true},{keepForm:true,successMessage:'Website draft saved.'});if(result){e.revision=result.revision;e.ledgerVersion=result.ledgerVersion;e.original=clone(result.draft);}else throw Object.assign(new Error(error||'The server did not confirm the save. Your draft is kept.'),{unconfirmed:!!pending});return result;},
        onPublish:async revision=>{const result=await send('publish',{revision,visualProductContent:true},{keepForm:true,successMessage:'Website content published.'});if(result){e.revision=result.revision;e.ledgerVersion=result.ledgerVersion;e.original=clone(result.draft);}else throw Object.assign(new Error(error||'The server did not confirm the save. Your draft is kept.'),{unconfirmed:!!pending});return result;},
        onUpload:async(file,progress)=>{progress('Optimizing your photo… Your original file is unchanged.');const optimized=await optimizeStudioPhoto(file);progress('Uploading optimized photo…');const photo=await request('/api/upload',{mime:optimized.mime,data:optimized.data});if(typeof photo?.src!=='string'||!/^\/api\/assets\/[a-f0-9]{48}$/.test(photo.src))throw new Error('The server did not confirm this photo.');return photo.src;}
      });container.replaceChildren(editor);
    }catch(problem){container.replaceChildren(h('p',{role:'alert'},problem.message),button('Retry website editor',()=>{e.visualNode=null;render();},{class:'ms-secondary'}));}})();return container;
  }
  async function lockStudio() {
    if (busy) return;
    marked(); busy = true; render();
    try { await request('/api/studio-pin/lock', {}); disposed = true; editing = null; pending = null; location.assign('/studio'); }
    catch (e) { error = 'Studio could not be locked. ' + e.message; busy = false; render(); }
  }
  function credentials() {
    if (!newAccessKey || initial.previewDirectAccess) return null;
    return panel('Save this workspace access privately', h('p', {}, 'These details belong only to this private test workspace. Store them in your password manager; they are not recovery for the original beta.'),
      h('input', { value: workspace, readonly: true, 'aria-label': 'Workspace ID' }), h('input', { type: 'password', value: newAccessKey, readonly: true, 'aria-label': 'Private access key', autocomplete: 'off' }),
      button('I saved these details', () => { newAccessKey = ''; render(); }, { class: 'ms-primary' }));
  }
  async function processMarketing() {
    if(marketingProcessing)return;
    marketingProcessing=true;
    try {
      for(let step=0;step<1200;step++) {
        const before=data.ledgerVersion;
        if(!await send('marketing-process',{ledgerVersion:data.ledgerVersion}))break;
        if(before===data.ledgerVersion)break;
        const m=data.management.marketing;
        if(m.syncError || !(m.syncRequested || (m.deliveries||[]).some(v=>['queued-review','assembling','queued-send'].includes(v.status)||v.resultsRequested)))break;
      }
    } finally {marketingProcessing=false;render();}
  }
  function marketing() {
    const m=data.management.marketing || {contacts:[],campaigns:[],templates:{}};
    const d=marketingDraft;
    return h('div',{},h('h1',{},'Marketing'),h('p',{},'Fresh from the Roost'),
      panel('Subscribers',h('p',{},m.contacts.filter(c=>c.status==='confirmed').length+' confirmed · '+m.contacts.filter(c=>c.status==='pending').length+' awaiting confirmation · '+m.contacts.filter(c=>c.status==='unsubscribed').length+' unsubscribed'),
        h('p',{},'Customers join voluntarily through a separate email signup. No customer addresses are imported.'),
        m.contacts.map(c=>h('article',{class:'ms-audit'},h('strong',{},c.email),h('p',{},c.status),c.status!=='unsubscribed'?button('Unsubscribe',()=>{if(confirm('Suppress this subscriber immediately?'))send('marketing-suppress',{ledgerVersion:data.ledgerVersion,contactId:c.id});},{class:'ms-secondary'}):null))),
      panel('Campaigns',h('p',{},m.sendingEnabled?'Campaign sending is enabled after final audience review and explicit confirmation.':'Marketing delivery is disabled. Drafts and previews are available. Live sending requires a verified Marketing connection, an accurate mailing address and Danielle’s separate approval.'),
        button('Create campaign',()=>{marketingDraft={template:'products',subject:'New Products',message:'',photo:''};render();},{class:'ms-primary'}),
        d?h('form',{onsubmit:async e=>{e.preventDefault();const saved=await send('marketing-draft',{ledgerVersion:data.ledgerVersion,...d});if(saved){marketingDraft=null;render();}}},
          f('Template',d,'template',{choices:Object.entries(m.templates).map(([value,label])=>({value,label}))}),f('Subject',d,'subject',{required:true,maxlength:150}),f('Message',d,'message',{type:'textarea',required:true,maxlength:12000}),
          f('Product photograph',d,'photo',{choices:[{value:'',label:'No photograph'},...(data.published.products || []).filter(p=>!p.placeholder).flatMap(p=>(p.images||[]).filter(i=>!i.src.endsWith('.svg')).map(i=>({value:i.src,label:p.name})))]}),
          h('button',{type:'submit',class:'ms-primary',disabled:busy},'Save draft'),button('Cancel',()=>{marketingDraft=null;render();},{class:'ms-secondary'})):null,
        m.campaigns.map(c=>h('article',{class:'ms-audit'},h('h3',{},c.subject),h('p',{},c.status+' · '+stamp(c.updatedAt)),button('Edit draft',()=>{marketingDraft={campaignId:c.id,template:c.template,subject:c.subject,message:c.message,photo:c.photo};render();},{class:'ms-secondary'}),
          h('details',{},h('summary',{},'Preview email'),h('iframe',{title:'Email preview: '+c.subject,sandbox:'',srcdoc:c.preview.html,style:{width:'100%',height:'620px',border:'1px solid #d8dfd2'}})),h('p',{},'Delivery results: '+((m.deliveries||[]).filter(v=>v.campaignId===c.id).map(v=>v.status).join(', ')||'no sending attempted.')),
          c.status==='draft'&&m.ownerTestEnabled?button('Review owner test',()=>{const recipient=prompt('Confirmed, opted-in owner email address',data.actor?.email||'');if(recipient)send('marketing-review',{ledgerVersion:data.ledgerVersion,campaignId:c.id,kind:'test',recipient});},{class:'ms-secondary'}):null,
          c.status==='draft'&&m.sendingEnabled?button('Review campaign audience',()=>send('marketing-review',{ledgerVersion:data.ledgerVersion,campaignId:c.id,kind:'campaign'}),{class:'ms-secondary'}):null))),
      panel('Delivery history and audience review',
        h('p',{},m.syncError?'Synchronization needs attention: '+m.syncError:'Subscriber sync: '+(m.syncedAt?stamp(m.syncedAt):'awaiting provider setup')),
        m.connectionReady?button('Synchronize and process pending work',()=>processMarketing(),{class:'ms-secondary',disabled:busy||marketingProcessing}):null,
        (m.deliveries||[]).map(v=>h('article',{class:'ms-audit'},h('h3',{},v.campaign.subject+' · '+(v.kind==='test'?'Owner test':'Campaign')),
          h('p',{},v.status+(v.providerStatus?' · Provider: '+v.providerStatus:'')+(v.error?' · '+v.error:'')+(v.resultsError?' · Results: '+v.resultsError:'')),
          h('p',{},'Sender: orders@rise-and-roost.com'),h('p',{},'Final audience ('+v.recipients.length+'): '+v.recipients.join(', ')),
          h('p',{},'Mailing address: '+v.address),
          v.broadcastId?h('p',{},'Provider broadcast: '+v.broadcastId):null,
          ['sending','unknown','checking','preparing'].includes(v.status)?h('p',{},'Processing or interrupted. Check provider results; a send is never retried automatically.'):null,
          v.status==='reviewed'&&(v.kind==='test'?m.ownerTestEnabled:m.sendingEnabled)?button(v.kind==='test'?'Confirm owner test':'Confirm campaign send',()=>{if(confirm('Send “'+v.campaign.subject+'” to exactly '+v.recipients.length+' reviewed recipient(s)?'))send(v.kind==='test'?'marketing-test':'marketing-send',{ledgerVersion:data.ledgerVersion,deliveryId:v.id,reviewToken:v.reviewToken,confirmed:true});},{class:'ms-primary',disabled:busy}):null,
          v.broadcastId?button('Refresh provider results',async()=>{if(await send('marketing-results',{ledgerVersion:data.ledgerVersion,deliveryId:v.id}))await processMarketing();},{class:'ms-secondary',disabled:busy||marketingProcessing}):null,
          v.providerResults?h('p',{},Object.entries(v.providerResults).map(([kind,recipients])=>kind+': '+recipients.length).join(' · ')):null))),
      panel('Sender details',h('form',{onsubmit:e=>{e.preventDefault();send('marketing-settings',{ledgerVersion:data.ledgerVersion,address:e.currentTarget.elements.address.value});}},h('label',{class:'field'},'Physical mailing address',h('textarea',{name:'address',maxlength:500},m.address || '')),h('button',{type:'submit',class:'ms-primary',disabled:busy},'Save address')),h('p',{},'Use the accurate physical mailing address required in every marketing email.')));
  }
  function render() {
    if(!backgroundPaint)queuedPaint=false;
    if (!data.management) { root.replaceChildren(h('main', { class: 'ms-loading' }, 'Opening Rise & Roost Website Studio…')); return; }
    const page = editing ? editForm() : view === 'Website Analytics' ? analyticsPage() : view === 'Gift Cards' ? gifts() : view === 'My Library' ? library() : view === 'Marketing' ? marketing() : view === 'Home' ? home() : view === 'Deleted Orders' ? deletedOrders() : view === 'Orders/Ready' ? readyList() : view === 'Orders/Kitchen' ? kitchen() : view === 'Orders' ? orders() : view === 'Products' ? products() : view === 'Products/Rearrange' ? rearrangeProducts() : view === 'Calendar/Weeks' ? pickupWeeks() : view === 'Calendar/Changes' ? scheduleChanges() : view === 'Calendar' ? calendar() : view === 'The Roost/Return Credits' ? returnCredits() : view === 'The Roost' ? members() : view === 'Website Content' ? content() : view === 'Customer Comments' ? comments() : view === 'Sales Reports' ? reports() : view === 'Settings/Email' ? emailSettings() : view === 'Settings/Help' ? helpGuide() : view === 'Settings/Payments' ? payments() : view === 'Settings' ? settings() : h('div', {}, h('h1', {}, 'More'), initial.productionOwnerAccess?pushSlot:null, secondary.map(label => menu(label, label)));
    if(page instanceof Element)page.dataset.studioKey='view:'+view+'|'+selection;
    stability.paint(h('div', { class: 'management' },
      h('aside', { class: 'ms-sidebar' }, h('a', { href: initial.studioPath, class: 'ms-brand' }, h('img', { src: '/assets/logo.webp', alt: 'Rise & Roost' }), h('span', {}, 'Rise & Roost', h('small', {}, 'Website Studio'))),
        h('nav', { 'aria-label': 'Studio navigation' }, [...primary.slice(0,3),'Gift Cards',...primary.slice(3)].filter(v => v !== 'More').flatMap(label => [button(label==='Gift Cards'?[navigationIcon('gift'),h('span',{},label)]:label, () => go(label), { 'aria-current': view === label || label==='Orders'&&view.startsWith('Orders/') ? 'page' : undefined }), label === 'Orders' ? button('↳ Kitchen Checklist',()=>go('Orders/Kitchen'),{class:'ms-subnav','aria-label':'Kitchen Checklist','aria-current':view==='Orders/Kitchen'?'page':undefined}) : label === 'Products' ? button('↳ Rearrange', () => go('Products/Rearrange'), { class: 'ms-subnav', 'aria-label': 'Rearrange products', 'aria-current': view === 'Products/Rearrange' ? 'page' : undefined }) : null]), h('details', { open: true }, h('summary', {}, 'More'), secondary.filter(label=>label!=='Gift Cards').map(label => button(label, () => go(label), { 'aria-current': view === label || label === 'Settings' && view.startsWith('Settings/') ? 'page' : undefined })))), h('a', { href: initial.publishedPath, target: '_blank', rel: 'noopener', class: 'ms-secondary' }, 'View website')),
      h('div', { class: 'ms-workspace' }, h('header', { class: 'ms-top' }, view === 'Home' && !editing ? null : h('nav', { class: 'ms-history', 'aria-label': 'Studio history' }, button([navigationIcon('home'), h('span', {}, 'Home')], () => go('Home'), { class: 'ms-history-button ms-history-home' }), button([navigationIcon('back'), h('span', {}, 'Back')], () => navigation.back(), { class: 'ms-history-button ms-history-back' })), h('div', { class: 'ms-mobile-brand' }, h('img', { src: '/assets/logo.webp', alt: '' }), h('strong', {}, 'Rise & Roost', h('small', {}, 'Website Studio'))),
        h('span', { id: 'management-connection', role: 'status', class: connected ? '' : 'offline' }, connectionLabel()), h('span',{id:'management-updates',role:'status',hidden:!queuedPaint,style:{fontSize:'13px'}},'New updates received. Your work is kept.'),button('Check connection', () => refresh(), { class: 'ms-text' }), initial.previewPinAccess ? button('Lock Studio', lockStudio, { class: 'ms-text' }) : null, initial.previewDirectAccess || initial.productionOwnerAccess ? h('a', { id: 'management-reopen', href: initial.studioPath, target: '_blank', rel: 'noopener', class: 'ms-text', hidden: connected }, reauth ? 'Sign in to Studio' : 'Reopen Studio') : null, pending && !busy ? button('Resolve previous save', cancel, { class: 'ms-text' }) : null),
        h('div', { id: 'management-error', role: 'alert', class: 'ms-error', hidden: !error }, error),
        h('main', { id: 'main-content', class: 'ms-main' }, credentials(), page)),
      h('nav', { class: 'ms-bottom', 'aria-label': 'Primary Studio navigation' }, primary.map(label => button(label, () => go(label), { 'aria-current': view === label || label==='Orders'&&view.startsWith('Orders/') || label === 'More' && (secondary.includes(view) || view.startsWith('Settings/')) ? 'page' : undefined })))),{view:view+'|'+selection,background:backgroundPaint});
    if (busy) for (const control of root.querySelectorAll('button,input,select,textarea')) control.disabled = true;
  }
  window.addEventListener('beforeunload', event => { if (stability.dirty() || view==='Settings'&&settingsDirty() || deadlineDirty() || pending || editing && (editing.type!=='content' || editing.visualBusy || JSON.stringify(editing.values)!==JSON.stringify(editing.original))) { event.preventDefault(); event.returnValue = ''; } });
  window.addEventListener('offline', () => { connected = false; error = 'You’re offline. Changes stay unsaved until the server confirms them.'; chrome(); });
  window.addEventListener('online', () => schedulePoll(150));
  window.addEventListener('pageshow', () => schedulePoll(150));
  window.addEventListener('pagehide', marked);
  window.addEventListener('focus', () => schedulePoll(150));
  document.addEventListener('visibilitychange',()=>{clearTimeout(pollTimer);if(!document.hidden)schedulePoll(150)});
  try { const target = decodeURIComponent(location.hash.slice(1)); const orderLink=/^Orders\/([a-f0-9-]{32,48})$/.exec(target);if(orderLink){view='Orders';selection=orderLink[1];}else if ([...primary, ...secondary, 'Orders/Ready', 'Orders/Kitchen', 'Products/Rearrange', 'Settings/Payments', 'Settings/Help', 'Settings/Email', 'The Roost/Return Credits', 'Deleted Orders'].includes(target)) view = target; } catch {}
  try { const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null'); if (saved?.type && ['product', 'calendar', 'content', 'payment-settings', 'fresh-announcement'].includes(saved.type)) { editing = saved; view = { product: 'Products', calendar: 'Calendar', content: 'Website Content', 'payment-settings': 'Settings/Payments', 'fresh-announcement': 'Products' }[saved.type]; } } catch {}
  try { const saved = JSON.parse(sessionStorage.getItem(pendingKey) || 'null'); if (/^[a-f0-9-]{32,48}$/.test(saved?.id || '')) pending = { id: saved.id, form: editing, formFingerprint: saved.formFingerprint, keepForm: saved.keepForm === true }; } catch {}
  navigation = studioHistory({ workspace, path: initial.studioPath, read: route, apply: applyRoute, canLeave, home: homeRoute, views: [...primary, ...secondary, 'Orders/Ready', 'Orders/Kitchen', 'Products/Rearrange', 'Settings/Payments', 'Settings/Help', 'Settings/Email', 'The Roost/Return Credits', 'Deleted Orders'] });
  function schedulePoll(delay=stability.idle()?STUDIO_IDLE_POLL_MS:STUDIO_ACTIVE_POLL_MS){
    clearTimeout(pollTimer);if(disposed||document.hidden)return;
    pollTimer=setTimeout(async()=>{if(!disposed&&!document.hidden&&!busy)await refresh(true,true);schedulePoll()},delay);
  }
  window.addEventListener('pagehide',()=>clearTimeout(pollTimer));
  render(); await refresh();schedulePoll();
}
