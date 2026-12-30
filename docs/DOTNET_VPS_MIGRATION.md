# Website integration with the shared .NET API

The browser uses the existing .NET API, users, properties, conversations, notifications and inspection bookings. The Python backend, database and seed scripts are not deployed. Existing Python accounts/listings are not silently migrated or merged into .NET identities.

## Connected flows

- Login, buyer/tenant or advertiser registration, rotating access/refresh tokens, logout, profile updates and email verification.
- Published property search and details, buy/rent and price filters, pagination, favorites and advertiser enquiries.
- Inspection requests with a stable idempotency key for retries; advertiser acceptance/decline; server-supplied fee/rules and expiry; checkout after acceptance. A browser redirect never confirms payment. Payments are currently disabled in the API environment and the page reports that state.
- Advertiser property create/edit, nullable inspection settings, signed R2 photo/document uploads, image deletion, submission for review, closing listings.
- Shared conversations and notifications. Messages refresh on demand rather than using the previous Python WebSocket protocol.
- Admin pending property approval/rejection through the audited API endpoint and user suspension/reactivation.

The home-page appearance, brand components and styling are retained. Connected listing/detail/account screens use explicit .NET contracts. Python-only offers/deals/ledger, custom roles, agent-landlord linking, analytics, reviews and advanced geocoding are not exposed as functional controls. KYC, document review and promotion-management screens require additional frontend integration; the underlying .NET API is unchanged. Do not point old Python frontend assets at .NET and expect compatibility.

## Local verification

Use Node 24.12+ (`.nvmrc`). In `frontend`, run `npm ci`, `npx playwright install chromium`, `npm test`, `npm run build`. Browser tests mock the shared API and do not create production users or payments. Production read-only smoke checks are separate.

For local read-only checks against the API, set `VITE_API_URL=` and run Vite: its `/api/v1` proxy reaches `https://api.jajarent.com`. The deployed Nginx vhost proxies `/api/v1` to the existing local .NET service. This avoids cross-origin credential/CORS issues. Only public configuration belongs in `VITE_*`; never put database, R2 secret keys or payment secrets in the frontend.

## First VPS installation

1. Build with `VITE_API_URL='' VITE_STORAGE_PROXY=/_storage npm run build`.
2. Stage `frontend/dist`, `deploy/vps/nginx.conf`, `deploy/vps/install-site.sh` and a `release-sha.txt` containing the full reviewed Git commit in `/home/jajaadmin/website-deployment`.
3. In WhoGoHost, replace both root `@` A records with one `104.207.66.64` record. Keep `www` as CNAME `jajarent.com`. Preserve the API and unrelated records. Remove stale website AAAA records if they point to another host.
4. Once DNS resolves to the VPS, run `sudo bash /home/jajaadmin/website-deployment/install-site.sh`. The installer configures only the website vhost, obtains HTTPS via the existing Certbot account, and checks the existing API afterward.
5. Test login with an existing mobile account, search, saved properties and inspection requests. Existing email/payment provider limitations still apply.

## Uploads and privacy

The same-origin `/_storage/jaja-bucket-dev/` path accepts only signed PUT requests to the fixed R2 bucket endpoint. Nginx strips Authorization/Origin/Referer and verifies upstream TLS; R2 validates the signature. This avoids requiring bucket CORS for browser uploads. Signed query strings are not written to the storage access log.

The current bucket is publicly accessible by the owner's explicit testing decision. Document URLs from the API still require owner/admin authorization, but objects can also be accessed through the bucket's public domain. Separate private document storage is required before a privacy-preserving launch. No new public access is enabled by this deployment.

## Release and rollback

CI builds/tests the frontend and exports an artifact; it no longer deploys Python or pushes to cPanel. Upload the reviewed static build into `/var/www/jajarent-web/releases/<sha>/` and run `RELEASE_SHA=<sha> bash deploy/vps/release.sh` on the VPS. This atomically switches static releases without restarting .NET or running migrations. On failed health checks it restores the prior symlink. Initial Nginx/TLS setup requires sudo; normal static releases do not. GitHub deployment secrets are not copied from the API repository into this separately owned repository.
