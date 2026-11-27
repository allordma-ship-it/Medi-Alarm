package com.mediremind.app.alarm;

/**
 * Owns the (rare) temporary change of the system alarm volume for one alarm,
 * so that the phone's volume is never left changed (pure Java, unit-tested).
 *
 * Rules:
 *  - normal case: no system change, the app's own player gain is returned;
 *  - a raise is written to a persistent ledger BEFORE the system volume is
 *    changed, so it can be undone after a crash, a killed process or a reboot;
 *  - the volume is put back only if it is still the level this app set: if the
 *    user changed the volume meanwhile, the user's choice is kept;
 *  - while an earlier raise could not be undone (e.g. Do Not Disturb refused),
 *    no new change is made.
 */
final class AlarmVolumeSession {

    /** The system alarm stream (AudioManager in the app, a fake in tests). */
    interface Stream {
        int get();
        int max();
        /** @throws SecurityException e.g. when Do Not Disturb forbids the change */
        void set(int level);
    }

    /** Persistent record of a pending raise (SharedPreferences in the app). */
    interface Ledger {
        /** Level to put back, or -1 = nothing pending. */
        int restoreLevel();
        /** Level this app set, or -1 = unknown (record from an older app version). */
        int raisedLevel();
        void save(int restoreLevel, int raisedLevel);
        void clear();
    }

    private final Stream stream;
    private final Ledger ledger;

    AlarmVolumeSession(Stream stream, Ledger ledger) {
        this.stream = stream;
        this.ledger = ledger;
    }

    /**
     * Prepares the volume for a ringing alarm.
     * @return the gain (0..1) for the app's own player
     */
    float begin(int percent) {
        recover();
        AlarmMath.VolumePlan plan = AlarmMath.planVolume(stream.get(), stream.max(), percent);
        if (plan.streamLevel < 0) return plan.playerGain;
        if (ledger.restoreLevel() >= 0) return 1f; // an earlier raise is still pending: change nothing
        int current = stream.get();
        if (plan.streamLevel == current) return plan.playerGain;
        ledger.save(current, plan.streamLevel);
        try {
            stream.set(plan.streamLevel);
        } catch (SecurityException e) {
            ledger.clear(); // nothing was changed
        }
        return plan.playerGain;
    }

    /** Ends the alarm: undoes this app's change, if any. */
    void end() {
        recover();
    }

    /**
     * Undoes a pending raise (also one left by a killed process).
     * @return true if the system volume was changed back
     */
    boolean recover() {
        int restore = ledger.restoreLevel();
        if (restore < 0) return false;
        int raised = ledger.raisedLevel();
        try {
            if (raised < 0 || stream.get() == raised) {
                stream.set(restore);
                ledger.clear();
                return true;
            }
            ledger.clear(); // the user changed the volume meanwhile: keep their choice
            return false;
        } catch (SecurityException e) {
            return false; // try again next time (record kept)
        }
    }
}
