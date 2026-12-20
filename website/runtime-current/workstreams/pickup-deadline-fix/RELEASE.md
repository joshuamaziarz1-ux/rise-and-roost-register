# Pickup deadline and Calendar fix

Production policy was already saved correctly: sourdough 2 calendar days at noon, other preorders 1 at noon, Auburn Indiana time. Calendar incorrectly passed name-only uncategorized sample products into the category calculator, falling back to the generic one-day pickup cutoff. Calendar now calls an explicit family-policy calculator shared with actual product and basket deadlines, avoiding name-based category inference. Each policy retains its own saved cutoff time. Add to Basket rechecks assigned preparation windows after refreshing availability and blocks items without an eligible window. Future eligible dates remain orderable, and backend and weekly restrictions are retained.

Calendar action buttons use a responsive grid with natural word wrapping, consistent 48px minimum touch targets and a single column on narrow screens.

Focused isolated checks passed for category assignment and reassignment, Wednesday Monday/Tuesday noon deadlines, DST, generated and stored dates, mixed baskets, exact cutoff rejection in the real isolated server endpoint, continued cookie availability, weekly closure and desktop/iPhone layouts and Add behavior. No production orders, payments or emails were created. No migration or settings change. Gift card/payment/email backend code and existing orders remain unchanged. Worker 117 retained for rollback.
