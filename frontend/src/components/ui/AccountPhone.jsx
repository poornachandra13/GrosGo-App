import { useState } from "react";
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from "libphonenumber-js";
import "./AccountPhone.css";

const names = new Intl.DisplayNames(["en"], { type: "region" });
const countries = getCountries().sort((a, b) => names.of(a).localeCompare(names.of(b)));

export default function AccountPhone({ initial = "", disabled, required, error }) {
  const [saved] = useState(() => parsePhoneNumberFromString(initial || ""));
  const [region, setRegion] = useState(saved?.country || "");
  const [number, setNumber] = useState(saved?.nationalNumber || "");
  return <div className="account-phone">
    <span>Mobile number</span>
    <div className="phone-fields">
      <div className="dial-selector">
      <span aria-hidden="true">{region ? "+" + getCountryCallingCode(region) : "Code"}</span>
      <select aria-label="Country code" name="region" value={region} required={required}
        disabled={disabled} onChange={event => {
          setRegion(event.target.value);
          if (!event.target.value) setNumber("");
        }}>
        <option value="">{initial && !required ? "No phone" : "Code"}</option>
        {countries.map(code => <option key={code} value={code}>
          +{getCountryCallingCode(code)} {names.of(code)}
        </option>)}
      </select>
      </div>
      <input type="tel" inputMode="numeric" autoComplete="tel-national" aria-label="Mobile number"
        name="national" value={number} disabled={disabled || !region} required={!!region}
        placeholder={region ? "Mobile number" : "Select code first"} maxLength={20}
        onChange={event => setNumber(event.target.value.replace(/\D/g, ""))} />
    </div>
    {error && <small className="al-err" role="alert">{error}</small>}
  </div>;
}
