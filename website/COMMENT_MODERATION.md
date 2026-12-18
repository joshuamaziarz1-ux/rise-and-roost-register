# Customer Comments moderation

Studio Customer Comments supports all-status Delete with confirmation, Spam, Pending restoration, counts, selection and bulk moderation. Bulk writes use a small fixed number of SQL statements, version checks, an atomic D1 batch and the existing authenticated/idempotent management workflow. Unselected comments and business records are untouched. No database migration is required.

Settings → Comment Moderation stores enabled, manual approval, automatic protection, links/phone flagging and members-only controls. Defaults allow guests, require approval and enable protection. Unrelated incoming orders do not invalidate a settings save; concurrent moderation-setting edits still conflict safely. Comment selections and unsaved settings survive background refreshes.

All new customer messages use independent `copy_comment_notice_*` keys in Website Content → Comment Moderation Notices. Existing Save Draft / Publish controls apply. Public APIs return only approved comments. Suspicious content is kept in Spam for owner review, not deleted. Honeypot, rate limits, duplicate checks, length bounds and plain-text sanitization remain server-side. Optional automatic approval applies only to clean comments.

## Turnstile configuration still required

The configured Cloudflare API token receives HTTP 403 for the account Turnstile widget endpoint. No Turnstile Worker bindings or task-environment credentials are present. The integration intentionally fails closed with protection enabled; there are no deployed test keys, fake verification or skipped checks.

Create a free Managed Turnstile widget in Cloudflare. Allow these hostnames:

- `rise-roost-experience-preview.joshua-maziarz1.workers.dev` (existing approval beta)
- `rise-and-roost.com`
- `www.rise-and-roost.com`

For the beta Worker `rise-roost-experience-preview`, configure:

- `TURNSTILE_SITE_KEY`: public text variable with the widget site key.
- `TURNSTILE_SECRET_KEY`: Worker **Secret**, never public text, source, Studio content or Git.

The server validates success, action `customer_comment`, hostname and a five-minute challenge lifetime. Hostname validation defaults to the request hostname; use a comma-separated `TURNSTILE_HOSTNAMES` text binding only if an intentional proxy needs explicit hostnames. The CSP allows only the required Cloudflare challenge host. Uploads, orders, checkout and payments are unrelated and unchanged.

Alternatively, provide the configured API token with the Cloudflare account **Turnstile Sites Read/Edit** permission so the operator can create the widget and store its secret securely. Do not paste secret keys in chat. Configure production secrets only as part of the separately approved production release.

Local tests mock the external Turnstile service and widget to cover successful/rejected verification, wrong action/hostname, expired/reused tokens and safe retry. These mocks are not deployed. Real end-to-end CAPTCHA acceptance remains a configuration blocker. Moderation, settings and missing-key fail-closed behavior can be reviewed on beta in the meantime.

Keep the current production Worker 107 and previous beta version for rollback. Do not copy beta comments, data, simulated payment destinations or disabled email settings into production.
