package com.grosgo.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ShopifyCheckoutPlugin.class);
        registerPlugin(BioLoginPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
