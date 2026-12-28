import { shopifyRequest } from "./client.js";

const KEY = "grosgo-customer-token";
export const getCustomerToken = () => localStorage.getItem(KEY);
export const logoutCustomer = () => localStorage.removeItem(KEY);

function check(payload) {
  const error = payload?.customerUserErrors?.[0];
  if (!error) return payload;
  if (error.code === "UNIDENTIFIED_CUSTOMER") throw new Error("Email or password is incorrect.");
  throw new Error(error.message);
}

export async function fetchCustomer() {
  const token = getCustomerToken();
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
  if (!customer) logoutCustomer();
  return customer;
}

export async function loginCustomer(email, password) {
  const data = await shopifyRequest(`mutation($input: CustomerAccessTokenCreateInput!) {
    customerAccessTokenCreate(input: $input) {
      customerAccessToken { accessToken }
      customerUserErrors { code message }
    }
  }`, { input: { email, password } });
  const { customerAccessToken } = check(data.customerAccessTokenCreate);
  localStorage.setItem(KEY, customerAccessToken.accessToken);
  return fetchCustomer();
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
