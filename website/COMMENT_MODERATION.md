# Customer Comments moderation

Studio Customer Comments supports all-status Delete with confirmation, Spam, Pending restoration, counts, selection and bulk moderation. Bulk writes use a small fixed number of SQL statements, version checks, an atomic D1 batch and the existing authenticated/idempotent management workflow. Unselected comments and business records are untouched. No database migration is required.

Settings → Comment Moderation stores enabled, manual approval, automatic protection, links/phone flagging and members-only controls. Defaults allow guests, require approval and enable protection. Unrelated incoming orders do not invalidate a settings save; concurrent moderation-setting edits still conflict safely. Comment selections and unsaved settings survive background refreshes.

All new customer messages use independent `copy_comment_notice_*` keys in Website Content → Comment Moderation Notices. Existing Save Draft / Publish controls apply. Public APIs return only approved comments. Suspicious content is kept in Spam for owner review, not deleted. Honeypot, rate limits, duplicate checks, length bounds and plain-text sanitization remain server-side. Optional automatic approval applies only to clean comments.

## Production configuration and verification

Turnstile is configured on the beta and production Workers. `TURNSTILE_SITE_KEY` is a public text variable; `TURNSTILE_SECRET_KEY` is an encrypted Worker Secret. Never put secret values in source, Studio content, logs or Git. The final release inherited all existing bindings and secrets without reading, rotating or replacing their values.

The server validates Turnstile success, action `customer_comment`, hostname and a five-minute challenge lifetime. Provider replay protection rejects reused tokens. Hostname validation defaults to the request hostname; a comma-separated `TURNSTILE_HOSTNAMES` binding is available only for an intentional proxy configuration. The site CSP permits the Cloudflare challenge host. Missing credentials fail closed while protection is enabled.

The release reused 26 passing isolated checks. Production checks rejected missing/invalid tokens, confirmed configured protection and preserved private unapproved comments. The user completed the real production Turnstile challenge, submitted a Pending comment, tested Spam and restoration, and permanently deleted the test comment with confirmation. Production persistence checks confirmed removal. No test order or payment was placed.

Worker 110 is live with Worker 109 retained for rollback. Existing production comments, customer accounts, orders, products, photographs, drafts, settings, pickup schedules, payment destinations and email configuration were preserved, apart from explicit owner comment moderation. No database migration was needed. Beta data and disabled email settings were not copied into production.
