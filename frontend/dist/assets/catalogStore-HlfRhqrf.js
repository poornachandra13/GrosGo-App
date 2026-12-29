import{P as f,C as u,a as c,A as g,D as p,b as y}from"./catalog-B7DhBv2x.js";const h="82620d-d6.myshopify.com",m="523e8e6e6f1abf59c89604c6159996e9",S="2026-10",I=`https://${h}/api/${S}/graphql.json`;async function w(o,e={}){var s;const a=await fetch(I,{method:"POST",headers:{"Content-Type":"application/json","X-Shopify-Storefront-Access-Token":m},body:JSON.stringify({query:o,variables:e})});if(!a.ok)throw new Error(`Shopify API error: ${a.status}`);const t=await a.json();if((s=t.errors)!=null&&s.length)throw new Error(t.errors.map(r=>r.message).join(", "));return t.data}async function d(o,e,a={}){const t=[],s=new Set;let r=null;for(;;){const i=e(await w(o,{...a,after:r})),n=i==null?void 0:i.pageInfo;if(!Array.isArray(i==null?void 0:i.nodes)||typeof(n==null?void 0:n.hasNextPage)!="boolean")throw new Error("Shopify returned an incomplete catalog page.");if(t.push(...i.nodes),!n.hasNextPage)return t;if(r=n.endCursor,!r||s.has(r))throw new Error("Invalid Shopify pagination cursor.");s.add(r)}}async function P(){return(await d(`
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
  `,e=>e.products)).map(e=>{var s,r;const a=e.selectedOrFirstAvailableVariant,t=e.availableForSale&&(a==null?void 0:a.availableForSale);return{id:e.id,title:e.title,name:e.title,slug:e.handle,description:e.description,price:Number(e.priceRange.minVariantPrice.amount),currencyCode:e.priceRange.minVariantPrice.currencyCode,image:((s=e.featuredImage)==null?void 0:s.url)||"",imageAlt:((r=e.featuredImage)==null?void 0:r.altText)||e.title,categorySlug:"",category:"",tags:e.tags,availableForSale:e.availableForSale,variantId:(a==null?void 0:a.id)||"",stock:t?99:0,popularity:0}})}async function T(){const o=await d(`
    query GetCollections($after: String) {
      collections(first: 100, after: $after, sortKey: TITLE) {
        pageInfo { hasNextPage endCursor }
        nodes { id title handle description image { url altText } }
      }
    }
  `,e=>e.collections);for(let e=0;e<o.length;e+=4)await Promise.all(o.slice(e,e+4).map(async a=>{const t=await d(`
        query CollectionProducts($id: ID!, $after: String) {
          collection(id: $id) {
            products(first: 100, after: $after, sortKey: COLLECTION_DEFAULT) {
              pageInfo { hasNextPage endCursor }
              nodes { id }
            }
          }
        }
      `,s=>{var r;return(r=s.collection)==null?void 0:r.products},{id:a.id});a.productIds=[...new Set(t.map(s=>s.id))]}));return o.map(e=>{var a;return{productIds:e.productIds,id:e.id,name:e.title,title:e.title,slug:e.handle,description:e.description,image:((a=e.image)==null?void 0:a.url)||"",tint:""}})}const l=(o,e)=>{o.splice(0,o.length,...e)};async function b(){try{const[o,e]=await Promise.all([P(),T()]),a=new Map(o.map(t=>[t.id,t]));for(const t of e)for(const s of t.productIds){const r=a.get(s);if(!r)throw new Error("Missing product in "+t.title+". Please retry.");r.categorySlug||(r.categorySlug=t.slug),r.category||(r.category=t.title)}return l(f,[...a.values()]),l(u,e),Object.keys(c).forEach(t=>{delete c[t]}),e.forEach(t=>{c[t.slug]=t.tint}),Object.keys(g).forEach(t=>{delete g[t]}),l(p,[]),l(y,[]),console.table(e.map(t=>({collection:t.title,products:t.productIds.length}))),console.log("Unique Shopify products:",f.length),!0}catch(o){throw console.error("GrosGo Shopify catalogue error:",o),o}}export{b as loadCatalog};
