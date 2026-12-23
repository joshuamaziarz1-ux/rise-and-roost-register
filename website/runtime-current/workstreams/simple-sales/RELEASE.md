# Simple sales reports and deleted-order correction

Deleted orders were retained as pending ledger records and were mistakenly included in operational order counts, unpaid balances and ordinary detail/CSV rows. Exclude them there; retain an explicitly separate deleted-order history and archive CSV. Actual verified payments, paid sales and refunds remain financial history even for a deleted paid order. Restoring an order returns it to normal counts once. No historical records are modified.

The main page shows four totals: Product Sales, Payments Received, Awaiting Payment and Orders. Readable product and order lists replace the default accounting tables. Trends, detailed reports, gift-card activity, downloads and accounting/archive history remain available in collapsed sections. All six date periods and exports are preserved. Expanded sections, scroll positions and unapplied custom dates survive background updates.

All six-period isolated calculations passed, including paid/unpaid deleted orders, refunds, gift funding, restoration and empty reports. Actual Worker authorization and report/CSV endpoints passed in isolated desktop Chromium and iPhone WebKit. Responsive layout, preserved disclosures and unsaved dates passed. Read-only production-ledger comparison across all six periods confirmed that financial dollar totals did not change; deleted unpaid amounts are removed. No real orders, payments or emails were created.

No migration, customer-facing changes or mutation-handler changes. All existing production assets, bindings, secrets and settings are inherited. Worker 124 is the rollback checkpoint. Reproduce the exact Worker with assemble.py. Run report-test.mjs before ui-test.mjs with the existing fixture dependencies.
