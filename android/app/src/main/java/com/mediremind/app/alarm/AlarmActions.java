package com.mediremind.app.alarm;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What the alarm buttons do. Works without opening the app or unlocking the phone. */
final class AlarmActions {

    private AlarmActions() {}

    /** Alarms silenced by a button press (so the 2-second safety net doesn't restart them). */
    private static final java.util.Set<Integer> silenced = java.util.Collections.synchronizedSet(new java.util.HashSet<>());

    static boolean wasSilenced(int id) {
        return silenced.contains(id);
    }

    /** A snooze reuses its id: it must be able to ring again. */
    static void unsilence(int id) {
        silenced.remove(id);
    }

    /** "Taken" for all medications of this alarm. */
    static void take(Context ctx, JSONObject alarm) {
        takeMeds(ctx, alarm, remainingMeds(ctx, alarm));
    }

    /**
     * "Taken" for some medications. When nothing is left for this dose time,
     * ringing stops and the remaining repeats are cancelled.
     */
    static void takeMeds(Context ctx, JSONObject alarm, JSONArray meds) {
        finishMeds(ctx, alarm, meds, "taken");
    }

    /** "Skip" the medications not taken yet. */
    static void skip(Context ctx, JSONObject alarm) {
        finishMeds(ctx, alarm, remainingMeds(ctx, alarm), "skipped");
    }

    private static void finishMeds(Context ctx, JSONObject alarm, JSONArray meds, String type) {
        silenced.add(alarm.optInt("id"));
        String date = alarm.optString("date");
        String time = alarm.optString("time");
        AlarmSoundService.stopRinging();
        if (meds.length() > 0) {
            AlarmStore.markDone(ctx, date, time, meds);
            record(ctx, type, date, time, meds);
        }
        if (AlarmStore.allDone(ctx, alarm)) {
            cancelSlot(ctx, date, time);
            AlarmScheduler.dismiss(ctx, alarm.optInt("id"));
        }
        NextDoseWidget.updateAll(ctx);
    }

    /** Medications of this alarm that are neither taken nor skipped yet. */
    static JSONArray remainingMeds(Context ctx, JSONObject alarm) {
        JSONArray all = alarm.optJSONArray("medIds");
        JSONArray left = new JSONArray();
        if (all == null) return left;
        java.util.Set<String> done = AlarmStore.getDone(ctx);
        String prefix = alarm.optString("date") + "|" + alarm.optString("time") + "|";
        for (int i = 0; i < all.length(); i++) {
            if (!done.contains(prefix + all.optString(i))) left.put(all.optString(i));
        }
        return left;
    }

    /** "Snooze": stop ringing now and ring again after the snooze time. */
    static void snooze(Context ctx, JSONObject alarm) {
        silenced.add(alarm.optInt("id"));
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
        silenced.add(alarm.optInt("id"));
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
