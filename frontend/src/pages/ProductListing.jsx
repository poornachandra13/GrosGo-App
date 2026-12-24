import { productsForSlug } from "../data/catalog.js";
import { useMemo, useState } from "react";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import ProductTile from "../components/ui/ProductTile.jsx";
import { PRODUCTS } from "../data/products.js";
import "./ProductListing.css";

export default function ProductListing({cart,add,decrement,onAdd,collection: pageCollection}){
 const params = new URLSearchParams(window.location.search);
 const collection = pageCollection ?? params.get("collection");
 const title = collection === "best-sellers" ? "Best sellers" : collection === "under-1" ? "£1 or less" : "All products";
 const [sort, setSort] = useState("popular");
 const [query, setQuery] = useState(params.get("search") || "");
 const filtered = useMemo(() => {
   const slug = collection === "under-1" ? "1-or-less" : collection;
   const source = slug ? productsForSlug(slug) : PRODUCTS;
   const matches = source.filter((product) =>
     product.name.toLowerCase().includes(query.toLowerCase()));
   if (sort === "low") return matches.sort((a, b) => a.price - b.price);
   if (sort === "high") return matches.sort((a, b) => b.price - a.price);
   return matches;
 }, [collection, query, sort]);
 return (
   <div className="wrap page-content">
     <div className="page-intro"><h1>{title}</h1></div>
     <div className="catalog-controls">
         <label className="catalog-search">
           <Search size={20} aria-hidden="true" />
           <input type="search" aria-label="Search products" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" />
         </label>
         <label className="catalog-sort" data-active={sort !== "popular"}>
           <SlidersHorizontal size={18} aria-hidden="true" />
           <select aria-label="Sort products" value={sort} onChange={(event) => setSort(event.target.value)}>
             <option value="popular">Default order</option>
             <option value="low">Price: Low to high</option>
             <option value="high">Price: High to low</option>
           </select>
           <ChevronDown size={16} aria-hidden="true" />
         </label>
     </div>
     <div className="listing-count" role="status">{filtered.length} {filtered.length === 1 ? "product" : "products"}</div>
     <div className="compact-product-grid">
       {filtered.map((product) => (
         <ProductTile key={product.id} p={product} qty={cart[product.id] || 0}
           add={add} decrement={decrement} onAdd={onAdd ?? ((id) => add(id))} />
       ))}
     </div>
   </div>
 );
}
