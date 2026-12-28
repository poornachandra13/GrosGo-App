import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
Object.assign(process.env, {VITE_SHOPIFY_STORE_DOMAIN:"example.myshopify.com", VITE_SHOPIFY_STOREFRONT_TOKEN:"public", SHOPIFY_ADMIN_TOKEN:"private"});
const {server} = await import("./recovery.mjs");
await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
const base = "http://127.0.0.1:"+server.address().port;
const nativeFetch = fetch;
const emails = [];
global.fetch = async (url, options) => {
  if (url.startsWith(base)) return nativeFetch(url, options);
  const {variables} = JSON.parse(options.body);
  if (url.includes("/admin/")) {
    assert.equal(options.headers["X-Shopify-Access-Token"],"private");
    return Response.json({data:{customerByIdentifier:variables.phone === "+447700900123" ?
      {defaultEmailAddress:{emailAddress:"registered@example.org"}} : null}});
  }
  emails.push(variables.email);
  return Response.json({data:{customerRecover:{customerUserErrors:[]}}});
};
try {
  const source = readFileSync("frontend/src/shopify/recovery.js","utf8")
    .replace(/import .*client.js";/, "const shopifyRequest = async (_, v) => {emails.push(v.email); return {customerRecover:{customerUserErrors:[]}}}")
    .replace("import.meta.env.VITE_RECOVERY_URL","endpoint").replace("export async","async");
  const request = new Function("emails","endpoint",source+";return requestReset")(emails,base);
  await request("direct@example.org");
  await request("07700 900123");
  await request("+447700900124");
  await assert.rejects(request("invalid"), /valid email/);
  delete process.env.SHOPIFY_ADMIN_TOKEN;
  await assert.rejects(request("07700900123"), /unavailable/);
  assert.deepEqual(emails,["direct@example.org","registered@example.org"]);
  console.log("Recovery checks passed");
} finally { server.close(); }

