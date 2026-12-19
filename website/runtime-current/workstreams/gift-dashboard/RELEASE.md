# Gift Cards Home dashboard

Adds matching Gift Cards Sold Today, Awaiting Payment and Active Gift Cards dashboard cards above Needs Your Attention, with a Manage Gift Cards shortcut. Adds direct gift payment, delivery-failure and physical pickup links and an outlined-gift sidebar entry below Products. The five-button mobile navigation remains unchanged.

Read-only server data uses Indiana local-day boundaries (including DST), verified activation/correction history, distinct pending purchase references and active positive-balance cards. Gift purchase revenue is separate from product sales. Pending purchases tied to orders open the existing order verification workflow; other attention items open the authorized matching card. Existing gift actions, authentication, financial mutations, checkout, settings and email logic are unchanged. No migration is required.

Focused isolated tests passed for empty counts, authorization, safe summaries, verified revenue, both DST day boundaries, corrections and complimentary exclusions, distinct workspace data, filtered card links, resolved attention items and desktop Chromium, desktop WebKit and iPhone WebKit navigation/layouts. Screenshots verified final Home layout and icon spacing. No production orders, cards, payments or emails were created. Worker 115 is retained for rollback.
