# Coordinated pickup beta 1

`worker.mjs` is the exact reviewed candidate derived from active Worker 97. `modules/` contains editable embedded module sources and `patches/` contains the targeted server/module changes. `assemble.py` reproduces the candidate from the captured Git baseline without rebuilding the website. Older unbundled source elsewhere in the repository remains historical.

137 checks passed across retained component tests, focused API/browser integration and one regression run; suites overlap. See beta-test-results.json and beta-smoke-results.json. Physical Apple hardware, real provider completion and inbox delivery were not exercised. No production test orders, emails or payments were created.

Run the isolated review server with Node 24 and the pinned dependencies: `npm run beta` from this directory. It binds port 3000, uses an in-memory synthetic database and a test clock, and cannot send real payments or emails. Test Studio is linked in the beta banner. QR links point to a local payment simulation. The review transport is separate from the release candidate. Its synthetic owner access must never be used with production data or a public deployment.

Production remains Worker 97, version e9e90aba-9538-41a9-8c88-d18bd0114685; deployment 071d082e-aefa-4d7b-898d-04cc20bfe38c. That version is the verified rollback reference. After real split-pickup orders exist, rollback must retain split-pickup compatibility; never restore an old database snapshot.

No production deployment is authorized. Production activation requires explicit user approval of the candidate hash/source commit, preservation of assets/bindings/configuration and fresh production drift checks.

Beta 2 adds independent Home/Shop wording, restored original Shop copy and existing Cloudflare private beta compatibility. `hosted-beta.mjs` packages the current text assets inside the Worker so its existing ASSETS binding remains intact. REVIEW_BUILD disables external email and redirects QR handoffs to a local simulation; production behavior is unchanged. Existing PIN protection is retained. Targeted field save/publish and desktop/iPhone checks passed; the 137 earlier pickup checks are retained without unnecessary repetition.

Hosted beta is active at https://rise-roost-experience-preview.joshua-maziarz1.workers.dev (version ef62c93c-5fc6-423f-812f-a03933d045d9, deployment b0fd2388-f894-4640-89c8-168027f05d8b). Studio uses the existing PIN. Testing access expires December 31, 2026. Original beta orders/history and unrelated content remain; only target introduction/Shop fields, the copied family photo and isolated simulated payment settings were prepared. Missing compatibility tables were added only to the separate beta database. Production content, rollback version, checkout and customer email flags were verified unchanged. See hosted-beta-release.json for test/deployment evidence.

Availability warning beta: Add to Basket refreshes existing assigned-policy/approved-pickup eligibility. Deadline-blocked bread shows the requested cream/sage kitchen note without inserting a basket line. Available products and future eligible pickups remain orderable; saved baskets identify unavailable items and keep the remaining items/contact details. Sixteen focused desktop/iPhone-WebKit checks passed; prior pickup results are retained. This update is beta-only and has no production deployment approval.

Availability warning deployed to existing Cloudflare beta Worker14, version6d0fcc78-fea2-4a04-9ef9-b378f0277c25, deploymentcdaf1b12-f335-4978-b37b-b88d5bd7f759. Source commit0f88d1159da890341aafbea7e3b70cd2c76ae0ef. Hosted smoke passed; beta data and production deployment unchanged. See availability-beta-release.json. Production deployment of this warning is not approved.
