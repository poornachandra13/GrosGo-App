import { validEmail } from "../utils/accountFields.js";
import { storefrontSettings } from "../data/storeSettings.js";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { isProductPath } from "../utils/helpers.js";
import AuthLayout from "./AuthLayout.jsx";
import { requestReset } from "../shopify/recovery.js";

function Recovery({ initial, onBack }) {
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await requestReset(value);
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return <AuthLayout badge={<Mail />} title={sent ? "Check your email" : "Forgot password?"}
    subtitle={sent ? "If the details match an account, a reset link will be sent to its registered email." : "Enter the email or mobile number you used to sign up. We’ll email you a reset link."}>
    <form className="al-form" onSubmit={submit}>
      {!sent && <>
        <label className="al-label"><span className="auth-caption">Email or mobile number</span>
          <div className="al-field"><Mail size={18} />
            <input required autoComplete="username" autoCapitalize="none" placeholder="Email or mobile number"
              value={value} disabled={busy} onChange={e => setValue(e.target.value)} />
          </div>
        </label>
        {error && <div role="alert" className="al-formerr">{error}</div>}
        <button className="al-btn primary" disabled={busy}>{busy ? "Sending…" : "Send reset link"} <ArrowRight size={17} /></button>
      </>}
      <button type="button" className="auth-return" disabled={busy} onClick={onBack}>Back to login</button>
    </form>
  </AuthLayout>;
}

export default function LoginPage({ onLogin }) {
  const [recovering, setRecovering] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = isProductPath(location.pathname) ? location.pathname : location.state?.from || "/";
  const i = (n) => ({ "--i": n });

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!validEmail(identifier)) er.identifier = "Enter a valid email address.";
    if (!password) er.password = "Please enter your password.";
    setErrors(er); setFormError("");
    if (Object.keys(er).length) { setShake((s) => s + 1); return; }
    setBusy(true);
    try { await onLogin(identifier.trim(), password); navigate(from, { replace: true }); }
    catch (err) { setFormError(err.message || "Could not sign in."); setShake((s) => s + 1); }
    setBusy(false);
  };

  if (recovering) return <Recovery initial={identifier} onBack={() => setRecovering(false)} />;
  return (
    <AuthLayout>
      <form className="al-form" onSubmit={submit} noValidate>
        {location.state?.passwordReset && <p className="al-sub" role="status">Password updated. Sign in with your new password.</p>}
        {formError && <div key={shake} role="alert" className="al-formerr">{formError}</div>}

        <label className="al-label al-i" style={i(3)}><span className="auth-caption">Email address</span>
          <div className={`al-field ${errors.identifier ? "invalid" : ""}`}><Mail size={18} />
            <input type="email" inputMode="email" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Email address" autoComplete="username" autoCapitalize="none" />
          </div>
          {errors.identifier && <small className="al-err">{errors.identifier}</small>}
        </label>

        <label className="al-label al-i" style={i(4)}><span className="auth-caption">Password</span>
          <div className={`al-field ${errors.password ? "invalid" : ""}`}><LockKeyhole size={18} />
            <input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
          {errors.password && <small className="al-err">{errors.password}</small>}
        </label>
        <button type="button" className="al-forgot" disabled={busy} onClick={() => {
          setPassword(""); setShow(false); setErrors({}); setFormError(""); setRecovering(true);
        }}>Forgot password?</button>
        <button className="al-btn primary al-i" style={i(6)} type="submit" disabled={busy}>{busy ? "Signing in…" : "Log in"} <ArrowRight size={17} /></button>
        {storefrontSettings.accounts.registration && <p className="al-signup-signin al-i" style={i(7)}>New to GrosGo? <Link to="/create-account">Sign up</Link></p>}
      </form>
    </AuthLayout>
  );
}
