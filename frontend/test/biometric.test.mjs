import { registerHooks } from "node:module";
import assert from "node:assert/strict";
import test from "node:test";

test("native sign-in, cold launch, cancellation, expiry and logout", async () => {
  const storage = new Map();
  globalThis.localStorage = {
    getItem: key => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
  };
  let saved, cancel = false, expired = false;
  globalThis.platform = "ios";
  globalThis.vault = {
    status: async () => ({available:true, face:true}),
    save: async args => { saved = args; },
    clear: async () => { saved = null; },
    unlock: async () => {
      if (cancel) throw Error();
      return saved;
    }
  };
  globalThis.request = async (_, args) => args.input ?
    { customerAccessTokenCreate: {customerAccessToken:{accessToken:"session"}} } :
    { customer: !expired && args.token === "session" ? {id:42} : null };
  const hooks = registerHooks({
    resolve(name, context, next) {
      const source = name === "@capacitor/core" ?
        'export const Capacitor={isNativePlatform:()=>true,getPlatform:()=>globalThis.platform}, registerPlugin=()=>globalThis.vault' :
        name === "./client.js" ? "export const shopifyRequest=globalThis.request" : null;
      return source ? {shortCircuit:true,url:"data:text/javascript,"+encodeURIComponent(source)} : next(name, context);
    }
  });
  const first = await import("../src/shopify/customer.js");
  assert.equal((await first.biometricStatus()).label, "Face ID");
  const available = vault.status;
  vault.status = async () => ({available:false});
  assert.equal((await first.biometricStatus()).settings, "Open GrosGo settings");
  vault.status = async () => ({locked:true});
  assert.match((await first.biometricStatus()).reason, /passcode/);
  globalThis.platform = "android";
  vault.status = async () => ({needsSetup:true});
  assert.equal((await first.biometricStatus()).settings, "Open security settings");
  vault.status = available;
  assert.match((await first.biometricStatus()).detail, /face login/);
  await first.loginCustomer("user@example.com","password",true);
  assert.deepEqual(saved, {token:"session"});
  assert.ok(![...storage.values()].includes("session"));
  const app = await import("../src/shopify/customer.js?relaunch");
  hooks.deregister();
  assert.equal(await app.fetchCustomer(), null);
  cancel = true;
  await assert.rejects(app.loginWithBiometrics());
  assert.equal(app.getCustomerToken(), null);
  cancel = false;
  assert.equal((await app.loginWithBiometrics()).id,42);
  expired = true;
  await assert.rejects(app.loginWithBiometrics(), /expired/);
  assert.equal(saved,null);
  expired = false;
  await app.loginCustomer("user@example.com","password");
  assert.equal(saved,null);
  await app.logoutCustomer();
  assert.equal(app.getCustomerToken(),null);
});
