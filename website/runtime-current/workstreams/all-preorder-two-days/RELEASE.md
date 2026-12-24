# Shared two-day preorder requirement

All preorder families use the existing sourdough preparation rule in America/Indiana/Indianapolis: currently two calendar days before pickup at 12:00 noon. The pure rrPolicy resolver shares the existing bread setting with other preorders. Raw saved Studio settings, their versions and the existing independent controls remain intact; guidance explains the effective shared rule. No settings write or migration is performed. Pies are classified with other baked preorders even for legacy online/physical product records. Regular stock and gift-card handling remain unchanged.

The same calculation drives Studio Calendar, generated product cutoff metadata, public availability, Add to Basket freshness checks, existing basket revalidation, pickup options, quote validation and final server-side order creation. Customer cutoff messages use the existing dynamic deadline display. Calendar/help wording explains the shared requirement.

Focused isolated tests cover sourdough, cookies, pies, cinnamon rolls, custom preorders, mixed baskets, exact noon boundaries, both daylight-saving transitions, existing and generated pickups, malformed late order submissions, no unintended writes, weekly opening/closing, and preserved regular-stock/gift behavior. Desktop Chromium and iPhone WebKit cover Calendar, displayed checkout cutoff, saved-basket revalidation and Add to Basket. Read-only production comparison covers every current preorder product/window and proves all saved settings, approved weeks, closures, capacities and generated pickup dates/hours unchanged.

No beta, real test order, payment or email. All bindings, secrets, assets and configuration are inherited. Worker 125 is the rollback checkpoint.
