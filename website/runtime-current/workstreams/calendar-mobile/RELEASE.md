# Studio Calendar mobile appearance correction

Foundation/rollback: production Worker 131, GitHub a5c87656a3afe1429c1525519fd06493b43c00ac. Only management.mjs is changed. All server code and other embedded assets are byte-identical. No migrations, credentials, bindings, settings or data changes.

Schedule controls use a four-column desktop grid, two columns through 850px and one column below 360px, consistent minimum button heights and spacing. Labels: Extra Pickup, Schedule Changes, Pause Orders (Resume Orders while paused), Close Week. Calendar-specific selectors override the shared anywhere word wrapping without changing typography elsewhere. Saved-window actions also use two columns/single narrow fallback. Form controls and navigation are constrained to their containers.

Ordering Deadlines shows a compact Wednesday/Thursday/Friday pickup and weekday/cutoff reference derived from the current saved policy and selected week. Its existing editor, technical guidance, save/conflict safeguards and reload actions remain within collapsed Advanced deadline settings. No deadline value is hardcoded or saved by viewing the reference.

Focused isolated desktop Chromium and iPhone WebKit checks cover 320/360/375/390/430 portrait and 667/844 landscape, no page/control overflow or broken button words, consistent target sizes, compact default disclosures and two automatic refresh cycles preserving an unsaved deadline draft, focus, node, scroll and disclosures. Viewing makes no schedule or business-data changes. No production test orders/payments/emails/notifications.

Stage exact source with inherited production configuration, verify Cloudflare readback, deploy, then non-destructively check storefront, live deadlines and unchanged settings/pickup records. Roll back to Worker 131 if a critical check fails; never restore over newer customer records.
