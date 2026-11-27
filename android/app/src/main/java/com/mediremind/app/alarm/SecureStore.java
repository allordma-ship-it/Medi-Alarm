package com.mediremind.app.alarm;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import java.nio.charset.StandardCharsets;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Small secret store backed by the Android Keystore: values are encrypted with
 * AES-256-GCM using a key that is generated inside the Keystore and never
 * leaves it; only the ciphertext (random 12-byte IV + data) is kept in private
 * SharedPreferences. Used for the user's own API key.
 */
final class SecureStore {

    private static final String KEYSTORE = "AndroidKeyStore";
    private static final String ALIAS = "mediremind_secure_v1";
    private static final String PREFS = "secure_store";

    private SecureStore() {}

    private static SecretKey key() throws Exception {
        KeyStore ks = KeyStore.getInstance(KEYSTORE);
        ks.load(null);
        if (ks.containsAlias(ALIAS)) return ((KeyStore.SecretKeyEntry) ks.getEntry(ALIAS, null)).getSecretKey();
        KeyGenerator gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE);
        gen.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .build());
        return gen.generateKey();
    }

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static void put(Context ctx, String name, String value) throws Exception {
        if (value == null || value.isEmpty()) {
            prefs(ctx).edit().remove(name).apply();
            return;
        }
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, key()); // the Keystore generates a fresh random IV
        byte[] iv = c.getIV();
        byte[] data = c.doFinal(value.getBytes(StandardCharsets.UTF_8));
        byte[] out = new byte[iv.length + data.length];
        System.arraycopy(iv, 0, out, 0, iv.length);
        System.arraycopy(data, 0, out, iv.length, data.length);
        prefs(ctx).edit().putString(name, Base64.encodeToString(out, Base64.NO_WRAP)).apply();
    }

    /** Returns "" when missing or unreadable (e.g. data restored to another phone, whose Keystore lacks the key). */
    static String get(Context ctx, String name) {
        String stored = prefs(ctx).getString(name, null);
        if (stored == null) return "";
        try {
            byte[] all = Base64.decode(stored, Base64.NO_WRAP);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, all, 0, 12));
            return new String(c.doFinal(all, 12, all.length - 12), StandardCharsets.UTF_8);
        } catch (Exception e) {
            prefs(ctx).edit().remove(name).apply();
            return "";
        }
    }
}
