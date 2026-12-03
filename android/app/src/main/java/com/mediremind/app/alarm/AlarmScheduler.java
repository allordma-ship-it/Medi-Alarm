package com.mediremind.app.alarm;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Schedules dose alarms with AlarmManager.setAlarmClock (exact, allowed in
 * Doze, like the clock app) and posts the alarm notification with a
 * full-screen intent that shows {@link AlarmActivity} over the lock screen.
 */
final class AlarmScheduler {

    static final String EXTRA_ALARM_ID = "alarmId";
    static final String EXTRA_ACTION = "alarmAction";
    static final String ACTION_TAKE = "take";
    static final String ACTION_SNOOZE = "snooze";
    static final String ACTION_STOP = "stop";
    /** Set on the intent when the alarm itself (not a tap) opened the alarm screen. */
    static final String EXTRA_FROM_ALARM = "fromAlarm";
    private static final String ACTION_FIRE = "com.mediremind.app.alarm.FIRE";

    private static final String CHANNEL_PREFIX = "alarm_";

    private AlarmScheduler() {}

    // ---------------------------------------------------------------- schedule

    /** Cancels everything previously scheduled and schedules all future alarms in the store. */
    static void rescheduleAll(Context ctx, JSONArray previous) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        if (previous != null) {
            for (int i = 0; i < previous.length(); i++) {
                JSONObject a = previous.optJSONObject(i);
                if (a != null) cancelOne(ctx, a.optInt("id"));
            }
        }
        long now = System.currentTimeMillis();
        JSONArray alarms = AlarmStore.getAlarms(ctx);
        JSONArray future = new JSONArray();
        for (int i = 0; i < alarms.length(); i++) {
            JSONObject a = alarms.optJSONObject(i);
            if (a == null || a.optLong("at") <= now) continue;
            future.put(a);
            setAlarm(ctx, am, a);
        }
        AlarmStore.setAlarms(ctx, future);
        // Exact = alarm-clock alarms (on time, also in Doze). Inexact = Android did not
        // allow exact alarms: they can be late; the app shows this with a fix button.
        AlarmStore.setScheduleMode(ctx, future.length() == 0 ? "none" : exactAllowed(am) ? "exact" : "inexact");
    }

    static boolean exactAllowed(AlarmManager am) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms();
    }

    /**
     * After a time-zone (or clock) change: recompute every dose alarm from its
     * local date + time so 08:00 stays 08:00 on the phone's clock, then reschedule.
     * Snoozes are relative ("in 10 minutes") and keep their absolute time.
     */
    static void recomputeAfterTimeChange(Context ctx) {
        JSONArray previous = AlarmStore.getAlarms(ctx);
        JSONArray updated = new JSONArray();
        java.util.TimeZone tz = java.util.TimeZone.getDefault();
        for (int i = 0; i < previous.length(); i++) {
            JSONObject a = previous.optJSONObject(i);
            if (a == null) continue;
            if (!"snooze".equals(a.optString("kind"))) {
                long at = AlarmMath.localToEpoch(a.optString("date"), a.optString("time"), a.optInt("offsetMin", 0), tz);
                if (at > 0) {
                    try {
                        a.put("at", at);
                    } catch (org.json.JSONException ignored) {
                        // keep the old time
                    }
                }
            }
            updated.put(a);
        }
        AlarmStore.setAlarms(ctx, updated);
        rescheduleAll(ctx, previous);
    }

    static void scheduleOne(Context ctx, JSONObject alarm) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        AlarmStore.addAlarm(ctx, alarm);
        AlarmActions.unsilence(alarm.optInt("id"));
        setAlarm(ctx, am, alarm);
    }

    static void cancelOne(Context ctx, int id) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        am.cancel(firePendingIntent(ctx, id));
        am.cancel(alarmScreenPendingIntent(ctx, id));
    }

    /** Opens AlarmActivity at the alarm time (used with setAlarmClock). */
    private static PendingIntent alarmScreenPendingIntent(Context ctx, int id) {
        Intent i = new Intent(ctx, AlarmActivity.class);
        i.setAction(ACTION_FIRE); // distinct from the notification's tap intent
        i.putExtra(EXTRA_ALARM_ID, id);
        i.putExtra(EXTRA_FROM_ALARM, true);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        if (Build.VERSION.SDK_INT >= 35) {
            try {
                android.app.ActivityOptions opts = android.app.ActivityOptions.makeBasic();
                opts.setPendingIntentCreatorBackgroundActivityStartMode(
                    android.app.ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED);
                return PendingIntent.getActivity(ctx, id, i, flags, opts.toBundle());
            } catch (Throwable ignored) {
                // Fall back to standard PendingIntent if the OS rejects creator options
            }
        }
        return PendingIntent.getActivity(ctx, id, i, flags);
    }

    private static void setAlarm(Context ctx, AlarmManager am, JSONObject a) {
        long at = a.optLong("at");
        PendingIntent fire = firePendingIntent(ctx, a.optInt("id"));
        try {
            if (exactAllowed(am)) {
                PendingIntent show = PendingIntent.getActivity(
                    ctx, a.optInt("id"), launchAppIntent(ctx), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                // Like the clock app: the alarm opens the alarm screen itself (wakes the
                // screen, shows over the lock screen) without needing the full-screen
                // notification permission that Android 14+ blocks by default.
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), alarmScreenPendingIntent(ctx, a.optInt("id")));
                // Safety net 2 s later: rings via the service if the screen could not be opened
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at + 2000, fire);
                } else {
                    am.setExact(AlarmManager.RTC_WAKEUP, at + 2000, fire);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, fire);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, at, fire);
            }
        } catch (SecurityException e) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, fire);
            }
        }
    }

    private static PendingIntent firePendingIntent(Context ctx, int id) {
        Intent i = new Intent(ctx, AlarmReceiver.class);
        i.putExtra(EXTRA_ALARM_ID, id);
        return PendingIntent.getBroadcast(ctx, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static Intent launchAppIntent(Context ctx) {
        Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (launch == null) launch = new Intent();
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return launch;
    }

    // ---------------------------------------------------------------- channel

    private static final String SILENT_CHANNEL = CHANNEL_PREFIX + "silent_v1";

    /**
     * Silent channel: AlarmSoundService plays the sound with the app's own volume.
     * Sound channel (fallback if the service can't start): one per tone /
     * ring length / vibration, since Android fixes these per channel.
     */
    static String ensureChannel(Context ctx, boolean silent) {
        String soundId = ensureSoundChannel(ctx);
        if (!silent || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return soundId;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null && nm.getNotificationChannel(SILENT_CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(
                SILENT_CHANNEL, AlarmStore.label(ctx, "channel", "Medication alarms"), NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription(AlarmStore.label(ctx, "channelDescription", "Dose alarms"));
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
            ch.setBypassDnd(true);
            nm.createNotificationChannel(ch);
        }
        return SILENT_CHANNEL;
    }

    static String ensureChannel(Context ctx) {
        return ensureChannel(ctx, true);
    }

    private static String ensureSoundChannel(Context ctx) {
        JSONObject s = AlarmStore.getSettings(ctx);
        String tone = s.optString("tone", "gentle");
        int seconds = s.optInt("ringSeconds", 15);
        boolean vibrate = s.optBoolean("vibrate", true);
        String id = CHANNEL_PREFIX + tone + "_" + seconds + "_" + (vibrate ? "v" : "n");
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return id;

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(id) != null) return id;

        NotificationChannel ch = new NotificationChannel(
            id, AlarmStore.label(ctx, "channel", "Medication alarms"), NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription(AlarmStore.label(ctx, "channelDescription", "Dose alarms"));
        // Alarm usage: rings at alarm volume, also when notifications are silenced
        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
        int res = ctx.getResources().getIdentifier("mr_" + tone + "_" + seconds, "raw", ctx.getPackageName());
        if (res != 0) {
            Uri sound = Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + ctx.getPackageName() + "/raw/mr_" + tone + "_" + seconds);
            ch.setSound(sound, attrs);
        }
        ch.enableVibration(vibrate);
        if (vibrate) ch.setVibrationPattern(new long[] {0, 600, 400, 600, 400, 600, 400, 800});
        ch.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        ch.setBypassDnd(true);
        nm.createNotificationChannel(ch);

        // Remove channels of older settings / older app versions
        for (NotificationChannel old : nm.getNotificationChannels()) {
            String oid = old.getId();
            if (!oid.equals(id) && !oid.equals(SILENT_CHANNEL)
                && (oid.startsWith(CHANNEL_PREFIX) || oid.startsWith("mr_") || oid.startsWith("dose_"))) {
                nm.deleteNotificationChannel(oid);
            }
        }
        return id;
    }

    // ---------------------------------------------------------------- notify

    /** Posts the alarm notification itself (fallback when the sound service can't run). */
    static void showAlarm(Context ctx, JSONObject alarm, boolean silent) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        try {
            nm.notify(alarm.optInt("id"), buildAlarmNotification(ctx, alarm, silent));
        } catch (SecurityException e) {
            // notification permission not granted
        }
    }

    static Notification buildAlarmNotification(Context ctx, JSONObject alarm, boolean silent) {
        int id = alarm.optInt("id");
        String channelId = ensureChannel(ctx, silent);

        Intent full = new Intent(ctx, AlarmActivity.class);
        full.putExtra(EXTRA_ALARM_ID, id);
        full.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION);
        PendingIntent fullPi = PendingIntent.getActivity(ctx, id, full, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, channelId)
            .setSmallIcon(smallIcon(ctx))
            .setContentTitle(alarm.optString("title"))
            .setContentText(alarm.optString("body"))
            .setStyle(new NotificationCompat.BigTextStyle().bigText(alarm.optString("body")))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setColor(0xFF00897B)
            .setOngoing(true)
            .setAutoCancel(false)
            .setContentIntent(fullPi)
            .setFullScreenIntent(fullPi, true)
            .addAction(0, AlarmStore.label(ctx, "take", "Taken"), actionPendingIntent(ctx, id, ACTION_TAKE))
            .addAction(0, AlarmStore.label(ctx, "snooze", "Snooze"), actionPendingIntent(ctx, id, ACTION_SNOOZE))
            .addAction(0, AlarmStore.label(ctx, "stop", "Stop"), actionPendingIntent(ctx, id, ACTION_STOP))
            .setDeleteIntent(actionPendingIntent(ctx, id, ACTION_STOP));
        // Lock screen: a version without medication names, but with the buttons,
        // so the alarm can be handled without unlocking
        NotificationCompat.Builder pub = new NotificationCompat.Builder(ctx, channelId)
            .setSmallIcon(smallIcon(ctx))
            .setContentTitle(AlarmStore.label(ctx, "heading", "Medication reminder"))
            .setContentText(alarm.optString("time"))
            .setColor(0xFF00897B)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setContentIntent(fullPi)
            .setFullScreenIntent(fullPi, true)
            .addAction(0, AlarmStore.label(ctx, "take", "Taken"), actionPendingIntent(ctx, id, ACTION_TAKE))
            .addAction(0, AlarmStore.label(ctx, "snooze", "Snooze"), actionPendingIntent(ctx, id, ACTION_SNOOZE))
            .addAction(0, AlarmStore.label(ctx, "stop", "Stop"), actionPendingIntent(ctx, id, ACTION_STOP));
        b.setPublicVersion(pub.build());
        // Note: Do NOT call b.setSilent(true) here because Android/Samsung One UI suppresses
        // fullScreenIntent wake-up on silent notifications; SILENT_CHANNEL already has sound=null.
        return b.build();
    }

    static void dismiss(Context ctx, int id) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(id);
    }

    static PendingIntent actionPendingIntent(Context ctx, int id, String action) {
        Intent i = new Intent(ctx, AlarmActionReceiver.class);
        i.setAction("com.mediremind.app.alarm." + action);
        i.putExtra(EXTRA_ALARM_ID, id);
        i.putExtra(EXTRA_ACTION, action);
        int requestCode = (id * 4 + action.hashCode()) & 0x7fffffff;
        return PendingIntent.getBroadcast(ctx, requestCode, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static int smallIcon(Context ctx) {
        int res = ctx.getResources().getIdentifier("ic_stat_notify", "drawable", ctx.getPackageName());
        return res != 0 ? res : ctx.getApplicationInfo().icon;
    }
}
