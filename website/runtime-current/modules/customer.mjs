import{visualPreview}from'./visual-source.mjs';
import{commentChallenge}from'./comment-challenge.mjs';
import {bound,pathValue,setText,sourceConcat,sourceAlias,sourceString} from './visual-source.mjs';
import{rrMessage}from'./website-content.mjs';
import { rrText, rrFormat, rrSetDocument, rrFacebook } from './website-content.mjs';
import { customerPasswordError, customerPasswordHint } from './customer-password-policy.mjs?v=password8-v1';
import { pickupRequest } from './pickup-request.mjs';
import {scheduledPickups,splitPickups} from './scheduled-pickups.mjs';
import { pickupNotice } from './pickup-notice.mjs';
import { h, button, field, notify, guard, request } from './dom.mjs';
import { money, pickupLabel, localInstant } from './model.mjs';
import { paymentLabels, fulfillmentLabels } from './orders.mjs';

const decode = value => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const encode = value => btoa(String.fromCharCode(...new Uint8Array(value))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function passkey(options, register) {
  if (!window.PublicKeyCredential || !navigator.credentials) throw new Error('Passkeys are unavailable in this browser. Use your saved recovery key below, or a browser that supports passkeys. Guest checkout is always available.');
  const publicKey = { ...options, challenge: decode(options.challenge) };
  if (register) {
    publicKey.user = { ...options.user, id: decode(options.user.id) };
    publicKey.excludeCredentials = (options.excludeCredentials || []).map(c => ({ ...c, id: decode(c.id) }));
  } else publicKey.allowCredentials = (options.allowCredentials || []).map(c => ({ ...c, id: decode(c.id) }));
  let credential;
  try { credential = await navigator.credentials[register ? 'create' : 'get']({ publicKey }); }
  catch (e) { if (['NotAllowedError', 'AbortError'].includes(e.name)) throw new Error('Passkey sign-in was canceled. Your basket is saved; try again or continue as a guest.'); throw e; }
  const response = { clientDataJSON: encode(credential.response.clientDataJSON) };
  if (register) { response.attestationObject = encode(credential.response.attestationObject); response.transports = credential.response.getTransports?.() || []; }
  else {
    response.authenticatorData = encode(credential.response.authenticatorData);
    response.signature = encode(credential.response.signature);
    response.userHandle = credential.response.userHandle ? encode(credential.response.userHandle) : null;
  }
  return { id: credential.id, rawId: encode(credential.rawId), type: credential.type, response, clientExtensionResults: credential.getClientExtensionResults(), authenticatorAttachment: credential.authenticatorAttachment };
}

export function createCustomerExperience({ workspaceId, link, navigate, render, onMember, getDocument = () => ({}), productCard, readOnly = false }) {
  let member = null, orders = [], devices = [], recoveryKey = '', error = '', busy = false, loaded = false, pending, generation = 0;
  let credits = { available: 0, reserved: 0, enabled: false, items: [], transactions: [] }, favorites = [];
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('rr-roost-' + workspaceId) : null;
  const joinProfile = { name: '', preferredName: '', email: '', phone: '' };
  let profileDraft;
  let entryView = 'welcome', helpOpen = false;
  let emailLoginEnabled = false, registrationPaused = false, emailNotice = '';
  const registrationResultMessage = rrText("copy_770879e87303","If registration can continue with these details, check your inbox and spam folder for a verification link. Email delivery may be delayed or temporarily unavailable. If you have already joined, use Sign In or Forgot Password.");
  const resendInstructions = rrText("copy_21eb0f84bfdb","Select Resend Verification Email to open a form, then enter the email address and password from your original registration. If retrying later still produces no email, start registration again with the same details.");
  let submittedEmail = '', verificationSucceeded = false;
  const emailLink = /^#auth=(verify|reset)\.([a-f0-9]{48})$/.exec(location.hash);
  let emailAction = emailLink?.[1], emailToken = emailLink?.[2];
  window.addEventListener('hashchange', () => {
    const incoming = /^#auth=(verify|reset)\.([a-f0-9]{48})$/.exec(location.hash);
    if (!incoming) return;
    emailAction = incoming[1]; emailToken = incoming[2]; emailNotice = ''; verificationSucceeded = false; entryView = 'welcome';
    history.replaceState(null, '', location.pathname + location.search); void action(completeEmailVerification)(); render();
  });
  if (emailLink) history.replaceState(null, '', location.pathname + location.search);
  let accountDeletionEnabled = false, deletionStep = '', deletionPassword = '', deletionProof = '', deletionPhrase = '', deletionConfirmed = false;
  let passwordLoginEnabled = false;
  const passwordDraft = { username: '', password: '', name: '', currentPassword: '', recoveryKey: '' };
  let simpleLoginEnabled = false, contactDraft = '', codeDraft = '', preferredDraft = '', contactStep = 'contact', linkContact = false, resendAt = 0;
  function showEntry(view) {
    if (busy) return;
    passwordDraft.password = ''; passwordDraft.currentPassword = ''; passwordDraft.recoveryKey = '';
    emailAction = null; emailToken = null;
    verificationSucceeded = false;
    entryView = view; helpOpen = false; error = ''; render();
    document.querySelector('.roost-entry h1')?.focus();
  }
  let cashPickup = {};
  const api = (path, data) => request(path + (data === undefined ? '?workspace=' + workspaceId : ''), data === undefined ? undefined : { ...data, workspaceId });
  const action = fn => async () => {
    if (busy) return;
    busy = true; error = ''; render();
    try { if (pending) await pending; await fn(); }
    catch (e) { error = e.message; }
    finally {
      busy = false; render();
      if (entryView === 'email-check' || entryView === 'email-done' && verificationSucceeded) document.querySelector('.roost-entry h1')?.focus();
    }
  };
  function clearPrivate() {
    deletionStep = ''; deletionPassword = ''; deletionProof = ''; deletionPhrase = ''; deletionConfirmed = false;
    entryView = 'welcome'; helpOpen = false; contactDraft = ''; codeDraft = ''; preferredDraft = ''; contactStep = 'contact'; linkContact = false;
    Object.keys(passwordDraft).forEach(key => passwordDraft[key] = '');
    generation++; cashPickup = {}; member = null; orders = []; devices = []; favorites = []; credits = { available: 0, reserved: 0, enabled: false, items: [], transactions: [] }; recoveryKey = ''; profileDraft = undefined;
    Object.assign(joinProfile, { name: '', preferredName: '', email: '', phone: '' });
    Object.assign(commentDraft, { name: '', body: '', consent: false }); onMember(null);
  }
  channel?.addEventListener('message', () => { clearPrivate(); loaded = false; render(); void refresh(); });
  window.addEventListener('pagehide', () => { clearPrivate(); loaded = false; render(); });
  window.addEventListener('pageshow', event => { if (event.persisted) { clearPrivate(); loaded = false; render(); void refresh(); } });
  async function completeEmailVerification() {
    if (emailAction !== 'verify' || !emailToken) return;
    const verificationToken = emailToken;
    emailAction = null; emailToken = null; entryView = 'email-done';
    try {
      const verified = await api('/api/roost/email/verify', { token: verificationToken });
      emailNotice = verified.message;
      verificationSucceeded = true;
    } catch (e) { error = e.message; }
  }
  async function refresh(rerender = true, duringAction = false) {
    if (readOnly) { loaded = true; return; }
    if (busy && !duringAction) return false;
    if (pending) return pending;
    const started = generation;
    pending = (async () => {
      try {
        const result = await api('/api/roost/me');
        if (started !== generation) return false;
        accountDeletionEnabled = result.accountDeletionEnabled === true;
        emailLoginEnabled = result.emailLoginEnabled === true;
        await completeEmailVerification();
        registrationPaused = result.registrationPaused === true;
        passwordLoginEnabled = result.passwordLoginEnabled === true;
        simpleLoginEnabled = result.simpleLoginEnabled === true;
        const changed = member?.id !== result.member?.id;
        if (!result.member && member) { clearPrivate(); }
        const viewChanged = JSON.stringify(cashPickup) !== JSON.stringify(result.cashPickup || {}) || !loaded || changed || JSON.stringify(orders) !== JSON.stringify(result.orders || []) || JSON.stringify(devices) !== JSON.stringify(result.devices || []) || JSON.stringify(credits) !== JSON.stringify(result.credits || { available: 0, reserved: 0, enabled: false, items: [], transactions: [] }) || JSON.stringify(favorites) !== JSON.stringify(result.favorites || []);
        credits = result.credits || { available: 0, reserved: 0, enabled: false, items: [], transactions: [] }; favorites = result.favorites || [];
        cashPickup = result.cashPickup || {}; member = result.member; orders = result.orders || []; devices = result.devices || []; loaded = true;
        if (changed) { profileDraft = member ? { ...member.profile } : undefined; onMember(member); }
        if (rerender && viewChanged) render();
        return viewChanged;
      } catch (e) { if (started !== generation) return false; const hadPrivate = !!member; if (hadPrivate) clearPrivate(); error = e.message; loaded = true; if (rerender || hadPrivate) render(); return hadPrivate; }
      finally { pending = null; }
    })();
    return pending;
  }
  const authenticate = async (kind, profile) => {
    if (kind === 'add' && (!member?.passkeyAdditionUntil || Date.parse(member.passkeyAdditionUntil) <= Date.now())) await authenticate('login');
    const result = await api('/api/roost/options', { kind, profile });
    const response = await passkey(result.options, kind !== 'login');
    const verified = await api('/api/roost/verify', { response });
    await authenticated(verified.recoveryKey || '');
  };
  async function authenticated(key) {
    // A background response from before authentication must not erase the new
    // account/recovery key or repaint the previous account after a sign-in.
    generation++;
    if (pending) await pending;
    recoveryKey = key;
    await refresh(false, true); channel?.postMessage('changed');
  }
  const profileFields = (profile, suffix = '', settings = false) => h('div', { class: 'customer-fields' },
    field(rrFormat("copy_2b3412cba0b4","Preferred name (optional){value1}",[suffix]), profile.preferredName || '', v => profile.preferredName = v, { name: 'customer-preferred-name', maxlength: 40 }),
    field(sourceConcat([(settings?rrText("copy_9556279d7eb0",'Full Name'):rrText("copy_71846af5378f",'Name')),suffix]), profile.name, v => profile.name = v, { name: 'customer-name', autocomplete: 'name', required: true, maxlength: 80 }),
    field(sourceConcat([(settings?rrText("copy_1a7e8dc9e553",'Email Address'):rrText("copy_23f446369b6a",'Email')),suffix]), profile.email, v => profile.email = v, { name: 'customer-email', autocomplete: 'email', type: 'email', required: true, maxlength: 254 }),
    field(sourceConcat([(settings?rrText("copy_491df2fa56af",'Phone Number'):rrText("copy_0e061222372f",'Phone')),suffix]), profile.phone, v => profile.phone = v, { name: 'customer-phone', autocomplete: 'tel', type: 'tel', required: true, maxlength: 32 }));
  function recoveryCard() {
    if (!recoveryKey) return null;
    return h('section', { class: 'recovery-card', 'aria-label': rrText("copy_11f5720b1261",'Save your recovery key') },
      h('h2', {}, passwordLoginEnabled ? rrText("copy_5124a9dbeff6",'Save your recovery code') : rrText("copy_80d53c74f8f1",'Keep a way back in')),
      passwordLoginEnabled && member?.username && !member.verifiedEmail ? h('p', {}, rrFormat("copy_8873084e6097","Username: {value1}",[member.username])) : null,
      h('p', {}, member?.verifiedEmail ? rrText("copy_7811cb77629f",'Save this replacement recovery code somewhere safe. Email password recovery is also available.') : passwordLoginEnabled ? rrText("copy_89e8b748c89b",'Save this recovery code in a safe place or your password manager. You will need it if you forget your password. It is shown only now; we cannot send an email or text to reset your password.') : rrText("copy_fc6f6507e62b",'Save this recovery key in your password manager. Use it if you lose access to your passkeys. It is shown only now.')),
      h('input', { value: recoveryKey, readonly: true, 'aria-label': rrText("copy_559f7d61e192",'Roost recovery key'), autocomplete: 'off' }),
      button(rrText("copy_209946a34b8e",'Copy recovery key'), guard(async () => { await navigator.clipboard.writeText(recoveryKey); notify(rrText("copy_468d1d8126f6",'Recovery key copied. Save it in your password manager.')); }), { class: 'secondary-button' }),
      button(rrText("copy_8a55c8f7adc5",'I saved my recovery key'), () => { recoveryKey = ''; render(); }, { class: 'primary-link' }));
  }
  function roost(settings = false) {
    if(loaded&&!member){try{const intent=sessionStorage.getItem('rr-cash-entry');if(intent){sessionStorage.removeItem('rr-cash-entry');entryView=intent==='join'?(emailLoginEnabled?'email-join':passwordLoginEnabled?'password-join':'join'):(emailLoginEnabled?'email-signin':passwordLoginEnabled?'password-signin':'signin');}}catch{}}
    if (emailLoginEnabled && emailAction) return emailEntry();
    if (!loaded) return h('main', { class: 'section-inner roost-page' }, h('h1', {}, rrText("copy_77ba0ac5f579",'The Roost')), h('p', { role: 'status' }, rrText("copy_16acd3ed75d2",'Opening your Roost…')));
    if (!member) return entry();
    if (settings) return accountSettings();
    const heading = h('div', { class: 'page-intro' }, h('h1', {}, member ? [greeting(),', ',(member.profile.preferredName||member.profile.name.split(' ')[0]),'.'] : rrText("copy_bb79c00f09e2",'Make yourself at home.')),
      h('p', {}, member ? rrText("copy_3a37683d1769",'Welcome back to The Roost.') : rrText("copy_6459ab37b057",'The Roost keeps your pickup details and orders together. Joining is always optional.')));
    const result = h('main', { class: 'section-inner roost-page' }, heading, error ? h('p', { role: 'alert', class: 'form-error' }, rrMessage(error)) : null, recoveryCard());
    if (member) {
      result.append(dashboard(), h('div', { class: 'roost-layout', style: { gridTemplateColumns: '1fr' } },
        h('section', { id: 'my-orders', class: 'member-orders', 'aria-label': rrText("copy_3309d8c50958",'Your Roost orders') },
          h('div', { class: 'panel-heading' }, h('h2', {}, rrText("copy_88d83460320c",'My Orders')), button(rrText("copy_4083a388b0a4",'Refresh orders'), action(() => refresh(false, true)), { class: 'text-button', disabled: busy })),
          orders.length ? orders.map(order => h('article', { class: 'member-order' },
            h('div', {}, h('h3', {}, order.orderNumber), h('p', {}, splitPickups(order)?order.pickupGroups.map(g=>pickupLabel(g.pickup)).join(' · '):order.pickupChange && !order.pickupChange.replacement ? rrText("copy_e3316f40b33a",'Awaiting makeup date') : pickupLabel(order.pickup))),
            pickupRequest({...order,pickupCustomerName:member.profile.name}, async payload => { await api('/api/roost/pickup-request', {orderId:order.id,...payload}); await refresh(false,true); return true; }, busy), pickupNotice(order, payload => action(async () => { await api('/api/roost/pickup-response', { ...payload, orderId: order.id }); await refresh(false, true); })(), busy),
            h('p', {}, order.lines.map(l => `${l.qty} × ${l.name}`).join(', ')),
            order.selectedPaymentMethod === 'cash_pickup' ? h('p', {}, rrFormat("copy_8334d595e8e1","Cash at Pickup · Cash Due: {value1}",[money(order.paymentVerifiedAt || order.status === 'canceled' || order.resolution ? 0 : order.total)])) : null,
            h('p', { class: 'order-state' }, paymentLabels[order.paymentStatus || 'not_collected'], ' · ', fulfillmentLabels[order.status || 'pending']),
            h('div', { class: 'member-order-bottom' }, h('strong', {}, money(order.total)), h('a', { href: order.trackingPath, class: 'primary-link' }, rrText("copy_b6e128ae31cd",'View & manage order'))), h('div', { class: 'reorder-links' }, order.lines.map(l => getDocument().products?.some(p => p.id === l.productId) ? link('/product/' + l.productId, rrFormat("copy_99a04a839d58","View {value1}",[l.name]), 'text-button') : h('span', { class: 'small-note' }, rrFormat("copy_60648cc7fd13","{value1} is currently unavailable",[l.name]))))))
            : h('div', { class: 'gentle-empty' }, h('h3', {}, rrText("copy_9005014286a0",'Something good is waiting.')), h('p', {}, rrText("copy_284b437cbe1d",'Orders you place while signed in will appear here.')), link('/shop', rrText("copy_41dcdf0942e4",'Start Shopping'), 'primary-link')),
          h('details', { class: 'claim-order' }, h('summary', {}, rrText("copy_ddb7f2faa48a",'Add an order placed as a guest')),
            h('p', {}, rrText("copy_11cdb25511c9",'Paste the complete private tracking link from your order confirmation.')),
            h('form', { onsubmit: async e => { e.preventDefault(); const input = e.currentTarget.elements.link; await action(async () => { await api('/api/roost/claim-order', { link: input.value }); await refresh(false, true); notify(rrText("copy_aad067599c3f",'Order added to your Roost.')); })(); } },
              h('label', { class: 'field' }, rrText("copy_111a538245ac",'Private tracking link'), h('input', { name: 'link', type: 'text', required: true, autocomplete: 'off' })),
              h('button', { type: 'submit', class: 'secondary-button', disabled: busy }, rrText("copy_1b957684df65",'Add my order'))))),
        ));
      result.append(creditPanel(), favoritesPanel(), link('/roost/settings', rrText("copy_549862e2a28d",'Account Settings'), 'text-button'));
    }
    if (busy) result.append(h('p', { role: 'status', class: 'small-note' }, emailLoginEnabled ? rrText("copy_b3f5817597fa",'Please wait…') : rrText("copy_9d1e1b5c5960",'Please finish the sign-in prompt.')));
    return result;
  }
  function deletionSettings() {
    const consequences = 'Deleting your account permanently removes your sign-in details, remembered devices, saved profile and favorites. You will be signed out on every device. This cannot be undone. Existing orders and records needed for fulfillment, tax, accounting or disputes are retained by Rise & Roost; private order tracking links continue to work. You may register again with the same email, but your old membership will not be restored. Bakery email updates to your verified sign-in email will stop. We keep a minimal unsubscribe and consent record to honor your choice.';
    const updateConfirmation = () => { const submit = document.querySelector('[data-delete-confirm]'); if (submit) submit.disabled = busy || deletionPhrase !== 'DELETE MY ACCOUNT' || !deletionConfirmed; };
    const cancel = () => { deletionStep = ''; deletionPassword = ''; deletionProof = ''; deletionPhrase = ''; deletionConfirmed = false; error = ''; render(); document.getElementById('delete-account-start')?.focus(); };
    return h('section', { 'aria-labelledby': 'delete-account-heading' },
      h('h2', { id: 'delete-account-heading' }, rrText("copy_ba7f76d38b00",'Delete My Account')),
      h('p', {}, consequences),
      h('p', { id: 'delete-account-orders' }, rrText("copy_588f139a0fd1",'Pending orders, open disputes and unused or reserved return credits must be resolved before deletion. Deletion does not cancel an order or issue a refund.')),
      !accountDeletionEnabled ? h('p', {}, rrText("copy_e75e9da95d3a",'Account deletion is not available yet.')) :
      !deletionStep ? button(rrText("copy_ba7f76d38b00",'Delete My Account'), () => { deletionStep = 'password'; render(); document.querySelector('[name="deletion-password"]')?.focus(); }, { id: 'delete-account-start', class: 'text-button', disabled: busy }) :
      deletionStep === 'password' ? h('form', { onsubmit: async e => {
        e.preventDefault(); const password = deletionPassword; deletionPassword = '';
        await action(async () => { const result = await api('/api/roost/delete-account/prepare', { password }); deletionProof = result.confirmationToken; deletionStep = 'confirm'; })();
        document.querySelector('[name="deletion-confirmation"]')?.focus();
      } }, h('h3', {}, rrText("copy_308c55081a02",'Confirm your password')),
        field(rrText("copy_623906a74455",'Current password'), deletionPassword, v => deletionPassword = v, { name: 'deletion-password', type: 'password', autocomplete: 'current-password', required: true, maxlength: 512, disabled: busy }),
        h('button', { type: 'submit', class: 'secondary-button', disabled: busy }, rrText("copy_7d8311aea75d",'Continue to deletion confirmation')),
        button(rrText("copy_47f74f1f611f",'Keep my account'), cancel, { class: 'text-button', disabled: busy })) :
      h('form', { 'aria-describedby': 'delete-account-orders', onsubmit: async e => {
        e.preventDefault(); const confirmation = deletionPhrase, confirmed = deletionConfirmed;
        await action(async () => {
          await api('/api/roost/delete-account/confirm', { confirmationToken: deletionProof, confirmation, confirmed });
          clearPrivate(); loaded = false; channel?.postMessage('changed'); navigate('/roost'); notify(rrText("copy_f7860dd06a81",'Your account has been deleted. Existing order tracking links still work.'));
        })();
      } }, h('h3', {}, rrText("copy_22111318162d",'Permanently delete your account')),
        h('p', {}, rrText("copy_5ba8de2ad8cd",'Type DELETE MY ACCOUNT and confirm you understand the permanent consequences. This confirmation expires after five minutes.')),
        field(rrText("copy_d8062e93b391",'Type DELETE MY ACCOUNT'), deletionPhrase, v => { deletionPhrase = v; updateConfirmation(); }, { name: 'deletion-confirmation', autocomplete: 'off', required: true, pattern: 'DELETE MY ACCOUNT', disabled: busy }),
        h('label', { class: 'field' }, h('input', { type: 'checkbox', name: 'deletion-acknowledgment', checked: deletionConfirmed, required: true, disabled: busy, onchange: e => { deletionConfirmed = e.target.checked; updateConfirmation(); } }), rrText("copy_367179573964",'I understand this is permanent and existing business and order records are retained.')),
        h('button', { type: 'submit', class: 'secondary-button', 'data-delete-confirm': '', disabled: busy || deletionPhrase !== 'DELETE MY ACCOUNT' || !deletionConfirmed }, rrText("copy_09b23fff3450",'Permanently delete my account')),
        button(rrText("copy_47f74f1f611f",'Keep my account'), cancel, { class: 'text-button', disabled: busy })));
  }

  function validateMemberContact(form, emailName = 'customer-email', phoneName = 'customer-phone') {
    const email = form.elements[emailName], phone = form.elements[phoneName];
    email.setCustomValidity(String(rrMessage(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? '' : 'Enter a valid email address.')));
    phone.setCustomValidity(String(rrMessage(/^\+?[()\d .-]+$/.test(phone.value.trim()) && /^[0-9]{10,15}$/.test(phone.value.replace(/\D/g, '')) ? '' : 'Enter a valid phone number with 10 to 15 digits.')));
    return form.reportValidity();
  }
  function accountSettings() {
      const profile = profileDraft ||= { ...member.profile, email: member.profile.email || member.verifiedEmail || '' };
      const form = h('form', { class: 'roost-profile', oninput: e => e.target.setCustomValidity?.(String(rrMessage(''))), onsubmit: async e => {
        e.preventDefault();
        profile.preferredName = form.elements['customer-preferred-name'].value; profile.name = form.elements['customer-name'].value; profile.email = form.elements['customer-email'].value; profile.phone = form.elements['customer-phone'].value;
        if (!validateMemberContact(form)) return;
        const currentPassword = form.elements['profile-current-password'].value;
        form.elements['profile-current-password'].value = '';
        await action(async () => { const result = await api('/api/roost/profile', { profile, currentPassword }); await refresh(false, true); profileDraft = {...member.profile}; onMember(member); notify(result.emailPending ? result.message || rrText("copy_231f0b52d5ca",'Check your new email for a verification link. Your current email stays in use until verified.') : rrText("copy_5daa66412347",'Your pickup details are saved.')); })();
      } }, h('h2', {}, rrText("copy_566776f1fdd8",'Personal Information')), !profile.email || !profile.phone ? h('p', {role:'status'}, rrText("copy_64df9d0da7e3",'Please complete your email address and phone number when saving your profile. Your sign-in and existing orders remain available.')) : null,
        profileFields(profile, '', true),
        h('p', {class:'small-note'}, rrText("copy_5b83ec86100d",'Changing your email requires your current password and a verification link. Your current email stays in use until verification is complete.')),
        field(rrText("copy_84905f29e9f3",'Current password for email changes'), '', () => {}, {name:'profile-current-password',type:'password',autocomplete:'current-password',maxlength:512}), h('button' , { type: 'submit', class: 'primary-link', disabled: busy }, rrText("copy_a5e27c7f83c2",'Save my details')));
    return h('main', { class: 'section-inner roost-page', 'data-roost-view': 'settings' },
      link('/roost', rrText("copy_bbf01a8b7edc",'Back to The Roost'), 'text-button'),
      h('div', { class: 'page-intro' }, h('h1', {}, rrText("copy_549862e2a28d",'Account Settings'))),
      error ? h('p', { role: 'alert', class: 'form-error' }, rrMessage(error)) : null, recoveryCard(), form,
      h('section', {}, h('h2', {}, rrText("copy_e24e7f6423c9",'Pickup Details')),
        h('dl', {}, ...[[rrText("copy_56bed7839eb8",'Full Name'), 'name'], [rrText("copy_72bb9fb910b7",'Email Address'), 'email'], [rrText("copy_312e7e74c2bc",'Phone Number'), 'phone']].map(([label, key]) => h('div', {}, h('dt', {}, label), h('dd', {}, member.profile[key] || rrText("copy_7af2324b7a12",'Not saved'))))),
        h('p', {}, rrText("copy_c1a4ea8af11d",'Your saved name, email and phone above are used to prefill checkout. You can change them for an individual order at checkout. Saving these details does not change existing orders or your verified sign-in email.')), h('p', {}, rrText("copy_5d8935ebf8b7",'Choose an available pickup date and time at checkout.'))),
      h('section', { class: 'account-controls' },
          h('h2', {}, rrText("copy_d4e86c71a570",'Password & Security')), h('p', {}, rrText("copy_f4b33ca1e3c9",'Welcome back to The Roost! This personal device stays signed in for about 30 days after your last visit, for at most 90 days. Log out on shared computers.')),
          emailLoginEnabled ? emailSettings() : passwordLoginEnabled ? passwordSettings() : simpleLoginEnabled ? contactSettings() : null,
          button(rrText("copy_750260d4bf98",'Sign out of all devices'), action(async () => { await api('/api/roost/logout-all', {}); clearPrivate(); channel?.postMessage('changed'); navigate('/roost'); }), { class: 'text-button', disabled: busy }),
          h('p', { class: 'small-note' }, emailLoginEnabled ? rrText("copy_f7c2137de643",'Verify your sign-in email in Account Settings. Pickup details do not change your verified email.') : passwordLoginEnabled ? rrText("copy_086595644df7",'Your username and password keep your account secure. Your pickup contact details do not grant account access.') : rrText("copy_7f9c63143769",'Your passkey verifies your Roost membership. Contact details are for pickup, never proof of account ownership.')),
          !member.verifiedEmail ? button(rrText("copy_2b2d9d746b55",'Add a passkey on this device'), action(() => authenticate('add')), { class: 'secondary-button', disabled: busy }) : null,
          h('details', { class: 'remembered-devices' }, h('summary', {}, rrText("copy_8107bd0d415d",'Remembered devices')),
            devices.map(device => h('div', { class: 'remembered-device' }, h('p', {}, device.label, device.current ? rrText("copy_db38aa1afb75",' · This device') : ''),
              !device.current ? button(rrFormat("copy_2c4a4da2d861","Log out {value1}",[device.label]), action(async () => { await api('/api/roost/revoke-device', { deviceId: device.id }); await refresh(false, true); }), { class: 'text-button', disabled: busy }) : null))),
          button(rrText("copy_589b1c34dc55",'Log Out'), action(async () => {
            await api('/api/roost/logout', {}); clearPrivate(); channel?.postMessage('changed'); navigate('/roost');
          }), { class: 'text-button', disabled: busy })),
      deletionSettings());
  }
  function roostInfoButton() {
    return button(rrText("copy_7b5a29074055",'What is The Roost?'), event => {
      const trigger = event.currentTarget;
      const findJoin = () => document.querySelector('.roost-entry [data-roost-join]:not(:disabled)');
      const available = !registrationPaused && (!readOnly || visualPreview) && !busy && loaded && !!findJoin();
      const close = button('×', () => dialog.close(), { class: 'roost-info-close', 'aria-label': 'Close The Roost introduction', autofocus: true });
      const dialog = h('dialog', { class: 'roost-info-dialog', 'aria-labelledby': 'roost-info-title', 'aria-describedby': 'roost-info-subtitle', style: Object.fromEntries(['--paper', '--green', '--ink', '--muted', '--heading', '--button-radius'].map(name => [name, getComputedStyle(trigger).getPropertyValue(name)])) },
        close,
        h('span', { class: 'roost-info-heart', 'aria-hidden': true }, '♡'),
        h('h2', { id: 'roost-info-title' }, rrText("copy_16042bd6aab5",'Welcome to The Roost')),
        h('p', { id: 'roost-info-subtitle', class: 'roost-info-subtitle' }, rrText("copy_40849604a207",'A little place to call your own.')),
        h('div', { class: 'roost-info-copy' },
          h('p', {}, rrText("copy_f2fd32f137b9",'At Rise & Roost, we believe the sweetest things in life are made with love, shared with neighbors, and enjoyed together.')),
          h('p', {}, rrText("copy_72635c7e7ec2",'The Roost is our little way of making you feel right at home. Create a free account to keep your orders in one place, make future visits easier, and enjoy special conveniences like paying with cash at pickup.')),
          h('p', {}, rrText("copy_5b34b9ba7d5c","Whether you're stopping by for fresh eggs, homemade sourdough, or something sweet, we're so glad you're here.")),
          h('p', {}, rrText("copy_46526e6a797b",'From our family to yours, welcome to The Roost!'))),
        h('p', { class: 'roost-info-guest' }, rrText("copy_9dda5ec1e60e","Just browsing? You're always welcome to shop as a guest.")),
        !available ? h('p', { class: 'roost-info-availability' }, rrText("copy_70a322e5a4f4",'Registration is currently unavailable. You’re always welcome to shop as a guest.')) : null,
        button(available ? rrText("copy_4d7be99923dd",'Join The Roost') : rrText("copy_4f999746a1b1",'Registration currently unavailable'), () => {
          const join = !registrationPaused && !readOnly && !busy && findJoin();
          dialog.close();
          if (join) {
            join.click();
            const heading = document.querySelector('.roost-entry h1');
            if (heading) { heading.tabIndex = -1; heading.focus(); }
          }
        }, { class: 'primary-link roost-info-join', disabled: !available }));
      const previousOverflow = document.body.style.overflow;
      dialog.addEventListener('close', () => {
        document.body.style.overflow = previousOverflow;
        dialog.remove();
        if (trigger.isConnected) trigger.focus();
      }, { once: true });
      dialog.addEventListener('keydown', event => {
        if (event.key !== 'Tab') return;
        const controls = [...dialog.querySelectorAll('button:not(:disabled)')];
        const first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      });
      dialog.addEventListener('click', event => {
        const box = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
      });
      document.body.append(dialog);
      document.body.style.overflow = 'hidden';
      dialog.showModal();
    }, { class: 'text-button roost-info-trigger', 'aria-haspopup': 'dialog' });
  }

  function entry() {
    if (registrationPaused && !['legacy', 'signin', 'password-recover'].includes(entryView)) return h('main', { class: 'section-inner roost-page roost-entry' },
      h('div', { class: 'page-intro' }, h('h1', {}, rrText("copy_5b6b573ca6ca",'The Roost Membership')), roostInfoButton(), h('p', {}, rrText("copy_b2ebb11c4eff",'We’re putting the finishing touches on member accounts. Check back soon!'))),
      h('section', { class: 'roost-welcome' }, link('/shop', rrText("copy_d91b23f0c5a5",'Continue Shopping'), 'primary-link'),
        h('details', {}, h('summary', {}, rrText("copy_bebe371bb077",'Existing member access')), h('p', {}, rrText("copy_86e0dd3eb7dd",'Already a member? Sign in or recover your existing account.')),
          button(rrText("copy_d1b57a31463b",'Existing member sign-in'), () => showEntry('legacy'), { class: 'text-button' }))));
    if (emailLoginEnabled && !['legacy', 'signin', 'password-recover'].includes(entryView)) return emailEntry();
    if (passwordLoginEnabled && entryView !== 'signin') return passwordEntry();
    if (simpleLoginEnabled && entryView !== 'signin') return simpleEntry();
    const title = entryView === 'signin' ? rrText("copy_64a6e9ce0023",'Welcome Back!') : entryView === 'join' ? rrText("copy_4d7be99923dd",'Join The Roost') : rrText("copy_16042bd6aab5",'Welcome to The Roost');
    const intro = entryView === 'signin' ? rrText("copy_0f17a3506603",'Sign in securely to your Roost account.') : entryView === 'join' ? rrText("copy_fb883907713c",'Create your account to keep your orders, favorites, and pickup details together.') : rrText("copy_9395bb94326c",'Your little corner of Rise & Roost.');
    const panel = h('main', { class: 'section-inner roost-page roost-entry', 'data-roost-view': entryView },
      entryView !== 'welcome' ? button(rrText("copy_36742a19229a",'Back'), () => showEntry('welcome'), { class: 'text-button entry-back', disabled: busy }) : null,
      h('div', { class: 'page-intro' }, h('h1', { tabindex: -1 }, title), h('p', {}, intro)),
      error ? h('p', { role: 'alert', class: 'form-error' }, rrMessage(error)) : null);
    if (entryView === 'welcome') {
      panel.append(h('section', { class: 'roost-welcome' },
        h('p', {}, rrText("copy_43e3851b8aa0",'View your orders, save your favorites, and enjoy member benefits. There’s a place for you here.')),
        h('div', { class: 'roost-entry-actions' },
          button(rrText("copy_094afb53a55d",'Sign In'), () => showEntry('signin'), { class: 'primary-link' }),
          button(rrText("copy_4d7be99923dd",'Join The Roost'), () => showEntry('join'), { class: 'secondary-button', 'data-roost-join': true }),
          link('/shop', rrText("copy_7d22cdf90c54",'Continue as a Guest'), 'entry-guest'))));
    } else if (entryView === 'signin') {
      panel.append(h('section', { class: 'roost-signin' },
        !simpleLoginEnabled && !passwordLoginEnabled ? h('p', {}, rrText("copy_ad830d8198de",'Email and phone sign-in are not available yet. Use a passkey, your saved recovery key, or continue as a guest.')) : null,
        button(rrText("copy_69e58a1b9adf",'Sign in with a Passkey'), action(() => authenticate('login')), { class: 'primary-link', disabled: busy || readOnly }),
        h('details', { open: helpOpen, ontoggle: e => { helpOpen = e.currentTarget.open; } },
          h('summary', {}, rrText("copy_8ffbc30d5c0e",'Need help signing in?')),
          h('p', {}, rrText("copy_cb575b462143",'Use the recovery key you saved when you joined. Recovery signs out remembered devices and removes old passkeys. Save your replacement key, then add a new passkey.')),
          h('form', { onsubmit: async e => { e.preventDefault(); const code = e.currentTarget.elements.key.value.trim(); await action(async () => { const r = await api('/api/roost/recover', { recoveryKey: code }); await authenticated(r.recoveryKey); })(); } },
            h('label', { class: 'field' }, rrText("copy_08f23282b1d7",'Saved recovery key'), h('input', { name: 'key', type: 'password', required: true, autocomplete: 'off' })),
            h('button', { type: 'submit', class: 'secondary-button', disabled: busy || readOnly }, rrText("copy_4ccb1147f463",'Recover my Roost'))),
          h('p', { class: 'small-note' }, rrText("copy_5c163cb26893",'Without a passkey or saved recovery key, contact details alone cannot safely restore access.'))),
        link('/shop', rrText("copy_7d22cdf90c54",'Continue as a Guest'), 'entry-guest')));
    } else {
      const profile = joinProfile;
      const form = h('form', { class: 'join-roost', onsubmit: async e => {
        e.preventDefault();
        profile.preferredName = form.elements['customer-preferred-name'].value; profile.name = form.elements['customer-name'].value; profile.email = form.elements['customer-email'].value; profile.phone = form.elements['customer-phone'].value;
        if (!validateMemberContact(form)) return;
        await action(() => authenticate('register', profile))();
      } }, profileFields(profile),
        h('p', { class: 'small-note' }, rrText("copy_f887d48a83ea",'Your device will help you create a secure sign-in.')),
        h('button', { type: 'submit', class: 'primary-link', disabled: busy || readOnly }, busy ? rrText("copy_6d017231fb52",'Opening secure sign-in…') : rrText("copy_920b509335d5",'Create My Account')));
      panel.append(form);
    }
    if (busy) panel.append(h('p', { role: 'status', class: 'small-note' }, emailLoginEnabled ? rrText("copy_b3f5817597fa",'Please wait…') : rrText("copy_9d1e1b5c5960",'Please finish the sign-in prompt.')));
    return panel;
  }
  function checkNewPassword(form) {
    const input = form.elements.password;
    input.setCustomValidity(String(rrMessage(customerPasswordError(input.value))));
    return form.reportValidity();
  }
  function emailPassword(label, name = 'password', confirmation = false) {
    const input = h('input', { name, type: 'password', required: true, autocomplete: confirmation ? 'new-password' : 'current-password', ...(confirmation ? { minlength: 8, oninput: e => e.currentTarget.setCustomValidity(String(rrMessage(customerPasswordError(e.currentTarget.value)))) } : {}), maxlength: 256 });
    return h('div', {}, h('label', { class: 'field' }, label, input), button(rrText("copy_b931fb12978c",'Show password'), e => {
      input.type = input.type === 'password' ? 'text' : 'password';
      setText(e.currentTarget,rrMessage(input.type === 'password' ? rrText("copy_b931fb12978c",'Show password') : rrText("copy_f601ad3dd0e0",'Hide password')));
    }, { class: 'text-button', type: 'button' }));
  }
  function emailForm(kind) {
    const signup = kind === 'register', reset = kind === 'reset' || kind === 'recover', linkEmail = kind === 'link';
    const form = h('form', { class: 'contact-login password-login', oninput: e => e.target.setCustomValidity?.(String(rrMessage(''))), onsubmit: e => {
      e.preventDefault();
      if ((signup || reset || linkEmail && !member.username) && !checkNewPassword(e.currentTarget)) return;
      if (signup && !validateMemberContact(e.currentTarget, 'email', 'phone')) return;
      const values = Object.fromEntries(new FormData(e.currentTarget));
      void action(async () => {
        const r = await api('/api/roost/email/' + kind, { ...values, ...(emailToken ? { token: emailToken } : {}) });
        if (kind === 'login' || kind === 'recover') { await authenticated(r.recoveryKey); return; }
        emailNotice = r.message || (signup || kind === 'resend' ? registrationResultMessage : 'If registration is pending, we’ll send a verification email.');
        if (signup) { submittedEmail = values.email; entryView = 'email-check'; }
        if (kind === 'reset' || kind === 'verify') { emailAction = null; emailToken = null; await refresh(false, true); entryView = 'email-done'; }
        if (linkEmail) await refresh(false, true);
      })();
    } },
    signup ? h('label', { class: 'field' }, rrText("copy_491df2fa56af",'Phone Number'), h('input', {name:'phone',type:'tel',autocomplete:'tel',required:true,maxlength:32,oninput:e=>e.target.setCustomValidity(String(rrMessage('')))})) : null,
    signup ? h('label', { class: 'field' }, rrText("copy_9556279d7eb0",'Full Name'), h('input', { name: 'name', autocomplete: 'name', required: true, maxlength: 80 })) : null,
    (!reset || kind === 'recover') && kind !== 'verify' ? h('label', { class: 'field' }, linkEmail ? rrText("copy_62bbfce98b14",'New Email Address') : rrText("copy_1a7e8dc9e553",'Email Address'), h('input', { name: 'email', type: 'email', autocomplete: 'email', autocapitalize: 'none', required: true, maxlength: 254, value: linkEmail ? member.verifiedEmail || member.profile.email : kind === 'resend' ? submittedEmail : '' })) : null,
    ['register', 'login', 'resend', 'reset', 'recover'].includes(kind) ? emailPassword(reset ? rrText("copy_507dcfd94c3b",'New Password') : rrText("copy_39e518fb255a",'Password'), 'password', signup || reset) : null,
    kind === 'recover' ? h('label', { class: 'field' }, rrText("copy_fe982a4f09be",'Saved Recovery Code'), h('input', { name: 'recoveryKey', type: 'password', autocomplete: 'off', required: true, maxlength: 48 })) : null,
    reset ? emailPassword(rrText("copy_d03dd45d3c26",'Confirm New Password'), 'confirmPassword', true) : null,
    linkEmail ? emailPassword(member.username ? rrText("copy_d8d5536e5b0d",'Current Password') : rrText("copy_75333f1f9b72",'Choose a Password'), member.username ? 'currentPassword' : 'password', !member.username) : null,
    signup || reset || linkEmail && !member.username ? h('p', { class: 'small-note' }, rrFormat("copy_password_hint_wording",customerPasswordHint.replace(/\d+/,'{value1}'),[customerPasswordHint.match(/\d+/)?.[0]||''])) : null,
    h('button', { type: 'submit', class: 'primary-link', disabled: busy || readOnly }, ({ register: rrText("copy_a946edf37983",'Create an Account'), login: rrText("copy_7272f1a5ce82",'Sign In'), forgot: rrText("copy_ed5ac7dd4ea6",'Send Reset Link'), resend: rrText("copy_47bfbf0d2a8c",'Resend Verification Email'), reset: rrText("copy_612171fa7fde",'Save New Password'), recover: rrText("copy_54a1ddef815a",'Recover My Account'), verify: rrText("copy_caaf47266578",'Verify My Email'), link: rrText("copy_992da35782b5",'Send Verification Link') })[kind]));
    return form;
  }
  function emailConfirmation(verified) {
    return h('main', { class: 'section-inner roost-page roost-entry roost-password-entry', style: { textAlign: 'center' } },
      h('div', { class: 'page-intro', role: 'status' },
        h('div', { 'aria-hidden': 'true', style: { color: 'var(--green)', fontSize: '64px', lineHeight: '1', marginBottom: '24px' } }, verified ? '✓' : '✉'),
        h('h1', { tabindex: '-1' }, verified ? rrText("copy_600fcc265653",'Email Verified Successfully!') : rrText("copy_113e3fc126d0",'Check Your Email')),
        h('p', {}, verified ? rrText("copy_b34dd67a298b",'Welcome to The Roost! Your account is ready.') : rrMessage(emailNotice) || rrMessage(registrationResultMessage)),
        !verified && submittedEmail ? h('p', { style: { overflowWrap: 'anywhere', fontWeight: '600' } }, submittedEmail) : null,
        h('p', {}, verified ? rrText("copy_bee5278b1afd",'Please return to your original Rise & Roost page and sign in.') : rrText("copy_fe6a542c064e",'If a verification email arrives, tap Verify Your Email to finish joining The Roost.'))),
      h('div', { class: 'roost-entry-actions' },
        verified ? button(rrText("copy_094afb53a55d",'Sign In'), () => { emailNotice = ''; showEntry('email-signin'); }, { class: 'primary-link', disabled: busy }) : link('/shop', rrText("copy_d91b23f0c5a5",'Continue Shopping'), 'primary-link'),
        !verified ? button(rrText("copy_f07f85120e8b",'Already verified? Sign In'), () => { emailNotice = ''; showEntry('email-signin'); }, { class: 'secondary-button', disabled: busy }) : null,
        !verified ? button(rrText("copy_c38a31a224ba",'Resend Verification Email'), () => { emailNotice = ''; showEntry('email-resend'); }, { class: 'text-button', style: { minHeight: '44px' }, disabled: busy }) : null),
      !verified ? h('p', { class: 'small-note' }, resendInstructions) : null);
  }
  function emailEntry() {
    if (entryView === 'email-check') return emailConfirmation(false);
    if (entryView === 'email-done' && verificationSucceeded) return emailConfirmation(true);
    const kind = entryView === 'email-done' ? 'done' : emailAction && !emailNotice ? emailAction : entryView === 'email-recover' ? 'recover' : entryView === 'email-join' ? 'register' : entryView === 'email-forgot' ? 'forgot' : entryView === 'email-resend' ? 'resend' : 'login';
    return h('main', { class: 'section-inner roost-page roost-entry roost-password-entry' },
      h('div', { class: 'page-intro' }, h('h1', {}, kind === 'done' && emailNotice?.startsWith('Email Verified Successfully') ? rrText("copy_a4696c9ea8b4",'Email Verified Successfully') : kind === 'register' ? rrText("copy_4d7be99923dd",'Join The Roost') : kind === 'resend' ? rrText("copy_c38a31a224ba",'Resend Verification Email') : kind === 'forgot' || kind === 'reset' ? rrText("copy_3b95842f8ba2",'Reset Your Password') : rrText("copy_16042bd6aab5",'Welcome to The Roost')), kind === 'login' ? roostInfoButton() : null),
      error ? h('p', { role: 'alert', class: 'form-error' }, rrMessage(error)) : null,
      emailNotice ? h('p', { role: 'status' }, rrMessage(emailNotice)) : null,
      kind === 'register' ? h('p', { style: { textAlign: 'center' } }, rrText("copy_e03d7060d5d9",'Welcome, neighbor! Create your account and make yourself at home in The Roost.')) : null,
      kind === 'resend' ? h('p', { class: 'small-note' }, resendInstructions) : null,
      kind !== 'done' ? emailForm(kind) : null,
      kind !== 'login' ? button(rrText("copy_094afb53a55d",'Sign In'), () => { emailNotice = ''; showEntry('email-done' === entryView ? 'email-signin' : 'welcome'); }, { class: 'text-button', disabled: busy }) : null,
      kind !== 'register' ? button(rrText("copy_7b8b7d7369a6",'Create an Account'), () => { emailNotice = ''; showEntry('email-join'); }, { 'data-roost-join': true, class: kind === 'login' ? 'secondary-button' : 'text-button', style: kind === 'login' ? { borderColor: 'var(--green)', color: 'var(--green)' } : {}, disabled: busy }) : null,
      button(rrText("copy_ebaa0f793e98",'Forgot Password?'), () => { emailNotice = ''; showEntry('email-forgot'); }, { class: 'text-button', disabled: busy }),
      kind !== 'resend' ? button(rrText("copy_c38a31a224ba",'Resend Verification Email'), () => { emailNotice = ''; showEntry('email-resend'); }, { class: 'text-button', disabled: busy }) : null,
      h('details', {}, h('summary', {}, rrText("copy_d1b57a31463b",'Existing member sign-in')), button(rrText("copy_5a3ea63f54ad",'Use email and saved recovery code'), () => showEntry('email-recover'), { class: 'text-button', disabled: busy }), h('p', {}, rrText("copy_7d4eb47aedc3",'Already joined with a username or another sign-in method? Use it once more, then verify an email in Account Settings. Your orders and favorites stay with you.')), button(rrText("copy_017c32db4bc4",'Use existing sign-in'), () => showEntry('legacy'), { class: 'text-button', disabled: busy })),
      link('/shop', rrText("copy_7d22cdf90c54",'Continue as a Guest'), 'entry-guest'));
  }
  function emailSettings() {
    return h('section', {}, h('h3', {}, member.verifiedEmail ? rrText("copy_ed978d9ab511",'Your verified email') : rrText("copy_454c4203ff7f",'Verify your sign-in email')),
      h('p', {}, member.verifiedEmail || rrText("copy_af1d10251a0d",'Keep your existing account. Verify an email here to use email and password next time.')),
      h('details', {}, h('summary', {}, member.verifiedEmail ? rrText("copy_344823afe05d",'Change email address') : rrText("copy_bdf28f7708e9",'Verify email address')), emailForm('link')),
      member.username ? h('details', {}, h('summary', {}, rrText("copy_1c8136618761",'Change password')), passwordForm('change')) : null,
      !member.verifiedEmail ? passwordSettings() : null,
      emailNotice ? h('p', { role: 'status' }, rrMessage(emailNotice)) : null);
  }
  function passwordFields(kind) {
    const signup = kind === 'register', setup = kind === 'setup', change = kind === 'change', recover = kind === 'recover';
    return [
      signup ? field(rrText("copy_03e92405543b",'Preferred name'), passwordDraft.name, v => passwordDraft.name = v, { name: 'name', autocomplete: 'given-name', required: true, maxlength: 40 }) : null,
      signup ? [field(rrText("copy_1a7e8dc9e553",'Email Address'), '', () => {}, {name:'email',type:'email',autocomplete:'email',required:true,maxlength:254}), field(rrText("copy_491df2fa56af",'Phone Number'), '', () => {}, {name:'phone',type:'tel',autocomplete:'tel',required:true,maxlength:32})] : null,
      !change ? field(rrText("copy_1faaca9577cb",'Username'), passwordDraft.username, v => passwordDraft.username = v, { name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: false, required: true, minlength: 3, maxlength: 30 }) : null,
      recover ? field(rrText("copy_3548c25229eb",'Recovery code'), passwordDraft.recoveryKey, v => passwordDraft.recoveryKey = v, { name: 'recoveryKey', type: 'password', autocomplete: 'off', required: true, maxlength: 48 }) : null,
      change ? field(rrText("copy_623906a74455",'Current password'), passwordDraft.currentPassword, v => passwordDraft.currentPassword = v, { name: 'currentPassword', type: 'password', autocomplete: 'current-password', required: true, maxlength: 128 }) : null,
      field(signup || setup || change || recover ? rrText("copy_6c5e5ab59146",'New password') : rrText("copy_39e518fb255a",'Password'), passwordDraft.password, v => passwordDraft.password = v, { name: 'password', type: 'password', autocomplete: signup || setup || change || recover ? 'new-password' : 'current-password', required: true, minlength: signup || setup || change || recover ? 8 : 1, maxlength: 256 }),
      signup || setup || change || recover ? h('p', { class: 'small-note' }, rrFormat("copy_password_hint_wording",customerPasswordHint.replace(/\d+/,'{value1}'),[customerPasswordHint.match(/\d+/)?.[0]||''])) : null
    ];
  }
  function passwordForm(kind) {
    return h('form', { class: 'contact-login password-login', oninput: e => {
      if (kind !== 'login' && e.target.name === 'password') e.target.setCustomValidity(String(rrMessage(customerPasswordError(e.target.value))));
    }, onsubmit: e => {
      e.preventDefault();
      if (kind !== 'login' && !checkNewPassword(e.currentTarget)) return;
      if (kind === 'register' && !validateMemberContact(e.currentTarget, 'email', 'phone')) return;
      // Read the native fields so password-manager autofill is respected.
      const values = Object.fromEntries(new FormData(e.currentTarget));
      passwordDraft.username = values.username || passwordDraft.username;
      passwordDraft.name = values.name || passwordDraft.name;
      void action(async () => {
        passwordDraft.password = ''; passwordDraft.currentPassword = ''; passwordDraft.recoveryKey = '';
        const result = await api('/api/roost/password/' + kind, values);
        await authenticated(result.recoveryKey || '');
        if (kind === 'setup') notify(rrText("copy_dd142203c2bd",'Your username and password are ready. This is the same Roost account.'));
        if (kind === 'change' || kind === 'recover') notify(rrText("copy_f44dabe10f8d",'Your password is saved. Other devices are signed out.'));
      })();
    } }, passwordFields(kind), h('button', { type: 'submit', class: 'primary-link', disabled: busy || readOnly }, kind === 'register' ? rrText("copy_920b509335d5",'Create My Account') : kind === 'setup' ? rrText("copy_3fdcdcbc31f6",'Save username and password') : kind === 'change' || kind === 'recover' ? rrText("copy_dff8c389b5bb",'Save new password') : rrText("copy_094afb53a55d",'Sign In')));
  }
  function passwordEntry() {
    const signup = entryView === 'password-join', recover = entryView === 'password-recover';
    return h('main', { class: 'section-inner roost-page roost-entry roost-password-entry', 'data-roost-view': signup ? 'password-join' : recover ? 'password-recover' : 'password-signin' },
      signup || recover ? button(rrText("copy_4e7e472696f2",'Back to Sign In'), () => showEntry(emailLoginEnabled ? 'legacy' : 'welcome'), { class: 'text-button', disabled: busy }) : null,
      h('div', { class: 'page-intro' }, h('h1', {}, recover ? rrText("copy_3b95842f8ba2",'Reset Your Password') : rrText("copy_ba1ac51354d3",'Welcome to The Roost!')), h('p', {}, signup ? rrText("copy_a194e88a5208",'Join our little community.') : recover ? rrText("copy_dd60a46d62a3",'Use your username and saved recovery code.') : rrText("copy_135c69e2063f",'Sign in and make yourself at home.'))),
      error ? h('p', { role: 'alert', class: 'form-error' }, rrMessage(error)) : null,
      passwordForm(signup ? 'register' : recover ? 'recover' : 'login'),
      signup ? h('p', { class: 'small-note' }, rrText("copy_dc5cdff64ff1",'Already a member? Sign in with your existing passkey or recovery key first, then add a username in Account Settings. Your orders and favorites stay together.')) : null,
      !signup && !recover ? [!registrationPaused ? button(rrText("copy_4d7be99923dd",'Join The Roost'), () => showEntry('password-join'), { class: 'secondary-button', disabled: busy }) : null, button(rrText("copy_e7ae4aa8a4f0",'Forgot password?'), () => showEntry('password-recover'), { class: 'text-button', disabled: busy })] : null,
      h('details', {}, h('summary', {}, rrText("copy_3d38481aed65",'Other sign-in options')), button(rrText("copy_69e58a1b9adf",'Sign in with a Passkey'), () => showEntry('signin'), { class: 'text-button', disabled: busy }), h('p', { class: 'small-note' }, rrText("copy_56e383f35674",'Existing passkey members can also use their saved recovery key from this option.'))),
      link('/shop', rrText("copy_7d22cdf90c54",'Continue as a Guest'), 'entry-guest'));
  }
  function passwordSettings() {
    return h('section', {}, h('h3', {}, member.username ? rrText("copy_fd1b832094b8",'Your sign-in') : rrText("copy_9f47dda46e6b",'Add a username and password')),
      member.username ? h('p', {}, rrFormat("copy_8873084e6097","Username: {value1}",[member.username])) : h('p', {}, rrText("copy_7b5c84e2812e",'Add a username to this existing account. Your orders, favorites and passkeys stay with you. Sign in again first if asked.')),
      h('details', {}, h('summary', {}, member.username ? rrText("copy_1c8136618761",'Change password') : rrText("copy_c2f8c82ae118",'Set up username sign-in')), passwordForm(member.username ? 'change' : 'setup')),
      !member.username ? button(rrText("copy_06526309c425",'Verify with your existing passkey'), action(() => authenticate('login')), { class: 'text-button', disabled: busy }) : null);
  }
  async function startContact() {
    await api('/api/roost/contact/start', { contact: contactDraft, link: linkContact });
    contactStep = 'code'; codeDraft = ''; resendAt = Date.now() + 60000;
  }
  function contactForm() {
    const submit = action(async () => {
      if (contactStep === 'contact') return startContact();
      if (contactStep === 'name') {
        await api('/api/roost/contact/finish', { name: preferredDraft });
        contactStep = 'contact'; await authenticated(''); return;
      }
      const result = await api('/api/roost/contact/verify', { code: codeDraft });
      if (result.registrationRequired) { contactStep = 'name'; return; }
      contactStep = 'contact'; codeDraft = ''; contactDraft = '';
      if (linkContact) { linkContact = false; notify(rrText("copy_ec66722ebfeb",'Your contact is verified for sign-in.')); }
      else await authenticated('');
    });
    const form = h('form', { class: 'contact-login', onsubmit: e => { e.preventDefault(); void submit(); } },
      contactStep === 'contact' ? field(rrText("copy_573f66b106d0",'Email or phone number'), contactDraft, v => contactDraft = v, { name: 'contact', placeholder: 'Enter your email or phone number', autocomplete: 'username', required: true, maxlength: 254, disabled: busy }) :
      contactStep === 'code' ? field(rrText("copy_865572b61d52",'Six-digit code'), codeDraft, v => codeDraft = v, { name: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]{6}', maxlength: 6, required: true, disabled: busy }) :
      field(rrText("copy_03e92405543b",'Preferred name'), preferredDraft, v => preferredDraft = v, { name: 'preferred-name', autocomplete: 'given-name', maxlength: 40, required: true, disabled: busy }),
      h('button', { type: 'submit', class: 'primary-link', disabled: busy }, contactStep === 'code' ? rrText("copy_7261f198fcbe",'Verify & Continue') : rrText("copy_7012d187ef67",'Continue')));
    if (contactStep === 'code') form.append(
      button(rrText("copy_eaf7de55cf7e",'Resend Code'), action(async () => { if (Date.now() < resendAt) throw new Error('Please wait one minute before requesting another code.'); await startContact(); }), { class: 'text-button', disabled: busy }),
      button(rrText("copy_ac66adf4b90b",'Change Email or Phone Number'), () => { contactStep = 'contact'; codeDraft = ''; error = ''; render(); }, { class: 'text-button', disabled: busy }));
    return form;
  }
  function simpleEntry() {
    linkContact = false;
    return h('main', { class: 'section-inner roost-page roost-entry' },
      h('div', { class: 'page-intro' }, h('h1', {}, contactStep === 'code' ? rrText("copy_59eafe3ef84e",'Enter Your Code') : rrText("copy_ba1ac51354d3",'Welcome to The Roost!')),
        h('p', {}, contactStep === 'code' ? rrText("copy_a066023c5c74",'We sent a verification code to your email or phone.') : contactStep === 'name' ? rrText("copy_d726cb448d46",'What should we call you?') : rrText("copy_c6ede2e46852",'Sign in or join our little community.'))),
      error ? h('p', { role: 'alert', class: 'form-error' }, rrMessage(error)) : null,
      contactForm(),
      button(rrText("copy_69e58a1b9adf",'Sign in with a Passkey'), () => showEntry('signin'), { class: 'text-button', disabled: busy }),
      link('/shop', rrText("copy_7d22cdf90c54",'Continue as a Guest'), 'entry-guest'));
  }
  function contactSettings() {
    return h('section', {}, h('h3', {}, rrText("copy_44431332d19a",'Email or phone sign-in')),
      h('p', {}, rrText("copy_127e28d0947e",'Verify a contact to sign in with a code. For your security, first sign in again with your passkey or an already verified contact.')),
      button(rrText("copy_06b55ee619bc",'Verify identity with a passkey'), action(() => authenticate('login')), { class: 'text-button', disabled: busy }),
      linkContact ? contactForm() : button(rrText("copy_3eb506fe3ea6",'Add a verified email or phone'), () => { linkContact = true; contactStep = 'contact'; render(); }, { class: 'secondary-button', disabled: busy }));
  }
  function greeting() {
    const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Indiana/Indianapolis', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
    return hour < 12 ? rrText("copy_2f0578069850",'Good morning') : hour < 17 ? rrText("copy_1712b7affbae",'Good afternoon') : rrText("copy_047c23a35560",'Good evening');
  }
  const jump = target => () => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  function dashboard() {
    const upcoming = orders.filter(o => !['canceled', 'picked-up'].includes(o.status) && !o.resolution && (o.pickupChange && !o.pickupChange.replacement || localInstant(o.pickup.date, o.pickup.end) > Date.now())).sort((a,b) => localInstant(a.pickup.date, a.pickup.start) - localInstant(b.pickup.date, b.pickup.start))[0];
    return h('div', { class: 'roost-dashboard' },
      orders.some(o => o.pickupChange && !o.pickupChange.acknowledgement && !o.resolution && !['canceled','picked-up'].includes(o.status)) ? h('section',{class:'pickup-change-notice',role:'note'},h('h2',{},rrText("copy_8d687e054707",'Pickup schedule update')),h('p',{},rrText("copy_4c7eef5dc324",'Danielle has updated a pickup arrangement. Review the notice in My Orders below.')),button(rrText("copy_03cb3c678165",'Review pickup notice'),jump('my-orders'),{class:'primary-link'})) : null,
      h('section', {}, h('h2', {}, rrText("copy_a1a09826cb63",'Upcoming Pickup')), upcoming ? [h('strong', {}, upcoming.pickupChange && !upcoming.pickupChange.replacement ? rrText("copy_e3316f40b33a",'Awaiting makeup date') : pickupLabel(upcoming.pickup)), h('p', {}, [upcoming.orderNumber,' · ',fulfillmentLabels[upcoming.status || 'pending']]), h('a', { href: upcoming.trackingPath, class: 'primary-link' }, rrText("copy_b6e128ae31cd",'View & manage order'))] : [h('p', {}, rrText("copy_5da173bdf639",'Your next pickup will be right here.')), link('/shop', rrText("copy_4f2eff9d233e",'Find something fresh'), 'primary-link')]),
      h('section', {}, h('h2', {}, rrText("copy_8bf506811264",'Fresh at The Roost!')), h('p', {}, bound(getDocument(),"freshAnnouncement",getDocument().freshAnnouncement) || rrText("copy_f7a2fa491257",'See what Danielle has available today.')), link('/shop', rrText("copy_9f9fa79a1e7b",'Browse available products'), 'primary-link')),
      h('section', {}, h('h2', {}, rrFormat("copy_b88a6ae8cfe4","Your Return Credit: {value1}",[money(credits.available)])), credits.reserved ? h('p', {}, rrFormat("copy_e82179d4a086","{value1} reserved for pending orders",[money(credits.reserved)])) : null, button(rrText("copy_f94bbe3a2eec",'View credit history and return items'), jump('my-return-credits'), { class: 'text-button' })),
      h('nav', { class: 'roost-shortcuts', 'aria-label': rrText("copy_eb7244922354",'My Roost') }, button(rrText("copy_88d83460320c",'My Orders'), jump('my-orders'), { class: 'secondary-button' }), button(rrText("copy_7b0ed4aed345",'Favorites'), jump('my-favorites'), { class: 'secondary-button' })));
  }
  function creditPanel() {
    return h('section', { id: 'my-return-credits', class: 'roost-credit-panel' }, h('h2', {}, rrText("copy_7c926e133a80",'Return items and credit history')),
      !credits.enabled ? h('p', {}, rrText("copy_6694f04c70fd",'The return program is currently paused. Your credit history and balance are kept.')) : h('p', {}, rrText("copy_bfdb415f240a",'Danielle confirms eligible returns in person. Choose available credit at member checkout.')),
      credits.transactions.length ? h('details', {}, h('summary', {}, rrFormat("copy_148a26db9aef","Credit history ({value1})",[credits.transactions.length])), [...credits.transactions].reverse().map(t => h('article', { class: 'credit-transaction' }, h('strong', {}, [t.kind.charAt(0).toUpperCase() + t.kind.slice(1),' · ',(['adjusted', 'reversed'].includes(t.kind)?(t.availableDelta < 0?'−':'+'):''),money(t.amount)]), h('p', {}, bound(t,"description",t.description)), h('time', { datetime: t.at }, new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Indiana/Indianapolis' }).format(new Date(t.at)))))) : h('p', {}, rrText("copy_664e2db5573a",'Accepted returns will appear here.')),
      h('h3', {}, rrText("copy_470edb1ab4fa",'What Can I Return?')), credits.items.length ? credits.items.map(item => h('p', {}, rrFormat("copy_6a46bffeb885","{value1} — {value2} credit",[item.name,money(item.cents)]))) : h('p', {}, rrText("copy_1170aa15a599",'There are no eligible return items listed right now.')));
  }
  function favoriteButton(productId) {
    if (!member) return null;
    const saved = favorites.includes(productId);
    return button(saved ? rrText("copy_a0464e5f924f",'Remove favorite') : rrText("copy_6888cd1c210d",'Save favorite'), action(async () => { await api('/api/roost/favorite', { productId, saved: !saved }); await refresh(false, true); }), { class: 'text-button', disabled: busy || readOnly, 'aria-pressed': saved });
  }
  function favoritesPanel() {
    const products = getDocument().products || [];
    return h('section', { id: 'my-favorites', class: 'roost-favorites' }, h('h2', {}, rrText("copy_7b0ed4aed345",'Favorites')), h('p', {}, rrText("copy_b1f9a340633b",'Your familiar favorites, with today’s prices and availability.')),
      favorites.length ? h('div', { class: 'product-grid' }, favorites.map(id => {
        const product = products.find(p => p.id === id && p.active && !p.archived);
        return product ? productCard(product) : h('article', { class: 'gentle-empty' }, h('p', {}, rrText("copy_a5d158ee5f7d",'This saved product is currently unavailable.')), favoriteButton(id));
      })) : h('p', {}, rrText("copy_a9e31f78a555",'Save a favorite while browsing the shop and it will be waiting here.')), link('/shop', rrText("copy_eb2d581572cd",'Browse the shop'), 'primary-link'));
  }
  let comments = null, commentConfig=null, commentSuccess='', commentError = '', commentSent = false, commentsLoading, commentsNeedRender = false;
  const commentDraft = { name: '', body: '', consent: false };
  async function loadComments(rerender = true) {
    if (commentsLoading || readOnly) return;
    commentsLoading = true;
    try { const result=await api('/api/comments');const next=result.comments;commentsNeedRender ||= JSON.stringify(commentConfig)!==JSON.stringify(result.settings);commentConfig=result.settings; commentsNeedRender ||= comments === null || JSON.stringify(next) !== JSON.stringify(comments); comments = next; commentError = ''; }
    catch (e) { comments = []; commentError = e.message; }
    finally { commentsLoading = false; if (rerender && commentsNeedRender && !document.activeElement?.closest('.comment-form')) { commentsNeedRender = false; render(); } }
  }
  function commentPage() {
    if (comments === null && !commentsLoading && !readOnly) void loadComments();
    const config=commentConfig||(readOnly?{enabled:true,spamProtection:false,protectionReady:false}:{enabled:true,spamProtection:true,protectionReady:false});
    const form = h('form', { class: 'comment-form', onsubmit: async e => {
      e.preventDefault(); const f = e.currentTarget, submit = f.querySelector('button[type=submit]'); submit.disabled = true;
      commentDraft.name = f.elements.name.value; commentDraft.body = f.elements.body.value; commentDraft.consent = f.elements.consent.checked;
      try {
        const result=await api('/api/comments', { name: f.elements.name.value, body: f.elements.body.value, website: f.elements.website.value, publicConsent: f.elements.consent.checked,turnstileToken:f.elements.turnstileToken?.value||'' });commentSuccess=result.message||rrText('copy_comment_notice_review','Thank you! Your comment has been sent to Danielle for review.');
        commentSent = true; commentError = ''; commentDraft.body = ''; commentDraft.consent = false; render();
      } catch (e) { commentError = e.message; const alert = f.querySelector('[role=alert]'); setText(alert,rrMessage(e.message)); }
      finally { submit.disabled = false;f.querySelector('rr-comment-challenge')?.reset(); }
    } }, h('h2', {}, rrText("copy_856b253acf67",'We’d love to hear from you.')),
      h('label', { class: 'field' }, rrText("copy_b22e94f10cbe",'Your name'), h('input', { name: 'name', autocomplete: 'name', required: true, maxlength: 80, value: commentDraft.name || member?.profile.name || '', oninput: e => commentDraft.name = e.target.value })),
      h('label', { class: 'field' }, rrText("copy_fcce81c08d4b",'Your comment'), h('textarea', { name: 'body', required: true, minlength: 3, maxlength: 1000, rows: 5, value: commentDraft.body, oninput: e => commentDraft.body = e.target.value })),
      h('label', { class: 'comment-honey', 'aria-hidden': true }, rrText("copy_7b95dea84131",'Website'), h('input', { name: 'website', tabindex: -1, autocomplete: 'off' })),
      h('label', { class: 'consent-line' }, h('input', { type: 'checkbox', name: 'consent', required: true, checked: commentDraft.consent, onchange: e => commentDraft.consent = e.target.checked }), rrText('copy_comment_notice_consent','My name and comment may be shared on the website after moderation.')),
      h('p', { class: 'small-note' }, rrText("copy_7761b60b6b42",'Please leave out private contact, payment, and order information.')),
      config.spamProtection&&config.protectionReady?commentChallenge(config):config.spamProtection?h('p',{role:'status'},rrText('copy_comment_notice_unavailable','Our comment form is temporarily unavailable. Please try again later.')):null,
      h('p', { role: 'alert', class: 'form-error' }, rrMessage(commentError)), h('button', { type: 'submit', class: 'primary-link', disabled: readOnly && !visualPreview||!commentConfig&&!readOnly||config.spamProtection&&!config.protectionReady }, rrText("copy_ff99888a9e13",'Send comment')));
    return h('main', { class: 'section-inner comments-page' }, h('div', { class: 'page-intro' }, h('h1', {}, rrText("copy_6080f0fddf6f",'A word from our neighbors.')), h('p', {}, rrText("copy_65da4eadd6b4",'A kind note, a favorite bake, or a little feedback. We’re listening.'))),
      h('div', { class: 'roost-layout' }, commentSent ? h('section', { class: 'comment-thanks', role: 'status' }, h('h2', {}, rrText("copy_0ffdb363625a",'Thank you for stopping by.')), h('p', {}, commentSuccess||rrText('copy_comment_notice_review','Thank you! Your comment has been sent to Danielle for review.')), button(rrText("copy_a67fa7f71f6f",'Leave another comment'), () => { commentSent = false; render(); }, { class: 'secondary-button' })) : !commentConfig&&!readOnly?h('p',{role:'status'},rrText('copy_comment_notice_loading','Opening the comment form…')):!config.enabled?h('p',{role:'status'},rrText('copy_comment_notice_disabled','Comments are currently closed. Thank you for stopping by!')):config.membersOnly&&!member?h('section',{},h('p',{},rrText('copy_comment_notice_members','Please sign in to The Roost to leave a comment. Your message is saved.')),h('a',{href:'/roost',class:'primary-link'},rrText('copy_comment_notice_signin','Sign in to The Roost'))):form,
        h('section', { class: 'neighbor-notes', 'aria-label': rrText("copy_1432a314bf80",'Comments from our neighbors') }, h('h2', {}, rrText("copy_c54ea7e473cf",'Around the farmhouse table')),
          comments?.length ? comments.map(c => h('blockquote', {}, h('p', {}, bound(c,"body",c.body)), h('cite', {}, bound(c,"name",c.name)))) : h('p', {}, rrText("copy_bbe8a2ff0eeb",'There’s always room for a good conversation.')))));
  }
  function setVisualState(state,order,settings={}){
    if(!readOnly)return;loaded=true;emailLoginEnabled=settings.emailLoginEnabled!==false;passwordLoginEnabled=settings.passwordLoginEnabled===true;registrationPaused=settings.registrationPaused===true;accountDeletionEnabled=settings.accountDeletionEnabled===true;entryView=state==='signin'?'email-signin':state==='join'?'email-join':state==='forgot'?'email-forgot':state==='resend'?'email-resend':state==='email-check'?'email-check':state==='email-verified'?'email-done':'welcome';verificationSucceeded=state==='email-verified';commentSent=state==='comment-thanks';
    member=state==='member'?{id:'preview-member',profile:{name:'Preview Customer',preferredName:'Neighbor',email:'preview@example.invalid',phone:'555-0100'}}:null;orders=member?[order]:[];onMember(member);
  }
  return { setVisualState, refresh, roost, commentPage, refreshComments: loadComments, favoriteButton, get cashPickup() { return cashPickup; }, get credits() { return credits; }, get member() { return member; } };
}
