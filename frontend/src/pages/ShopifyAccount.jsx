import { useEffect, useState } from "react";
import { addAddress, fetchCustomer } from "../shopify/customer.js";
import { money } from "../utils/helpers.js";

import { ChevronRight, LogOut } from "lucide-react";
import { PROFILE_TABS } from "../data/profile.js";
import "./ShopifyAccount.css";

const tabs = PROFILE_TABS.filter(({ id }) =>
  ["Overview", "My Profile", "My Orders", "My Addresses"].includes(id)
);

const label = (v) => (v || "").replaceAll("_", " ").toLowerCase();
const FIELDS = { address1: "Address", city: "Town or city", zip: "Postcode" };

export default function ShopifyAccount({ onLogout }) {
  const [tab, setTab] = useState(window.location.pathname === "/tracking" ? "My Orders" : "Overview");
  const [saving, setSaving] = useState(false);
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
    const form = e.currentTarget;
    setSaving(true);
    setError("");
    try {
      await addAddress({ ...Object.fromEntries(new FormData(form)), country: "United Kingdom" });
      form.reset(); await load();
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  };
  if (!me) return <div className="wrap page-content" role="status">{error || "Loading your account..."}</div>;

  const orders = me.orders.nodes;
  const addresses = me.addresses.nodes;
  const name = me.displayName || me.firstName || "My account";
  const overview = tab === "Overview";

  return <div className="wrap page-content shopify-profile">
    <header className="pf-hero">
      <div className="pf-hero-body">
        <div className="pf-avatar" aria-hidden="true"><span>{name[0].toUpperCase()}</span></div>
        <div>
          <span className="eyebrow">My account</span>
          <h1>{name}</h1>
          <p>{me.email}</p>
        </div>
      </div>
    </header>
    {error && <p role="alert">{error}</p>}
    <div className="pf-layout">
      <aside className="pf-side">
        <nav className="pf-tabs" aria-label="Account sections">
          {tabs.map(({ id, icon: Icon }) => (
            <button key={id} className={tab === id ? "active" : ""} aria-pressed={tab === id}
              onClick={() => setTab(id)}>
              {tab === id && <span className="pf-pill" />}
              <Icon size={17} /><span>{id}</span>
            </button>
          ))}
        </nav>
        <button className="pf-logout" onClick={onLogout}><LogOut size={17} />Log out</button>
      </aside>
      <section className="pf-panel">
        <div className="pf-panel-head"><h2>{tab}</h2></div>
        {overview && <>
          <div className="pf-actions">
            {tabs.slice(2).map(({ id, icon: Icon }) => (
              <button className="pf-action" key={id} onClick={() => setTab(id)}>
                <em><Icon size={20} /></em><div><b>{id}</b>
                  <small>{id === "My Orders" ? "View order history" : "View or add an address"}</small>
                </div><ChevronRight size={18} />
              </button>
            ))}
          </div>
          <h3 className="pf-sub">Latest order</h3>
        </>}
        {tab === "My Profile" && <div className="pf-address">
          <b>{name}</b><p>{me.email}</p>{me.phone && <p>{me.phone}</p>}
        </div>}
        {(overview || tab === "My Orders") && <>
          {!orders.length && <p>No orders yet.</p>}
          {(overview ? orders.slice(0, 1) : orders).map(o => (
            <article className="pf-order" key={o.id}>
              <div className="pf-order-top">
                <div><small>ORDER</small><b>{o.name}</b></div>
                <div><small>TOTAL</small><b>{money(o.totalPrice.amount)}</b></div>
              </div>
              <p>{new Date(o.processedAt).toLocaleDateString("en-GB")}</p>
              <p>Payment: {label(o.financialStatus)} &middot; Delivery: {label(o.fulfillmentStatus)}</p>
              {o.lineItems.nodes.map((item, i) => <div key={i}>{item.quantity} &times; {item.title}</div>)}
            </article>
          ))}
        </>}
        {tab === "My Addresses" && <>
          {addresses.map(a => <div className="pf-address" key={a.id}>{a.formatted.join(", ")}</div>)}
          <h3 className="pf-sub">New delivery address</h3>
          <form className="pf-address-form" onSubmit={save}>
            {Object.entries(FIELDS).map(([field, text]) => (
              <label key={field}>{text}<input name={field} required /></label>
            ))}
            <button className="button button-dark" disabled={saving}>{saving ? "Saving..." : "Add address"}</button>
          </form>
        </>}
      </section>
    </div>
  </div>;
}
