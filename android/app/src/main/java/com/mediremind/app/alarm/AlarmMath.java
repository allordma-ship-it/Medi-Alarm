package com.mediremind.app.alarm;

import java.util.Calendar;
import java.util.TimeZone;

/**
 * Pure calculations for the dose alarms (no Android dependencies, unit-tested
 * in src/test): local wall-clock time → epoch, and the alarm volume plan.
 */
final class AlarmMath {

    private AlarmMath() {}

    /**
     * Epoch millis of a dose: local date "yyyy-MM-dd" + time "HH:mm" in the given
     * time zone, plus offsetMinutes (repeat alerts). Using the calendar fields
     * (not a fixed UTC offset) keeps the wall-clock time across DST changes and
     * after the phone moves to another time zone.
     * Returns -1 for malformed input.
     */
    static long localToEpoch(String date, String time, int offsetMinutes, TimeZone tz) {
        try {
            String[] d = date.split("-");
            String[] t = time.split(":");
            Calendar c = Calendar.getInstance(tz);
            c.clear();
            c.set(Integer.parseInt(d[0]), Integer.parseInt(d[1]) - 1, Integer.parseInt(d[2]),
                Integer.parseInt(t[0]), Integer.parseInt(t[1]), 0);
            c.add(Calendar.MINUTE, offsetMinutes);
            return c.getTimeInMillis();
        } catch (RuntimeException e) {
            return -1;
        }
    }

    /** How the alarm reaches the chosen volume. */
    static final class VolumePlan {
        /** Alarm stream level to set while ringing, or -1 to leave the system volume alone. */
        final int streamLevel;
        /** Gain of the app's own player (0..1). */
        final float playerGain;

        VolumePlan(int streamLevel, float playerGain) {
            this.streamLevel = streamLevel;
            this.playerGain = playerGain;
        }
    }

    /**
     * The phone's alarm volume is the ceiling; the app only scales its own player
     * below it (percent of the phone's current alarm volume). The system volume
     * is never raised or lowered for a normal alarm.
     *
     * Single exception, for audibility: the alarm stream is fully muted (level 0,
     * only possible on some devices / Android < 9) and the user explicitly chose
     * a level in the app. Then the stream is raised for this alarm only and put
     * back afterwards (see AlarmVolumeSession).
     *
     * @param percent chosen volume 1..100, or -1 = phone's alarm volume as is
     */
    static VolumePlan planVolume(int currentLevel, int maxLevel, int percent) {
        if (percent < 0 || maxLevel <= 0) return new VolumePlan(-1, 1f);
        float fraction = Math.min(100, percent) / 100f;
        if (currentLevel <= 0) {
            return new VolumePlan(Math.max(1, Math.round(maxLevel * fraction)), 1f);
        }
        return new VolumePlan(-1, Math.max(0.05f, fraction));
    }
}
