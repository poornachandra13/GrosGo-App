import { storefrontSettings, policyTitles } from "./data/storeSettings.js";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import BottomNav from "./components/layout/BottomNav.jsx";
import CartBar from "./components/layout/CartBar.jsx";
import Footer from "./components/layout/footer.jsx";
import Header from "./components/layout/Header.jsx";
import PageFrame from "./components/layout/PageFrame.jsx";
import ScrollTop from "./components/layout/ScrollTop.jsx";
import { usePersistentCart } from "./hooks/usePersistentCart.js";
import CartPage from "./pages/CartPage.jsx";
import CategoriesPage from "./pages/CategoriesPage.jsx";
import CategoryPage from "./pages/CategoryPage.jsx";
import ComboPage from "./pages/ComboPage.jsx";
import CombosPage from "./pages/CombosPage.jsx";
import DealPage from "./pages/DealPage.jsx";
import DealsPage from "./pages/DealsPage.jsx";
import ShopifyAccount from "./pages/ShopifyAccount.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import CreateAccount from "./pages/CreateAccount.jsx";
import { fetchCustomer, loginCustomer, registerCustomer, logoutCustomer } from "./shopify/customer.js";
import Home from "./pages/Home.jsx";
import ProductListing from "./pages/ProductListing.jsx";
import ProductPage from "./pages/ProductPage.jsx";
import WishlistPage from "./pages/WishlistPage.jsx";
import { WishlistProvider } from "./hooks/useWishlist.jsx";
import StoreLocationsPage from "./pages/StoreLocationsPage.jsx";
import { flyToCart, isProductPath } from "./utils/helpers.js";

function App(){
 const location=useLocation();const navigate=useNavigate();const {cart,add: addToCart,decrement,remove,replace,count,subtotal}=usePersistentCart();
 const add = addToCart;
 const [user,setUser]=useState(null);const [checking,setChecking]=useState(true);
 const asUser=(c)=>c&&{id:c.id,name:c.firstName||c.displayName,email:c.email};
 useEffect(()=>{fetchCustomer().then(c=>setUser(asUser(c))).catch(()=>{}).finally(()=>setChecking(false))},[]);
 const login=async(...args)=>setUser(asUser(await loginCustomer(...args)));
 const register=async(...details)=>setUser(asUser(await registerCustomer(...details)));
 const logout=()=>{logoutCustomer().catch(()=>window.alert("Signed out, but couldn’t delete the protected login from this device."));setUser(null);navigate("/login")};
 const [scrolled,setScrolled]=useState(false);const [showTop,setShowTop]=useState(false);
 useEffect(()=>{const on=()=>{setScrolled(window.scrollY>20);setShowTop(window.scrollY>500)};on();window.addEventListener("scroll",on,{passive:true});return()=>window.removeEventListener("scroll",on)},[]);
 const [toast,setToast]=useState("");const toastTimer=useRef(null);
 const showToast=(msg)=>{setToast(msg);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(""),1900)};
 const addFx=(id,source,quantity = 1)=>{add(id,quantity);flyToCart(source)}; const addBundle=(items,source,name,anchor)=>{items.forEach(([id,q])=>addToCart(id,q));showToast(`${name} added to your basket`);flyToCart(source,anchor)};
 const hideBarOn=["/cart","/checkout","/payment","/stripe-return","/success","/tracking","/login","/create-account"];
 const policySlug = location.pathname.match(/^\/policies\/(privacy|terms|returns)\/?$/)?.[1];
 if (policySlug && (policySlug !== "returns" || storefrontSettings.policies[policySlug])) {
   return <main className="wrap page-content">
     <button className="button button-ghost" onClick={() => navigate("/")}>Back to store</button>
     <h1>{policyTitles[policySlug]}</h1>
     {storefrontSettings.policies[policySlug]?.trim() ? (
       <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{storefrontSettings.policies[policySlug]}</p>
     ) : (
       <p>To request a copy of our {policyTitles[policySlug]}, email <a href={"mailto:" + storefrontSettings.general.supportEmail}>{storefrontSettings.general.supportEmail}</a>.</p>
     )}
   </main>;
 }
 if(checking)return null;
 if(!user)return <div className="app-shell auth-gate"><Routes location={location}><Route path="/create-account" element={<CreateAccount onLogin={register}/>}/><Route path="*" element={<LoginPage onLogin={login} onVerified={c=>setUser(asUser(c))}/>}/></Routes></div>;
 return <WishlistProvider key={user.id} userId={user.id}><div className={`app-shell ${scrolled?"is-scrolled":""}`}>
  <ScrollTop/>
  <Header cartCount={count} authenticated={true} onLogout={logout} userId={user.id} onDestination={()=>{}}/>
  <PageFrame><Routes location={location} key={location.pathname}>
    <Route path="/" element={<Home cart={cart} add={add} decrement={decrement} authenticated={true} userName={user.name} onAdd={addFx}/>}/>    <Route path="/all-products" element={<ProductListing key={location.search} cart={cart} add={add} decrement={decrement} onAdd={addFx}/>}/>
    <Route path="/best-sellers" element={<ProductListing key={location.search} collection="best-sellers" cart={cart} add={add} decrement={decrement} onAdd={addFx} />} />
    <Route path="/wishlist" element={<WishlistPage cart={cart} add={add} decrement={decrement} onAdd={addFx}/>}/>
    <Route path="/categories/*" element={<Navigate replace to={{ pathname: location.pathname.replace(/^\/categories/i, "/collections"), search: location.search, hash: location.hash }} />} />
    <Route path="/collections" element={<CategoriesPage/>}/>
    <Route path="/collections/:slug" element={<CategoryPage cart={cart} add={add} decrement={decrement} onAdd={addFx}/>}/>
    <Route path="/products/:slug" element={<ProductPage cart={cart} add={add} decrement={decrement} onAdd={addFx}/>}/>
    <Route path="/deals" element={<DealsPage/>}/>
    <Route path="/deals/:slug" element={<DealPage cart={cart} add={add} decrement={decrement} onAdd={addFx}/>}/>
    <Route path="/combos" element={<CombosPage/>}/>
    <Route path="/combos/:slug" element={<ComboPage cart={cart} add={add} decrement={decrement} onAdd={addFx} onBundle={addBundle}/>}/>
    <Route path="/cart" element={<CartPage cart={cart} add={add} decrement={decrement} remove={remove} subtotal={subtotal} onPaid={()=>{replace({});navigate("/profile")}}/>}/>
    {["/profile","/tracking"].map(p=><Route key={p} path={p} element={<ShopifyAccount onLogout={logout} onProfileUpdated={customer => setUser(asUser(customer))}/>}/>)}
    {["/login","/create-account"].map(p=><Route key={p} path={p} element={<Navigate to="/" replace/>}/>)}
    <Route path="/checkout" element={<Navigate to="/cart" replace/>}/>
    <Route path="/store-locations" element={<StoreLocationsPage/>}/>
    <Route path="*" element={<div className="wrap page-content"><h1>Page not found</h1><Link to="/">Return home</Link></div>}/>
  </Routes></PageFrame>
  <Footer/>
  <BottomNav cartCount={count}/>
  <CartBar count={count} subtotal={subtotal} visible={!hideBarOn.includes(location.pathname) && !isProductPath(location.pathname)}/>  <AnimatePresence>{toast&&<motion.div className="toast" initial={{opacity:0,y:15,scale:.95}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:10}}><Check size={17}/>{toast}</motion.div>}</AnimatePresence>
 </div></WishlistProvider>;
}

export default App;
