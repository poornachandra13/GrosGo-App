import { useEffect, useRef, useState } from "react";
import { ArrowRight, LockKeyhole, TicketPercent } from "lucide-react";
import { money } from "../../utils/helpers.js";
import { priceCart, startCheckout } from "../../shopify/checkout.js";
import "./OrderSummary.css";

export default function OrderSummary({ cart, subtotal, onPaid }) {
  const [draft, setDraft] = useState("");
  const [code, setCode] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [opening, setOpening] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const remote = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setCheckoutError("");
    const timer = setTimeout(async () => {
      const id = remote.current?.cart === cart ? remote.current.id : null;
      try {
        const quote = await priceCart(cart, code, id, signal);
        if (signal.aborted) return;
        remote.current = { cart, id: quote.id };
        setResult({ cart, code, attempt, quote });
      } catch (error) {
        if (signal.aborted) return;
        remote.current = null;
        setResult({ cart, code, attempt, error: error.message });
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [cart, code, attempt]);

  // A previous quote must never enable checkout during a basket change.
  const current = result?.cart === cart && result.code === code && result.attempt === attempt ? result : null;
  const quote = current?.quote;
  const invalid = code && quote && !quote.applicable;
  const busy = !current || opening;

  async function checkout() {
    if (!quote || invalid || opening) return;
    setOpening(true);
    try {
      const completed = await startCheckout(quote.checkoutUrl);
      if (completed) onPaid();
      else if (completed === false) {
        remote.current = null;
        setAttempt(n => n + 1);
      }
    } catch (error) {
      setCheckoutError(error.message);
    } finally { setOpening(false); }
  }

  return (
    <aside className="summary-card">
      <h2>Order summary</h2>
      <div className="summary-line"><span>Subtotal</span><b>{money(quote?.subtotal ?? subtotal)}</b></div>
      <div className="summary-line"><span>Delivery</span><b>Calculated at checkout</b></div>
      <form className="coupon" onSubmit={e => {
        e.preventDefault();
        if (busy) return;
        setCode(code ? "" : draft.trim());
        if (code) setDraft("");
      }}>
        <label htmlFor="coupon-code"><TicketPercent size={17} /> Apply coupon</label>
        <div>
          <input id="coupon-code" placeholder="Enter coupon code" autoComplete="off" spellCheck={false}
            value={code || draft} readOnly={!!code || opening} onChange={e => setDraft(e.target.value)} />
          <button disabled={busy || (!code && !draft.trim())}>{code ? "Remove" : "Apply"}</button>
        </div>
      </form>
      <div className="coupon-message" role="status">
        {!current && "Checking Shopify discounts..."}
        {invalid && "This code doesn't apply to your basket. Remove it to continue or try another code."}
        {code && quote?.applicable && "Coupon applied."}
        {current?.error && <>{current.error} <button onClick={() => setAttempt(n => n + 1)}>Retry</button></>}
        {checkoutError}
      </div>
      {quote?.discount > 0 && <div className="summary-line">
        <span>{code && quote.applicable ? "Discounts" : "Automatic discounts"}</span>
        <b>&minus;{money(quote.discount)}</b>
      </div>}
      <div className="summary-total"><span>Estimated total</span><b>{quote ? money(quote.total) : "—"}</b></div>
      <button type="button" disabled={!quote || !!invalid || opening}
        className="button button-dark full-button" onClick={checkout}>
        {opening ? "Opening checkout..." : "Continue to delivery"} <ArrowRight size={16} />
      </button>
      <p className="secure-note"><LockKeyhole size={13} /> Final total confirmed at checkout</p>
    </aside>
  );
}
