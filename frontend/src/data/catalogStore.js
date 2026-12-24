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

    const byId = new Map(products.map(product => [product.id, product]));
    for (const category of categories) {
      for (const id of category.productIds) {
        const product = byId.get(id);
        if (!product) throw new Error("Missing product in " + category.title + ". Please retry.");
        // Keep a single breadcrumb for the product detail page only.
        product.categorySlug ||= category.slug;
        product.category ||= category.title;
      }
    }

    swap(PRODUCTS, [...byId.values()]);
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


    // These custom features need a separate
    // migration to Shopify-compatible data.
    swap(DEALS, []);
    swap(COMBOS, []);

    console.table(categories.map(c => ({ collection: c.title, products: c.productIds.length })));
    console.log("Unique Shopify products:", PRODUCTS.length);

    return true;

  } catch (error) {
    console.error("GrosGo Shopify catalogue error:", error);
    throw error;
  }
}