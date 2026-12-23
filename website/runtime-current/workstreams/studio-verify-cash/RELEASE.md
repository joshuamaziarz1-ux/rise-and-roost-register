# Owner Verify Payment methods

Verify Payment offers PayPal, Venmo, Cash App and Cash. Cash uses existing cash_record; external_record historical data and backend compatibility are retained. Cash-selected orders also open the same four-choice form, with Cash selected by default. Original customer choice is not rewritten when recording the actual received method.

Only the owner verification endpoint removes customer-choice/digital-cash restrictions for recording money actually received. Customer-facing eligibility and membership protections are untouched. Owner authorization, full-payment confirmation, exact cash amount, current order version, existing verification idempotency, receipts, credit finalization and normal gift activation remain enforced. No historical migration or reporting formula changes.

Focused isolated tests passed for all four methods on guest orders, different actual methods on cash-selected orders, original-selection preservation, missing confirmation/wrong cash amount, unauthorized writes, duplicate verification, legacy external records, cash financial reporting, gift activation, and desktop/iPhone four-choice form submission. No real production verification, payment, balance change or customer email. Worker 123 retained for rollback.
