Kitchen Checklist adds an authenticated Studio-only view under Orders. Existing order lines are projected by their actual scheduled pickup; completion is stored independently under ledger.management.kitchenChecklist with per-item versions and ledger compare-and-swap. No order, payment, notification or pickup status changes are made. No database migration is needed.

Default view includes payment-verified orders. Canceled, forfeited, deleted and collected pickups are omitted. All product types are included. Customer-specific product quantities can be checked and unchecked; changed quantities, options or schedules invalidate stale completion. Existing five-second Studio polling updates orders and progress across devices.

Fourteen focused checks cover grouping, separate pickups, payment filtering, persistence/retries/concurrency, authentication, no order/content/notification changes, quantity changes, new-order polling, collection/forfeiture independence, desktop/iPhone WebKit, date shortcuts and printing.

Beta only. Production Worker100 and its data/configuration remain untouched.
