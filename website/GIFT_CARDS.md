# Gift cards — beta release

This is an additive extension to production Worker 110, source commit 52a8d84. Production deployment is not authorized. Use only the existing `rise-roost-experience-preview` Worker and isolated D1 database for approval. The website and Studio were not rebuilt.

## Customer and owner workflows

Gift Cards navigation follows Comments. Guests can purchase $1–$100 cards using presets or integer-cent custom values. Digital delivery can go to the purchaser or recipient immediately after independent payment verification, or at a future Indiana-local date/time. Physical cards use Danielle's manual payment/pickup arrangements; Studio does not print physical cards. Purchased design versions are immutable snapshots. Customers can open, copy, download or print their digital card from its private delivery link.

Gift-only orders bypass food pickup requirements and weekly baked-goods windows. Mixed baskets keep the current weekly window, preparation, inventory and pickup-capacity rules. Gift cards cannot fund gift-card-containing baskets. Existing return credit cannot fund gift card purchases. Gift-only guest cash arrangements remain unpaid until independently verified. General guest cash restrictions remain unchanged.

Apply/remove gift balances in checkout; the original order total, applied amount and remaining payment are separate. Full gift payment needs no further payment. Cards never expire and carry no inactivity fees. Financial reports separate stored-value issue/payments, outstanding balances, redemptions, complimentary value, refunds and corrections. Existing product revenue excludes gift-card purchase liabilities.

Studio → Gift Cards contains Overview, Gift Cards, Pending Payments, Create Gift Card, Card Designs and Transaction History. Numbers are masked by default. Owner-only reveal/copy is audited; a separate Copy Number button supports Safari's user-gesture clipboard requirement. Physical creation, independent activation, complimentary issue, in-store redemption, suspension, replacement, bounded refunds/restorations, delivery retry and physical collection are available. New functionality retains Studio focus, dirty forms, disclosures and scroll positions during refresh.

## Security and accounting

Exactly 12 cryptographically random numeric digits, formatted 4–4–4, with leading zeros preserved. SQL uniqueness plus bounded collision retry. HMAC-SHA256 lookup and AES-256-GCM encryption with per-card/workspace authenticated context. Numbers never enter routine list responses, URLs, operation results, logs or localStorage. Explicit private delivery and owner reveal responses are no-cache. Delivery emails contain a high-entropy private link, not the card number.

Turnstile is mandatory on public purchase, checkout gift purchase, balance, redemption and private reveal. Verification checks success, action, hostname, freshness and Cloudflare single-use validation. Layered IP, device, card and workspace limits resist enumeration. Existing Access/owner authentication, same-origin checks, CSP, no-referrer and no-cache protections are retained. Only independent owner verification activates purchased value. Customer payment fields cannot activate cards.

Balance hold, final order, pickup capacity and deduction are committed atomically using D1 batches, workspace/card compare-and-swap conditions and idempotency references. Studio persists unresolved action references across refreshes, reuses them on retry, preserves them through expired authentication, and rejects stale card versions. Unknown outcomes must be reconciled before another gift action; no financial success is shown for a recorded no-op. Holds expire after ten minutes and are released on remove. Scheduled cleanup and lookups recover expired holds. An unpaid remaining-payment order cancellation restores the original gift debit once; paid-order cancellation does not silently refund. Explicit restoration is bounded against the original debit, including replacement chains. Lost-card replacement invalidates the old number and moves the balance atomically. Verification correction revokes unused value; used/reserved/replaced value requires owner financial review. Financial history cannot be updated or deleted.

Unused gift purchase refunds are recorded in Gift Cards after an independently confirmed external refund. Linked order refund records are marked as gift liabilities so product revenue is not reduced twice. Partial/used gift purchase refunds require an explicit reviewed correction rather than silently retiring spent value. Existing ordinary order refunds continue to handle the product-payment portion.

Durable delivery jobs require both verified active value and the scheduled time. Leases and stable Resend idempotency keys protect retries. Uncertain delivery after the provider's idempotency safety window is held for manual review. Owner-selected notifications are hourly summaries, with security events aggregated. Beta always simulates delivery and has no real email-provider secret; payment destinations remain synthetic.

## Additive migration and configuration

Apply `migrations/gift-cards-v1.sql` only to the intended database. It creates ten `rr_gift_*` tables plus indexes and immutable-history triggers. No existing table, order, account, asset or content record is altered or deleted. Existing business backup export now includes the encrypted gift tables. Key material is never included in exports.

New encrypted Worker secrets, independently generated for each environment:

- `GIFT_CARD_LOOKUP_KEY_V1`: base64-encoded 32 random bytes.
- `GIFT_CARD_ENCRYPTION_KEY_V1`: independent base64-encoded 32 random bytes.

Keep the existing Turnstile, email, authentication and payment configuration unchanged. Do not rotate gift keys without a versioned migration; retain the Worker version containing their encrypted bindings. The existing beta has real email disabled and synthetic payment destinations. No beta data or settings may be copied into production.

A five-minute Cron Trigger runs delivery/expiry/summary jobs. Existing schedules must be retained. It does not change hosting plans or billing settings. Sensitive jobs fail closed when required security or email configuration is unavailable.

## Testing and approval gates

Executed isolated API, financial and desktop/iPhone WebKit checks are recorded in `gifts-test-results.json`. They cover security failures, concurrency/replay, payment activation/correction, independent guest cash eligibility, bounded restoration and replacement, atomic capacity, scheduled delivery and retries, reporting, exports, customer download/print, design positioning and unsaved Studio work. No real payments, production orders or customer emails were created.

The older universal-deadline/general-guest-cash assertions fail identically on the unchanged baseline. They conflict with the already released unified weekly schedule and authenticated general-cash rule; current weekly and cash-membership regression checks pass.

Before production: obtain beta approval, complete real-browser Turnstile actions with the existing authorized site key, confirm digital email delivery through the existing provider in a controlled approved test, and resolve legal/compliance review. The Cloud environment cannot complete the live Turnstile challenge, so provider verification is tested with isolated mocks only. The attempted official CFPB source fetch was blocked by the environment. No legal compliance assertion is made. Review applicable Regulation E gift-card classification/disclosures and Indiana cash-redemption, unclaimed-property, consumer-protection and tax/accounting treatment with authoritative sources/advisers before production. No expiration or inactivity fees are implemented.

## Rollback

Production Worker 110 remains active and unchanged; Worker 109 is also retained. Record the prior beta deployment before activation. If beta rollback is needed, pause new gift purchases/redemptions, restore the recorded prior beta Worker version and remove only the newly added Cron Trigger. Keep all new tables, financial history and encrypted-key-bearing Worker versions. Never undo migrations by deleting financial records. Recover to a gift-aware version before resuming gift operations. Future production deployment requires explicit approval and production-specific crypto keys, migration and schedule checks.
