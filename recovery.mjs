import { createServer } from "node:http";

const env = process.env;
const domain = env.VITE_SHOPIFY_STORE_DOMAIN?.replace(/^https?:\/\//, "").replace(/\/$/, "");
const version = env.VITE_SHOPIFY_API_VERSION || "2026-10";
const origins = new Set((env.RECOVERY_ORIGINS || "http://localhost:5173,http://localhost:4173").split(","));
const limits = new Map();
setInterval(() => limits.clear(), 600000).unref();

async function graphql(admin, query, variables) {
  const res = await fetch(`https://${domain}/${admin ? "admin/" : ""}api/${version}/graphql.json`, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(6000),
    headers: {
      "Content-Type": "application/json",
      ...(admin ? {"X-Shopify-Access-Token": env.SHOPIFY_ADMIN_TOKEN}
        : {"X-Shopify-Storefront-Access-Token": env.VITE_SHOPIFY_STOREFRONT_TOKEN}),
    },
    body: JSON.stringify({ query, variables }),
  });
  const result = await res.json();
  if (!res.ok || result.errors?.length || !result.data) throw new Error("Shopify unavailable");
  return result.data;
}

export const server = createServer(async (req, res) => {
  const finish = status => res.writeHead(status, {"Cache-Control":"no-store"}).end();
  if (req.url !== "/api/recover-phone") return finish(404);
  const origin = req.headers.origin;
  if (origin && !origins.has(origin)) return finish(403);
  if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST");
  if (req.method === "OPTIONS") return finish(204);
  if (req.method !== "POST" || req.headers["content-type"] !== "application/json") return finish(400);
  if (!env.SHOPIFY_ADMIN_TOKEN || !domain || !env.VITE_SHOPIFY_STOREFRONT_TOKEN) return finish(503);
  let phone;
  try {
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 256) return finish(413);
    }
    phone = JSON.parse(body).phone;
    if (typeof phone !== "string" || !/^\+[1-9]\d{7,14}$/.test(phone)) return finish(400);
  } catch { return finish(400); }
  const ip = env.TRUST_PROXY === "1" && req.headers["x-real-ip"] || req.socket.remoteAddress;
  for (const [key, max] of [["ip:"+ip, 10], ["phone:"+phone, 3]]) {
    const count = limits.get(key) || 0;
    if (count >= max) return finish(429);
    limits.set(key, count + 1);
  }
  try {
    const { customerByIdentifier } = await graphql(true,
      "query($phone: String!) { customerByIdentifier(identifier: {phoneNumber: $phone}) { defaultEmailAddress { emailAddress } } }",
      {phone});
    const email = customerByIdentifier?.defaultEmailAddress?.emailAddress;
    finish(202);
    if (email) {
      const {customerRecover} = await graphql(false,
        "mutation($email: String!) { customerRecover(email: $email) { customerUserErrors { code } } }", {email});
      if (customerRecover.customerUserErrors.length) console.warn("Recovery request declined");
    }
  } catch {
    if (!res.headersSent) finish(503);
    console.warn("Recovery service request failed");
  }
});
if (import.meta.main) server.listen(Number(env.PORT || 5000), "127.0.0.1");
