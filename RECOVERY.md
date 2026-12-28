# Password recovery

The login page uses Shopify password-based customer accounts. Enable unauthenticated_write_customers for the Storefront token. Check the Shopify password reset notification and its hosted reset link with a test customer before release.

## Mobile lookup

Run recovery.mjs on a private Node 24.2+ server. Set SHOPIFY_ADMIN_TOKEN in the server secret manager only. The Shopify app needs read_customers and permission to read protected phone and email data. Keep credentials current. Never prefix the Admin token with VITE_ or bundle it into the app.

From the project root, with SHOPIFY_ADMIN_TOKEN already supplied by the server environment, run

    node --env-file=frontend/.env recovery.mjs

This loads the existing VITE_SHOPIFY_STORE_DOMAIN, VITE_SHOPIFY_API_VERSION and VITE_SHOPIFY_STOREFRONT_TOKEN settings. The service listens on loopback port 5000 by default, matching the Vite development proxy. Set PORT to change it.

For production, reverse proxy /api/recover-phone over HTTPS to the service. Set RECOVERY_ORIGINS to a comma-separated list of allowed web and native app origins without spaces (include capacitor://localhost or https://localhost as appropriate). Set VITE_RECOVERY_URL to the public HTTPS service origin before building native apps or a separately hosted frontend. Same-origin web builds can leave it unset.

Have the trusted proxy overwrite X-Real-IP with the client IP and set TRUST_PROXY=1 only behind that proxy. Otherwise all proxied requests share one IP limit. Apply shared rate limits at the edge for multiple instances. Monitor server warnings for rejected email dispatches. The service returns 202 before dispatch to avoid exposing whether a phone matched. Only the registered email receives the link.

Run node recovery.test.mjs for offline mock checks.
