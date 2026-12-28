import { parsePhoneNumberFromString } from "libphonenumber-js";

export function validEmail(value) {
  const email = value.trim();
  const [local, domain = ""] = email.split("@");
  if (email.length > 254 || local.length > 64 || !/\.[a-z]{2,63}$/i.test(domain)) return false;
  if (/^gmail\.(co|cm|con|cmo|comn)$/i.test(domain)) return false;
  return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(email) &&
    !/^\.|\.\.|\.$/.test(email.split("@")[0]);
}

export function accountPhone({ region, national }, required = false) {
  if (!region && !national && !required) return "";
  if (!region) throw new Error("Select your country code first.");
  if (!national) throw new Error("Enter your mobile number.");
  const phone = parsePhoneNumberFromString(national, region);
  if (!phone?.isValid() || (phone.country && phone.country !== region)) {
    throw new Error("Enter a valid mobile number for the selected country.");
  }
  return phone.number;
}
