import AccountPhone from "../components/ui/AccountPhone.jsx";
import { accountPhone, validEmail } from "../utils/accountFields.js";
import { useEffect, useState } from "react";
import { addAddress, fetchCustomer, updateAddress, updateProfile } from "../shopify/customer.js";
import { money } from "../utils/helpers.js";

import { ChevronRight, LogOut, Pencil } from "lucide-react";
import { PROFILE_TABS } from "../data/profile.js";
import "./ShopifyAccount.css";

const tabs = PROFILE_TABS.filter(({ id }) =>
  ["Overview", "My Profile", "My Orders", "My Addresses"].includes(id)
);

const label = (v) => (v || "").replaceAll("_", " ").toLowerCase();
const FIELDS = { address1: "Address", address2: "Flat or unit (optional)", city: "Town or city", zip: "Postcode" };

export default function ShopifyAccount({ onLogout, onProfileUpdated }) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftEmail, setDraftEmail] = useState("");
  const emailValid = validEmail(draftEmail);
  const [tab, setTab] = useState(window.location.pathname === "/tracking" ? "My Orders" : "Overview");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [me, setMe] = useState(null);
  const [error, setError] = useState("");
  const load = () => fetchCustomer().then(setMe).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);
  const saveProfile = async (event) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setError("");
    try {
      if (!validEmail(fields.email)) throw new Error("Enter a valid email address.");
      fields.phone = accountPhone(fields);
      const customer = await updateProfile(fields);
      setMe(current => ({ ...current, ...customer }));
      onProfileUpdated(customer);
      setEditingProfile(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };
  const save = async (e, id) => {
    e.preventDefault();
    const form = e.currentTarget;
    setSaving(true);
    setError("");
    try {
      const fields = Object.fromEntries(new FormData(form));
      if (id) {
        await updateAddress(id, fields);
        setEditingId(null);
      } else {
        await addAddress({ ...fields, country: "United Kingdom" });
        form.reset();
      }
      await load();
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
              disabled={saving} onClick={() => { setEditingProfile(false); setTab(id); }}>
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
          {editingProfile ? (
            <form className="pf-address-form pf-edit-form" onSubmit={saveProfile}>
              <label>First name<input name="firstName" autoComplete="given-name" defaultValue={me.firstName ?? ""} required pattern=".*\S.*" disabled={saving} /></label>
              <label>Last name<input name="lastName" autoComplete="family-name" defaultValue={me.lastName ?? ""} disabled={saving} /></label>
              <label>Email
                <input name="email" type="email" autoComplete="email" autoCapitalize="none" maxLength={254}
                  value={draftEmail} required disabled={saving} aria-invalid={!emailValid}
                  aria-describedby={emailValid ? undefined : "profile-email-error"}
                  onChange={event => setDraftEmail(event.target.value.replace(/\s/g, ""))} />
                {!emailValid && <small id="profile-email-error" role="status" style={{color:"#a53317"}}>
                  Enter valid mail address
                </small>}
              </label>
              <AccountPhone initial={me.phone} disabled={saving} />
              <button className="button button-dark" disabled={saving || !emailValid}>{saving ? "Saving..." : "Save changes"}</button>
              <button type="button" className="button pf-cancel" disabled={saving} onClick={() => { setEditingProfile(false); setError(""); }}>Cancel</button>
            </form>
          ) : (
            <div className="pf-address-row">
              <div><b>{name}</b><p>{me.email}</p>{me.phone && <p>{me.phone}</p>}</div>
              <button type="button" className="pf-edit-icon" aria-label="Edit profile" title="Edit profile" onClick={() => { setDraftEmail(me.email ?? ""); setEditingProfile(true); }}>
                <Pencil size={18} aria-hidden="true" />
              </button>
            </div>
          )}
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
          {addresses.map(a => <div className="pf-address" key={a.id}>
            {editingId === a.id ? (
              <form className="pf-address-form pf-edit-form" onSubmit={e => save(e, a.id)}>
                {Object.entries(FIELDS).map(([field, text]) => (
                  <label key={field}>{text}<input name={field} defaultValue={a[field] ?? ""} required={field !== "address2"} disabled={saving} /></label>
                ))}
                <button className="button button-dark" disabled={saving}>{saving ? "Saving..." : "Save changes"}</button>
                <button type="button" className="button pf-cancel" disabled={saving} onClick={() => { setEditingId(null); setError(""); }}>Cancel</button>
              </form>
            ) : (
              <div className="pf-address-row">
                <span>{a.formatted.join(", ")}</span>
                <button type="button" className="pf-edit-icon" aria-label={`Edit ${a.formatted.join(", ")}`} title="Edit address" disabled={saving || !!editingId} onClick={() => setEditingId(a.id)}>
                  <Pencil size={18} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>)}
          {!editingId && <>
          <h3 className="pf-sub">New delivery address</h3>
          <form className="pf-address-form" onSubmit={e => save(e)}>
            {Object.entries(FIELDS).map(([field, text]) => (
              <label key={field}>{text}<input name={field} required={field !== "address2"} /></label>
            ))}
            <button className="button button-dark" disabled={saving}>{saving ? "Saving..." : "Add address"}</button>
          </form>
          </>}
        </>}
      </section>
    </div>
  </div>;
}
