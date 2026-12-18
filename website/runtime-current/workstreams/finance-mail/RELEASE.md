# Sales reports and gift-card email templates — coordinated beta release

Production remains Worker 110 (683b2042-d9a0-444d-995d-d5d42ffb42c8), deployment 5806b084-1989-43b9-b679-11f334a16b65. No production migration, data write, binding, setting or source deployment is authorized for this release. Final production approval remains required.

## Completed

The existing Sales Reports section now aggregates financial information on the server, with six reporting periods, previous-period navigation, custom inclusive dates, product/category summaries, verified payment breakdown, current all-time gift liability, native trends and six safe CSV exports. Detailed records are paginated. A minute/version cache and lightweight report refresh probe avoid repeatedly downloading complete histories.

Gift Cards has five independent structured Email Templates: purchaser delivery, recipient delivery, purchase confirmation, awaiting payment and physical-ready. Each supports dynamic insertion, branding colors, approved optimized image uploads, desktop/mobile previews, Save Draft, Publish, default restoration as a draft and immutable version history. Published versions govern new mail jobs; already queued/attempted deliveries retain their original payload/version for safe provider idempotency. Existing attempted legacy jobs keep their legacy payload.

The existing navigation refinements are preserved without additional header changes. Existing gift-card purchasing, cash membership rules, separate historical pickups, weekly ordering, ordinary stock, pickup capacity and order/payment handling remain in place. Gift-only confirmations contain no fictional food pickup dates. New product order lines retain actual category snapshots for future reporting.

## Financial rules and limitations

All calculations use integer cents, with BigInt largest-remainder allocation. Indiana calendar boundaries use America/Indiana/Indianapolis; weeks run Sunday through Saturday. Current ranges end at the current time. Previous incomplete periods compare equivalent local portions. A repeated DST comparison cutoff uses the current offset when possible; a nonexistent local cutoff advances to the first valid local time.

Product revenue and quantity are counted once when the order becomes fully funded by dated independent payment verification and recorded gift/return-credit redemption. Partial gift funding of unpaid orders is a prepayment, not duplicated revenue. New external receipts use their actual verification dates. Gift purchases are stored-value liability, not product revenue; complimentary value is not cash. Paid cancellation does not fabricate a refund. Refunds/restorations use actual event dates. Order creation, full funding, collection and cancellation counts use their respective recorded dates. Liability is current/all-time rather than range-limited. The dashboard reconciles product/category/payment rows, prepaid funding and gift ledger balances.

Saved receipt/order names and prices are authoritative. Category snapshots or contemporaneous saved content versions are used where available. Otherwise current catalog mappings are explicitly disclosed, and missing/deleted category history remains unassigned. Missing verification/refund/completion dates are disclosed, never invented. Refunds without product-level attribution remain an explicit unallocated negative row. In-store gift redemptions without itemized lines remain unitemized. Soft-deleted financial history remains in reports. Reports explain these limitations; they cannot reconstruct events never recorded.

## Mail/security

Only active, independently verified cards enter authorized digital delivery. Full numbers are decrypted only in that delivery path and never stored in templates, test jobs or routine confirmation content. Tests/previews use the words TEST ONLY — NOT REDEEMABLE, never a potentially valid card number. Scheduled deliveries remain gated by their saved due time. Order receipts, awaiting messages, physical-ready and delivery jobs each use durable unique event identities. Leases, unchanged payloads, provider idempotency and the 23-hour retry review boundary prevent duplicate retries.

The renderer accepts structured plain text, approved dynamic fields, six-digit colors and owned raster image assets. It rejects executable HTML, header controls, arbitrary links and forbidden number fields. Dynamic customer values are escaped; private links, verified/inactive status, order lines/totals, pickup information and redemption terms are protected. Owner authorization and template-version conflicts are checked server-side. Test messages are limited to five per workspace/hour and an explicit approved recipient allowlist. Existing provider budgets are reused.

Normal beta customer emails stay disabled/simulated even with a provider key. Only explicitly approved owner-test jobs can use the beta encrypted RESEND_API_KEY. Provider acceptance is labeled accepted, not delivered; delivery requires the provider's delivered event or direct inbox confirmation. The test recipient is configured in a Worker binding, not the public browser bundle. Provider responses, secret values and full gift-card credentials are never logged.

## Migration and rollback

The beta migration only creates four new rr_gift_email_* tables, two indexes and two append-only history triggers. No existing table is recreated or rewritten. Existing workspace, order, account, comment, gift ledger, card and asset records are fingerprinted before/after migration. The previous beta source is retained: Worker 25 includes the owner's newly configured encrypted provider secret and otherwise matches Worker 24 source. Roll back by deploying that recorded beta version at 100%; retain all database data and the additive tables. Never restore an old database snapshot.

Production Worker 110 and its older Worker 109 remain available. Future production release must inherit production bindings/secrets/assets. Production Worker 110 does not yet include the gift-card beta foundation: its release must apply both retained additive migrations, gift-cards-v1.sql and gift-email-templates-v1.sql, after the required production checks and final approval. Never copy beta data, recipient allowlists, simulated payment destinations or disabled email configuration into production.

## Validation

See finance-results.json, integration-results.json, gift-regression-results.json, mail-lifecycle-results.json and the retained/current ui results. Checks cover period/DST boundaries, prices/categories, partial/full refunds, split funding, gift liability/reconciliation, formula-safe exports, owner-only APIs, draft conflicts/history, safe rendering, mocked provider idempotency/status, receipt replacement, purchaser/recipient scheduling, physical-ready, atomic capacity/card deduction and desktop Chromium/Safari plus iPhone WebKit. Dirty email text, DOM identity, caret, tabs and scroll survive two actual automatic refresh cycles with incoming updates. The mobile header height change found during QA was corrected by refreshing only the cached gift module's safe regions.

Prior successful gift/security and unchanged current checkout/weekly/comments checks are retained rather than rerun wholesale. Test fixtures use local SQLite and mocked provider/Turnstile endpoints; mocks and synthetic access are not part of the deployed Worker. No real payments, production orders or production emails are created.

Actual allowlisted beta test delivery is recorded separately in the release evidence after activation. Until that evidence confirms delivery, it must not be described as working. Physical MacBook/iPhone mail-client appearance and final owner review remain manual acceptance checks.

## Actual beta acceptance evidence

Beta Worker 26, version e5186137-0c69-45d3-b62b-697af6d23e63, deployment 97ed111d-67c8-4a37-b204-6d7578161b22. Exact hosted source and inherited assets/bindings were read back. Seven essential live smoke checks passed. One explicitly approved $100 fictional test email was sent; the recipient confirmed receipt and correct display of the logo and non-redeemable notice. The provider state at the first check was accepted; recipient confirmation independently establishes actual delivery. No gift card, order, sale or payment was created. Normal beta customer emails remain disabled. Production Worker 110 is unchanged.

The coordinated release passed 38 focused check groups (13 calculations, 5 protected APIs/template security, 6 affected gift regressions, 6 mail lifecycles, 8 distinct desktop/Safari/iPhone browser checks), plus seven live smoke checks. Retained suites overlap; these counts are not a count of all historical tests. Owner review of reports/templates and physical mail-client appearance remains the final manual acceptance step before any production authorization.
