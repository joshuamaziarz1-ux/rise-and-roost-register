# Compact checkout policy

Replace checkout's always-visible policy heading/paragraphs with a tappable Sales, Cancellation & Pickup Policy link. It opens a native modal with the exact existing rrPolicy title/paragraph provider, scrollable body, Close and X controls, Escape support and focus return. Existing Studio content keys and policy editor remain unchanged. The acknowledgment checkbox, form gating, policy version and all server validation remain identical.

Only app.mjs changes. No database, saved-content, payment, gift-card, scheduling, email or checkout sequence changes. Focused desktop Chromium, iPhone WebKit and iPad WebKit checks passed: exact wording, custom editable wording, long-body scrolling, close/focus behavior, saved contact/acknowledgment and Place Order gating. Server rejects missing or stale acknowledgment without creating an order. No production test orders, payments or emails. Worker 121 retained for rollback.
