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

export async function getShopifyProducts() {
  const query = `
    query GetProducts {
      products(first: 100, sortKey: TITLE) {
        nodes {
          id
          title
          handle
          description
          tags
          availableForSale
          featuredImage {
            url
            altText
          }
          priceRange {
            minVariantPrice {
              amount
              currencyCode
            }
          }
          variants(first: 10) {
            nodes {
              id
              title
              availableForSale
              price {
                amount
                currencyCode
              }
            }
          }
          collections(first: 10) {
            nodes {
              id
              title
              handle
            }
          }
        }
      }
    }
  `;

  const data = await shopifyQuery(query);

  return data.products.nodes.map(product => {
    const collection = product.collections.nodes[0];
    const variant = product.variants.nodes[0];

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
      categorySlug: collection?.handle || "",
      category: collection?.title || "",
      tags: product.tags,
      availableForSale: product.availableForSale,
      variantId: variant?.id || "",
      variants: product.variants.nodes,
      popularity: 0,
    };
  });
}

export async function getShopifyCollections() {
  const query = `
    query GetCollections {
      collections(first: 100, sortKey: TITLE) {
        nodes {
          id
          title
          handle
          description
          image {
            url
            altText
          }
        }
      }
    }
  `;

  const data = await shopifyQuery(query);

  return data.collections.nodes.map(collection => ({
    id: collection.id,
    name: collection.title,
    title: collection.title,
    slug: collection.handle,
    description: collection.description,
    image: collection.image?.url || "",
    tint: "",
  }));
}