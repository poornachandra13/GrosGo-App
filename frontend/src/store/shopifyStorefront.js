const DOMAIN = import.meta.env.VITE_SHOPIFY_STORE_DOMAIN;
const TOKEN = import.meta.env.VITE_SHOPIFY_STOREFRONT_TOKEN;
const VERSION = import.meta.env.VITE_SHOPIFY_API_VERSION || "2026-10";

const ENDPOINT = `https://${DOMAIN}/api/${VERSION}/graphql.json`;

export async function shopifyQuery(query, variables = {}) {
  if (!DOMAIN || !TOKEN) {
    throw new Error("Shopify credentials are missing.");
  }

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Shopify API error: ${response.status}`);
  }

  const result = await response.json();

  if (result.errors?.length) {
    throw new Error(result.errors.map(e => e.message).join(", "));
  }

  return result.data;
}


async function readPages(query, select, variables = {}) {
  const nodes = [];
  const cursors = new Set();
  let after = null;
  while (true) {
    const page = select(await shopifyQuery(query, { ...variables, after }));
    const info = page?.pageInfo;
    if (!Array.isArray(page?.nodes) || typeof info?.hasNextPage !== "boolean") {
      throw new Error("Shopify returned an incomplete catalog page.");
    }
    nodes.push(...page.nodes);
    if (!info.hasNextPage) return nodes;
    after = info.endCursor;
    if (!after || cursors.has(after)) throw new Error("Invalid Shopify pagination cursor.");
    cursors.add(after);
  }
}

export async function getShopifyProducts() {
  const products = await readPages(`
    query GetProducts($after: String) {
      products(first: 100, after: $after, sortKey: TITLE) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id title handle description tags availableForSale
          featuredImage { url altText }
          priceRange { minVariantPrice { amount currencyCode } }
          selectedOrFirstAvailableVariant { id availableForSale }
        }
      }
    }
  `, data => data.products);

  return products.map(product => {
    const variant = product.selectedOrFirstAvailableVariant;
    const available = product.availableForSale && variant?.availableForSale;
    return {
      id: product.id,
      title: product.title,
      name: product.title,
      slug: product.handle,
      description: product.description,
      price: Number(product.priceRange.minVariantPrice.amount),
      currencyCode: product.priceRange.minVariantPrice.currencyCode,
      image: product.featuredImage?.url || "",
      imageAlt: product.featuredImage?.altText || product.title,
      categorySlug: "",
      category: "",
      tags: product.tags,
      availableForSale: product.availableForSale,
      variantId: variant?.id || "",
      // The UI uses 99 as its quantity cap, not an inventory count.
      stock: available ? 99 : 0,
      popularity: 0,
    };
  });
}

export async function getShopifyCollections() {

  const collections = await readPages(`
    query GetCollections($after: String) {
      collections(first: 100, after: $after, sortKey: TITLE) {
        pageInfo { hasNextPage endCursor }
        nodes { id title handle description image { url altText } }
      }
    }
  `, data => data.collections);

  // Limit concurrent requests and fetch only membership IDs here.
  for (let i = 0; i < collections.length; i += 4) {
    await Promise.all(collections.slice(i, i + 4).map(async collection => {
      const items = await readPages(`
        query CollectionProducts($id: ID!, $after: String) {
          collection(id: $id) {
            products(first: 100, after: $after, sortKey: COLLECTION_DEFAULT) {
              pageInfo { hasNextPage endCursor }
              nodes { id }
            }
          }
        }
      `, data => data.collection?.products, { id: collection.id });
      collection.productIds = [...new Set(items.map(item => item.id))];
    }));
  }

  return collections.map(collection => ({
    productIds: collection.productIds,
    id: collection.id,
    name: collection.title,
    title: collection.title,
    slug: collection.handle,
    description: collection.description,
    image: collection.image?.url || "",
    tint: "",
  }));
}