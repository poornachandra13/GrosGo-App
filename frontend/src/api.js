/* The custom backend is gone. Leftover optional features fail quietly until moved to Shopify. */
export const api = async () => { throw new Error("This feature is not available yet."); };
export const assetUrl = (u) => u || "";
export const getToken = () => null;
