import { useEffect, useState } from "react";
import { addAddress, fetchCustomer } from "../shopify/customer.js";
import { money } from "../utils/helpers.js";

const label = (v) => (v || "").replaceAll("_", " ").toLowerCase();
const FIELDS = { address1: "Address", city: "Town or city", zip: "Postcode" };

export default function ShopifyAccount({ onLogout }) {
  const [me, setMe] = useState(null);
  const [error, setError] = useState("");
  const load = () => fetchCustomer().then(setMe).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);
  const save = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await addAddress({ ...Object.fromEntries(new FormData(form)), country: "United Kingdom" });
      form.reset(); load();
    } catch (err) { setError(err.message); }
  };
  if (!me) return <div className="wrap page-content">{error || "Loading your account…"}</div>;
  return <div className="wrap page-content">
    <h1>{me.displayName}</h1><p>{me.email} {me.phone}</p>
    {error && <p role="alert">{error}</p>}
    <h2>My Orders</h2>
    {!me.orders.nodes.length && <p>No orders yet.</p>}
    {me.orders.nodes.map((o) => <article key={o.id}>
      <h3>{o.name} · {money(o.totalPrice.amount)}</h3>
      <p>{new Date(o.processedAt).toLocaleDateString("en-GB")} · Payment: {label(o.financialStatus)} · Delivery: {label(o.fulfillmentStatus)}</p>
      <p>{o.lineItems.nodes.map((i) => `${i.quantity} × ${i.title}`).join(", ")}</p>
    </article>)}
    <h2>Delivery addresses</h2>
    {me.addresses.nodes.map((a) => <p key={a.id}>{a.formatted.join(", ")}</p>)}
    <form onSubmit={save}>
      {Object.entries(FIELDS).map(([name, text]) => <p key={name}><input name={name} placeholder={text} required /></p>)}
      <button className="button button-dark">Add address</button>
    </form>
    <p><button className="button button-ghost" onClick={onLogout}>Log out</button></p>
  </div>;
}
