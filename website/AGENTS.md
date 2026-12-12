# Rise & Roost Studio interaction standards

These are permanent requirements for all future Studio updates.

- Background refresh must never replace an active editor, composed reply, dirty form, open dialog, file picker, composition session or drag operation. Keep drafts separate from saved snapshots; use the existing conflict/version checks when saving.
- Preserve open and closed disclosure states, viewport and nested scroll positions, focus/caret, selected tabs, filters, dropdown values and Kitchen Checklist progress. Never force navigation during refresh.
- Order details must remain fully visible without a disclosure arrow or an extra click, including quantities, variations, unit/line prices and totals.
- Use the shared Studio stability controller and single-flight change-probe scheduler. Do not introduce independent short polling loops or unconditional page replacement. Visible active polling is 15 seconds, idle polling 60 seconds; hidden tabs stop polling. Fetch full snapshots only for actual saved changes or time-sensitive updates.
- Give repeated resource containers stable namespaced `data-studio-key` identities based on saved IDs. Identical display labels are not unique identities, especially Calendar pickup dates and orders.
- New modules with independent storage must perform versioned, non-overlapping background reads and update only safe list regions. Preserve active module forms and filter controls.
- Checkmarks never verify payment, complete collection, change order status or send customer notifications. Preserve existing authentication, idempotency, CAS, checkout, weekly schedule, capacity, email and historical separate-pickup behavior.
- Changes affecting refresh or interactive state require local desktop and iPhone WebKit tests across multiple automatic cycles, including incoming updates during editing, stale/failed requests and authentication renewal. Do not create real customer orders, payments or emails for testing.

- Studio-only resources under `/studio*` share the existing Cloudflare Access protection. Unsigned production smoke tests must verify denial/redirect for these resources; verify their exact deployed code through the authenticated Cloudflare version readback. Do not weaken authentication to make a public smoke test fetch a private resource.

- Ready for Pickup checkboxes select targets only. Collection requires the explicit Picked Up action; do not infer collection from selections or kitchen checkmarks. Preserve versioned/idempotent bulk results, independent historical pickup groups and safe Undo without changing payment verification or customer financial records.

## Permanent Studio visual standard

Follow [STUDIO_DESIGN.md](STUDIO_DESIGN.md) for all future Studio UI work. Production Ready for Pickup is the approved visual reference; use the shared `--studio-*` tokens and reusable Studio classes in `runtime-current/modules/management-theme.css`. Preserve all interaction and refresh protections above. Customer-facing pages and preview iframe styling must remain independent.
