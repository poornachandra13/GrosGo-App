import { shopifyRequest } from "./client.js";
import { STOREFRONT_CATALOG_QUERY } from "./queries.js";

const moneyNumber = (value) => Number(value?.amount || 0);

export function mapShopifyProduct(product) {
  const variant = product.variants?.nodes?.[0];
  const price = moneyNumber(product.priceRange?.minVariantPrice);
  const image = product.featuredImage?.url || product.images?.nodes?.[0]?.url || "";
  return {
    // Keep Shopify GIDs as strings. They are required for cart lines and must not be parsed as integers.
    id: product.id,
    shopifyId: product.id,
    variantId: variant?.id || null,
    handle: product.handle,
    slug: product.handle,
    name: product.title,
    title: product.title,
    description: product.description || "",
    price,
    currencyCode: product.priceRange?.minVariantPrice?.currencyCode || "INR",
    image,
    images: (product.images?.nodes || []).map((item) => item.url),
    available: Boolean(product.availableForSale && variant?.availableForSale !== false),
    stock: variant?.quantityAvailable ?? null,
    category: product.productType || "Products",
    categorySlug: (product.productType || "products").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    variants: product.variants?.nodes || [],
    tags: product.tags || [],
  };
}

export async function fetchShopifyCatalog() {
  const data = await shopifyRequest(STOREFRONT_CATALOG_QUERY, {
    productsFirst: 250,
    collectionsFirst: 100,
  });
  return {
    products: (data.products?.nodes || []).map(mapShopifyProduct),
    categories: (data.collections?.nodes || []).map((collection) => ({
      id: collection.id,
      slug: collection.handle,
      title: collection.title,
      name: collection.title,
      description: collection.description || "",
      image: collection.image?.url || "",
      productIds: (collection.products?.nodes || []).map((product) => product.id),
    })),
  };
}
