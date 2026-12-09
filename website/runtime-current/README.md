# Coordinated pickup beta 1

`worker.mjs` is the exact reviewed candidate derived from active Worker 97. `modules/` contains editable embedded module sources and `patches/` contains the targeted server/module changes. `assemble.py` reproduces the candidate from the captured Git baseline without rebuilding the website. Older unbundled source elsewhere in the repository remains historical.

137 checks passed across retained component tests, focused API/browser integration and one regression run; suites overlap. See beta-test-results.json and beta-smoke-results.json. Physical Apple hardware, real provider completion and inbox delivery were not exercised. No production test orders, emails or payments were created.

Run the isolated review server with Node 24 and the pinned dependencies: `npm run beta` from this directory. It binds port 3000, uses an in-memory synthetic database and a test clock, and cannot send real payments or emails. Test Studio is linked in the beta banner. QR links point to a local payment simulation. The review transport is separate from the release candidate. Its synthetic owner access must never be used with production data or a public deployment.

Production remains Worker 97, version e9e90aba-9538-41a9-8c88-d18bd0114685; deployment 071d082e-aefa-4d7b-898d-04cc20bfe38c. That version is the verified rollback reference. After real split-pickup orders exist, rollback must retain split-pickup compatibility; never restore an old database snapshot.

No production deployment is authorized. Production activation requires explicit user approval of the candidate hash/source commit, preservation of assets/bindings/configuration and fresh production drift checks.
