package com.mediremind.app.alarm;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.lang.ref.WeakReference;
import java.util.HashSet;
import java.util.Set;

/** Bridge between the web app and the native dose alarms. */
@CapacitorPlugin(name = "DoseAlarm")
public class DoseAlarmPlugin extends Plugin {

    private static WeakReference<DoseAlarmPlugin> instance = new WeakReference<>(null);

    @Override
    public void load() {
        instance = new WeakReference<>(this);
    }

    /** Called when a lock-screen button recorded something while the app is running. */
    static void notifyActionsPending() {
        DoseAlarmPlugin p = instance.get();
        if (p != null) p.notifyListeners("actionsPending", new JSObject());
    }

    /**
     * Replaces the scheduled dose alarms.
     * { alarms: [{id, at, title, body, date, time, medIds, repeat}], settings: {...}, done: ["date|time|medId"] }
     * Snoozes set from the lock screen are kept unless their dose is done.
     */
    @PluginMethod
    public void schedule(PluginCall call) {
        Context ctx = getContext();
        try {
            JSObject settings = call.getObject("settings", new JSObject());
            AlarmStore.setSettings(ctx, settings);

            JSArray done = call.getArray("done", new JSArray());
            Set<String> doneSet = new HashSet<>(AlarmStore.getDone(ctx));
            for (int i = 0; i < done.length(); i++) doneSet.add(done.getString(i));
            AlarmStore.setDone(ctx, trimDone(doneSet));

            JSONArray previous = AlarmStore.getAlarms(ctx);
            JSONArray next = new JSONArray();
            JSArray alarms = call.getArray("alarms", new JSArray());
            for (int i = 0; i < alarms.length(); i++) next.put(alarms.getJSONObject(i));
            for (int i = 0; i < previous.length(); i++) {
                JSONObject a = previous.optJSONObject(i);
                if (a != null && "snooze".equals(a.optString("kind")) && !AlarmStore.allDone(ctx, a)) next.put(a);
            }
            AlarmStore.setAlarms(ctx, next);
            AlarmScheduler.ensureChannel(ctx);
            AlarmScheduler.rescheduleAll(ctx, previous);
            call.resolve();
        } catch (JSONException e) {
            call.reject("Invalid alarm data", e);
        }
    }

    /** Actions taken from the lock screen / notification since the last call. */
    @PluginMethod
    public void consumeActions(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            ret.put("actions", new JSArray(AlarmStore.takeActions(getContext()).toString()));
        } catch (JSONException e) {
            ret.put("actions", new JSArray());
        }
        call.resolve(ret);
    }

    /** Whether exact alarms and the lock-screen alarm are allowed. */
    @PluginMethod
    public void getStatus(PluginCall call) {
        Context ctx = getContext();
        boolean exact = true;
        boolean fullScreen = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            exact = am != null && am.canScheduleExactAlarms();
        }
        if (Build.VERSION.SDK_INT >= 34) {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            fullScreen = nm != null && nm.canUseFullScreenIntent();
        }
        JSObject ret = new JSObject();
        ret.put("exactAlarms", exact);
        ret.put("fullScreen", fullScreen);
        call.resolve(ret);
    }

    /** Opens the system page where the lock-screen alarm can be allowed (Android 14+). */
    @PluginMethod
    public void openFullScreenSettings(PluginCall call) {
        Context ctx = getContext();
        Intent i;
        if (Build.VERSION.SDK_INT >= 34) {
            i = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + ctx.getPackageName()));
        } else {
            i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.getPackageName()));
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            ctx.startActivity(i);
        } catch (Exception e) {
            Intent fallback = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.getPackageName()));
            fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(fallback);
        }
        call.resolve();
    }

    /** Keep only recent handled-dose keys ("YYYY-MM-DD|HH:mm|id"): the last few days are enough. */
    private static Set<String> trimDone(Set<String> done) {
        String cutoff = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US)
            .format(new java.util.Date(System.currentTimeMillis() - 3L * 24 * 60 * 60 * 1000));
        Set<String> out = new HashSet<>();
        for (String k : done) if (k.compareTo(cutoff) >= 0) out.add(k);
        return out;
    }
}
