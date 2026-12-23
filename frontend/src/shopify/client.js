const STORE_DOMAIN = (import.meta.env.VITE_SHOPIFY_STORE_DOMAIN || "").trim();
const STOREFRONT_TOKEN = (import.meta.env.VITE_SHOPIFY_STOREFRONT_TOKEN || "").trim();
const API_VERSION = (import.meta.env.VITE_SHOPIFY_API_VERSION || "2026-10").trim();

export const shopifyConfigured = Boolean(STORE_DOMAIN && STOREFRONT_TOKEN);

function endpoint() {
  if (!shopifyConfigured) {
    throw new Error("Shopify is not configured. Add the store domain and Storefront API token to frontend/.env.local.");
  }
  const domain = STORE_DOMAIN.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return `https://${domain}/api/${API_VERSION}/graphql.json`;
}

export async function shopifyRequest(query, variables = {}, { signal } = {}) {
  const response = await fetch(endpoint(), {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.errors?.[0]?.message || `Shopify request failed (${response.status}).`);
  }
  if (payload.errors?.length) {
    throw new Error(payload.errors.map((item) => item.message).join("; "));
  }
  return payload.data;
}
