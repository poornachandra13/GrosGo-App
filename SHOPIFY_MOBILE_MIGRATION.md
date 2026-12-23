# GrosGo Shopify + Mobile Migration (staged)

## Decisions
- Existing React/Vite customer UI is the UI baseline and must be preserved.
- Target platforms: Android and iOS using Capacitor.
- Shopify is the intended commerce backend and admin system.
- The Express/MySQL backend is to be retired only after feature parity and data migration are verified.

## Added in this preparation pass
- `frontend/src/shopify/client.js`: Storefront GraphQL client.
- `frontend/src/shopify/queries.js`: product/collection and cart operations.
- `frontend/src/shopify/catalog.js`: Shopify catalog data adapter.
- `frontend/src/shopify/cart.js`: Shopify Cart API helpers.
- `frontend/capacitor.config.ts`: Capacitor application configuration.
- `frontend/.env.shopify.example`: required public storefront environment variables.

These files are an integration foundation. The current storefront is intentionally not switched over yet because the store domain, Storefront API token, and customer account configuration were not supplied. Existing checkout and account screens still call the old backend and must be migrated before that backend can be removed.

## Next required Shopify settings
1. Shopify store domain, in the form `your-store.myshopify.com`.
2. Storefront API public access token with the storefront scopes needed to read products/collections and create/update carts.
3. Customer Account API public client ID and configured redirect/callback URLs for the mobile app.
4. Confirm India market, INR, Indian shipping zones, and the payment provider enabled in Shopify.

Never share Shopify Admin API access tokens or client secrets in chat or put them in Vite variables.

## Capacitor installation (run from `frontend/`)
```bash
npm install @capacitor/core @capacitor/android @capacitor/ios @capacitor/browser
npm install -D @capacitor/cli
npx cap add android
npx cap add ios
npm run build
npx cap sync
npx cap open android
npx cap open ios
```

The iOS project requires macOS and Xcode. Android builds require Android Studio and an installed Android SDK.

## Migration gates before deleting `backend/` and `database/`
- Products, variants, images, collections, stock and prices verified in Shopify.
- Deals, combos, reviews and custom category presentation mapped to Shopify collections/metafields/apps as required.
- Customer account sign-in, profile and address flows migrated to Customer Account API.
- Cart, discounts and checkout migrated to Shopify Cart API/checkout URL.
- Orders, fulfillment status and tracking verified against Shopify data.
- Indian PIN-code serviceability, delivery charges, shipping and delivery partners replaced or integrated.
- SMS, WhatsApp and email notifications replaced or integrated using secure webhook/serverless handlers if required.
- Existing customer/order data backed up and migrated using supported Shopify import paths.
- End-to-end purchase tests passed on Android, iOS and web.

Do not delete the old backend until all gates pass. Shopify does not directly replace every custom delivery, notification, analytics or combo rule in this repository.
