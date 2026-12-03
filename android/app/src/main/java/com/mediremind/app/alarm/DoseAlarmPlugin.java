package com.mediremind.app.alarm;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.Settings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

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
    /** Kept alive until the print job has read the page. */
    private WebView printWebView;

    @Override
    public void load() {
        instance = new WeakReference<>(this);
        // App opened after a crash while ringing: put a temporarily raised alarm volume back
        AlarmSoundService.restoreVolumeIfPending(getContext());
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
            NextDoseWidget.updateAll(ctx);
            call.resolve();
        } catch (JSONException e) {
            call.reject("Invalid alarm data", e);
        }
    }

    /** Schedules a real native lock-screen test alarm N seconds from now so the user can verify wake-up. */
    @PluginMethod
    public void scheduleTestAlarm(PluginCall call) {
        Context ctx = getContext();
        int delaySeconds = Math.max(2, call.getInt("delaySeconds", 5));
        String title = call.getString("title", "تجربة منبه الدواء");
        String body = call.getString("body", "الجرعة: قرص واحد — اختبار إضاءة شاشة القفل");
        try {
            long at = System.currentTimeMillis() + (delaySeconds * 1000L);
            java.text.SimpleDateFormat timeFmt = new java.text.SimpleDateFormat("HH:mm", java.util.Locale.US);
            java.text.SimpleDateFormat dateFmt = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US);
            java.util.Date d = new java.util.Date(at);
            JSONObject alarm = new JSONObject();
            alarm.put("id", 999901);
            alarm.put("kind", "snooze");
            alarm.put("at", at);
            alarm.put("title", title);
            alarm.put("body", body);
            alarm.put("date", dateFmt.format(d));
            alarm.put("time", timeFmt.format(d));
            alarm.put("medIds", new JSONArray());
            alarm.put("medNames", new JSONArray());
            alarm.put("repeat", 0);
            alarm.put("offsetMin", 0);
            AlarmScheduler.ensureChannel(ctx);
            AlarmScheduler.scheduleOne(ctx, alarm);
            call.resolve();
        } catch (JSONException e) {
            call.reject("Failed to schedule test alarm", e);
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
        android.os.PowerManager pm = (android.os.PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
        boolean batteryUnrestricted = Build.VERSION.SDK_INT < Build.VERSION_CODES.M
            || (pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName()));
        boolean notifications = androidx.core.app.NotificationManagerCompat.from(ctx).areNotificationsEnabled();
        JSObject ret = new JSObject();
        ret.put("exactAlarms", exact);
        ret.put("fullScreen", fullScreen);
        ret.put("notifications", notifications);
        ret.put("batteryUnrestricted", batteryUnrestricted);
        ret.put("scheduleMode", AlarmStore.getScheduleMode(ctx));
        ret.put("manufacturer", Build.MANUFACTURER);
        call.resolve(ret);
    }

    /** Stores a secret encrypted with an Android Keystore key (AES-256-GCM). */
    @PluginMethod
    public void secureSet(PluginCall call) {
        try {
            SecureStore.put(getContext(), call.getString("name", ""), call.getString("value", ""));
            call.resolve();
        } catch (Exception e) {
            call.reject("Secure storage unavailable");
        }
    }

    @PluginMethod
    public void secureGet(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("value", SecureStore.get(getContext(), call.getString("name", "")));
        call.resolve(ret);
    }

    /** System page for "Alarms & reminders" (exact alarms, Android 12+). */
    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        Intent i = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
            ? new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getContext().getPackageName()))
            : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        startSettings(i, call);
    }

    /** List of apps where battery optimisation can be turned off. */
    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        Intent i = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
            : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        startSettings(i, call);
    }

    /** The app's notification settings. */
    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
        i.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        startSettings(i, call);
    }

    private void startSettings(Intent i, PluginCall call) {
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(i);
        } catch (Exception e) {
            Intent fallback = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
            fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(fallback);
        }
        call.resolve();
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

    /**
     * Opens the Android print dialog for an HTML page (e.g. the doctor's
     * report); the user can print it or choose "Save as PDF".
     */
    @PluginMethod
    public void printHtml(PluginCall call) {
        final String html = call.getString("html", "");
        final String job = call.getString("jobName", "report");
        getActivity().runOnUiThread(() -> {
            WebView wv = new WebView(getActivity());
            wv.setWebViewClient(new WebViewClient() {
                @Override
                public void onPageFinished(WebView view, String url) {
                    PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                    if (pm != null) {
                        pm.print(job, view.createPrintDocumentAdapter(job),
                            new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                    }
                }
            });
            printWebView = wv;
            wv.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
            call.resolve();
        });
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
