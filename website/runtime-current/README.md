# Verified production runtime baseline

Worker 97 is the authoritative starting point for targeted maintenance. `worker.mjs` was read directly from active Cloudflare version `e9e90aba-9538-41a9-8c88-d18bd0114685`; its exact executable hash and deployment are recorded in `release.json`. `modules/` contains the exact embedded override module sources from that executable.

The older unbundled website source elsewhere on this branch is historical and must not be rebuilt or deployed over this runtime without reconciliation. No website build was performed. This commit changes no production deployment, database, configuration, secrets or assets.

For future releases, commit the exact reviewed candidate and its targeted editable source changes before requesting production approval. Record source commit, executable hash, Cloudflare version/deployment and compatible rollback. Preserve all production bindings and assets. Production activation requires explicit user approval.
