import { shopifyRequest } from "./client.js";
import { CART_CREATE_MUTATION, CART_LINES_ADD_MUTATION, CART_LINES_UPDATE_MUTATION, CART_LINES_REMOVE_MUTATION } from "./queries.js";

function unwrap(result, key) {
  const payload = result?.[key];
  if (payload?.userErrors?.length) throw new Error(payload.userErrors.map((e) => e.message).join("; "));
  if (!payload?.cart) throw new Error("Shopify did not return a cart.");
  return payload.cart;
}

export async function createShopifyCart(lines = []) {
  const data = await shopifyRequest(CART_CREATE_MUTATION, {
    input: { lines: lines.map(({ merchandiseId, quantity }) => ({ merchandiseId, quantity })) },
  });
  return unwrap(data, "cartCreate");
}

export async function addShopifyCartLines(cartId, lines) {
  return unwrap(await shopifyRequest(CART_LINES_ADD_MUTATION, { cartId, lines }), "cartLinesAdd");
}
export async function updateShopifyCartLines(cartId, lines) {
  return unwrap(await shopifyRequest(CART_LINES_UPDATE_MUTATION, { cartId, lines }), "cartLinesUpdate");
}
export async function removeShopifyCartLines(cartId, lineIds) {
  return unwrap(await shopifyRequest(CART_LINES_REMOVE_MUTATION, { cartId, lineIds }), "cartLinesRemove");
}
