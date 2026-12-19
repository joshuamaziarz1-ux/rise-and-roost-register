# Rise & Roost Studio design standard

The production Ready for Pickup page is the official visual reference. This standard applies only to Studio. Never apply Studio styling to the customer website or its preview iframe.

## Shared tokens and components

`runtime-current/modules/management-theme.css` defines the `--studio-*` tokens. Studio loads it once, after the base styles. Use these tokens and existing DOM helpers instead of adding isolated palettes or small controls.

- Cream page `#faf7f0`; card `#fffdf7`; sage border `#c9d2bf`; forest action `#3e5946`; dark green ink. Preserve the established sage selection styling.
- Page headings: Georgia, 34px desktop / 30px mobile. Customer and card headings: Georgia, 22px desktop / 21px mobile. Body and input text: 16px; secondary text: 15px; important form labels: 18px.
- Cards: 1px border, 9px radius, 18px padding desktop / 14px mobile, 14px separation. Preserve generous spacing without empty decorative areas.
- Buttons and form controls: 48px minimum height, 7px radius. Checkboxes: 28px square with comfortable 48px labels. Inputs remain at least 16px on iPhone.
- Reuse `.ms-panel`, `.rr-studio-card`, `.ms-order-card`, `.rr-studio-order-heading`, `.rr-studio-order-meta`, `.rr-studio-order-products`, `.rr-studio-order-footer`, `.ms-field`, `.ms-primary`, and `.ms-secondary`. The shared stylesheet supplies their visual behavior. Existing Kitchen, Library, Calendar, content editor and Ready components also consume the same theme.
- Orders use readable customer cards across all filters and screen sizes, with customer, order link, products/variants/quantities, pickup information, status, payment, total and the existing Open order action. Keep genuine analytical grids where useful.
- Wrap toolbars and long content; do not introduce horizontal page scrolling. Keep mobile navigation labels on one line. Customer preview documents must retain their customer-facing styles.

## Permanent interaction and validation requirements

Visual changes must preserve stable DOM keys, open/collapsed sections, unsaved form values, focus, caret, scroll, selected filters, dialogs and checklist progress. Keep the existing single-flight background-update controller and editing guards. Never refresh an entire screen to restyle it.

Use isolated fixtures only. Review every Studio section at desktop and iPhone widths, plus 320px narrow-screen checks. Test controls and editing windows, customer preview isolation, all Orders filters, and background cycles with incoming orders while replies and drafts are active. Keep individual/bulk pickup completion, partial failure, Undo and history tests passing. Never create production test orders, payments or emails.

Mobile bottom navigation is the deliberate typography exception: 12px single-line labels beneath matching 22px outline icons, five equal-width buttons with at least 54px touch targets, sage active state and safe-area padding. Keep sufficiently specific selectors so shared 16px button rules cannot override it. Phone landscape retains bottom navigation; fine-pointer desktop navigation must remain unchanged.

## Gift Cards Studio

Use five owner-facing tabs: Overview, Manage Cards, Card Designs, Email Templates and Settings, with a prominent Create Gift Card action. The Overview has four primary totals. Use friendly status/activity labels and visual design thumbnails. Keep financial analysis in Sales Reports or expanded activity, and emergency/security controls in collapsed Advanced Settings. Never expose internal field/event names in the normal interface. Gift Cards owns its dirty-form and single-flight reload guards; preserve open disclosures, caret and scroll. Public wording uses dedicated Website Content keys; mandatory payment/policy notices and protected email footers remain outside editable wording.
