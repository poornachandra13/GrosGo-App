/* Live product data. These arrays start empty and are filled from the Shopify Storefront API
   by loadCatalog() in catalogStore.js BEFORE the app renders, so every page can keep
   importing PRODUCTS / ART exactly as before. */
export const PRODUCTS = [];
export const ART = {};
export const IM = {};

export const sortByPopularity = (a, b) => b.popularity - a.popularity;
