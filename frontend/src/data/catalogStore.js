import { storefrontSettings } from "./storeSettings.js";

import { PRODUCTS, ART } from "./products.js";

import {
  CATEGORIES,
  CAT_TINT,
  DEALS,
  COMBOS,
} from "./catalog.js";

import {
  getShopifyProducts,
  getShopifyCollections,
} from "../store/shopifyStorefront.js";

const swap = (target, items) => {
  target.splice(0, target.length, ...items);
};

export async function loadCatalog() {
  try {
    const [products, categories] = await Promise.all([
      getShopifyProducts(),
      getShopifyCollections(),
    ]);

    // Update categories
    swap(CATEGORIES, categories);

    Object.keys(CAT_TINT).forEach(key => {
      delete CAT_TINT[key];
    });

    categories.forEach(category => {
      CAT_TINT[category.slug] = category.tint;
    });

    // Update product artwork
    Object.keys(ART).forEach(key => {
      delete ART[key];
    });

    // Update products
    swap(PRODUCTS, products);

    // These custom features need a separate
    // migration to Shopify-compatible data.
    swap(DEALS, []);
    swap(COMBOS, []);

    console.log("GrosGo Shopify catalogue loaded:", {
      products: PRODUCTS.length,
      categories: CATEGORIES.length,
    });

    return true;

  } catch (error) {
    console.error("GrosGo Shopify catalogue error:", error);
    throw error;
  }
}