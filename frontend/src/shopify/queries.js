export const STOREFRONT_CATALOG_QUERY = `
  query GrosGoCatalog($productsFirst: Int!, $collectionsFirst: Int!) {
    products(first: $productsFirst, sortKey: BEST_SELLING) {
      nodes {
        id
        handle
        title
        description
        availableForSale
        featuredImage { url altText }
        images(first: 10) { nodes { url altText } }
        priceRange { minVariantPrice { amount currencyCode } maxVariantPrice { amount currencyCode } }
        variants(first: 50) {
          nodes { id title availableForSale quantityAvailable price { amount currencyCode } selectedOptions { name value } }
        }
        productType
        vendor
        tags
      }
    }
    collections(first: $collectionsFirst) {
      nodes {
        id
        handle
        title
        description
        image { url altText }
        products(first: 100) { nodes { id handle title } }
      }
    }
  }
`;

export const CART_CREATE_MUTATION = `
  mutation GrosGoCartCreate($input: CartInput!) {
    cartCreate(input: $input) {
      cart {
        id
        checkoutUrl
        totalQuantity
        cost { subtotalAmount { amount currencyCode } totalAmount { amount currencyCode } }
        lines(first: 100) {
          nodes { id quantity merchandise { ... on ProductVariant { id title product { id title } } } }
        }
      }
      userErrors { field message }
    }
  }
`;

export const CART_LINES_ADD_MUTATION = `
  mutation GrosGoCartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart { id checkoutUrl totalQuantity cost { subtotalAmount { amount currencyCode } totalAmount { amount currencyCode } } }
      userErrors { field message }
    }
  }
`;

export const CART_LINES_UPDATE_MUTATION = `
  mutation GrosGoCartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart { id checkoutUrl totalQuantity cost { subtotalAmount { amount currencyCode } totalAmount { amount currencyCode } } }
      userErrors { field message }
    }
  }
`;

export const CART_LINES_REMOVE_MUTATION = `
  mutation GrosGoCartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart { id checkoutUrl totalQuantity cost { subtotalAmount { amount currencyCode } totalAmount { amount currencyCode } } }
      userErrors { field message }
    }
  }
`;
