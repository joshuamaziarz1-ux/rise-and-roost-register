# Required payment selection

RR-115 has no selected payment method. Checkout deferred selection until after order creation, with no corresponding direct-order requirement. New checkout requires a configured electronic method or eligible cash before Place Order enables. Selection persists with basket storage and is saved with the new order. Payment initiation remains after creation; external verification remains manual.

Backend validation uses actual remaining due after gift/return credit, authenticates member cash, preserves existing privileges/outstanding-balance restrictions and prohibits digital-gift cash. Fully gift-funded orders need no external method. Missing/invalid methods fail before the atomic order/gift commit; existing request retries and saved pending checkouts retain their recovery paths.

Studio summaries display an explicit method or Not selected for historical blanks. Owner-only, versioned correction changes unpaid methods without verification or customer notification; verified payments retain the existing financial correction process.

Focused isolated tests passed for missing/invalid methods, electronic choices and retries, guest/member/expired/outstanding cash, full and split gift funding, digital gift cash prohibition, owner correction, desktop/iPhone disabled button and selection persistence, Studio correction form and unchanged historical blanks. No production test orders, payments or emails. No migrations/backfill. Worker 118 retained for rollback.
