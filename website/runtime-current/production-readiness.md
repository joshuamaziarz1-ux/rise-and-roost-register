# Current disposition

The prior preliminary review blocker is resolved on the owner-supplied external review and explicit policy, with protected disclosures and six new passing narrow tests. See production-gift-policy-review.md. Production deployment is explicitly approved. Prior evidence below is historical; the real fictional beta delivery was subsequently recipient-confirmed.

# Gift cards and navigation: production preparation

Production remains Worker 110, version `683b2042-d9a0-444d-995d-d5d42ffb42c8`. No production source, database, secret, binding, schedule, route or asset was changed during this preparation. The user explicitly requested final approval before deployment.

## Prepared update

- Include the previously tested gift-card release (source 4082447, existing beta Worker 24).
- Customer navigation: 18px desktop / 16px mobile, weight 500, same font/color, outlined SVG gift icon inheriting the link color, and flexible spacing/wrapping without overlaps.
- Only `app.mjs` and the new `navigation-appearance.mjs` differ from the gift-card candidate; all gift-card server code is byte-identical.
- Eight local desktop/iPhone WebKit assertions pass at widths 320, 390, 768, 844, 1024 and 1440, including portrait/landscape and Shop dropdown behavior. Existing 59 gift-card checks and 15 current regression checks remain applicable; no unrelated successful suites were repeated.

## Security evidence

The user confirmed that the live beta challenge succeeded, the $100 gift card was added to the basket and the guest checkout displayed correctly. This verifies the configured real Turnstile widget and server validation for gift purchasing; the request stopped before placing an order or paying.

Production checkout and email flags remain enabled. Both existing Turnstile bindings remain present, with the secret encrypted. Existing production records include 47 provider-accepted notifications and one suppressed notification; only aggregate statuses were queried. No email, payment or order was created. New gift-delivery formatting, retries and idempotency were tested in isolation; no live gift-card delivery email has been sent.

## Deployment steps, only after final approval

1. Recheck the active Worker/version and preserve Worker 110 and its full configuration/assets for rollback.
2. Apply only `migrations/gift-cards-v1.sql` to the production D1 database. It creates ten additive tables and supporting indexes/triggers without modifying existing business records. Never copy beta rows or beta environment settings.
3. Generate production-specific 32-byte encrypted `GIFT_CARD_LOOKUP_KEY_V1` and `GIFT_CARD_ENCRYPTION_KEY_V1` bindings in memory, without printing or persisting their plaintext. Inherit every existing binding and secret unchanged; do not reuse beta key material.
4. Stage the canonical `worker.mjs` with retained assets and identical production runtime configuration. Verify exact executable readback, bindings, assets, live checkout/email flags and rollback availability before activation.
5. Reuse the existing production five-minute Cron Trigger (`*/5 * * * *`); do not add duplicate schedules or alter billing/plans.
6. Activate only the verified version. Perform non-destructive storefront, checkout, authorization and gift-catalog smoke checks; test missing/invalid public security tokens without creating financial records. A controlled real delivery test requires a specifically approved recipient; do not send unwanted customer mail.
7. Roll back to Worker 110 immediately if critical checks fail. Retain the additive tables, financial history and new encrypted-key-bearing version; never reverse a schema migration by deleting balances.

## Compliance review and unresolved source-access limitation

An archived official CFPB Regulation E XML source was reviewed: https://github.com/cfpb/regulations-xml/blob/master/regulation/1005/2018-01305.xml — section 1005.20 and its official interpretations. It is an archived 2018 source, not proof of the law's current wording. The text addresses store gift cards/codes, clear retainable disclosures, fee restrictions and minimum fund lifetimes. Its interpretations state that where neither card nor funds expire and there are no fees, expiration/toll-free-number disclosures described there need not be maintained. The implementation has no expiration or inactivity fees and preserves financial records; complimentary cards are separately identified and audited. This is an implementation comparison, not a legal compliance certification.

Current official source retrieval from `www.consumerfinance.gov` and `iga.in.gov` is blocked by the environment's published network policy. A runtime grant request was rejected because the published configuration does not allow those hosts; no network settings changed. Current Indiana gift-card/cash-redemption/unclaimed-property requirements and any current federal changes remain unverified. Do not assume an exemption or claim current legal compliance from the archived source. Resolve current-source/legal review before production or obtain the owner's documented review of these outstanding business compliance questions.
