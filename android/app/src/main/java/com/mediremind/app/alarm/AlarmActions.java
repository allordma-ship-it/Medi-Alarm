package com.mediremind.app.alarm;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What the alarm buttons do. Works without opening the app or unlocking the phone. */
final class AlarmActions {

    private AlarmActions() {}

    /** "Taken": record it for the app, stop ringing and cancel the remaining repeats of this dose. */
    static void take(Context ctx, JSONObject alarm) {
        String date = alarm.optString("date");
        String time = alarm.optString("time");
        JSONArray meds = alarm.optJSONArray("medIds");
        if (meds == null) meds = new JSONArray();

        AlarmStore.markDone(ctx, date, time, meds);
        record(ctx, "taken", date, time, meds);
        cancelSlot(ctx, date, time);
        AlarmSoundService.stopRinging();
        AlarmScheduler.dismiss(ctx, alarm.optInt("id"));
    }

    /** "Snooze": stop ringing now and ring again after the snooze time. */
    static void snooze(Context ctx, JSONObject alarm) {
        AlarmSoundService.stopRinging();
        AlarmScheduler.dismiss(ctx, alarm.optInt("id"));
        int minutes = AlarmStore.getSettings(ctx).optInt("snoozeMinutes", 10);
        try {
            JSONObject again = new JSONObject(alarm.toString());
            String key = "snooze|" + alarm.optString("date") + "|" + alarm.optString("time");
            again.put("id", (key.hashCode() & 0x7fffffff) | 1);
            again.put("at", System.currentTimeMillis() + minutes * 60_000L);
            again.put("kind", "snooze");
            AlarmScheduler.scheduleOne(ctx, again);
        } catch (JSONException ignored) {
            // nothing to reschedule
        }
    }

    /** "Stop": silence this alert only; later repeats still come if the dose isn't recorded. */
    static void stop(Context ctx, JSONObject alarm) {
        AlarmSoundService.stopRinging();
        AlarmScheduler.dismiss(ctx, alarm.optInt("id"));
    }

    private static void record(Context ctx, String type, String date, String time, JSONArray meds) {
        JSONObject action = new JSONObject();
        try {
            action.put("type", type);
            action.put("date", date);
            action.put("time", time);
            action.put("medIds", meds);
            action.put("at", System.currentTimeMillis());
        } catch (JSONException ignored) {
            return;
        }
        AlarmStore.addAction(ctx, action);
        DoseAlarmPlugin.notifyActionsPending();
    }

    /** Cancels and removes every scheduled alarm (repeats + snoozes) for one dose time. */
    private static void cancelSlot(Context ctx, String date, String time) {
        JSONArray alarms = AlarmStore.getAlarms(ctx);
        JSONArray keep = new JSONArray();
        for (int i = 0; i < alarms.length(); i++) {
            JSONObject a = alarms.optJSONObject(i);
            if (a == null) continue;
            if (date.equals(a.optString("date")) && time.equals(a.optString("time"))) {
                AlarmScheduler.cancelOne(ctx, a.optInt("id"));
            } else {
                keep.put(a);
            }
        }
        AlarmStore.setAlarms(ctx, keep);
    }
}
