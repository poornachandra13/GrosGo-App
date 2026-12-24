import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import NotFound from "../components/ui/NotFound.jsx";
import WishlistButton from "../components/ui/WishlistButton.jsx";
import ProductArt from "../components/ui/ProductArt.jsx";
import ProductTile from "../components/ui/ProductTile.jsx";
import { CATEGORIES, productsForSlug } from "../data/catalog.js";
import { PRODUCTS } from "../data/products.js";
import { isProductPath, money } from "../utils/helpers.js";
import "../product.css";

export default function ProductPage({ cart, add, decrement, onAdd }) {
  const { slug } = useParams();
  const { state } = useLocation();
  const image = useRef(null);
  const zoom = useRef(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const product = PRODUCTS.find((item) => item.slug === slug);

  useEffect(() => {
    setSelectedQuantity(1);
    if (!product) return;
    const previousTitle = document.title;
    document.title = product.seoTitle || `${product.name} | GrosGo`;
    const content = product.seoDescription || product.description;
    const existing = document.querySelector('meta[name="description"]');
    const previousDescription = existing?.content;
    let meta = existing;
    if (content) {
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "description";
        document.head.append(meta);
      }
      meta.content = content;
    }
    return () => {
      document.title = previousTitle;
      if (content && existing) existing.content = previousDescription;
      else if (content) meta.remove();
    };
  }, [product]);

  if (!product) {
    return <NotFound to="/collections" label="Browse aisles" />;
  }

  const category = CATEGORIES.find((item) => item.slug === product.categorySlug);
  const categoryPath = category ? `/collections/${category.slug}` : "/all-products";
  const from = state?.from;
  const hasReturn = typeof from === "string" && from.startsWith("/") && !from.startsWith("//") && !isProductPath(from.split("?")[0]);
  const quantity = cart[product.id] || 0;
  const limit = Math.min(product.stock, 99);
  const remaining = Math.max(0, limit - quantity);
  const units = Math.min(selectedQuantity, remaining);
  const related = productsForSlug(product.categorySlug).filter((item) => item.id !== product.id).slice(0, 4);
  const description = product.description;

  return (
    <div className="wrap product-page">
      <Link className="product-page-back" to={hasReturn ? from : categoryPath}>
        <ArrowLeft size={17} /> {hasReturn ? "Back to shopping" : category ? `Back to ${category.title}` : "All products"}
      </Link>

      <article className="product-page-main" aria-labelledby="product-title">
        <div className="product-page-art" ref={image}>
          {product.image ? (
            <button type="button" className="product-zoom-trigger" aria-label={`Enlarge ${product.name} photo`}
              aria-haspopup="dialog" onClick={() => zoom.current.showModal()}>
              <ProductArt product={product} />
            </button>
          ) : <ProductArt product={product} />}
          <WishlistButton product={product} />
        </div>
        <dialog ref={zoom} className="product-zoom" aria-label={product.name}
          onClick={() => zoom.current.close()}>
          {product.image && <img src={product.image} alt={product.name} />}
          <button type="button" aria-label="Close enlarged photo">×</button>
        </dialog>

        <div className="product-page-details">
          <Link className="product-page-category" to={categoryPath}>{product.category || "All products"}</Link>
          <h1 id="product-title">{product.name}</h1>
          <div className="product-page-price-row">
            <div><strong>{money(product.price)}</strong>{product.unit && <small> / {product.unit}</small>}
              {product.compareAtPrice > product.price && <small> <del>{money(product.compareAtPrice)}</del></small>}
              {product.unitPrice != null && <small className="product-page-unit-price">{money(product.unitPrice)} {product.unitPriceLabel}</small>}
            </div>
          </div>
          {description && <p className="product-page-description">{description}</p>}
          {product.disclosures && <p className="product-page-description"><b>Product information</b><br />{product.disclosures}</p>}
          <div className="product-page-purchase">
            {remaining > 0 && <span className="product-page-quantity-label">Quantity</span>}
            <div className="product-page-actions">
              {remaining > 0 && (
                <div className="product-page-stepper" role="group" aria-label="Quantity to add">
                  <button type="button" onClick={() => setSelectedQuantity(units - 1)} disabled={units <= 1} aria-label="Decrease quantity"><Minus size={17} /></button>
                  <output aria-label="Quantity to add">{units}</output>
                  <button type="button" onClick={() => setSelectedQuantity(units + 1)} disabled={units >= remaining} aria-label="Increase quantity"><Plus size={17} /></button>
                </div>
              )}
              <button className="button button-dark product-page-buy" type="button" disabled={remaining <= 0}
                onClick={() => {
                  onAdd(product.id, image.current?.querySelector("img, .art-tile"), units);
                  setSelectedQuantity(1);
                }}>
                <ShoppingBag size={18} /> {limit <= 0 ? "Out of stock" : remaining <= 0 ? "Cart limit reached" : "Add to cart"}
              </button>
            </div>
            {quantity > 0 && <Link className="product-page-line-total" to="/cart">{quantity} in cart <ArrowRight size={14} /></Link>}
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="product-page-related" aria-labelledby="related-products">
          <div className="product-page-related-heading">
            <h2 id="related-products">More from {product.category}</h2>
            <Link to={categoryPath}>See all <ArrowRight size={16} /></Link>
          </div>
          <div className="compact-product-grid">
            {related.map((item) => (
              <ProductTile key={item.id} p={item} qty={cart[item.id] || 0} onAdd={onAdd} decrement={decrement} add={add} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
