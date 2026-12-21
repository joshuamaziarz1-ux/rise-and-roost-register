# Gift payment control appearance

Restyle the existing native full-width Use a Gift Card summary below payment tiles: soft sage background, centered 48px outlined gift-box icon, bold centered wording, no visible marker/arrow or additional label text. Entire control remains the native tappable/keyboard details toggle. Only order-gift-payment.mjs changes; all form/toggle handlers and backend/payment/checkout code remain byte-identical.

Focused desktop Chromium and iPhone WebKit checks passed for width/placement, icon and text alignment, background/font, unchanged QR options, edge tapping, keyboard opening, form controls and no overflow. Screenshot reviewed. No real order/payment/gift data, external payment request or email used. Worker 122 retained for rollback.
