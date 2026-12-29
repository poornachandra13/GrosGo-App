import { shopifyRequest } from "./client.js";
import { Capacitor, registerPlugin } from "@capacitor/core";

const KEY = "grosgo-customer-token";
const native = Capacitor.isNativePlatform();
const vault = registerPlugin("BioLogin");
const marker = "grosgo-biometric-enabled";
let session = null;
if (native) localStorage.removeItem(KEY);
export const getCustomerToken = () => native ? session : localStorage.getItem(KEY);

export const openBiometricSettings = () => vault.openSettings();

export async function biometricStatus() {
  if (!native) return { reason: "Open the GrosGo Android or iOS app to use biometric login." };
  const { available, face, needsSetup, noHardware, saved, locked } = await vault.status();
  const android = Capacitor.getPlatform() === "android";
  if (locked) return { reason: "Unlock your device with its passcode, then try again." };
  if (needsSetup) return android
    ? { settings: "Open security settings", reason: "Enroll a supported face or fingerprint, then return to GrosGo." }
    : { reason: "Set up Face ID or Touch ID in your device’s Settings, then return to GrosGo." };
  if (noHardware) return { reason: "This device doesn’t support secure biometric login. Use your password." };
  if (!available) return android
    ? { reason: "Secure biometrics are unavailable. Check your device settings or try again later." }
    : { settings: "Open GrosGo settings", reason: "Check that GrosGo can use Face ID if available, or sign in with your password." };
  const label = android ? "biometrics" : (face ? "Face ID" : "Touch ID");
  const detail = android ? "Android offers face login on supported devices. You may see only fingerprint login." : "";
  return { label, detail, saved: saved !== false && !!localStorage.getItem(marker) };
}

export async function logoutCustomer() {
  session = null;
  localStorage.removeItem(KEY);
  localStorage.removeItem(marker);
  if (native) await vault.clear();
}

function check(payload) {
  const error = payload?.customerUserErrors?.[0];
  if (!error) return payload;
  if (error.code === "UNIDENTIFIED_CUSTOMER") throw new Error("Email or password is incorrect.");
  throw new Error(error.message);
}

export async function fetchCustomer(token = getCustomerToken()) {
  if (!token) return null;
  const { customer } = await shopifyRequest(`query($token: String!) {
    customer(customerAccessToken: $token) {
      id email phone firstName lastName displayName
      addresses(first: 20) { nodes { id formatted address1 address2 city zip } }
      orders(first: 30, sortKey: PROCESSED_AT, reverse: true) { nodes {
        id name processedAt financialStatus fulfillmentStatus
        totalPrice { amount }
        lineItems(first: 20) { nodes { title quantity } }
      } }
    }
  }`, { token });
  if (!customer) await logoutCustomer();
  return customer;
}

export async function loginWithBiometrics() {
  if (!native || !localStorage.getItem(marker)) throw new Error("Sign in with your password first.");
  const { token } = await vault.unlock().catch(() => {
    throw new Error("Couldn’t verify you. Try again or use your password.");
  });
  const customer = await fetchCustomer(token);
  if (!customer) throw new Error("Session expired. Sign in with your password to enable biometric login again.");
  session = token;
  return customer;
}

export async function loginCustomer(email, password, enable = false) {
  const data = await shopifyRequest(`mutation($input: CustomerAccessTokenCreateInput!) {
    customerAccessTokenCreate(input: $input) {
      customerAccessToken { accessToken }
      customerUserErrors { code message }
    }
  }`, { input: { email, password } });
  const { customerAccessToken } = check(data.customerAccessTokenCreate);
  const token = customerAccessToken.accessToken;
  const customer = await fetchCustomer(token);
  if (!customer) throw new Error("Could not verify your account.");
  if (native) {
    try {
      await logoutCustomer();
      if (enable) {
        await vault.save({ token });
        localStorage.setItem(marker, "1");
      }
    } catch {
      window.alert("Biometric setup didn’t finish. You’re signed in with your password.");
    }
    session = token;
  } else localStorage.setItem(KEY, token);
  return customer;
}

export async function registerCustomer(name, email, phone, password) {
  const [firstName, ...rest] = name.split(/\s+/);
  let digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("0")) digits = "+44" + digits.slice(1);
  const data = await shopifyRequest(`mutation($input: CustomerCreateInput!) {
    customerCreate(input: $input) { customerUserErrors { code message } }
  }`, { input: { firstName, lastName: rest.join(" "), email, phone: digits, password } });
  check(data.customerCreate);
  return loginCustomer(email, password);
}

export async function updateProfile({ firstName, lastName, email, phone }) {
  const number = phone.replace(/[\s()-]/g, "").replace(/^0(?!0)/, "+44").replace(/^00/, "+");
  const data = await shopifyRequest(`mutation($token: String!, $customer: CustomerUpdateInput!) {
    customerUpdate(customerAccessToken: $token, customer: $customer) {
      customer { id email phone firstName lastName displayName }
      customerUserErrors { code message }
    }
  }`, {
    token: getCustomerToken(),
    customer: { firstName, lastName, email, phone: number || null },
  });
  return check(data.customerUpdate).customer;
}

export async function updateAddress(id, address) {
  const data = await shopifyRequest(`mutation($token: String!, $id: ID!, $address: MailingAddressInput!) {
    customerAddressUpdate(customerAccessToken: $token, id: $id, address: $address) {
      customerUserErrors { code message }
    }
  }`, { token: getCustomerToken(), id, address });
  check(data.customerAddressUpdate);
}

export async function addAddress(address) {
  const data = await shopifyRequest(`mutation($token: String!, $address: MailingAddressInput!) {
    customerAddressCreate(customerAccessToken: $token, address: $address) { customerUserErrors { code message } }
  }`, { token: getCustomerToken(), address });
  check(data.customerAddressCreate);
}
