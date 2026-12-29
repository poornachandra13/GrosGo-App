package com.grosgo.app;

import android.content.SharedPreferences;
import android.content.Intent;
import android.provider.Settings;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "BioLogin")
public class BioLoginPlugin extends Plugin {
    private static final String KEY = "grosgo.login";
    private static final int STRONG = BiometricManager.Authenticators.BIOMETRIC_STRONG;

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(KEY, 0);
    }

    @PluginMethod public void status(PluginCall call) {
        JSObject result = new JSObject();
        int status = BiometricManager.from(getContext()).canAuthenticate(STRONG);
        result.put("available", status == BiometricManager.BIOMETRIC_SUCCESS);
        result.put("needsSetup", status == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED);
        result.put("noHardware", status == BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE);
        result.put("saved", prefs().contains("data"));
        call.resolve(result);
    }

    @PluginMethod public void openSettings(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                if (Build.VERSION.SDK_INT >= 30) {
                    try {
                        getActivity().startActivity(new Intent(Settings.ACTION_BIOMETRIC_ENROLL)
                            .putExtra(Settings.EXTRA_BIOMETRIC_AUTHENTICATORS_ALLOWED, STRONG));
                        call.resolve();
                        return;
                    } catch (android.content.ActivityNotFoundException ignored) {
                        // Some vendors only expose the general security page.
                    }
                }
                getActivity().startActivity(new Intent(Settings.ACTION_SECURITY_SETTINGS));
                call.resolve();
            } catch (RuntimeException e) { call.reject("Cannot open security settings"); }
        });
    }

    @PluginMethod public void clear(PluginCall call) {
        try {
            KeyStore store = KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            store.deleteEntry(KEY);
            prefs().edit().clear().apply();
            call.resolve();
        } catch (Exception e) { call.reject("Cannot remove login"); }
    }

    @PluginMethod public void unlock(PluginCall call) { prompt(call, null); }
    @PluginMethod public void save(PluginCall call) { prompt(call, call.getString("token")); }

    private void prompt(PluginCall call, String token) {
        getActivity().runOnUiThread(() -> {
            try {
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                if (token != null) {
                    KeyGenerator generator = KeyGenerator.getInstance("AES", "AndroidKeyStore");
                    KeyGenParameterSpec.Builder spec = new KeyGenParameterSpec.Builder(KEY,
                        KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                        .setUserAuthenticationRequired(true);
                    if (Build.VERSION.SDK_INT >= 30) {
                        spec.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
                    }
                    generator.init(spec.build());
                    cipher.init(Cipher.ENCRYPT_MODE, generator.generateKey());
                } else {
                    KeyStore store = KeyStore.getInstance("AndroidKeyStore");
                    store.load(null);
                    cipher.init(Cipher.DECRYPT_MODE, store.getKey(KEY, null),
                        new GCMParameterSpec(128, Base64.decode(prefs().getString("iv", ""), 0)));
                }
                BiometricPrompt prompt = new BiometricPrompt(getActivity(),
                    ContextCompat.getMainExecutor(getContext()), new BiometricPrompt.AuthenticationCallback() {
                    @Override public void onAuthenticationError(int code, CharSequence message) {
                        call.reject("Authentication cancelled or unavailable");
                    }
                    @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                        try {
                            Cipher authenticated = result.getCryptoObject().getCipher();
                            if (token != null) {
                                byte[] data = authenticated.doFinal(token.getBytes(StandardCharsets.UTF_8));
                                prefs().edit().putString("data", Base64.encodeToString(data, 0))
                                    .putString("iv", Base64.encodeToString(authenticated.getIV(), 0)).apply();
                                call.resolve();
                            } else {
                                byte[] data = Base64.decode(prefs().getString("data", ""), 0);
                                JSObject response = new JSObject();
                                response.put("token", new String(authenticated.doFinal(data), StandardCharsets.UTF_8));
                                call.resolve(response);
                            }
                        } catch (Exception e) { call.reject("Login unavailable"); }
                    }
                });
                prompt.authenticate(new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(token == null ? "Sign in to GrosGo" : "Enable biometric login")
                    .setAllowedAuthenticators(STRONG)
                    .setConfirmationRequired(true)
                    .setNegativeButtonText("Cancel").build(),
                    new BiometricPrompt.CryptoObject(cipher));
            } catch (Exception e) { call.reject("Login unavailable"); }
        });
    }
}
