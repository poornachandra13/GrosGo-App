import { Capacitor, registerPlugin } from "@capacitor/core";
import { PRODUCTS } from "../data/products.js";
import { shopifyRequest } from "./client.js";
import { CART_CREATE_MUTATION } from "./queries.js";
import { getCustomerToken } from "./customer.js";

const ShopifyCheckout = registerPlugin("ShopifyCheckout");

/* Resolves true when the order is paid, false when the customer closes checkout. */
export async function startCheckout(cart) {
  if (!Capacitor.isNativePlatform()) throw new Error("Checkout is available in the GrosGo mobile app.");
  const lines = Object.entries(cart).map(([id, quantity]) => {
    const merchandiseId = PRODUCTS.find((p) => p.id === id)?.variantId;
    return merchandiseId && { merchandiseId, quantity };
  }).filter(Boolean);
  if (!lines.length) throw new Error("Your cart has no available products.");
  const { cartCreate } = await shopifyRequest(CART_CREATE_MUTATION, {
    input: { lines, buyerIdentity: { customerAccessToken: getCustomerToken(), countryCode: "GB" } },
  });
  if (cartCreate.userErrors.length) throw new Error(cartCreate.userErrors[0].message);
  const { completed } = await ShopifyCheckout.present({ url: cartCreate.cart.checkoutUrl });
  return completed;
}
