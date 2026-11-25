package com.mediremind.app.alarm;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.HashSet;
import java.util.Set;

/**
 * Persistent state of the native dose alarms (survives app kills and reboots):
 * scheduled alarms, alert settings + UI labels, doses already handled, and
 * actions taken from the lock screen that the app still has to record.
 */
final class AlarmStore {

    private static final String PREFS = "dose_alarms";
    private static final String KEY_ALARMS = "alarms";
    private static final String KEY_SETTINGS = "settings";
    private static final String KEY_ACTIONS = "actions";
    private static final String KEY_DONE = "done";

    private AlarmStore() {}

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static synchronized JSONArray getAlarms(Context ctx) {
        return parseArray(prefs(ctx).getString(KEY_ALARMS, "[]"));
    }

    static synchronized void setAlarms(Context ctx, JSONArray alarms) {
        prefs(ctx).edit().putString(KEY_ALARMS, alarms.toString()).apply();
    }

    static synchronized JSONObject findAlarm(Context ctx, int id) {
        JSONArray alarms = getAlarms(ctx);
        for (int i = 0; i < alarms.length(); i++) {
            JSONObject a = alarms.optJSONObject(i);
            if (a != null && a.optInt("id") == id) return a;
        }
        return null;
    }

    static synchronized void addAlarm(Context ctx, JSONObject alarm) {
        JSONArray alarms = getAlarms(ctx);
        JSONArray next = new JSONArray();
        for (int i = 0; i < alarms.length(); i++) {
            JSONObject a = alarms.optJSONObject(i);
            if (a != null && a.optInt("id") != alarm.optInt("id")) next.put(a);
        }
        next.put(alarm);
        setAlarms(ctx, next);
    }

    static synchronized JSONObject getSettings(Context ctx) {
        try {
            return new JSONObject(prefs(ctx).getString(KEY_SETTINGS, "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    static synchronized void setSettings(Context ctx, JSONObject settings) {
        prefs(ctx).edit().putString(KEY_SETTINGS, settings.toString()).apply();
    }

    /** Label shown in the native UI, provided by the app in its current language. */
    static String label(Context ctx, String key, String fallback) {
        JSONObject labels = getSettings(ctx).optJSONObject("labels");
        String v = labels != null ? labels.optString(key, "") : "";
        return v.isEmpty() ? fallback : v;
    }

    // ---- handled doses: "date|time|medicationId" ----

    static synchronized Set<String> getDone(Context ctx) {
        return new HashSet<>(prefs(ctx).getStringSet(KEY_DONE, new HashSet<>()));
    }

    static synchronized void setDone(Context ctx, Set<String> done) {
        prefs(ctx).edit().putStringSet(KEY_DONE, new HashSet<>(done)).apply();
    }

    static synchronized void markDone(Context ctx, String date, String time, JSONArray medIds) {
        Set<String> done = getDone(ctx);
        for (int i = 0; i < medIds.length(); i++) done.add(date + "|" + time + "|" + medIds.optString(i));
        setDone(ctx, done);
    }

    static boolean allDone(Context ctx, JSONObject alarm) {
        Set<String> done = getDone(ctx);
        JSONArray meds = alarm.optJSONArray("medIds");
        if (meds == null || meds.length() == 0) return false;
        String prefix = alarm.optString("date") + "|" + alarm.optString("time") + "|";
        for (int i = 0; i < meds.length(); i++) {
            if (!done.contains(prefix + meds.optString(i))) return false;
        }
        return true;
    }

    // ---- actions waiting to be recorded by the app ----

    static synchronized void addAction(Context ctx, JSONObject action) {
        JSONArray actions = parseArray(prefs(ctx).getString(KEY_ACTIONS, "[]"));
        actions.put(action);
        prefs(ctx).edit().putString(KEY_ACTIONS, actions.toString()).apply();
    }

    static synchronized JSONArray takeActions(Context ctx) {
        JSONArray actions = parseArray(prefs(ctx).getString(KEY_ACTIONS, "[]"));
        prefs(ctx).edit().putString(KEY_ACTIONS, "[]").apply();
        return actions;
    }

    private static JSONArray parseArray(String raw) {
        try {
            return new JSONArray(raw);
        } catch (JSONException e) {
            return new JSONArray();
        }
    }
}
