package com.grosgo.app;

import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.shopify.checkoutsheetkit.*;
import com.shopify.checkoutsheetkit.lifecycleevents.CheckoutCompletedEvent;

@CapacitorPlugin(name = "ShopifyCheckout")
public class ShopifyCheckoutPlugin extends Plugin {
    @PluginMethod
    public void present(PluginCall call) {
        String url = call.getString("url");
        if (url == null) { call.reject("Missing checkout URL"); return; }
        getActivity().runOnUiThread(() -> ShopifyCheckoutSheetKit.present(url, getActivity(),
            new DefaultCheckoutEventProcessor(getActivity()) {
                private boolean completed = false;
                private boolean settled = false;

                private void finish() {
                    if (settled) return;
                    settled = true;
                    call.resolve(new JSObject().put("completed", completed));
                }

                @Override public void onCheckoutCompleted(CheckoutCompletedEvent event) { completed = true; finish(); }
                @Override public void onCheckoutCanceled() { finish(); }
                @Override public void onCheckoutFailed(CheckoutException error) {
                    if (settled) return;
                    settled = true;
                    call.reject("Checkout failed. Please try again.");
                }
            }));
    }
}
