if(location.pathname==='/studio'||location.pathname.startsWith('/studio/'))try{sessionStorage.setItem('rr-analytics-studio','1')}catch{}
import{giftPage,giftView,giftProducts,giftCheckout}from'./gifts-public.mjs';
import{rrNavDecorate}from'./navigation-appearance.mjs';
import{rrWeeklyState,rrWeeklyBaked,rrWeeklyRestricted,rrWeeklyWording}from'./weekly-ordering.mjs';
import {storyContent,storyCSS} from './our-story.mjs';
import{visualPreview}from'./visual-source.mjs';
import{startVisualFrame}from'./visual-frame.mjs';
import{sampleOrder}from'./sample-state.mjs';
import {bound,pathValue,setText,sourceConcat,sourceAlias,sourceString,bindPhotoPresentation} from './visual-source.mjs';
import{rrMessage}from'./website-content.mjs';
import { rrText, rrFormat, rrSetDocument, rrFacebook, rrPolicy, previewMessages } from './website-content.mjs';
import { paymentSelection, savePaymentChoice, confirmedPaymentLink, revealPaymentFeedback } from './payment-selection.mjs?v=post-order-20261110';
import { subscriptionForm, subscriptionAction } from './subscribe.mjs';
import { checkoutContact } from './checkout-contact.mjs';
import {rrPickupOptions} from './pickup-groups.mjs';
import {checkoutPaymentPanel,checkoutFetch,checkoutHeaders,checkoutCall,checkoutHasPayment} from './checkout-payment.mjs';
import { confirmationEmailStatus } from './order-confirmation.mjs?v=no-refund-20261109';
import { dollarsToCents, centsToDollars } from './credit-money.mjs';
import { POLICY_VERSION, POLICY_TITLE, POLICY, providers } from './commerce.mjs?v=no-refund-20261109';
import { h, button, notify, request, guard } from "./dom.mjs";
import { money, localInstant, pickupLabel, orderByLabel } from "./model.mjs";
import { createCustomerExperience } from "./customer.mjs?v=customer-cleanup-20261109";
import { pickupLocation } from "./pickup-location.mjs";
import { sellingMethod } from './selling.mjs';
import {rrBasketDeadline,rrProductDeadline} from './ordering-deadlines.mjs';

const root = document.querySelector("#app");
if (!location.pathname.startsWith('/studio/preview/') && (
  location.pathname === "/studio" ||
  location.pathname.startsWith("/studio/")
)) {
  import("./studio.mjs?v=coordinated-20261107")
    .then((m) => m.start(root))
    .catch((e) => notify(e.message, true));
} else if (location.pathname.startsWith("/orders/")) {
  import("./tracking.mjs?v=coordinated-20261107").then((m) => m.start(root)).catch((e) => notify(e.message, true));
} else {
  let doc,
    revision = 1,
    availabilityRevision = 0,
    workspace = "",
    studioPath = "/studio",
    isPreview = false,
    prefix = "",
    path = "/",
    receipt,
    notificationsEnabled = false,
    checkoutEmail = "";
  let marketingSignupEnabled=false,giftPageNode,giftViewNode;
  const subscriptionPanel=location.pathname==='/subscribe'?subscriptionAction():null;
  let commerceEnabled = false, policyAccepted = false, productionMode = false, checkoutEnabled = true;
  let automaticCalendar = false, serverOffset = 0, calendarTimer;
  const calendarNow = () => Date.now() + serverOffset;
  let creditChoice = 0;
  let experience = false, customer, customerWorkspace = "", checkoutMode = "guest";
  let checkoutTouched = new Set(), checkoutMemberId = null, checkoutGuestChosen = false;
  let checkoutProfile = { name: "", email: "", phone: "" };
  let orderSubmitting = false, pickupSelectionNotice = false;
  const editing = new URLSearchParams(location.search).has("studio-preview");
  let storyOpen=false,storyScroll=0,storyLock=null,storyTrigger=null,ourStoryEnabled=false;
  const canShowStory=()=>visualPreview||ourStoryEnabled;
  if(!visualPreview&&typeof BroadcastChannel!=='undefined'){const updates=new BroadcastChannel('rr-website-visibility');updates.addEventListener('message',()=>void load(true).catch(error=>notify(error.message,true)));}
  document.head.append(h('style',{'data-our-story':true},storyCSS));
  function openOurStory(){if(!canShowStory())return;storyOpen=true;storyTrigger=document.activeElement;render();}
  function closeOurStory(){storyOpen=false;storyScroll=0;if(storyLock){Object.assign(document.body.style,storyLock.styles);window.scrollTo({top:storyLock.y,left:storyLock.x,behavior:'instant'});storyLock=null;}(storyTrigger?.isConnected?storyTrigger:root.querySelector('[data-our-story]'))?.focus({preventScroll:true});}
  function storyDialog(){
    if(!storyLock){storyLock={x:window.scrollX,y:window.scrollY,styles:{position:document.body.style.position,top:document.body.style.top,width:document.body.style.width,overflow:document.body.style.overflow}};Object.assign(document.body.style,{position:'fixed',top:-storyLock.y+'px',width:'100%',overflow:'hidden'});}
    const scroll=h('div',{class:'rr-story-scroll'},storyContent(doc)),dialog=h('dialog',{class:'rr-story-dialog','aria-labelledby':'rr-story-heading'},button('×',()=>dialog.close(),{class:'rr-story-close','aria-label':'Close Our Story'}),scroll);const backdrop=visualPreview?h('div',{class:'rr-story-editor-backdrop',onclick:()=>dialog.close()}):null;dialog.addEventListener('keydown',event=>{if(visualPreview&&event.key==='Escape'){event.preventDefault();dialog.close();}});dialog.addEventListener('close',()=>{backdrop?.remove();dialog.remove();closeOurStory();if(visualPreview&&path==='/about')parent.postMessage({type:'rr-visual-navigate',path:'/'},location.origin);});dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});return {dialog,scroll,backdrop};
  }
  let previewDocumentReceived = false;
  const match = location.pathname.match(
    /^\/(demo|preview|studio\/preview)\/([a-f0-9]{48})(.*)$/,
  );
  if (match) {
    prefix = "/" + match[1] + "/" + match[2];
    path = match[3] || "/";
    workspace = match[1] === "demo" ? match[2] : "";
    isPreview = match[1].endsWith("preview");
  } else path = location.pathname;
  let cart;
  try {
    cart = JSON.parse(localStorage.getItem("rr-beta-cart:" + prefix)) || {
      lines: [],
      pickupId: "",
      requestId: crypto.randomUUID(),
    };
  } catch {
    cart = { lines: [], pickupId: "", requestId: crypto.randomUUID() };
  }
  if(cart.checkoutDetails){const saved=cart.checkoutDetails;checkoutProfile=saved.profile||checkoutProfile;checkoutTouched=new Set(Object.keys(checkoutProfile).filter(k=>checkoutProfile[k]));policyAccepted=saved.policyAccepted===true;checkoutMode=saved.mode||'guest';checkoutGuestChosen=checkoutMode==='guest';creditChoice=saved.creditChoice||0;}
  if(cart.checkout)cart.checkout.busy=false;
  let paymentDestinations={},cashPickupEnabled=false,checkoutRefreshing=false;
  let analytics={page(){},basket(){},add(){},context(){}};
  if(!isPreview&&!editing)import('./website-analytics.mjs').then(m=>{analytics=m.websiteAnalytics();if(doc){analytics.page({path,cart,receipt});if(cart.lines.length)saveCart();}}).catch(()=>{});
  const saveCart = () => {
    analytics.basket(cart);
    cart.checkoutDetails={profile:checkoutProfile,policyAccepted,mode:checkoutMode,creditChoice};
    try {
      localStorage.setItem("rr-beta-cart:" + prefix, JSON.stringify(cart)); return true;
    } catch {
      notify(
        rrText("copy_82bd04289d00","Browser storage is unavailable. Keep this tab open until your demo request finishes."),
      ); return false;
    }
  };
  const link = (href, text, cls = "") =>
    h(
      "a",
      { href: href.startsWith("/") ? prefix + href : href, class: cls },
      text,
    );
  const navigate = (next) => { if(next==='/about'&&!visualPreview){openOurStory();return;}if(storyOpen)closeOurStory(); if(visualPreview){parent.postMessage({type:"rr-visual-navigate",path:next},location.origin);return;}
    path = next;
    receipt = null;
    history.pushState(
      {},
      "",
      prefix + path + (editing ? "?studio-preview=1" : ""),
    );
    render();
    window.scrollTo(0, 0);
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (
      !a ||
      a.getAttribute("href")?.startsWith("#") ||
      a.target ||
      a.hasAttribute("download") ||
      !["http:", "https:"].includes(new URL(a.href).protocol) ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      new URL(a.href).origin !== location.origin
    )
      return;
    const target = new URL(a.href).pathname;
    if (target.startsWith("/studio") || target.startsWith("/orders/")) return;
    if (prefix && !target.startsWith(prefix)) return;
    e.preventDefault();
    navigate(prefix ? target.slice(prefix.length) || "/" : target);
  });
  window.addEventListener("popstate", () => {
    path = prefix
      ? location.pathname.slice(prefix.length) || "/"
      : location.pathname;
    render();
  });
  window.addEventListener("message", (e) => {
    if (
      !editing ||
      e.origin !== location.origin ||
      e.source !== parent ||
      e.data?.type !== "studio-document"
    )
      return;
    doc = e.data.document;
    experience = !!e.data.customerExperienceEnabled;
    if (/^[a-f0-9]{48}$/.test(e.data.workspaceId || "")) workspace = e.data.workspaceId;
    ensureCustomer();
    previewDocumentReceived = true;
    path = e.data.path || "/";
    render();
  });
  const isFlight = product => product?.productType === 'assortment';
  const flightPrice = (product, variant) => isFlight(product) ? product.price : product.price + variant.extra;
  const flightKey = selections => Array.isArray(selections) ? JSON.stringify(selections.map(s => [s.optionId, s.qty]).sort((a,b) => String(a[0]).localeCompare(String(b[0])))) : '';
  const sameBasketLine = (a,b) => a.productId === b.productId && a.variantId === b.variantId && flightKey(a.selections) === flightKey(b.selections);
  const flightDrafts = new Map();
  function flightItems(product, selections) {
    return (Array.isArray(selections) ? selections : []).map(s => ({ optionId: s.optionId, qty: s.qty, name: product.assortment?.options.find(o => o.id === s.optionId)?.name || s.name || 'Unavailable flavor' }));
  }
  const flightSummary = (product, selections) => flightItems(product, selections).map(s => s.qty + ' × ' + s.name).join(', ');
  function flightIssue(product, selections) {
    if (!isFlight(product)) return selections === undefined ? '' : 'This product has changed. Remove it and add it again.';
    const c = product.assortment;
    if (!c || !Array.isArray(c.options)) return 'This flight is not available right now.';
    const chosen = selections === undefined ? [] : selections;
    if (!Array.isArray(chosen)) return 'Please edit your flight selections.';
    const seen = new Set(); let count = 0;
    for (const s of chosen) {
      const option = c.options.find(o => o.id === s.optionId);
      if (seen.has(s.optionId) || !Number.isInteger(s.qty) || s.qty < 1 || s.qty > c.requiredCount) return 'Please edit your flight selections.';
      if (!option?.enabled) return 'A selected flavor is no longer available. Please edit your flight.';
      if (s.qty > (c.maxPerFlavor ?? 3)) return "Choose no more than " + (c.maxPerFlavor ?? 3) + " of any one flavor.";
      seen.add(s.optionId); count += s.qty;
    }
    const remaining = c.requiredCount - count;
    if (remaining > 0) return 'Please select ' + remaining + ' more ' + (remaining === 1 ? c.unitSingular || 'cookie' : c.unitPlural || 'cookies') + ' to complete your flight.';
    if (remaining < 0) return 'Please select exactly ' + c.requiredCount + ' ' + (c.requiredCount === 1 ? c.unitSingular || 'cookie' : c.unitPlural || 'cookies') + ' for your flight.';
    if (seen.size < 2) return 'Please choose at least 2 different flavors to complete your flight.';
    return '';
  }
  if (!document.querySelector('style[data-flight-picker]')) document.head.append(h('style', { 'data-flight-picker': true }, `.flight-picker{margin:18px 0;padding:16px;border:1px solid #ccd5c5;border-radius:12px;background:#faf7f0;max-width:480px}.flight-picker h2{font-size:24px;margin:0 0 8px}.flight-counter{font-weight:600;color:#3e5946;margin:8px 0}.flight-progress{width:100%;height:9px;accent-color:#73866c;border:0;border-radius:10px;overflow:hidden;background:#e2e8dc}.flight-progress::-webkit-progress-bar{background:#e2e8dc}.flight-progress::-webkit-progress-value{background:#73866c}.flight-progress::-moz-progress-bar{background:#73866c}.flight-option{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid #e2e5da}.flight-flavor{min-width:0;overflow-wrap:anywhere}.flight-stepper{display:flex;align-items:center;gap:5px;flex:none}.flight-stepper button{width:44px;min-height:44px;padding:0;border:1px solid #b9c8b2;border-radius:7px;background:#f1f3ea;color:#3e5946;font-size:24px}.flight-stepper button:disabled{opacity:.35}.flight-stepper output{min-width:24px;text-align:center;font-weight:600}.flight-error{color:#8b3127;font-size:15px}.flight-picker>.primary-link{margin-top:14px;width:100%;min-height:46px}.flight-dialog{background:#faf7f0;color:#273c32;border:1px solid #ccd5c5;border-radius:14px;max-width:520px;width:calc(100% - 28px);max-height:90vh;padding:20px;overflow:auto}.flight-dialog::backdrop{background:rgba(20,30,20,.45)}.flight-dialog .flight-picker{padding:0;border:0;max-width:none}.flight-dialog-close{float:right;min-width:44px;min-height:44px;border:0;background:transparent;font-size:24px;color:#3e5946}.flight-dialog h2{margin-top:0;padding-right:36px}@media(max-width:600px){.flight-picker{padding:14px}.flight-option{gap:8px}.flight-flavor{font-size:16px}.flight-picker h2{font-size:22px}}`));
  function flightPicker(product, initial, onConfirm, label = rrText("copy_642f0f574bb5",'Add to basket'), onChange = () => {}, onViewPhoto = null) {
    const c = product.assortment, values = new Map((initial || []).map(s => [s.optionId, s.qty]));
    const options = [...c.options.filter(o => o.enabled || values.has(o.id))];
    for (const s of initial || []) if (!options.some(o => o.id === s.optionId)) options.push({ id: s.optionId, name: s.name || 'Unavailable flavor', enabled: false });
    const chosen = () => options.filter(o => (values.get(o.id) || 0) > 0).map(o => ({ optionId: o.id, qty: values.get(o.id), name: o.name }));
    const counter = h('p', { class: 'flight-counter', role: 'status', 'aria-live': 'polite' });
    const progress = h('progress', { class: 'flight-progress', max: c.requiredCount, value: 0, 'aria-label': rrText("copy_29f4aedbe973",'Flight selections') });
    const error = h('p', { class: 'flight-error', role: 'alert', hidden: true });
    const unavailable = soldOut(product) || !visibleProduct(product) || sellingMethod(product) === 'in-store' || !c.options.some(o => o.enabled);
    const controls = [];
    const update = () => {
      const total = [...values.values()].reduce((sum,q) => sum + q,0);
      setText(counter,rrMessage(rrFormat("copy_f39f81b0f6d0","{value1} of {value2} selected",[total,c.requiredCount]))); progress.value = Math.min(total, c.requiredCount);
      for (const control of controls) { const qty = values.get(control.option.id) || 0; control.output.textContent = String(qty); control.minus.disabled = qty === 0 || orderSubmitting; control.plus.disabled = unavailable || orderSubmitting || !control.option.enabled || qty >= (c.maxPerFlavor ?? 3) || total >= c.requiredCount; }
    };
    const change = (option, delta) => { const current = values.get(option.id) || 0, total = [...values.values()].reduce((n,q) => n+q,0); if (orderSubmitting || current + delta < 0 || delta > 0 && (unavailable || !option.enabled || current >= (c.maxPerFlavor ?? 3) || total >= c.requiredCount)) return; values.set(option.id,current+delta); error.hidden=true; onChange(chosen()); update(); };
    const rows = options.map(option => {
      const output = h('output', { 'aria-label': rrFormat("copy_168d8cf79c78","Quantity of {value1}",[option.name]) }, '0');
      const minus = button('−', () => change(option,-1), { 'aria-label': 'Remove ' + option.name });
      const plus = button('+', () => change(option,1), { 'aria-label': 'Add ' + option.name });
      controls.push({ option, output, minus, plus });
      return h('div', { class: 'flight-option' }, h('span', { class: 'flight-flavor' }, onViewPhoto && option.photo?.src ? button(bound(option,"name",option.name), () => onViewPhoto(option), { class: 'flight-flavor-photo-link', 'aria-label': 'View photo of ' + option.name }) : bound(option,"name",option.name), !option.enabled ? h('small', {}, rrText("copy_7304f6522cf7",' — unavailable')) : null), h('div', { class: 'flight-stepper' }, minus, output, plus));
    });
    const action = button(label, () => { const selections = chosen(), issue = flightIssue(product,selections); if (issue) { setText(error,rrMessage(issue));error.hidden=false; return; } onConfirm(selections); }, { class: 'primary-link', disabled: unavailable || ((isPreview || editing) && !visualPreview) || orderSubmitting });
    update();
    if(visualPreview&&['validation','maximum'].includes(visualState)){const issue=flightIssue(product,chosen());if(issue){setText(error,rrMessage(issue));error.hidden=false;}}
    return h('section', { class: 'flight-picker', 'aria-label': rrFormat("copy_0845a0a7c9d8","Choose flavors for {value1}",[product.name]) }, h('h2', {}, rrText("copy_7d8eabfcd845",'Choose your flavors')), h('p', { class: 'small-note' }, rrFormat("copy_0db44bd8a185","Choose {value1} {value2} to create your flight. Maximum {value3} per flavor.",[c.requiredCount,c.requiredCount === 1 ? c.unitSingular || 'cookie' : c.unitPlural || 'cookies',c.maxPerFlavor ?? 3])), counter, progress, rows, unavailable ? h('p', { class: 'availability-status' }, rrText("copy_7c05c8ac218e",'This flight is not available right now.')) : null, rrMessage(error), action);
  }
  function openFlightEditor(line, trigger) {
    if (orderSubmitting) return;
    const product = doc.products.find(p => p.id === line.productId); if (!isFlight(product)) return;
    const dialog = h('dialog', { class: 'flight-dialog', 'aria-label': rrFormat("copy_e9d99999faca","Edit {value1}",[product.name]) }, button('×', () => dialog.close(), { class: 'flight-dialog-close', 'aria-label': 'Close flight editor' }), h('h2', {}, bound(product,"name",product.name)));
    dialog.append(flightPicker(product, line.selections || [], selections => {
      if (orderSubmitting) return;
      if(checkoutHasPayment(cart.checkout)||cart.checkout?.busy){notify('Use Edit basket safely before changing a prepared payment checkout.',true);return;}
      const index=cart.lines.findIndex(item => sameBasketLine(item,line)); if(index<0) { dialog.close(); return; }
      const candidate={...cart.lines[index],selections:flightItems(product,selections)}, existing=cart.lines.find((item,i)=>i!==index&&sameBasketLine(item,candidate));
      if(existing && existing.qty+candidate.qty>99) { notify(rrText("copy_ccc08257b458",'Use no more than 99 flights with the same selection.'),true);return; }
      if(existing){existing.qty+=candidate.qty;cart.lines.splice(index,1);}else cart.lines[index]=candidate;
      cart.requestId=crypto.randomUUID();saveCart();dialog.close();render();setTimeout(()=>document.querySelector('[data-edit-flight="'+CSS.escape(existing?.lineId||candidate.lineId||'')+'"]')?.focus(),0);
    }, rrText("copy_86fad95ace97",'Save selections')));
    dialog.addEventListener('close',()=>{dialog.remove();trigger?.focus();},{once:true});dialog.addEventListener('click',event=>{if(event.target===dialog){const b=dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();}});
    document.body.append(dialog);dialog.showModal();dialog.querySelector('button')?.focus();
  }

  const weeklyState=()=>rrWeeklyState(doc.weeklyOrdering,calendarNow());
  const weeklyText=(key,fallback)=>rrWeeklyWording(rrText('copy_weekly_ordering_'+key,fallback),doc.weeklyOrdering,calendarNow());
  const browseAhead=p=>!doc.orderingPaused&&rrWeeklyBaked(p,doc)&&!weeklyState().open;
  const basketQuantity=p=>p?.basketAvailability?.quantityAvailable??p?.stock??0;
  const basketLineLimit=(p,line)=>Math.max(1,Math.min(99,basketQuantity(p)-cart.lines.filter(other=>other.productId===p.id&&!sameBasketLine(other,line)).reduce((n,other)=>n+other.qty,0)));
  const pickupUnavailable=(p,qty=1)=> p.giftCard?false:browseAhead(p)?qty>basketQuantity(p):!!p?.orderingAvailability&&!p.orderingAvailability.windows.some(w=>w.startAt>calendarNow()&&w.cutoffAt>calendarNow()&&w.quantityAvailable>=qty);
  const breadDeadlinePassed=p=>false;
  function kitchenNote(){
    if(document.querySelector('[data-kitchen-note]'))return;
    const previous=document.activeElement,close=button(weeklyText("button","Continue Browsing"),()=>{dialog.close();},{class:'primary-link'});
    const dialog=h('dialog',{class:'flight-dialog','data-kitchen-note':true,'aria-labelledby':'kitchen-note-title','aria-describedby':'kitchen-note-message'},
      h('h2',{id:'kitchen-note-title',style:{paddingRight:0}},weeklyText("title","A little note from our kitchen")),
      h('div',{id:'kitchen-note-message'},String(weeklyText("message","Our ordering window has closed for this week's freshly baked goodies, but we'll be opening orders again on {reopening}!\n\nYou're welcome to browse our shop and fill your basket with your favorites until then.\n\nThank you for supporting our little bakery. We look forward to baking something special for you!")).split(/\n\s*\n/).map(text=>h('p',{},text))),close);
    dialog.addEventListener('close',()=>{dialog.remove();if(previous?.isConnected)previous.focus();},{once:true});document.body.append(dialog);dialog.showModal();close.focus();
  }
  let addAvailabilityPending=false;
  const add = async (product, variant, qty = 1, selections) => {
    if(checkoutHasPayment(cart.checkout)||cart.checkout?.busy){navigate('/cart');notify('Use Edit basket safely before changing a prepared payment checkout. Your basket and contact details are retained.',true);return;}
    if (orderSubmitting||addAvailabilityPending) return;
    addAvailabilityPending=true;
    try{await load(true);}catch(error){notify('We could not confirm pickup availability. Your basket is unchanged. Please reconnect and try again.',true);return;}finally{addAvailabilityPending=false;}
    product=doc.products.find(p=>p.id===product.id);variant=product?.variants.find(v=>v.id===variant.id);
    const quantity=cart.lines.filter(l=>l.productId===product?.id).reduce((n,l)=>n+l.qty,0)+qty;
    if (!variant||!visibleProduct(product) || sellingMethod(product) === 'in-store' || soldOut(product)) {
      notify(rrText("copy_ad965340aa1b",'This item is unavailable for online ordering.'), true);
      return;
    }
    if(!product.giftCard&&(browseAhead(product)?quantity>basketQuantity(product):product.orderingAvailability?.policy&&!product.orderingAvailability.windows.some(w=>w.startAt>calendarNow()&&w.cutoffAt>calendarNow()&&w.quantityAvailable>=quantity))){
      notify(rrText("copy_ad965340aa1b",'This item is unavailable for online ordering.'),true);return;
    }
    if (isFlight(product)) {
      if (!selections) { navigate('/product/' + product.id); return; }
      const issue = flightIssue(product, selections); if (issue) { notify(issue, true); return; }
    }
    const candidate = { productId: product.id, variantId: variant.id, ...(isFlight(product) ? { selections: flightItems(product, selections) } : {}) };
    const rrAnalyticsBefore=cart.lines.reduce((n,l)=>n+l.qty,0);
    const prior = cart.lines.find(l => sameBasketLine(l, candidate));
    if (prior && isFlight(product) && prior.qty + qty > 99) { notify(rrText("copy_ccc08257b458",'Use no more than 99 flights with the same selection.'), true); return; }
    if (isFlight(product)) flightDrafts.delete(product.id);
    if (prior) prior.qty = Math.min(99, prior.qty + qty);
    else cart.lines.push({ ...candidate, qty, ...(isFlight(product) ? { lineId: crypto.randomUUID() } : {}) });
    cart.requestId = crypto.randomUUID();
    saveCart();
    if(cart.lines.reduce((n,l)=>n+l.qty,0)>rrAnalyticsBefore)analytics.add(product.id,cart.lines.reduce((n,l)=>n+l.qty,0)-rrAnalyticsBefore);
    notify(rrFormat("copy_a1ac2bc96d41","{value1} added to your basket.",[product.name]));
    render();
  };
  const img = (photo, cls = "") =>
    photo?.src
      ? h("img", {
          src: bound(photo,"src",photo.src),
          alt: photo.alt || "",
          class: cls,
          loading: "lazy",
          style: { objectPosition: `${photo.x ?? 50}% ${photo.y ?? 50}%` },
        })
      : h("div", { class: "photo-empty" }, rrText("copy_3cc474471d22","Photo coming soon"));
  // Only replace known starter copy in production; keep owner-authored content and demos intact.
  const productionCopy = {
    'Add the public email or contact channel you want your neighbors to use.': 'For help with an order, open your private order link and choose Contact Danielle.',
    'We would love to hear from you. Add your preferred public contact details in Studio.': 'Your private order page keeps your order questions and replies together.',
    'This is an isolated demo. No real purchases, payments, or fulfillment. Use sample information only. Danielle can replace this with approved terms and privacy copy.': 'Review the sales, cancellation and pickup policy above. For help with an order, choose Contact Danielle on your private order page.',
    'Select an available pickup window in your basket. Tuesday and Friday are editable sample defaults.': 'Select an available pickup window in your basket. Your confirmation and private order page show your pickup details.',
    'This beta only simulates requests. Nothing is charged or sent to the real store.': 'Placing a preorder saves your order before payment. Follow the payment instructions on your private order page. Danielle verifies payment independently.',
    'These are sample pickup and cancellation policies. No real order is placed. Please replace with your approved policies before a real launch.': 'See the sales, cancellation and pickup policy before placing your preorder. For order questions, choose Contact Danielle on your private order page.',
  };
  const customerCopy = text => productionMode && Object.hasOwn(productionCopy, text) ? productionCopy[text] : !experience ? text : text
    .replace(" This is our editable starter story — make it yours.", "")
    .replace(" All schedules shown are examples.", "")
    .replace(" Sample product and price.", "");
  const productCategoryName=p=>{const category=(doc.productCategories||[]).find(c=>c.id===p.categoryId);return category?bound(category,'name',category.name):'';};
  const customerVarieties=p=>p.variants.filter(v=>typeof v.name==='string'&&v.name.trim()&&!/^standard$/i.test(v.name.trim()));
  const hasVarietyChoices=choices=>new Set(choices.map(v=>v.name.trim().toLowerCase())).size>1;
  function card(p) {
    const varieties=customerVarieties(p);
    let selected = isFlight(p)?p.variants[0]:varieties[0]||p.variants[0];
    const inStore = sellingMethod(p) === 'in-store';
    const cardPrice = h("span", {}, money(flightPrice(p, selected)));
    return h(
      "article",
      { class: "product-card" },
      link(
        "/product/" + p.id,
        [
          img(p.images[0]),
          p.placeholder && !experience
            ? h("span", { class: "sample-photo" }, "Sample illustration")
            : null,
        ],
        "product-image",
      ),
      h(
        "div",
        { class: "product-info" },
        h(
          "small",
          {},
          inStore ? productCategoryName(p) : experience ? (soldOut(p) ? rrText("copy_885541125074",'Sold Out') : productCategoryName(p)) : [productCategoryName(p), productCategoryName(p) ? " · " : "", availabilityLabel(p)],
        ),
        link("/product/" + p.id, h("h3", {}, bound(p,"name",p.name))),
        inStore ? h('p', { class: 'fresh-description' }, bound(p,"description",customerCopy(p.description))) : null,
        h(
          "div",
          { class: "price-line" },
          cardPrice,
          link("/product/" + p.id, "↗", "round-link"),
        ),
        experience ? customer?.favoriteButton(p.id) : null,
        inStore ? h('p', { class: 'availability-status', 'data-availability': soldOut(p) ? 'sold-out' : 'in-store' }, availabilityLabel(p)) : experience ? h("div", { class: "quick-add" },
          !isFlight(p) && hasVarietyChoices(varieties) ? h("select", { "aria-label": rrFormat("copy_f39efe5129a7","Choose variety for {value1}",[p.name]), onchange: e => { selected = p.variants.find(v => v.id === e.target.value); cardPrice.textContent = money(p.price + selected.extra); } }, varieties.map(v => h("option", { value: v.id }, v.name + (v.extra ? " · +" + money(v.extra) : "")))) : null,
          button((soldOut(p)&&!breadDeadlinePassed(p)) ? rrText("copy_885541125074",'Sold Out') : isFlight(p) ? rrText("copy_5a55507e04c0",'Choose flavors') : rrText("copy_642f0f574bb5","Add to basket"), () => add(p, isFlight(p) ? p.variants[0] : selected), { class: "primary-link", disabled: (soldOut(p)&&!breadDeadlinePassed(p)) || ((isPreview || editing) && !visualPreview), "aria-label": (soldOut(p)&&!breadDeadlinePassed(p)) ? p.name + " is sold out" : isFlight(p) ? "Choose flavors for " + p.name : "Add " + p.name + " to basket" })) : null,
      ),
    );
  }
  const visibleProduct = p => !!p && p.active === true && !p.archived && !p.hidden;
  // Customer APIs already combine stock, per-date limits and reservations.
  const soldOut = (p) => p.soldOut === true || (browseAhead(p)?basketQuantity(p)<=0:!rrWeeklyBaked(p,doc)&&p.stock === 0);
  const availabilityLabel = (p) =>
    soldOut(p) ? rrText("copy_f9fdcb901b90",'Sold Out') : sellingMethod(p) === 'in-store' ? rrText("copy_49a9a11abae6",'Available in Store') : sellingMethod(p) === 'online' ? rrText("copy_a13cf1f337f9",'Available for Pickup') : doc.ui.preorder;
  document.head.append(h('style',{'data-home-header':true},".experience .site-header.rr-home-header{display:flex;justify-content:center}.experience .rr-home-header .brand{max-width:100%;justify-content:center}.experience .rr-home-header .brand img{width:75.6px;height:75.6px;flex-shrink:0}.experience .rr-home-header .brand span{font-size:29.9px}@media(max-width:760px){.experience .rr-home-header .brand img{width:52.8px;height:52.8px}.experience .rr-home-header .brand span{font-size:24.15px}}@media(max-width:360px){.experience .rr-home-header .brand img{width:43.2px;height:43.2px}.experience .rr-home-header .brand span{font-size:19.55px}}"));
  const shopRoute=()=>path==='/shop'||path.startsWith('/shop/category/');
  const shopCategories=()=> (doc.productCategories||[]).filter(category=>doc.products.some(p=>visibleProduct(p)&&p.categoryId===category.id));
  const selectedShopCategory=()=>shopCategories().find(category=>path==='/shop/category/'+encodeURIComponent(category.id))||null;
  function closeShopMenu(wrapper,focus=false){wrapper.querySelector('.rr-shop-categories').hidden=true;const control=wrapper.querySelector('.rr-shop-toggle');control.setAttribute('aria-expanded','false');if(focus)control.focus();}
  document.addEventListener('pointerdown',event=>{for(const menu of document.querySelectorAll('.rr-shop-nav'))if(!menu.contains(event.target))closeShopMenu(menu);},true);
  document.head.append(h('style',{'data-shop-category-navigation':true},'.experience .site-header nav{overflow:visible}.rr-shop-nav{position:relative}.site-header nav .rr-shop-toggle{display:inline-flex;align-items:center;gap:5px;font:inherit;color:var(--muted);background:transparent;border:0;padding:8px 0;min-height:44px;white-space:nowrap;cursor:pointer}.site-header nav .rr-shop-toggle.active{color:var(--ink);border-bottom:1px solid var(--green)}.rr-shop-chevron{font-size:11px}.rr-shop-categories{position:absolute;top:100%;left:0;z-index:30;min-width:190px;max-width:calc(100vw - 32px);max-height:60vh;overflow:auto;padding:6px;background:var(--paper);border:1px solid #d0d7c8;border-radius:var(--radius);box-shadow:0 6px 18px #273c3224}.rr-shop-categories[hidden]{display:none!important}.site-header nav .rr-shop-categories a{display:block;padding:12px;min-height:44px;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;border:0;border-radius:var(--radius);color:var(--ink)}.site-header nav .rr-shop-categories a:hover,.site-header nav .rr-shop-categories a:focus-visible,.site-header nav .rr-shop-categories a[aria-current=page]{background:#e1e7da;outline-offset:-2px}'));
  function shopNavigation(title){
    const selected=selectedShopCategory(),wrapper=h('div',{class:'rr-shop-nav'}),menu=h('div',{class:'rr-shop-categories',id:'rr-shop-categories',hidden:true,'aria-label':'Shop categories'});
    const control=button([title,h('span',{class:'rr-shop-chevron','aria-hidden':true},'⌄')],()=>{menu.hidden=!menu.hidden;control.setAttribute('aria-expanded',String(!menu.hidden));},{class:'rr-shop-toggle'+(shopRoute()||path.startsWith('/product/')?' active':''),'aria-expanded':false,'aria-controls':menu.id});
    for(const entry of [{href:'/shop',name:'All Products',id:''},...shopCategories().map(c=>({href:'/shop/category/'+encodeURIComponent(c.id),name:c.name,id:c.id}))]){const item=link(entry.href,entry.name);if(shopRoute()&&(selected?.id||'')===entry.id)item.setAttribute('aria-current','page');item.addEventListener('click',()=>closeShopMenu(wrapper));menu.append(item);}
    wrapper.append(control,menu);wrapper.addEventListener('keydown',event=>{if(event.key==='Escape'){closeShopMenu(wrapper,true);event.preventDefault();return;}const links=[...menu.querySelectorAll('a')];if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();menu.hidden=false;control.setAttribute('aria-expanded','true');const i=links.indexOf(document.activeElement),next=event.key==='Home'?0:event.key==='End'?links.length-1:event.key==='ArrowDown'?(i+1)%links.length:(i<0?links.length-1:(i-1+links.length)%links.length);links[next]?.focus();}});wrapper.addEventListener('focusout',event=>{if(!wrapper.contains(event.relatedTarget))closeShopMenu(wrapper);});return wrapper;
  }
  function categoryProducts(products) {
    const categories = doc.productCategories || [], known = new Set(categories.map(c => c.id));
    const unassigned = products.filter(p => !known.has(p.categoryId));
    return [categories.map(category => {
      const assigned = products.filter(p => p.categoryId === category.id);
      return assigned.length ? h('section', { class: 'shop-category', 'data-category-id': category.id, 'aria-label': category.name },
        h('h3', { class: 'shop-category-heading', style: { fontSize: '1.5rem', margin: '24px 0 16px' } }, bound(category,"name",category.name)),
        h('div', { class: 'product-grid' }, assigned.map(card))) : null;
    }), unassigned.length ? h('div', { class: 'product-grid', 'data-uncategorized': true, style: categories.some(c => products.some(p => p.categoryId === c.id)) ? { marginTop: '32px', paddingTop: '24px', borderTop: '1px solid #deded2' } : {} }, unassigned.map(card)) : null];
  }

  document.head.append(h('style',{'data-home-portrait':true},".rr-welcome-portrait-layout{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);column-gap:clamp(24px,4vw,56px);align-items:start;margin-bottom:24px}.rr-welcome-copy{min-width:0}.rr-welcome-portrait{box-sizing:border-box;margin:0;width:100%;max-width:430px;aspect-ratio:4/5;justify-self:end;align-self:start;border:10px solid var(--paper,#faf7f0);border-radius:10px;background:var(--paper,#faf7f0);box-shadow:0 4px 16px #273c3220;overflow:hidden}.rr-welcome-portrait img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 50%;border-radius:3px}@media(max-width:700px){.rr-welcome-portrait-layout{display:flex;flex-direction:column;gap:20px}.rr-welcome-copy,.rr-welcome-copy>.section-copy{display:contents}.rr-welcome-copy>.section-copy>h2{order:1;width:100%;margin-bottom:0}.rr-welcome-portrait{order:2;width:min(100%,320px);align-self:center}.rr-welcome-copy>.section-copy>.fresh-announcement{order:3;width:100%;margin:0}.rr-welcome-copy>.fresh-empty{order:4;width:100%;margin:0}}"));
  function freshSection(title = rrText("copy_56c94968ddda",'Fresh at The Roost!'), showAnnouncement = true, showCategories = false, category = null) {
    const products = doc.products.filter(p => visibleProduct(p) && sellingMethod(p) === 'in-store' && (!category || p.categoryId === category.id));
    const welcomeCopy=h('div', { class: 'section-copy' }, h('h2', { id: 'fresh-roost-heading' }, title),
      showAnnouncement && doc.freshAnnouncement?.trim() ? h('p', { class: 'fresh-announcement' }, bound(doc,"freshAnnouncement",doc.freshAnnouncement)) : null);
    const portrait=path==='/'&&doc.contentImages?.homePortrait;
    const emptyPortrait=path==='/'&&!portrait&&visualPreview&&document.documentElement.classList.contains('rr-edit-mode');
    const emptyCopy=(path!=='/'||typeof doc.contentCopy?.copy_d66bfd8ca1af==='string'||!products.length)?h('p',{class:'fresh-empty'},path==='/'?rrText("copy_d66bfd8ca1af",'Check back soon for fresh finds at the farm stand.'):rrText("copy_shop_seasonal_paragraph","I love changing up the menu with the seasons and bringing the flavors of each time of year into the kitchen! Fall brings pumpkin and warm spices, winter is filled with peppermint, cocoa, and cozy treats, while spring and summer will feature fresh fruit, citrus, and lighter flavors. It's fun to rotate in new creations, work with ingredients that are in season and readily available, and keep things fresh and exciting. Some favorites may return each year, while others will be special seasonal treats. There's always something new and delicious to look forward to!")):null;
    const welcome=portrait||emptyPortrait?h('div',{class:'rr-welcome-portrait-layout'},h('div',{class:'rr-welcome-copy'},welcomeCopy,emptyCopy),
      h('figure',{class:'rr-welcome-portrait'},emptyPortrait?button('Add Danielle’s Photo',()=>{},{'data-home-portrait-placeholder':true,style:{width:'100%',height:'100%',border:'0',background:'transparent',color:'inherit',font:'inherit',cursor:'pointer'}}):h('img',{src:pathValue(['contentImages','homePortrait'],portrait),alt:'Portrait of Danielle',loading:'lazy',decoding:'async'}))):welcomeCopy;
    return h('section', { class: 'site-section fresh-section fresh-at-roost', 'aria-labelledby': 'fresh-roost-heading' },
      h('div', { class: 'section-inner' }, welcome,
        products.length&&!portrait&&!emptyPortrait?emptyCopy:null,
        products.length ? showCategories ? categoryProducts(products) : h('div', { class: 'product-grid' }, products.map(card)) : portrait||emptyPortrait?null:emptyCopy));
  }
  // Fit can letterbox a photo inside its unchanged element. Round the photo edges,
  // rather than just the element's empty outer corners. One observer per homepage.
  let homepageCornerObserver;
  function roundHomepageImage(image){
    homepageCornerObserver?.disconnect();image.style.borderRadius='var(--radius)';
    const update=()=>{if(!image.isConnected||!image.naturalWidth||!image.clientWidth)return;let x=0,y=0;if(getComputedStyle(image).objectFit==='contain'){const scale=Math.min(image.clientWidth/image.naturalWidth,image.clientHeight/image.naturalHeight);x=Math.max(0,(image.clientWidth-image.naturalWidth*scale)/2);y=Math.max(0,(image.clientHeight-image.naturalHeight*scale)/2);}image.style.clipPath=`inset(${y}px ${x}px round var(--radius))`;};
    image.addEventListener('load',update,{once:true});homepageCornerObserver=new ResizeObserver(update);homepageCornerObserver.observe(image);update();
  }
  function renderSection(section, page) {
    if (section.hidden) return null;
    const s = h("section", {
      class: "site-section section-" + section.type,
      "data-section": section.id,
      style: {
        paddingTop: section.padding + "px",
        paddingBottom: section.padding + "px",
        color: section.color || "",
        backgroundColor: section.background || "",
        textAlign: section.align,
      },
    });
    const heading = h(
      section.type === "hero" ? "h1" : "h2",
      { style: { fontSize: `clamp(2rem,5vw,${section.fontSize}px)` } },
      bound(section,"title",section.title),
    );
    const copy = h(
      "div",
      { class: "section-copy" },
      h(
        "span",
        { class: "eyebrow" },
          section.type === "hero" ? bound(doc.business,"tagline",doc.business.tagline) : section.type === "faq" ? bound(doc.ui,"faqTitle",doc.ui.faqTitle) : page.id === "about" ? bound(doc.business,"story",doc.business.story) : "",
      ),
      heading,
      section.body ? h("p", {}, bound(section,"body",customerCopy(section.body))) : null,
    );
    if (experience && page.slug === "/" && section.type === "hero")
      copy.append(h("div", { class: "home-choices", "aria-label": rrText("copy_3016fb1df081","Welcome to Rise & Roost") },
        link("/shop", rrText("copy_f6dd852156cb","Start Shopping"), "primary-link"),
        link("/roost", rrText("copy_0a896aceb228","The Roost"), "secondary-button"),
        link("/comments", rrText("copy_bc53d5179480","Leave a Comment"), "secondary-button")));
    else if (["hero", "split", "cta"].includes(section.type))
      copy.append(link(section.link, bound(section,"button",section.button + "  ↗"), "primary-link"));
    if (section.type === "hero" || section.type === "split") {
      const visual = section.image
        ? h(
            "div",
            { class: "editorial-image" },
            h("img", { src: bound(section,"image",section.image), alt: section.alt || "" }),
          )
        : h(
            "div",
            { class: "hero-art" },
            h("img", {
              src: pathValue(["contentImages","homeBread"],doc.contentImages?.homeBread || "/assets/bread.svg"),
              alt: rrText("copy_38ee257d2f4a","Farmhouse bread illustration"),
            }),
            !experience ? h("div", { class: "art-label" }, bound(doc.ui,"heroStamp",doc.ui.heroStamp) || rrText("copy_91ce3c3ad86e","SLOW MADE. SOUL FED.")) : null,
            h(
              "div",
              { class: "hero-inset" },
              h("img", {
                src: pathValue(["contentImages","homeEggs"],doc.contentImages?.homeEggs || "/assets/eggs.svg"),
                alt: "Sample egg illustration",
              }),
              !experience ? h("span", {}, bound(doc.ui,"artCaption",doc.ui.artCaption) || rrText("copy_4e4c05e0fc2a","A taste of the everyday good.")) : null,
            ),
            !experience ? h(
              "span",
              { class: "sample-photo" },
              rrText("copy_8c20c66f58ac","Illustrated placeholders · Your photos go here"),
            ) : null,
          );
      if(page.slug==='/'&&section.type==='hero')roundHomepageImage(visual.firstElementChild);
      s.append(h("div", { class: "section-inner editorial" }, copy, visual));
    } else if (section.type === "products") {
      s.append(
        h(
          "div",
          { class: "section-inner" },
          copy,
          h(
            "div",
            { class: "product-grid" },
            doc.products.filter((p) => visibleProduct(p) && sellingMethod(p) !== 'in-store').map(card),
          ),
          !experience ? h("p", { class: "small-note" }, bound(doc.ui,"productNote",doc.ui.productNote)) : null,
        ),
      );
    } else if (section.type === "faq") {
      s.append(
        h(
          "div",
          { class: "section-inner narrow" },
          copy,
          section.items.map((item) =>
            h(
              "details",
              {},
              h("summary", {}, bound(item,"title",item.title)),
              h("p", {}, bound(item,"body",customerCopy(item.body))),
            ),
          ),
        ),
      );
    } else if (section.type === "gallery" || section.type === "cards") {
      s.append(
        h(
          "div",
          { class: "section-inner" },
          copy,
          h(
            "div",
            { class: "product-grid" },
            section.items.map((item) =>
              h(
                "article",
                {},
                item.image
                  ? h("img", {
                      class: "gallery-image",
                      src: bound(item,"image",item.image),
                      alt: item.alt || "",
                    })
                  : null,
                h("h3", {}, bound(item,"title",item.title)),
                h("p", {}, bound(item,"body",customerCopy(item.body))),
              ),
            ),
          ),
        ),
      );
    } else {
      s.append(h("div", { class: "section-inner narrow" }, copy));
      if (section.type === "visit")
        s.firstChild.append(
          h(
            "div",
            { class: "info-card" },
            h("h3", {}, bound(doc.business,"name",doc.business.name)),
            h("p", {}, bound(doc.business,"address",doc.business.address)),
            h("strong", {}, bound(doc.business,"hours",doc.business.hours)),
          ),
        );
      if (section.type === "contact")
        s.firstChild.append(
          h(
            "div",
            { class: "info-card" },
            h("h3", {}, bound(doc.ui,"contactTitle",doc.ui.contactTitle)),
            h("p", {}, bound(doc.ui,"contactBody",customerCopy(doc.ui.contactBody))),
            doc.business.email
              ? h(
                  "a",
                  { href: "mailto:" + doc.business.email },
                  bound(doc.business,"email",doc.business.email),
                )
              : h(
                  "p",
                  {},
                  productionMode ? rrText("copy_6d7fd59d881f","Use the private link in your order confirmation, or open your order from My Orders in The Roost.") : rrText("copy_82fe8728a28e","Public contact details are not configured in this demo."),
                ),
          ),
        );
    }
    if (editing && !visualPreview) {
      s.classList.add("editable-section");
      s.prepend(
        button(
          rrText("copy_91ba6b764f66","Edit this section"),
          () =>
            parent.postMessage(
              { type: "studio-select", sectionId: section.id, pageId: page.id },
              location.origin,
            ),
          { class: "edit-section" },
        ),
      );
      s.addEventListener("dblclick", (e) => {
        e.preventDefault();
        parent.postMessage(
          { type: "studio-select", sectionId: section.id, pageId: page.id },
          location.origin,
        );
      });
    }
    return s;
  }
  document.head.append(h('style', { 'data-flight-photos': true }, ".flight-photo-main{display:block;width:100%;padding:0;border:0;background:transparent;cursor:zoom-in;border-radius:inherit}.flight-photo-main .detail-image{display:block}.flight-photo-thumbnails{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.flight-photo-thumbnails button{min-width:52px;min-height:52px;padding:3px;background:transparent;border:2px solid transparent;border-radius:8px}.flight-photo-thumbnails button[aria-pressed=true]{border-color:#73866c}.flight-photo-thumbnails img{display:block;width:64px;height:64px;object-fit:cover;border-radius:4px}.flight-flavor-photo-link{background:transparent;border:0;padding:8px 0;min-height:44px;color:inherit;font:inherit;text-align:left;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.flight-photo-viewer{padding:20px;background:#faf7f0;color:#273c32;border:1px solid #ccd5c5;border-radius:12px;max-width:min(1200px,94vw);max-height:94vh;overflow:auto}.flight-photo-viewer::backdrop{background:rgba(20,30,20,.75)}.flight-photo-viewer h2{font-size:22px;margin:0 48px 12px 0}.flight-photo-close{float:right;border:0;background:transparent;color:inherit;font-size:28px;min-width:44px;min-height:44px}.flight-photo-full{display:block;width:auto;height:auto;max-width:100%;max-height:74vh;object-fit:contain;margin:0 auto 12px}.flight-photo-viewer>a{display:inline-block;padding:10px 0;color:#3e5946}.flight-photo-main:focus-visible,.flight-photo-thumbnails button:focus-visible,.flight-flavor-photo-link:focus-visible{outline:3px solid #73866c;outline-offset:3px}@media(max-width:600px){.flight-photo-thumbnails img{width:52px;height:52px}.flight-photo-viewer{padding:14px}}"));
  document.head.append(h('style',{'data-product-gallery':true},".rr-gallery-navigation{display:flex;align-items:center;justify-content:center;gap:16px;margin:10px 0}.rr-gallery-arrow{min-width:44px;min-height:44px;border:1px solid #c9d2bf;border-radius:7px;background:#faf7f0;color:#3e5946;font-size:28px;line-height:1;cursor:pointer}.rr-gallery-count{font-size:14px;color:#3e5946}.flight-gallery{min-width:0}.flight-photo-main{touch-action:pan-y}.flight-photo-thumbnails img{max-width:100%}"));
  function flightPhotoGallery(product) {
    const entries = product.images.map((photo, index) => ({ key: 'main-' + index, photo, label: index === 0 ? rrText("copy_6df3684bcca4",'Main photo') : 'Product photo ' + (index + 1) }));
    for (const option of product.assortment?.options || []) if (option.enabled && option.photo?.src) entries.push({ key: option.id, photo: option.photo, label: bound(option,"name",option.name) });
    if(!entries.length)return {element:img(null,'detail-image'),viewFlavor:()=>{}};
    let current = entries[0],ignoreClickUntil=0,countLabel=null;
    const large = img(current.photo, 'detail-image');
    const main = button(large, () => {if(Date.now()>=ignoreClickUntil)openPhoto();}, { class: 'flight-photo-main', 'aria-label': 'Enlarge ' + current.label + ' for ' + product.name });
    large.loading='eager';large.decoding='async';
    const thumbnails = [];
    const choose = entry => {
      if(countLabel)countLabel.textContent=(entries.indexOf(entry)+1)+' / '+entries.length;
      current = entry; large.src = entry.photo.src; large.alt = entry.photo.alt || entry.label + ' — ' + product.name;
      large.style.objectPosition = `${entry.photo.x ?? 50}% ${entry.photo.y ?? 50}%`;
      bindPhotoPresentation(large,entry.photo);
      main.setAttribute('aria-label', 'Enlarge ' + entry.label + ' for ' + product.name);
      for (const { entry: item, control } of thumbnails) control.setAttribute('aria-pressed', String(item.key === entry.key));
    };
    function openPhoto() {
      const close = button('×', () => dialog.close(), { class: 'flight-photo-close', 'aria-label': 'Close photo viewer' });
      const dialog = h('dialog', { class: 'flight-photo-viewer', 'aria-label': rrFormat("copy_2734fd5904a8","Photo viewer for {value1}",[product.name]) }, close,
        h('h2', {}, current.label), h('img', { class: 'flight-photo-full', src: bound(current.photo,"src",current.photo.src), alt: current.photo.alt || current.label + ' — ' + product.name }),
        h('a', { href: current.photo.src, target: '_blank', rel: 'noopener noreferrer' }, rrText("copy_f7bb6793f805",'Open full-size photo')));
      dialog.addEventListener('close', () => { dialog.remove(); main.focus(); }, { once: true });
      dialog.addEventListener('click', event => { if (event.target === dialog) { const b = dialog.getBoundingClientRect(); if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) dialog.close(); } });
      document.body.append(dialog); dialog.showModal(); close.focus();
    }
    const row = h('div', { class: 'thumbnails flight-photo-thumbnails', 'aria-label': rrText("copy_b8eb01bce905",'Product and flavor photos') }, entries.map(entry => {
      const control = button(img(sourceAlias(entry.photo,{ ...entry.photo, alt: entry.label })), () => choose(entry), { 'aria-label': 'View ' + entry.label, 'aria-pressed': String(entry === current), title: entry.label });
      thumbnails.push({ entry, control }); return control;
    }));
    choose(current);
    const step=delta=>choose(entries[(entries.indexOf(current)+delta+entries.length)%entries.length]);
    let start=null;
    if(entries.length>1){main.style.touchAction='pan-y';main.addEventListener('touchstart',event=>{const t=event.touches[0];start=event.touches.length===1?{x:t.clientX,y:t.clientY}:null;},{passive:true});main.addEventListener('touchend',event=>{if(!start)return;const t=event.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;start=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4){ignoreClickUntil=Date.now()+600;step(dx<0?1:-1);}},{passive:true});main.addEventListener('touchcancel',()=>start=null,{passive:true});}
    const status=countLabel=h('span',{class:'rr-gallery-count','aria-live':'polite'},'1 / '+entries.length);
    const prev=button('‹',()=>step(-1),{'aria-label':'Previous product photograph',class:'rr-gallery-arrow'}),next=button('›',()=>step(1),{'aria-label':'Next product photograph',class:'rr-gallery-arrow'});
    const container=h('div',{class:'flight-gallery','aria-label':'Product photographs'},main,entries.length>1?h('div',{class:'rr-gallery-navigation'},prev,status,next):null,entries.length>1?row:null);
    main.addEventListener('keydown',event=>{if(entries.length>1&&['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();step(event.key==='ArrowLeft'?-1:1);}});
    return { element:container, viewFlavor: option => { const entry = entries.find(item => item.key === option.id); if (entry) choose(entry); } };
  }

  // Disclosure content stays on the original product/variety/flavor records.
  document.head.append(h('style',{'data-ingredients':true},'.rr-ingredients{margin:0 0 24px}.rr-ingredients[hidden]{display:none}.rr-ingredients:not([hidden])+.detail-price{margin-top:0}.rr-ingredients-toggle{display:inline-flex;align-items:center;gap:8px;background:#3e5946;color:#fff;border:0;border-radius:5px;padding:8px 12px;min-height:40px;font-size:12px;letter-spacing:.08em;font-weight:600;cursor:pointer}.rr-ingredients-chevron{display:inline-block}.rr-ingredients-toggle[aria-expanded=true] .rr-ingredients-chevron{transform:rotate(180deg)}.rr-ingredients-body{padding-top:8px}.rr-ingredients-body p{white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0}.rr-ingredients-body p:last-child{margin-bottom:0}'));
  function productIngredients(product,getVariant){
    const body=h('div',{id:'ingredients-'+product.id,class:'rr-ingredients-body',hidden:true});
    const control=button(['INGREDIENTS',h('span',{class:'rr-ingredients-chevron','aria-hidden':true},'⌄')],()=>{body.hidden=!body.hidden;control.setAttribute('aria-expanded',String(!body.hidden));},{class:'rr-ingredients-toggle','aria-expanded':false,'aria-controls':body.id});
    const container=h('div',{class:'rr-ingredients'},control,body);
    function update(){const entries=[];if(product.ingredients?.trim())entries.push({record:product});if(isFlight(product)){for(const option of product.assortment.options)if(option.enabled&&option.ingredients?.trim())entries.push({record:option,label:option.name});}else{const variety=getVariant();if(variety?.ingredients?.trim())entries.push({record:variety,label:product.variants.length>1?variety.name:''});}container.hidden=!entries.length;if(container.hidden){body.hidden=true;control.setAttribute('aria-expanded','false');}body.replaceChildren(...entries.map(({record,label})=>h('div',{},label?h('strong',{},bound(record,'name',label)):null,h('p',{},bound(record,'ingredients',record.ingredients)))));}
    update();return {element:container,update};
  }
  function productDetail(id) {
    const p = doc.products.find((p) => p.id === id && visibleProduct(p));
    if (!p)
      return h(
        "main",
        { class: "section-inner empty-state" },
        h("h1", {}, rrText("copy_57d5d701789c","This item is unavailable.")),
        link("/shop", bound(doc.ui,"continue",doc.ui.continue)),
      );
    const photoGallery = flightPhotoGallery(p);
    const varieties=customerVarieties(p);
    let variant = isFlight(p)?p.variants[0]:varieties[0]||p.variants[0];
    const ingredients=productIngredients(p,()=>variant);
    const price = h(
      "div",
      { class: "detail-price" },
      money(flightPrice(p, variant)),
    );
    const select = h(
      "select",
      {
        "aria-label": doc.ui.variety || rrText("copy_8c5486fa0782","Variety"),
        onchange: (e) => {
          variant = p.variants.find((v) => v.id === e.target.value);
          price.textContent = money(p.price + variant.extra);
          ingredients.update();
        },
      },
      varieties.map((v) => h("option", { value: v.id }, bound(v,"name",v.name))),
    );
    const inStore = sellingMethod(p) === 'in-store';
    const action = inStore ? h('p', { class: 'availability-status', 'data-availability': soldOut(p) ? 'sold-out' : 'in-store' }, availabilityLabel(p)) : button(
      soldOut(p)&&!breadDeadlinePassed(p)
        ? rrText("copy_885541125074",'Sold Out')
        : bound(doc.ui,"add",doc.ui.add),
      () => add(p, variant),
      {
        class: "primary-link",
        disabled:
          soldOut(p)&&!breadDeadlinePassed(p) || ((isPreview || editing) && !visualPreview),
      },
    );
    return h(
      "main",
      { class: "section-inner product-detail" },
      h(
        "div",
        {},
        photoGallery ? photoGallery.element : img(p.images[0], "detail-image"),
        p.placeholder && !experience
          ? h(
              "p",
              { class: "small-note" },
              "Sample illustration · Replace with your own photo",
            )
          : null,
        photoGallery ? null : h(
          "div",
          { class: "thumbnails" },
          p.images.map((photo) =>
            button(img(photo), () => {
              const target = document.querySelector(".detail-image");
              target.src = photo.src;
              target.alt = photo.alt;
              target.style.objectPosition = `${photo.x}% ${photo.y}%`;
              bindPhotoPresentation(target,photo);
            }),
          ),
        ),
      ),
      h(
        "div",
        {},
        link("/shop", bound(doc.ui,"continue","← " + doc.ui.continue)),
        h("p", { class: "eyebrow" }, [productCategoryName(p), productCategoryName(p) ? " · " : "", availabilityLabel(p)]),
        h("h1", {}, bound(p,"name",p.name)),
        h("p", {}, bound(p,"description",customerCopy(p.description))),
        ingredients.element,
        price,
        !inStore && !isFlight(p) && hasVarietyChoices(varieties) ? h("label", { class: "field" }, bound(doc.ui,"variety",doc.ui.variety) || rrText("copy_8c5486fa0782","Variety"), select) : null,
        isFlight(p) && !inStore && !breadDeadlinePassed(p) ? flightPicker(p, flightDrafts.get(p.id) || [], selections => add(p, p.variants[0], 1, selections), rrText("copy_642f0f574bb5",'Add to basket'), selections => flightDrafts.set(p.id, selections), photoGallery.viewFlavor) : action,
        !inStore ? h("p", { class: "small-note" }, bound(doc.ui,"policy",customerCopy(doc.ui.policy)), productionMode ? [" ", link("/terms#order-policy", rrText("copy_e78d8fbf6ad8","Read the policy"))] : null) : null,
      ),
    );
  }
  let receiptPaymentPending = false, receiptRefreshPending = false, receiptPaymentError = "";
  async function receiptCall(method) {
    const url = new URL(receipt.trackingPath, location.origin);
    const response = await fetch(url.pathname.replace('/orders/', '/api/order-tracking/') + (method ? '/payment-method' : ''), {
      method: method ? 'POST' : 'GET', cache: 'no-store', keepalive: !!method,
      headers: { Authorization: 'Bearer ' + new URLSearchParams(url.hash.slice(1)).get('access'), ...(method ? { 'Content-Type': 'application/json' } : {}) },
      ...(method ? { body: JSON.stringify({ method }) } : {})
    });
    const result = await response.json();
    if (!response.ok || result.error) throw new Error(result.error || 'Unable to save your payment choice.');
    return result;
  }
  function chooseReceiptPayment(method,event){
    event.preventDefault();if(receiptPaymentPending)return;
    const handoff=method!=='cash_pickup'?window.open('about:blank','_blank'):null;if(handoff)handoff.opener=null;
    receiptPaymentPending=true;receiptPaymentError='';render();
    void(async()=>{try{const next=await savePaymentChoice(receipt,method,{openPayment:method!=='cash_pickup'});if(next.version>=receipt.version)receipt=next;if(method!=='cash_pickup'){const url=confirmedPaymentLink(next,method);if(!url)throw Error('The saved payment destination is unavailable.');if(handoff)handoff.location.href=url;else location.assign(url);}}catch(e){handoff?.close();receiptPaymentError='Your payment choice was not confirmed. No payment link was opened. '+e.message;}finally{receiptPaymentPending=false;render();requestAnimationFrame(()=>revealPaymentFeedback(root));}})();
  }
  async function refreshReceipt() {
    if (!receipt?.trackingPath || document.hidden || receiptPaymentPending || receiptRefreshPending) return;
    receiptRefreshPending = true;
    try {
      const next = await receiptCall();
      if (next.id === receipt.id && next.version >= receipt.version && JSON.stringify(next) !== JSON.stringify(receipt)) { receipt = next; receiptPaymentError = ""; render(); }
    } catch { /* Keep the saved receipt and private recovery link visible offline. */ }
    finally { receiptRefreshPending = false; }
  }
  setInterval(refreshReceipt, 5000);
  window.addEventListener('focus', refreshReceipt);
  window.addEventListener('online', refreshReceipt);
  document.addEventListener('visibilitychange', refreshReceipt);
  let orderRecoveryBusy=false,orderRecoveryError='';
  async function recoverOrderAttempt(){
    if(orderRecoveryBusy||!cart.orderAttempt)return;
    const attempt=cart.orderAttempt;orderRecoveryBusy=true;orderRecoveryError='';render();
    try{
      const confirmed=await checkoutFetch('/api/orders',attempt.body);
      if(cart.orderAttempt!==attempt)return;
      if(!confirmed?.id||!confirmed.trackingPath)throw new Error('The server did not confirm the order. Check again.');
      delete cart.orderAttempt;
      completeCheckout({order:confirmed,requestId:attempt.body.requestId,snapshot:attempt.body});
    }catch(error){
      orderRecoveryError=[400,404,409,422].includes(error.status)?'No order was saved for that attempt. Review your basket and try again. '+error.message:'Your order has not been confirmed. Check again when connected. '+error.message;
      if([400,404,409,422].includes(error.status)&&cart.orderAttempt===attempt){delete cart.orderAttempt;saveCart();notify(orderRecoveryError,true);}
    }finally{orderRecoveryBusy=false;render();}
  }
  function openCheckoutPolicy(){
    if(document.querySelector('dialog[data-checkout-policy]'))return;
    const previous=document.activeElement,policy=rrPolicy(doc,receipt);
    if(!document.querySelector('style[data-checkout-policy-style]'))document.head.append(h('style',{'data-checkout-policy-style':true},'.rr-checkout-policy-dialog{box-sizing:border-box;width:min(640px,calc(100vw - 32px));max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);padding:24px;border:1px solid #c9d2bf;border-radius:9px;background:#faf7f0;color:#263b30}.rr-checkout-policy-dialog::backdrop{background:#263b3080}.rr-checkout-policy-dialog h2{font:26px Georgia,serif;margin:0 40px 18px 0}.rr-checkout-policy-dialog .rr-policy-scroll{max-height:55vh;max-height:55dvh;overflow:auto;overscroll-behavior:contain;line-height:1.65;font-size:16px}.rr-checkout-policy-dialog .rr-policy-scroll p{margin:0 0 16px}.rr-checkout-policy-dialog button{min-height:44px;min-width:44px}.rr-policy-x{position:absolute;top:8px;right:8px;border:0;background:transparent;color:inherit;font-size:28px;cursor:pointer}.rr-policy-close{margin-top:18px}'));
    const dialog=h('dialog',{class:'rr-checkout-policy-dialog','data-checkout-policy':true,'aria-labelledby':'checkout-policy-title'},button('×',()=>dialog.close(),{class:'rr-policy-x','aria-label':'Close policy'}),h('h2',{id:'checkout-policy-title'},policy.title),h('div',{class:'rr-policy-scroll'},policy.paragraphs.map((paragraph,i)=>h('p',{},i===2?h('strong',{},paragraph):paragraph))),button('Close',()=>dialog.close(),{class:'secondary-link rr-policy-close'}));
    dialog.addEventListener('close',()=>{dialog.remove();if(previous?.isConnected)previous.focus();},{once:true});document.body.append(dialog);dialog.showModal();
  }
  function renderCart() {
    if (receipt)
      return h(
        "main",
        { class: "section-inner empty-state receipt", style: { paddingTop: "2rem", paddingBottom: "2rem" } },
        !experience ? h("span", { class: "eyebrow" }, "DEMO · NO PAYMENT") : null,
        h("h1", { style: { fontSize: "clamp(2rem, 6vw, 3rem)" } }, experience ? "Thank you for your order!" : bound(doc.ui,"simulated",doc.ui.simulated)),
        h("p", { class: "confirmation-number" }, rrFormat("copy_b97ce95d4fd0","Order number: {value1}",[receipt.orderNumber || receipt.id.slice(0, 10)])),
        !receipt.pickupGroups?.length ? h("p", {}, rrFormat("copy_9437421d2f4f","Scheduled pickup: {value1}",[pickupLabel(receipt.pickup)])) : null,
        experience ? pickupLocation({ pickupAddress: receipt.pickupAddress }) : null,
        !experience ? h(
          "p",
          {},
          bound(doc.ui,"orderBy",doc.ui.orderBy +
            ": " +
            orderByLabel(receipt.pickup)),
        ) : null,
        h('section', { 'aria-label': rrText("copy_21e8db3fe788",'Order summary') }, h('h2', { style: { fontSize: '1.5rem' } }, rrText("copy_4e4b491cbfc8",'Your order')),
          receipt.pickupGroups?.length ? receipt.pickupGroups.map(group=>h('section',{'data-pickup-group':group.id},h('h3',{},pickupLabel(group.pickup)),(group.lines||group.lineIndexes.map(index=>receipt.lines[index])).map(line=>h('p',{},`${line.qty} × ${line.name} (${line.variant}) · ${money(line.qty * line.unitPrice)}`)))) : receipt.lines.map(line => h('p', {}, `${line.qty} × ${line.name} (${line.variant}) · ${money(line.qty * line.unitPrice)}`)),
          h('strong', {}, rrFormat("copy_4e903e5a0137","Total: {value1}",[money(receipt.giftAppliedCents?receipt.subtotal:receipt.total)]))),
        commerceEnabled ? paymentSelection(receipt, chooseReceiptPayment, receiptPaymentPending, receiptPaymentError,next=>{if(next.version>=receipt.version)receipt=next;render();}) : null,
        receipt.creditApplied ? h('p', {}, rrFormat("copy_b80de60682cc","Subtotal: {value1} · Return credit: −{value2}",[money(receipt.subtotal),money(receipt.creditApplied)]) + rrText("copy_1a7ae45e3876",' · Remaining payment: ') + money(receipt.total)) : null,
        receipt.trackingPath ? h("p", {}, h("a", { href: receipt.trackingPath, class: "primary-link" }, "View & Manage Order")) : null,
        h('p', {class:'small-note',role:'status','data-confirmation-email':true}, confirmationEmailStatus(receipt)),
        link('/shop', 'Continue Shopping', 'secondary-button'),
        h('p', {class:'small-note'}, h('a',{href:'/terms#order-policy'},'Sales, cancellation & pickup policy')),
      );
    if(cart.orderAttempt)return h('main',{class:'section-inner empty-state'},h('h1',{},'Check your saved order'),h('p',{},'Your order request was sent, but its confirmation is still unknown. Check it before placing another order. Your basket and contact details are saved.'),orderRecoveryError?h('p',{role:'alert'},orderRecoveryError):null,button(orderRecoveryBusy?'Checking saved order…':'Check saved order',()=>void recoverOrderAttempt(),{class:'primary-link',disabled:orderRecoveryBusy}));
    const giftOnly=cart.lines.length>0&&cart.lines.every(l=>l.productId.startsWith('gift-'));
    let giftPanel;
    const checkoutProducts=checkoutHasPayment(cart.checkout)?cart.checkout.server.products||doc.products:doc.products;
    const lines = cart.lines
      .map((l) => ({
        ...l,
        p: checkoutProducts.find((p) => p.id === l.productId),
        v: checkoutProducts
          .find((p) => p.id === l.productId)
          ?.variants.find((v) => v.id === l.variantId),
      }))
      .filter((l) => l.p && l.v);
    const total = lines.reduce(
      (n, l) => n + l.qty * flightPrice(l.p, l.v),
      0,
    );
    const appliedCredit = !lines.some(l=>l.p.giftCard)&&checkoutMode === 'member' && customer?.member && customer.credits.enabled ? Math.min(creditChoice, customer.credits.available, total) : 0;
    const remainingDue = total - appliedCredit;
    const weeklyBlocked=rrWeeklyRestricted(doc,cart.lines,calendarNow());
    const invalidBasket = !(checkoutHasPayment(cart.checkout)) && (cart.lines.length !== lines.length || lines.some(l =>
      !visibleProduct(l.p) || sellingMethod(l.p) === 'in-store' || soldOut(l.p) || pickupUnavailable(l.p,lines.filter(x=>x.productId===l.productId).reduce((n,x)=>n+x.qty,0)) || !!flightIssue(l.p, l.selections) ||
      lines.filter(other => other.productId === l.productId).reduce((n, other) => n + other.qty, 0) > l.p.stock&&!(weeklyBlocked&&rrWeeklyBaked(l.p,doc))));
    const blockedItems = checkoutHasPayment(cart.checkout)?[]:cart.lines.filter(l => {
      const p = doc.products.find(p => p.id === l.productId);
      return !visibleProduct(p) || sellingMethod(p) === 'in-store' || soldOut(p) || pickupUnavailable(p,cart.lines.filter(x=>x.productId===l.productId).reduce((n,x)=>n+x.qty,0)) || !p.variants.some(v => v.id === l.variantId) || !!flightIssue(p, l.selections);
    });
    const checkoutLocked=checkoutHasPayment(cart.checkout)||cart.checkout?.busy===true;
    const reservedPickup=checkoutHasPayment(cart.checkout)&&cart.checkout.server.active&&cart.checkout.server.expiresAt>Date.now()?cart.checkout.server.pickup:null;
    if(reservedPickup)doc={...doc,pickups:[...doc.pickups.filter(p=>p.id!==reservedPickup.id),reservedPickup]};
    const pickupOptions=rrPickupOptions(doc,cart.lines.filter(l=>!l.productId.startsWith('gift-')),calendarNow());
    const eligiblePickups=reservedPickup?[reservedPickup]:pickupOptions.together;
    const pickupClosed=p=>!p||!eligiblePickups.some(option=>option.id===p.id);
    let pickupStateChanged=false;
    if(cart.pickupMode!=='separate'&&cart.pickupMode!=='together'){cart.pickupMode='together';pickupStateChanged=true;}
    if(!cart.pickupSelections||typeof cart.pickupSelections!=='object'||Array.isArray(cart.pickupSelections)){cart.pickupSelections={};pickupStateChanged=true;}
    const canSeparate=false;
    if(!orderSubmitting&&cart.pickupMode==='separate'&&!canSeparate){cart.pickupMode='together';pickupSelectionNotice=true;pickupStateChanged=true;}
    if(!orderSubmitting){
      for(const key of Object.keys(cart.pickupSelections)){
        const group=pickupOptions.groups.find(group=>group.id===key);
        if(!group||!group.pickups.some(p=>p.id===cart.pickupSelections[key])){delete cart.pickupSelections[key];pickupSelectionNotice=true;pickupStateChanged=true;}
      }
      if(cart.pickupId&&!eligiblePickups.some(p=>p.id===cart.pickupId)){cart.pickupId='';pickupSelectionNotice=true;pickupStateChanged=true;}
    }
    if(pickupStateChanged)saveCart();
    const separatePickups=cart.pickupMode==='separate'&&canSeparate;
    const choosePickup=(p,group)=>{
      if(orderSubmitting||checkoutLocked)return;
      pickupSelectionNotice=false;
      if(group)cart.pickupSelections[group.id]=p.id;else cart.pickupId=p.id;
      cart.requestId=crypto.randomUUID();saveCart();render();
      root.querySelectorAll('.pickup-date').forEach(card=>{if(card.dataset.pickupId===p.id&&(!group||card.dataset.pickupGroup===group.id))card.focus({preventScroll:true});});
    };
    const pickupButtons=(options,group)=>h('div',{class:'pickup-options',role:'group','aria-label':group?group.productIds.map(id=>checkoutProducts.find(p=>p.id===id)?.name).filter(Boolean).join(', '):doc.ui.pickup},options.map(p=>button(pickupLabel(p),()=>choosePickup(p,group),{class:'pickup-date','data-pickup-id':p.id,...(group?{'data-pickup-group':group.id}:{}),'aria-pressed':(group?cart.pickupSelections[group.id]:cart.pickupId)===p.id,disabled:orderSubmitting||checkoutLocked})));
    const pickupChoices=pickupButtons(eligiblePickups);
    const chosen=eligiblePickups.find(p=>p.id===cart.pickupId);
    const selectedGroups=pickupOptions.groups.map(group=>({...group,pickup:group.pickups.find(p=>p.id===cart.pickupSelections[group.id])}));
    const scheduleReady=giftOnly|| (separatePickups?selectedGroups.length>1&&selectedGroups.every(group=>group.pickup):!!chosen&&!pickupClosed(chosen));
    const pickupModeChoices=canSeparate?h('div',{class:'checkout-mode','aria-label':'Pickup options'},[['together','Pick up everything together'],['separate','Pick up items as they become available']].map(([mode,label])=>button(label,()=>{if(orderSubmitting||checkoutLocked)return;cart.pickupMode=mode;cart.requestId=crypto.randomUUID();pickupSelectionNotice=false;saveCart();render();},{class:cart.pickupMode===mode?'active':'','aria-pressed':cart.pickupMode===mode,disabled:orderSubmitting}))):null;
    const separateChoices=separatePickups?pickupOptions.groups.map(group=>h('section',{'data-checkout-pickup-group':group.id},h('h3',{},group.productIds.map(id=>checkoutProducts.find(p=>p.id===id)?.name).filter(Boolean).join(', ')),pickupButtons(group.pickups,group),group.pickups.some(p=>p.id===cart.pickupSelections[group.id])?h('p',{class:'small-note'},'Order by '+orderByLabel({...group.pickups.find(p=>p.id===cart.pickupSelections[group.id]),...rrBasketDeadline(group.pickups.find(p=>p.id===cart.pickupSelections[group.id]),group.productIds.map(id=>checkoutProducts.find(p=>p.id===id)),doc)})):null)):null;
    const checkoutBody=()=>cart.checkout?.ref&&cart.checkout.server?.state==='pending'?{...cart.checkout.server.snapshot,workspaceId:workspace,storefront:'main'}:({
      analytics:analytics.context(cart),storefront:prefix.startsWith('/demo/')?'demo':'main',workspaceId:workspace,revision,requestId:cart.requestId,pickupId:cart.pickupId,...(separatePickups?{pickupMode:'separate',pickupSelections:{...cart.pickupSelections}}:{}),customerDetails:structuredClone(checkoutProfile),total,
      ...(cart.lines.some(l=>l.productId.startsWith("gift-"))?{giftTurnstileToken:giftPanel?.token()||""}:{}),
      ...(commerceEnabled?{policyAccepted,policyVersion:rrPolicy(doc).version}:{}),...(experience?{checkoutMode,creditCents:appliedCredit}:{}),
      lines:lines.map(l=>({productId:l.productId,variantId:l.variantId,qty:l.qty,unitPrice:flightPrice(l.p,l.v),...(l.p.giftCard?{giftReference:{key:cart.giftItems?.[l.productId]?.key}}:{}),...(isFlight(l.p)?{selections:l.selections.map(({optionId,qty})=>({optionId,qty}))}:{})}))});
    giftPanel=lines.some(l=>l.p.giftCard)?giftCheckout({cart,body:checkoutBody,siteKey:window.__rrGiftSiteKey||'',changed:()=>{saveCart();render();}}):null;
    let paymentPanel;
    const customerFields = h("div", { class: "checkout-details" },
      h("h2", {}, rrText("copy_17bd38f9c07a","Contact information")),
      h("p", { class: "small-note" }, rrText("copy_200ffebf6ac5","All three fields are required so we can contact you about your order. Corrections apply to this order only.")),
      ...[[rrText("copy_637eef38ba9c","Name"), "name", "text", "name"], [rrText("copy_89b7ee462d9e","Email address"), "email", "email", "email"], [rrText("copy_a3f7ac3e7b5a","Phone number"), "phone", "tel", "tel"]].map(([label, key, type, autocomplete]) => {
        const error = h('small', { id: 'checkout-' + key + '-error', class: 'small-note', 'aria-live': 'polite' });
        const input = h("input", { name: "checkout-" + key, type, autocomplete, required: true, 'aria-label': label, 'aria-describedby': error.id,
          maxlength: key === "name" ? 80 : key === "phone" ? 32 : 254, value: checkoutProfile[key],
          oninput: e => { checkoutTouched.add(key); checkoutProfile[key] = e.target.value; if (key === "email") checkoutEmail = e.target.value; saveCart(); validate(error.textContent !== ''); updateActionValidity(); },
          onblur: () => validate(true) });
        function validate(show) {
          const message = checkoutContact(checkoutProfile).errors[key] || '';
          input.setCustomValidity(String(rrMessage(message)));
          input.setAttribute('aria-invalid', String(show && !!message));
          setText(error,rrMessage(show ? message : ''));
        }
        validate(checkoutTouched.has(key));
        return h("label", { class: "field" }, rrFormat("copy_542391273f38","{value1} (required)",[label]), input, rrMessage(error));
      }));
    const checkoutBaseInvalid = () => weeklyBlocked || orderSubmitting || !checkoutEnabled || doc.orderingPaused&&!checkoutLocked&&!giftOnly || !scheduleReady || invalidBasket || !lines.length || isPreview || editing ||
      commerceEnabled && !policyAccepted ||
      Object.keys(checkoutContact(checkoutProfile).errors).length > 0 || [...customerFields.querySelectorAll('input')].some(input => !input.checkValidity());
    const checkoutInvalid=()=>checkoutBaseInvalid();
    const updateActionValidity = () => {
      paymentPanel?.update();
      action.disabled = checkoutInvalid();
      action.textContent = weeklyBlocked ? weeklyText('disabled',"Ordering reopens {reopening}") : orderSubmitting ? 'Placing your order…' : experience ? 'Place Order' : doc.ui.checkout;
      action.setAttribute('aria-busy', String(orderSubmitting));
    };
    const action = button(
      weeklyBlocked ? weeklyText('disabled',"Ordering reopens {reopening}") : orderSubmitting ? rrText("copy_eedd6c258aaa","Placing your order…") : experience ? rrText("copy_093ddef5b3d1","Place Order") : bound(doc.ui,"checkout",doc.ui.checkout),
      guard(async () => {
        if (orderSubmitting) return;
        if(rrWeeklyRestricted(doc,cart.lines,calendarNow()))throw new Error(weeklyText('checkout',"Our baked goods ordering window is closed. Ordering reopens {reopening}. Your basket is saved. You can remove baked goods and continue with eligible regularly stocked products."));
        if (invalidBasket) throw new Error('Some items are no longer available for online ordering. Please update your basket before continuing.');
        if (!checkoutEnabled || doc.orderingPaused || !scheduleReady) throw new Error('Ordering is unavailable for this pickup. Please choose another available date.');
        if (commerceEnabled && !policyAccepted) throw new Error("Please read and acknowledge the pickup policy.");
        {
          const fields = [...customerFields.querySelectorAll("input")];
          if (fields.some(input => !input.reportValidity())) return;
          for (const key of [rrText("copy_6bd49754b4bf","name"), rrText("copy_9ebdf8e1d90e","email"), "phone"]) checkoutProfile[key] = customerFields.querySelector('[name="checkout-' + key + '"]').value;
        }
        orderSubmitting = true;
        updateActionValidity();
        try {
          if (!workspace) {
            const created = await request("/api/workspaces", { customerDemo: true });
            workspace = created.id;
            revision = created.publishedRevision;
            prefix = "/demo/" + workspace;
            history.replaceState({}, "", prefix + "/cart");
            cart.originatedAtRoot = true;
            saveCart();
          }
          const body=checkoutBody();
          if(productionMode){
            const attempted={...body,...(cart.checkout?.ref?{checkoutReference:cart.checkout.ref}:{})};
            cart.orderAttempt={body:structuredClone(attempted)};
            if(!saveCart()){delete cart.orderAttempt;throw new Error('Enable browser storage before placing your order so its confirmation can be recovered safely.');}
            try{receipt=await checkoutFetch('/api/orders',attempted);}catch(error){if([400,404,409,422].includes(error.status)){delete cart.orderAttempt;saveCart();}throw error;}
          }else receipt=await request('/api/orders',body);
          // Root checkout moves into an isolated demo; clear the originating basket too.
          if (cart.originatedAtRoot) {
            try { localStorage.removeItem("rr-beta-cart:"); } catch {}
          }
          cart = { lines: [], pickupId: "", requestId: crypto.randomUUID() };
          saveCart();
          creditChoice = 0;
          if (experience) void customer.refresh(false);
          render();
        } finally {
          orderSubmitting = false;
          render();
          if (receipt) { window.scrollTo(0, 0); root.querySelector('main')?.focus({ preventScroll: true }); }
        }
      }),
      {
        class: "primary-link",
        type: experience ? "submit" : "button",
        disabled: checkoutInvalid(),
        "aria-busy": orderSubmitting,
      },
    );
    if(productionMode && cart.checkout?.ref){
      paymentPanel=checkoutPaymentPanel({state:cart.checkout,workspace,snapshot:checkoutBody,onChange:redraw=>{saveCart();if(redraw)render();else updateActionValidity();},onRecovered:async()=>{cart.requestId=crypto.randomUUID();saveCart();await load(true);},onCompleted:async next=>{completeCheckout(next);render();}});
      if(checkoutLocked){customerFields.querySelectorAll('input').forEach(input=>input.disabled=true);pickupChoices.querySelectorAll('button').forEach(input=>input.disabled=true);}
    }
    return h(
      "main",
      { class: "section-inner cart-page checkout-page" },
      h("h1", {}, bound(doc.ui,"cart",doc.ui.cart)),
      invalidBasket ? h('div', { class: 'basket-availability-warning', role: 'status' },
        h('p', {}, rrText("copy_852d4b48622d",'Some items are no longer available for online ordering. Remove unavailable items or lower their quantities before continuing.')),
        blockedItems.length ? button(rrText("copy_f5f0754e93c5",'Remove unavailable items'), () => {
          if (orderSubmitting) return;
          cart.lines = cart.lines.filter(l => !blockedItems.some(blocked => sameBasketLine(blocked, l)));
          cart.requestId = crypto.randomUUID(); saveCart(); render();
        }, { class: 'text-button' }) : null) : null,
      experience && lines.length ? h("div", { class: "checkout-mode", "aria-label": rrText("copy_f4afd4d5e5cd","Checkout options") },
        button(rrText("copy_d827aaa22014","Guest checkout"), () => { checkoutGuestChosen = true; checkoutMode = "guest"; saveCart(); render(); }, { class: checkoutMode === "guest" ? "active" : "", "aria-pressed": checkoutMode === "guest" }),
        customer?.member ? button(rrText("copy_1a9dc2635bed","Use my Roost details"), () => { checkoutGuestChosen = false; checkoutMode = "member"; for (const key of [rrText("copy_6bd49754b4bf","name"), rrText("copy_9ebdf8e1d90e","email"), "phone"]) if (!checkoutTouched.has(key)) checkoutProfile[key] = customer.member.profile[key] || ""; saveCart(); render(); }, { class: checkoutMode === "member" ? "active" : "", "aria-pressed": checkoutMode === "member" }) : link("/roost", rrText("copy_7c8106789515","Already a member? Sign in")),
        h("p", {}, checkoutMode === "guest" ? rrText("copy_21ad5c6216ae","No account needed.") : rrText("copy_3fee3ce1ff47","This order will be saved in your Roost."))) : null,
      !lines.length
        ? h(
            "div",
            { class: "empty-state" },
            h("p", {}, bound(doc.ui,"empty",doc.ui.empty)),
            link("/shop", bound(doc.ui,"shop",doc.ui.shop), "primary-link"),
          )
        : h(
            experience ? "form" : "div",
            { class: "cart-layout checkout-redesign", onsubmit: e => e.preventDefault() },
            h(
              "div",
              {},
              paymentPanel?.recoveryNode,
              customerFields,
              h('section', { hidden:giftOnly, class: 'checkout-pickup', 'aria-label': rrText("copy_a49650c1075d",'Pickup details') },
                h("h2", {}, bound(doc.ui,"pickup",doc.ui.pickup)),
                pickupModeChoices,
                pickupSelectionNotice && (eligiblePickups.length||separatePickups) ? h('p', { class: 'small-note', role: 'status' }, 'Your selected pickup is no longer available for this basket. Please choose another date.') : null,
                separatePickups ? separateChoices : eligiblePickups.length ? pickupChoices : h('p', { class: 'pickup-empty', role: 'status' },
                  doc.orderingPaused ? rrText("copy_79f6f07e19c2",'Ordering is currently paused. No pickup dates are available. Please check back soon.') : rrText("copy_0c66490f575a",'No eligible pickup dates are available for all items in your basket. Please check back soon or update your basket.')),
                experience ? pickupLocation(doc.business) : null,
                chosen && !separatePickups
                  ? h(
                      "div",
                      { class: "deadline" },
                      h("strong", {}, bound(doc.ui,"orderBy",doc.ui.orderBy)),
                      h(
                        "p",
                        {},
                        orderByLabel({...chosen,...rrBasketDeadline(chosen,lines.map(l=>l.p),doc)}),
                      ),
                    )
                  : null,
                !experience ? h("p", {}, bound(doc.ui,"policy",doc.ui.policy)) : null,
              ),
            ),
            h(
              "aside",
              { class: "order-summary" },
              !experience ? h("span", { class: "eyebrow" }, "SIMULATION ONLY") : null,
              h('h2', { style: { fontSize: '1.5rem' } }, rrText("copy_4e4b491cbfc8",'Your order')),
              separatePickups ? selectedGroups.filter(group=>group.pickup).map(group=>h('p',{class:'checkout-selected-pickup'},h('strong',{},group.productIds.map(id=>checkoutProducts.find(p=>p.id===id)?.name).filter(Boolean).join(', ')+' · '),pickupLabel(group.pickup))) : chosen ? h('p', { class: 'checkout-selected-pickup' }, h('strong', {}, rrText("copy_f9938cb72745",'Pickup · ')), pickupLabel(chosen)) : null,
              giftOnly?h('p',{class:'rg-gift-notice'},'Gift cards: delivery or pickup arrangements are confirmed after payment verification.'):null,
              h('div', { class: 'checkout-products' },
              lines.map((l) =>
                h(
                  "div",
                  { class: "basket-line" },
                  img(l.p.images[0]),
                  h(
                    "div",
                    {},
                    h("h3", {}, bound(l.p,"name",l.p.name)),
                    sellingMethod(l.p) === 'in-store' || soldOut(l.p) || !visibleProduct(l.p) ? h('p', { class: 'availability-status' }, sellingMethod(l.p) === 'in-store' ? rrText("copy_b4792a9aafde",'Available in store only') : soldOut(l.p) ? rrText("copy_885541125074",'Sold Out') : rrText("copy_a7a12ab902b5",'Unavailable')) : null,
                    !checkoutHasPayment(cart.checkout)&&pickupUnavailable(l.p,lines.filter(x=>x.productId===l.productId).reduce((n,x)=>n+x.qty,0))?h('p',{class:'availability-status',role:'status','data-pickup-unavailable':true},breadDeadlinePassed(l.p)?'Ordering deadline passed — no eligible upcoming pickup. Remove this item to continue with the rest of your basket.':'No eligible pickup is available for this item and quantity. Reduce the quantity or remove it to continue.'):null,
                    h("p", {}, [(isFlight(l.p)?rrFormat("copy_de8a5427103f","Per flight: {value1}",[flightSummary(l.p, l.selections)]):bound(l.v,"name",l.v.name))," · ",money(flightPrice(l.p, l.v))]),
                    isFlight(l.p) ? button(rrText("copy_a54011b613ce",'Edit selections'), event => openFlightEditor(l, event.currentTarget), { class: 'text-button', 'data-edit-flight': l.lineId || '', disabled: orderSubmitting }) : null,
                    flightIssue(l.p, l.selections) ? h('p', { class: 'availability-status', role: 'status' }, flightIssue(l.p, l.selections)) : null,
                    h(
                      "label",
                      {},
                      bound(doc.ui,"quantity",doc.ui.quantity),
                      h("input", {
                        type: "number",
                        min: 1,
                        max: browseAhead(l.p)?basketLineLimit(l.p,l):99,
                        value: l.qty,
                        "aria-label": doc.ui.quantity + " " + l.p.name,
                        onchange: (e) => {
                          if (orderSubmitting) return;
                          const qty = Math.max(
                            1,
                            Math.min(
                              browseAhead(l.p)?basketLineLimit(l.p,l):99,
                              Math.floor(Number(e.target.value) || 1),
                            ),
                          );
                          cart.lines.find(
                            (x) =>
                              sameBasketLine(x, l),
                          ).qty = qty;
                          cart.requestId = crypto.randomUUID();
                          saveCart();
                          render();
                        },
                      }),
                    ),
                    button(
                      bound(doc.ui,"remove",doc.ui.remove),
                      () => {
                        if (orderSubmitting) return;
                        cart.lines = cart.lines.filter(
                          (x) =>
                            !sameBasketLine(x, l),
                        );
                        cart.requestId = crypto.randomUUID();
                        saveCart();
                        render();
                      },
                      { class: "text-button" },
                    ),
                  ),
                  h("strong", {}, money(l.qty * (l.p.price + l.v.extra))),
                ),
              ),
              ),
              h(
                "div",
                { class: "total" },
                h("span", {}, experience ? appliedCredit > 0 ? rrText("copy_c6af0d8fd612","Subtotal") : rrText("copy_de94c139c002","Amount due") : rrText("copy_21743fdc2cd5","Demo total")),
                h("strong", {}, money(total)),
              ),
              checkoutMode === 'member' && customer?.member && customer.credits.enabled ? h('section', { 'aria-label': rrText("copy_18c50be2799d",'Return credit at checkout') },
                h('h2', {}, rrText("copy_2c36673d23eb",'Use return credit')), h('p', {}, rrFormat("copy_2c655c041972","{value1} available",[money(customer.credits.available)])),
                h('label', { class: 'field' }, h('input', { type: 'checkbox', checked: appliedCredit > 0, onchange: e => { creditChoice = e.target.checked ? Math.min(total, customer.credits.available) : 0; saveCart(); render(); } }), rrText("copy_51008bfdc9ff",'Apply my return credit')),
                appliedCredit > 0 ? h('label', { class: 'field' }, rrText("copy_7eca0c73b7f8",'Credit amount ($)'), h('input', { type: 'text', inputmode: 'decimal', value: centsToDollars(appliedCredit), onchange: e => { try { const next = dollarsToCents(e.target.value); if (next > Math.min(total, customer.credits.available)) throw new Error('Credit cannot exceed your available balance or order subtotal.'); creditChoice = next; saveCart(); render(); } catch (problem) { e.target.value = centsToDollars(appliedCredit); notify(problem.message, true); } } })) : null,
                h('p', {}, rrFormat("copy_4034af29e258","Credit applied: −{value1}",[money(appliedCredit)])), h('strong', {}, rrText("copy_dc704460309c",'Remaining amount due: ') + money(remainingDue)),
                h('p', { class: 'small-note' }, remainingDue === 0 ? rrText("copy_2d13ba6dae8a",'Fully covered by return credit. No external payment is needed.') : rrText("copy_01887e8ab2f6",'Credit is reserved when your order is saved and used after Danielle verifies the remaining payment. Canceled reservations are released.'))) : null,
              h("p", { class: "small-note" }, notificationsEnabled
                ? rrText("copy_3a503e3e709d","Your confirmation and order updates will be emailed automatically to your contact email above. No marketing messages. You can always save or print your confirmation.")
                : experience ? rrText("copy_e615f4729354","Email confirmations are not available yet. Your order number and private tracking link will appear on your confirmation. Save or print it for your records.") : "Email is not connected for this beta site. You will receive a private order tracking link instead."),
              commerceEnabled ? h('div', { class: 'checkout-policy' }, h('a',{href:'#checkout-policy','aria-haspopup':'dialog',style:{display:'inline-flex',alignItems:'center',minHeight:'44px',textDecoration:'underline',color:'inherit'},onclick:e=>{e.preventDefault();openCheckoutPolicy();}},rrText("copy_f2f5e883aba7",'Sales, Cancellation & Pickup Policy')),
                h('label', { class: 'field' }, h('input', { type: 'checkbox', checked: policyAccepted, required: true, onchange: e => { policyAccepted = e.target.checked; saveCart(); updateActionValidity(); }, 'aria-label': rrText("copy_224f416a2e05",'I have read and acknowledge the Rise & Roost Sales, Cancellation & Pickup Policy, including the no-refund terms') }), rrText("copy_224f416a2e05",'I have read and acknowledge the Rise & Roost Sales, Cancellation & Pickup Policy, including the no-refund terms'))) : null,
              weeklyBlocked?h('p',{class:'small-note',role:'status','data-weekly-checkout':true},weeklyText('checkout',"Our baked goods ordering window is closed. Ordering reopens {reopening}. Your basket is saved. You can remove baked goods and continue with eligible regularly stocked products.")):null,
              weeklyBlocked?null:paymentPanel?.node,
              giftPanel,
              action,
              h(
                "p",
                { class: "small-note" },
                experience ? (productionMode ? "Place your order, then choose how to pay. Danielle verifies electronic payments manually." : "Test preorder · No payment is processed. Save your private tracking link.") : "No card details. No payment. No real order.",
              ),
            ),
          ),
    );
  }
  function customerPage(page) {
    if(page.slug==='/about')return !canShowStory()?h('section',{class:'section-inner empty-state'},h('h1',{},rrText('copy_dd575bf8550f','This page is not available.'))):visualPreview?customerPage(doc.pages.find(p=>p.slug==='/')):h('section',{class:'section-inner'},storyContent(doc));
    if (page.slug === "/") {
      // Presentation only: never remove or rewrite sections in the saved document.
      const welcome = page.sections.find(s => s.type === "hero" && !s.hidden) || {
        type: "hero", id: "welcome", title: doc.business.story, body: "", padding: 72, fontSize: 72, align: "left",
      };
      return [renderSection(welcome, page), freshSection()];
    }
    if (page.slug === "/shop") {const category=selectedShopCategory(),products=doc.products.filter(p=>visibleProduct(p)&&(!category||p.categoryId===category.id)),preorder=products.filter(p=>sellingMethod(p)!=='in-store');return [h("section", { class: "section-inner shop-page", "aria-label": page.title },
      h("div", { class: "page-intro shop-menu-intro" }, h("h1", {}, rrText("copy_fbde84ccfbf3","Shop This Week’s Menu")),
        h("p", {}, rrText("copy_cfc4223733be","Our baked goods are made fresh by preorder, and our menu changes from week to week. Take a peek at what's baking, choose your favorites, and select your pickup day at checkout!"))),
      !category||preorder.length?h("h2", { class: "shop-menu-heading" }, rrText("copy_1caa774ac014","This Week's Menu")):null,
      categoryProducts(preorder)), !category||products.some(p=>sellingMethod(p)==='in-store')?freshSection(rrText("copy_3818d35b7b3e",'Farm Stand Favorites'), false, true, category):null];}
    return page.sections.map(s => renderSection(s, page));
  }
  function render() {
    if (!doc) return; giftProducts(doc,path==='/cart'?cart:{lines:[]}); storyScroll=document.querySelector('.rr-story-scroll')?.scrollTop??storyScroll;rrSetDocument(doc);
    const t = doc.theme;
    const pageTitle = path === "/" ? "Home" : path === "/roost/settings" ? "Account Settings" : path === "/roost" ? "The Roost" : path === "/comments" ? "Leave a Comment" : path === "/cart" ? "Basket" : path.startsWith("/product/") ? doc.products.find(p => p.id === path.split("/")[2])?.name : doc.pages.find(p => p.slug === (shopRoute()?'/shop':path))?.title;
    document.title = doc.business.name + (experience ? " · " + (pageTitle || "Page") : " · Website beta");
    const site = h("div", {
      class: "site-root" + (experience ? " experience" : ""),
      style: {
        "--paper": t.background,
        "--surface": t.surface,
        "--ink": t.ink,
        "--green": t.primary,
        "--accent": t.accent,
        "--muted": t.muted,
        "--heading": `"${t.font}",serif`,
        "--body": `"${t.bodyFont}",sans-serif`,
        "--width": t.width + "px",
        "--radius": t.radius + "px",
        "--button-radius": t.buttonRadius + "px",
        fontSize: t.fontSize + "px",
      },
    });
    if (t.compiledCSS) site.append(h("style", {}, t.compiledCSS));
    site.append(
      h(
        "div",
        { class: "demo-bar", hidden: productionMode && !isPreview },
        isPreview
          ? "UNPUBLISHED PREVIEW · Read only · Simulation disabled"
          : experience ? "Private review · Test orders only · No payments" : "WEBSITE BETA · Sample products · No real payments",
        !experience ? h("a", { href: studioPath }, rrText("copy_c980059a8356","Open Website Studio ↗")) : null,
      ),
      h("div", { class: "announcement" }, bound(doc.ui,"announcement",doc.ui.announcement)),
      h(
        "header",
        { class: "site-header section-inner"+(experience&&path==="/"?" rr-home-header":"") },
        link(
          "/",
          [
            h("img", { src: bound(doc.business,"logo",doc.business.logo), alt: doc.business.logoAlt }),
            h("span", {}, bound(doc.business,"name",doc.business.name)),
          ],
          "brand",
        ),
        experience && path === "/" ? null : h(
          "nav",
          { "aria-label": rrText("copy_5e697ebffde6","Main navigation") },
          experience ? [["/shop", rrText("copy_2a18134c3d9a","Shop")], ["/roost", rrText("copy_0a896aceb228","The Roost")], ["/about", "Our Story"], ["/comments", rrText("copy_52fece3d30ad","Comments")],["/gift-cards","Gift Cards"]].filter(([href])=>href!=="/about"||canShowStory()).map(([href, title]) => {
            if(href==='/shop')return rrNavDecorate(shopNavigation(title),href);
            if(href==='/about')return button('Our Story',()=>openOurStory(),{class:'rr-story-nav','data-our-story':true,'aria-haspopup':'dialog'});
            const active = path === href || (href === "/shop" && path.startsWith("/product/"));
            const item = rrNavDecorate(link(href, title, active ? "active" : ""),href);
            if (active) item.setAttribute("aria-current", "page");
            return item;
          }) : doc.pages
            .filter((p) => p.showInNav && (p.slug!=="/about"||canShowStory()))
            .map((p) => link(p.slug, bound(p,"title",p.title), path === p.slug ? "active" : "")),
        ),
        experience && path === "/" ? null : link(
          "/cart",
          [
            experience ? rrText("copy_fed406e8cb0a","Basket") : bound(doc.ui,"cart",doc.ui.cart),
            h(
              "span",
              { class: "basket-count" },
              cart.lines.reduce((n, l) => n + l.qty, 0),
            ),
          ],
          "basket-link",
        ),
      ),
    );
    if (path === "/subscribe") site.append(h("main", {class:"section-inner"}, subscriptionPanel || (marketingSignupEnabled ? subscriptionForm() : h("p", {}, rrText("copy_57986421a5ee","Bakery email signup will be available soon.")))));
    else if(path==='/gift-cards')site.append(giftPageNode||=giftPage({workspace,onAdd:async intent=>{if(cart.giftReservation){await request('/api/gifts/release',cart.giftReservation);delete cart.giftReservation;}cart.giftItems||={};const productId='gift-'+intent.id;cart.giftItems[productId]=intent;cart.lines.push({productId,variantId:'gift',qty:1});cart.requestId=crypto.randomUUID();saveCart();const badge=document.querySelector('.basket-count');if(badge)badge.textContent=cart.lines.reduce((n,l)=>n+l.qty,0);}}));
    else if(path.startsWith('/gift-cards/view/'))site.append(giftViewNode||=giftView({id:path.split('/')[3]}));
    else if (path === "/cart") site.append(renderCart());
    else if (experience && ["/roost", "/roost/settings"].includes(path)) site.append(customer.roost(path === "/roost/settings"));
    else if (experience && path === "/comments") site.append(customer.commentPage());
    else if (path.startsWith("/product/"))
      site.append(productDetail(path.split("/")[2]));
    else {
      const page = doc.pages.find((p) => p.slug === path || shopRoute() && p.slug === '/shop');
      site.append(
        page
          ? h(
              "main",
              { id: "main-content" },
              experience ? customerPage(page) : [...page.sections.map(s => renderSection(s, page)), ...(['/', '/shop'].includes(page.slug) ? [freshSection()] : [])],
            )
          : h(
              "main",
              { class: "section-inner empty-state" },
              h("h1", {}, rrText("copy_dd575bf8550f","This page is not available.")),
              link("/", bound(doc.ui,"continue",doc.ui.continue)),
            ),
      );
    }
    const main = site.querySelector("main");
    if(shopRoute()&&!weeklyState().open&&!isPreview&&!editing)main.prepend(h('p',{role:'status','data-weekly-reminder':true,style:{background:'#eef2e8',color:'#3e5946',padding:'12px 16px',borderRadius:'7px',fontSize:'15px'}},weeklyText('reminder',"Baked goods ordering reopens {reopening}. You're welcome to browse and fill your basket until then.")));
    if (path === '/terms') main.prepend(h('section', { id: 'order-policy', class: 'section-inner' }, h('h1', {}, rrPolicy(doc).title), ...rrPolicy(doc, receipt).paragraphs.map(paragraph => h('p', {}, paragraph))));
    if (experience) site.querySelector(".brand").setAttribute("aria-label", doc.business.name + " home");
    main.id = "main-content";
    main.tabIndex = -1;
    site.prepend(
      h("a", { href: "#main-content", class: "skip-link" }, rrText("copy_140e5931fae4","Skip to content")),
    );
    if(marketingSignupEnabled && ["/", "/shop"].includes(path)) main.append(subscriptionForm());
    site.append(experience ? h("footer", { class: "site-footer" },
      h("div", { class: "section-inner customer-footer" }, h("p", {}, bound(doc.ui,"footer",doc.ui.footer)),
        doc.pages.filter(p => p.slug === "/terms").map(p => link(p.slug, bound(p,"title",p.title))), h("a", { href: rrFacebook(doc), target: "_blank", rel: "noopener noreferrer", "aria-label": rrText("copy_7ff8614734e3","Follow Rise & Roost on Facebook."), style: {display:"inline-flex",alignItems:"center",justifyContent:"center",minWidth:"52px",minHeight:"52px",borderRadius:"50%",flexShrink:"0"} }, h("img", { src: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20fill%3D%22%231877F2%22%20d%3D%22M24%2012.073C24%205.405%2018.627%200%2012%200S0%205.405%200%2012.073c0%206.025%204.388%2011.02%2010.125%2011.927v-8.437H7.078v-3.49h3.047v-2.66c0-3.026%201.792-4.697%204.533-4.697%201.312%200%202.686.235%202.686.235v2.973H15.83c-1.49%200-1.955.93-1.955%201.885v2.264h3.328l-.532%203.49h-2.796V24C19.612%2023.094%2024%2018.099%2024%2012.073Z%22/%3E%3C/svg%3E", width: "36", height: "36", alt: "", style: {display:"block"} })))) :
      h(
        "footer",
        { class: "site-footer" },
        h(
          "div",
          { class: "section-inner footer-grid" },
          h(
            "div",
            {},
            h("h2", {}, bound(doc.business,"name",doc.business.name)),
            h("p", {}, bound(doc.ui,"footer",doc.ui.footer)),
          ),
          h(
            "div",
            {},
            h("strong", {}, bound(doc.business,"hours",doc.business.hours)),
            h("p", {}, experience && doc.business.address === "Add your farm stand address in Website Studio" ? rrText("copy_b83e176760e9","Pickup details are included with your order.") : bound(doc.business,"address",doc.business.address)),
          ),
          h(
            "div",
            {},
            (experience ? doc.pages.filter(p => ["/about", "/visit", "/terms"].includes(p.slug)&&(p.slug!=="/about"||canShowStory())) : doc.pages).map((p) => link(p.slug, bound(p,"title",p.title))),
            experience ? link("/comments", rrText("copy_bc53d5179480","Leave a Comment")) : null,
            experience ? h("a", { href: studioPath }, rrText("copy_930f3162d958","Website Studio")) : null,
            !experience ? h("p", { class: "small-note" }, bound(doc.ui,"terms",doc.ui.terms)) : null,
            !experience ? h("p", { class: "small-note" }, bound(doc.ui,"privacy",doc.ui.privacy)) : null,
          ),
        ),
      ),
    );
    analytics.page({path,cart,receipt});
    // Keep the mandatory beta notice outside the editable/scoped theme.
    const betaNotice = site.querySelector(".demo-bar");
    if (productionMode && (!isPreview || visualPreview)) { betaNotice?.remove(); root.replaceChildren(site); }
    else root.replaceChildren(betaNotice, site);
    if(shopRoute()&&!weeklyState().open&&!isPreview&&!editing)queueMicrotask(()=>{if(!shopRoute()||weeklyState().open)return;const key='rr-weekly-notice:'+workspace+':'+weeklyState().nextOpenAt;try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1')}catch{if(window.rrWeeklySeen===key)return;window.rrWeeklySeen=key}kitchenNote();});
    if((storyOpen||visualPreview&&path==='/about')&&canShowStory()){storyOpen=true;const view=storyDialog();if(view.backdrop)site.append(view.backdrop);site.append(view.dialog);visualPreview?view.dialog.open=true:view.dialog.showModal();view.scroll.scrollTop=storyScroll;}
    if(path==='/cart'&&(checkoutHasPayment(cart.checkout)||cart.checkout?.busy)&&!receipt){
      root.querySelectorAll('.checkout-mode button,.checkout-products button,.checkout-products input,.checkout-products select,.checkout-policy input,[aria-label="Return credit at checkout"] input').forEach(node=>node.disabled=true);
    }
    // Keep a later selected date visible when another checkout control redraws
    // the list, without moving the customer's page or opening a native picker.
    const pickupOptions = site.querySelector('.pickup-options');
    const selectedPickup = pickupOptions?.querySelector('[aria-pressed="true"]');
    if (selectedPickup) {
      const bottom = selectedPickup.getBoundingClientRect().bottom - pickupOptions.getBoundingClientRect().top;
      if (bottom > pickupOptions.clientHeight) pickupOptions.scrollTop = bottom - pickupOptions.clientHeight + 4;
    }
  }
  let visualState='';
  startVisualFrame({render,navigate,apply:async message=>{
    if(storyOpen&&path!==(message.path||'/'))closeOurStory();const previousPath=path;const previousVisualState=visualState;visualState=message.state||'';
    doc=structuredClone(message.document);if((message.path||'').startsWith('/product/')){const product=doc.products.find(p=>p.id===message.path.split('/')[2]);if(product){product.active=true;product.archived=false;product.hidden=false;if(message.state==='maximum'&&product.assortment){const option=product.assortment.options.find(o=>o.enabled);if(option)flightDrafts.set(product.id,[{optionId:option.id,qty:(product.assortment.maxPerFlavor||product.assortment.requiredCount)+1}]);}else if(previousVisualState==='maximum')flightDrafts.delete(product.id);}}rrSetDocument(doc);experience=true;productionMode=true;commerceEnabled=true;checkoutEnabled=true;workspace=workspace||'1'.repeat(48);previewDocumentReceived=true;path=message.path||'/';receipt=null;automaticCalendar=false;
    ensureCustomer();customer?.setVisualState?.(message.state||'',sampleOrder(doc,message.settings||{}),message.settings||{});
    const product=message.state==='flight'?doc.products.find(p=>p.productType==='assortment')||doc.products[0]:doc.products.find(p=>p.active&&!p.archived)||doc.products[0];
    if(path==='/cart'&&message.state!=='interactive'){cart={lines:product&&message.state!=='empty'?[{productId:product.id,variantId:product.variants[0].id,qty:1}]:[],pickupId:doc.pickups[0]?.id||'',requestId:'preview-only'};if(product?.productType==='assortment'&&cart.lines[0]){let remaining=product.assortment.requiredCount;cart.lines[0].selections=product.assortment.options.filter(option=>option.enabled).map(option=>{const qty=Math.min(remaining,product.assortment.maxPerFlavor||product.assortment.requiredCount);remaining-=qty;return{optionId:option.id,qty};}).filter(option=>option.qty>0);}if(message.state==='confirmation'||message.state==='confirmation-email')receipt=sampleOrder(doc,message.settings||{});if(message.state==='confirmation-email'){receipt.emailOptIn=true;receipt.notifications=[{event:'received',status:'queued'}];}if(message.state==='validation'){checkoutProfile={name:'',email:'invalid',phone:'123'};checkoutTouched=new Set(['name','email','phone']);}}
    if(path==='/tracking'){const module=await import('./tracking.mjs');const order=sampleOrder(doc,message.settings||{});if(['paid','ready','receipt'].includes(message.state)){order.paymentStatus='verified';order.paymentVerifiedAt=new Date().toISOString();}if(message.state==='cash'){order.cashPickupEligible=true;order.selectedPaymentMethod='cash_pickup';order.paymentStatus='awaiting_cash';}if(message.state==='email'){order.emailOptIn=true;order.notifications=[{event:'received',status:'queued'}];}if(message.state==='receipt'){order.paidReceipt={number:'PREVIEW-RECEIPT',merchant:order.merchant,orderNumber:order.orderNumber,issuedAt:new Date().toISOString(),lines:order.lines,total:order.total,verification:'Preview of independently recorded payment.'};}if(message.state==='ready'){order.status='ready';order.readyAt=new Date().toISOString();}await module.start(root,{document:doc,order});if(previousPath!==path)window.scrollTo(0,0);if(message.messageKey){const selected=previewMessages.find(item=>item.key===message.messageKey);if(selected){notify(rrMessage(selected.text),true);clearTimeout(notify.timer);}}return;}
    render();if(previousPath!==path)window.scrollTo(0,0);if(message.messageKey){const selected=previewMessages.find(item=>item.key===message.messageKey);if(selected){notify(rrMessage(selected.text),true);clearTimeout(notify.timer);}}else{const notice=document.querySelector('#notice');notice?.replaceChildren();notice?.classList.remove('visible');}
  }});
  let loadSequence = 0;
  function ensureCustomer() {
    if (experience && workspace && customerWorkspace !== workspace) {
      customerWorkspace = workspace;
      customer = createCustomerExperience({ workspaceId: workspace, link, navigate, render, getDocument: () => doc, productCard: card, readOnly: isPreview || editing,
        onMember: member => {
          if(checkoutHasPayment(cart.checkout))return;
          if(!cart.checkoutDetails)creditChoice = 0;
          // Clear private values on sign-out/account switches; preserve input typed
          // while the initial authenticated profile request is still in flight.
          if (checkoutMemberId && checkoutMemberId !== member?.id) {
            checkoutProfile = { name: "", email: "", phone: "" }; checkoutTouched.clear(); checkoutGuestChosen = false;
          }
          checkoutMemberId = member?.id || null;
          checkoutMode = member && !checkoutGuestChosen ? "member" : "guest";
          if (member && !checkoutGuestChosen) for (const key of [rrText("copy_6bd49754b4bf","name"), rrText("copy_9ebdf8e1d90e","email"), "phone"]) {
            if (!checkoutTouched.has(key)) checkoutProfile[key] = member.profile[key] || "";
          }
          checkoutEmail = checkoutProfile.email;
        } });
      void customer.refresh();
    }
  }
  function completeCheckout(next){
    receipt=next.order;
    if(cart.requestId===next.requestId)cart={lines:[],pickupId:'',requestId:crypto.randomUUID()};
    else{
      // Preserve any additions made by a legacy tab while its original order was finishing.
      for(const placed of next.snapshot?.lines||[]){let remaining=placed.qty;for(const line of cart.lines){if(!sameBasketLine(line,placed))continue;const used=Math.min(line.qty,remaining);line.qty-=used;remaining-=used;}}
      cart.lines=cart.lines.filter(line=>line.qty>0);delete cart.checkout;cart.requestId=crypto.randomUUID();
    }
    creditChoice=0;saveCart();
  }
  async function refreshCheckout(){
    const state=cart.checkout;if(!productionMode||!state?.ref||checkoutRefreshing||orderSubmitting||state.busy)return;
    checkoutRefreshing=true;try{
      const reference=state.ref.id;const next=await checkoutCall(state,workspace);
      if(cart.checkout!==state||state.ref?.id!==reference||next.version<(state.server?.version||0))return;
      state.server=next;state.method=next.method||state.method;
      if(next.state==='ordered'&&next.order){completeCheckout(next);}
      else if(next.state==='canceled'){delete state.server;delete state.ref;delete state.providerOpened;state.error='';saveCart();}
      else if(next.state==='pending'&&!next.externalStartedAt){const released=await checkoutCall(state,workspace,'cancel',{confirmUnpaid:true});if(released.state==='ordered'&&released.order)completeCheckout(released);else if(released.state==='canceled'){delete state.server;delete state.ref;delete state.providerOpened;state.error='';saveCart();}}
      else if(checkoutHasPayment(state)){checkoutProfile={...next.snapshot.customerDetails};checkoutTouched=new Set(['name','email','phone']);policyAccepted=next.snapshot.policyAccepted;checkoutMode=next.snapshot.checkoutMode;checkoutGuestChosen=checkoutMode==='guest';creditChoice=next.snapshot.creditCents||0;saveCart();}
    }catch(error){if(error.status===404&&!checkoutHasPayment(state)){delete state.ref;delete state.server;state.error='';saveCart();}else state.error=error.message;}finally{checkoutRefreshing=false;}
  }
  window.addEventListener('pageshow',()=>{if(doc)void refreshCheckout().then(()=>render())});
  const siteEndpoint = () => isPreview
    ? (match[1] === 'studio/preview' ? '/studio' : '') + "/api/preview/" + match[2]
    : "/api/site" + (prefix.startsWith("/demo/") ? "?workspace=" + workspace : "");
  async function load(force = true) {
    const sequence = ++loadSequence;
    const result = productionMode||cart.checkout?.ref ? await checkoutFetch(siteEndpoint(),undefined,checkoutHeaders(cart)) : await request(siteEndpoint());
    if (sequence !== loadSequence) return;
    if(path==='/cart'&&cart.giftReservation){await request('/api/gifts/release',cart.giftReservation);delete cart.giftReservation;saveCart();}
    if (editing && previewDocumentReceived) return;
    serverOffset = (result.serverNow || Date.now()) - Date.now();
    if (result.id === workspace && (result.revision < revision ||
      (result.revision === revision && result.availabilityRevision < availabilityRevision))) return;
    const storyVisibilityChanged=!visualPreview&&(result.ourStoryEnabled===true)!==ourStoryEnabled;
    const changed = result.id !== workspace || result.revision !== revision;
    if (!force && !changed && !storyVisibilityChanged && result.availabilityRevision === availabilityRevision && JSON.stringify(result.document.pickups) === JSON.stringify(doc.pickups) && JSON.stringify(result.document.orderingDeadlines) === JSON.stringify(doc.orderingDeadlines) && JSON.stringify(result.document.products.map(p=>p.orderingAvailability))===JSON.stringify(doc.products.filter(p=>!p.giftCard).map(p=>p.orderingAvailability))) {
      await refreshCheckout();
      if (experience && await customer.refresh(false)) render();
      else if(cart.checkout?.ref)render();
      if (experience && path === '/comments') await customer.refreshComments();
      return;
    }
    ourStoryEnabled=result.ourStoryEnabled===true;if(!visualPreview&&!ourStoryEnabled&&storyOpen)closeOurStory();
    doc = result.document; rrSetDocument(doc);
    automaticCalendar = result.studioManagementEnabled === true;
    clearTimeout(calendarTimer);
    if (automaticCalendar) {
      const next = Math.min(rrWeeklyState(doc.weeklyOrdering,calendarNow()).nextChangeAt,...doc.pickups.flatMap(p=>doc.products.map(product=>rrProductDeadline(p,product,doc).cutoffAt)).filter(at => at > calendarNow()));
      if (Number.isFinite(next)) calendarTimer = setTimeout(() => {
        render(); void load(true).catch(error => notify(error.message, true));
      }, Math.min(2147483647, Math.max(1, next - calendarNow() + 1)));
    }
    productionMode = result.productionMode === true;
    paymentDestinations=result.paymentDestinations||{};cashPickupEnabled=result.cashPickupEnabled===true;
    checkoutEnabled = result.checkoutEnabled !== false;
    experience = !!result.customerExperienceEnabled;
    commerceEnabled = !!result.commerceEnabled;
    notificationsEnabled = !!result.notificationsEnabled; marketingSignupEnabled=result.marketingSignupEnabled===true;
    revision = result.revision || 1;
    availabilityRevision = result.availabilityRevision || 0;
    workspace = result.id || workspace;
    if(!window.__rrGiftSiteKey)try{window.__rrGiftSiteKey=(await request('/api/gifts/catalog')).siteKey;}catch{}
    ensureCustomer();
    studioPath = result.studioPath || (result.id ? "/studio?workspace=" + result.id : "/studio");
    if (!force && experience) await customer.refresh(false);
    if (!force && experience && path === '/comments') {
      await customer.refreshComments(changed ? false : true);
      if (!changed && !storyVisibilityChanged) return;
    }
    if(!force&&(path==='/gift-cards'||path.startsWith('/gift-cards/view/')))return;
    await refreshCheckout();
    render();
    if (!force && changed) notify(rrText("copy_9ea7692f9a38","The published website has updated. Please review your basket before requesting."));
  }
  guard(load)();
  if (!editing && !isPreview) {
    setInterval(
      guard(async () => {
        if (document.hidden) return;
        await load(false);
      }),
      5000,
    );
    window.addEventListener("online", guard(load));
    window.addEventListener("focus", guard(() => load(false)));
    document.addEventListener("visibilitychange", guard(async () => {
      if (!document.hidden) await load(false);
    }));
  }
}
