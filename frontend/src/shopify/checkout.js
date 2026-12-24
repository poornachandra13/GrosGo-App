import { Capacitor, registerPlugin } from "@capacitor/core";
import { PRODUCTS } from "../data/products.js";
import { shopifyRequest } from "./client.js";
import { getCustomerToken } from "./customer.js";

const ShopifyCheckout = registerPlugin("ShopifyCheckout");

const summaryFields = `
  cart {
    id checkoutUrl
    discountCodes { code applicable }
    cost { totalAmount { amount currencyCode } }
    lines(first: 250) {
      pageInfo { hasNextPage }
      nodes {
        quantity
        merchandise { ... on ProductVariant { id } }
        cost { subtotalAmount { amount currencyCode } }
      }
    }
  }
  userErrors { message }
`;

const create = `
  mutation PrepareCheckout($input: CartInput!) {
    result: cartCreate(input: $input) { ${summaryFields} }
  }
`;
const update = `
  mutation ApplyCoupon($id: ID!, $codes: [String!]!) {
    result: cartDiscountCodesUpdate(cartId: $id, discountCodes: $codes) { ${summaryFields} }
  }
`;

export async function priceCart(cart, code, cartId, signal) {
  const lines = Object.entries(cart).map(([id, quantity]) => {
    const product = PRODUCTS.find(p => p.id === id);
    if (!product?.variantId || !product.availableForSale) {
      throw new Error(`${product?.name || "An item"} is unavailable. Remove it to continue.`);
    }
    return { merchandiseId: product.variantId, quantity };
  });
  if (lines.length > 250) throw new Error("Please split this order into smaller baskets.");
  const codes = code ? [code] : [];
  const buyerIdentity = { customerAccessToken: getCustomerToken(), countryCode: "GB" };
  const { result } = cartId
    ? await shopifyRequest(update, { id: cartId, codes }, { signal })
    : await shopifyRequest(create, { input: { lines, buyerIdentity, discountCodes: codes } }, { signal });
  if (result.userErrors.length) throw new Error(result.userErrors[0].message);
  const remote = result.cart;
  if (!remote?.checkoutUrl || remote.lines.pageInfo.hasNextPage) {
    throw new Error("Shopify could not confirm your full basket.");
  }

  // Shopify can adjust quantities for limited stock. Never check out a different basket.
  const quantities = new Map();
  for (const line of remote.lines.nodes) {
    const id = line.merchandise.id;
    quantities.set(id, (quantities.get(id) || 0) + line.quantity);
  }
  if (quantities.size !== lines.length || lines.some(l => quantities.get(l.merchandiseId) !== l.quantity)) {
    throw new Error("Shopify changed the available quantities. Check your basket and reduce quantities.");
  }

  const pennies = value => {
    if (value.currencyCode !== "GBP" || !Number.isFinite(Number(value.amount))) {
      throw new Error("Could not confirm prices in GBP.");
    }
    return Math.round(Number(value.amount) * 100);
  };
  const subtotal = remote.lines.nodes.reduce((sum, line) => sum + pennies(line.cost.subtotalAmount), 0);
  const total = pennies(remote.cost.totalAmount);
  const applicable = remote.discountCodes.some(c => c.applicable && c.code.toLowerCase() === code.toLowerCase());
  return {
    id: remote.id, checkoutUrl: remote.checkoutUrl, applicable,
    subtotal: subtotal / 100, total: total / 100, discount: Math.max(0, subtotal - total) / 100,
  };
}

export async function startCheckout(url) {
  if (!Capacitor.isNativePlatform()) {
    // The desktop preview also uses a phone-width iframe.
    if (window.self !== window.top || window.matchMedia("(min-width: 761px)").matches) {
      throw new Error("Checkout is available in the GrosGo mobile app.");
    }
    window.location.assign(url);
    return;
  }
  const { completed } = await ShopifyCheckout.present({ url });
  return completed;
}
