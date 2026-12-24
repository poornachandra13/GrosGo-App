import { useEffect, useState } from "react";
import { PRODUCTS } from "../data/products.js";

function validCart(items) {
  if (!items || typeof items !== "object" || Array.isArray(items)) return {};
  const ids = new Set(PRODUCTS.map(product => product.id));
  return Object.fromEntries(Object.entries(items).filter(([id, quantity]) =>
    ids.has(id) && Number.isSafeInteger(quantity) && quantity > 0
  ));
}

export function readCart() {
  try {
    return validCart(JSON.parse(localStorage.getItem("grosgo-cart") || "{}"));
  } catch {
    return {};
  }
}

export function usePersistentCart(){
  const [cart,setCart]=useState(readCart);
  useEffect(()=>localStorage.setItem("grosgo-cart",JSON.stringify(cart)),[cart]);
  const add = (id, quantity = 1) => {
    if (!Number.isSafeInteger(quantity) || quantity <= 0 || !PRODUCTS.some(p => p.id === id)) return;
    setCart(c => ({ ...c, [id]: (c[id] || 0) + quantity }));
  };
  const decrement=(id)=>setCart(c=>{const n={...c}; if((n[id]||0)<=1)delete n[id];else n[id]-=1;return n});
  const remove=(id)=>setCart(c=>{const n={...c};delete n[id];return n});
  const replace = items => setCart(validCart(items));
  const count=Object.values(cart).reduce((a,b)=>a+b,0);
  const subtotal=Object.entries(cart).reduce((sum,[id,q])=>sum+(PRODUCTS.find(p=>p.id===id)?.price||0)*q,0);
  return {cart,add,decrement,remove,replace,count,subtotal};
}
