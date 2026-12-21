# Guest/member payment visibility and missing-method flags

RR-115 was created when checkout deferred selection until after order creation. Worker 119 already fixed required selection and server eligibility validation; its server code is byte-identical in this follow-up. Reuse its passing electronic/cash, expired-session, full/split gift, duplicate prevention and manual-correction tests.

Regular guest checkout no longer displays a disabled cash entry. Cash appears only when the current signed-in member checkout is eligible, or for the existing physical-gift-only arrangement exception. Physical gift cash wording explicitly asks the purchaser to contact Danielle first; cards remain inactive until verification. Digital cards remain electronic-only. Mixed regular-product baskets cannot use the physical gift-only exception. Gift Card remains the existing validated balance application control, with no external method needed when fully funded.

Studio order summaries explicitly show Missing — needs review for unpaid orders with no recorded method. Order cards and details additionally show a Payment method missing — needs review badge. No historical assignment or database migration occurs. Existing owner correction remains available without verifying payment or notifying customers.

Focused isolated desktop/iPhone checks passed for guest versus eligible member choices, disabled Place Order before selection, missing-method badges, server guest cash/missing rejection, physical gift-only cash, mixed-basket rejection and digital cash prohibition. No production test orders/payments/emails. Worker 119 retained for rollback.
