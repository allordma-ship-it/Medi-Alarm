package com.mediremind.app.alarm;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** Alarm audio isolation: system alarm volume and audio focus. */
public class AlarmAudioTest {

    /** Fake alarm stream that counts every system change. */
    static final class FakeStream implements AlarmVolumeSession.Stream {
        int level;
        final int max;
        int changes;
        boolean denied; // Do Not Disturb

        FakeStream(int level, int max) { this.level = level; this.max = max; }
        public int get() { return level; }
        public int max() { return max; }
        public void set(int l) {
            if (denied) throw new SecurityException("dnd");
            level = l;
            changes++;
        }
    }

    /** Fake persistent ledger (survives "process death": shared between sessions). */
    static final class FakeLedger implements AlarmVolumeSession.Ledger {
        int restore = -1, raised = -1;
        public int restoreLevel() { return restore; }
        public int raisedLevel() { return raised; }
        public void save(int r, int s) { restore = r; raised = s; }
        public void clear() { restore = -1; raised = -1; }
    }

    // ---- playback start / stop: the system volume is never touched in normal use

    @Test
    public void chosenLevelOnlyScalesThePlayer() {
        for (int percent : new int[] {25, 50, 75, 100}) {
            FakeStream s = new FakeStream(5, 7);
            AlarmVolumeSession v = new AlarmVolumeSession(s, new FakeLedger());
            float gain = v.begin(percent);
            v.end();
            assertEquals(percent / 100f, gain, 0.001f);
            assertEquals("system volume unchanged for " + percent + "%", 0, s.changes);
            assertEquals(5, s.level);
        }
    }

    @Test
    public void lowPhoneVolumeIsNotRaised() {
        // old behaviour raised 2/7 to 7/7; now the phone level is the ceiling
        FakeStream s = new FakeStream(2, 7);
        AlarmVolumeSession v = new AlarmVolumeSession(s, new FakeLedger());
        assertEquals(1f, v.begin(100), 0.001f);
        v.end();
        assertEquals(0, s.changes);
        assertEquals(2, s.level);
    }

    @Test
    public void phoneVolumeOptionKeepsEverything() {
        FakeStream s = new FakeStream(0, 7);
        AlarmVolumeSession v = new AlarmVolumeSession(s, new FakeLedger());
        assertEquals(1f, v.begin(-1), 0.001f);
        v.end();
        assertEquals(0, s.changes);
    }

    // ---- the single exception (muted stream + explicit level) is undone exactly

    @Test
    public void mutedStreamIsRaisedOnlyWhileRingingThenRestored() {
        FakeStream s = new FakeStream(0, 7);
        FakeLedger l = new FakeLedger();
        AlarmVolumeSession v = new AlarmVolumeSession(s, l);
        v.begin(50);
        assertEquals(4, s.level);
        assertEquals("recorded before the change", 0, l.restore);
        v.end();
        assertEquals(0, s.level);
        assertEquals(-1, l.restore);
    }

    @Test
    public void userChangeDuringRingingIsKept() {
        FakeStream s = new FakeStream(0, 7);
        FakeLedger l = new FakeLedger();
        AlarmVolumeSession v = new AlarmVolumeSession(s, l);
        v.begin(50);
        s.level = 6; // user pressed volume keys while it rang
        v.end();
        assertEquals(6, s.level);
        assertEquals(-1, l.restore);
    }

    // ---- service interruption: process killed while ringing

    @Test
    public void killedProcessIsRepairedOnNextStart() {
        FakeStream s = new FakeStream(0, 7);
        FakeLedger l = new FakeLedger();
        new AlarmVolumeSession(s, l).begin(100); // ... process dies, end() never runs
        assertEquals(7, s.level);
        assertTrue(new AlarmVolumeSession(s, l).recover()); // boot / app start / next alarm
        assertEquals(0, s.level);
        assertFalse(new AlarmVolumeSession(s, l).recover()); // only once
    }

    @Test
    public void legacyRecordFromOlderVersionIsRestored() {
        FakeStream s = new FakeStream(7, 7);
        FakeLedger l = new FakeLedger();
        l.restore = 3; // old version saved only the level to restore
        assertTrue(new AlarmVolumeSession(s, l).recover());
        assertEquals(3, s.level);
    }

    @Test
    public void doNotDisturbRefusalChangesNothingAndRetriesLater() {
        FakeStream s = new FakeStream(0, 7);
        s.denied = true;
        FakeLedger l = new FakeLedger();
        AlarmVolumeSession v = new AlarmVolumeSession(s, l);
        v.begin(100);
        v.end();
        assertEquals(0, s.level);
        assertEquals(-1, l.restore);

        // a raise that cannot be undone yet is kept for later, and blocks new changes
        s.denied = false;
        l.save(2, 7);
        s.level = 7;
        s.denied = true;
        assertFalse(new AlarmVolumeSession(s, l).recover());
        assertEquals(2, l.restore);
        s.denied = false;
        assertTrue(new AlarmVolumeSession(s, l).recover());
        assertEquals(2, s.level);
    }

    // ---- repeated alarms

    @Test
    public void repeatedAlarmsLeaveTheOriginalVolume() {
        FakeStream s = new FakeStream(0, 7);
        FakeLedger l = new FakeLedger();
        for (int i = 0; i < 5; i++) {
            AlarmVolumeSession v = new AlarmVolumeSession(s, l);
            v.begin(25 * (i % 4 + 1));
            v.end();
        }
        assertEquals(0, s.level);
        assertEquals(-1, l.restore);
    }

    @Test
    public void newAlarmWhileOneIsRingingDoesNotLoseTheOriginal() {
        FakeStream s = new FakeStream(0, 7);
        FakeLedger l = new FakeLedger();
        new AlarmVolumeSession(s, l).begin(25); // first alarm, not ended (replaced)
        new AlarmVolumeSession(s, l).begin(100); // second alarm recovers first
        assertEquals(0, l.restore);
        new AlarmVolumeSession(s, l).end();
        assertEquals(0, s.level);
    }

    // ---- audio focus

    @Test
    public void focusRequestResults() {
        assertEquals(AlarmFocusPolicy.Action.PLAY, AlarmFocusPolicy.onRequest(AlarmFocusPolicy.REQUEST_GRANTED));
        assertEquals(AlarmFocusPolicy.Action.WAIT, AlarmFocusPolicy.onRequest(AlarmFocusPolicy.REQUEST_DELAYED));
        assertEquals("medication alarm stays audible", AlarmFocusPolicy.Action.PLAY,
            AlarmFocusPolicy.onRequest(AlarmFocusPolicy.REQUEST_FAILED));
    }

    @Test
    public void callPausesAndResumes() {
        assertEquals(AlarmFocusPolicy.Action.PAUSE,
            AlarmFocusPolicy.onFocusChange(AlarmFocusPolicy.AUDIOFOCUS_LOSS_TRANSIENT, true));
        assertEquals(AlarmFocusPolicy.Action.PLAY,
            AlarmFocusPolicy.onFocusChange(AlarmFocusPolicy.AUDIOFOCUS_GAIN, false));
        assertEquals(AlarmFocusPolicy.Action.NONE,
            AlarmFocusPolicy.onFocusChange(AlarmFocusPolicy.AUDIOFOCUS_GAIN, true));
        assertEquals(AlarmFocusPolicy.Action.PAUSE,
            AlarmFocusPolicy.onFocusChange(AlarmFocusPolicy.AUDIOFOCUS_LOSS, true));
        assertEquals(AlarmFocusPolicy.Action.NONE,
            AlarmFocusPolicy.onFocusChange(AlarmFocusPolicy.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK, true));
    }

    @Test
    public void focusConstantsMatchAndroid() {
        // public, stable values of android.media.AudioManager
        assertEquals(1, AlarmFocusPolicy.AUDIOFOCUS_GAIN);
        assertEquals(-1, AlarmFocusPolicy.AUDIOFOCUS_LOSS);
        assertEquals(-2, AlarmFocusPolicy.AUDIOFOCUS_LOSS_TRANSIENT);
        assertEquals(-3, AlarmFocusPolicy.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK);
        assertEquals(0, AlarmFocusPolicy.REQUEST_FAILED);
        assertEquals(1, AlarmFocusPolicy.REQUEST_GRANTED);
        assertEquals(2, AlarmFocusPolicy.REQUEST_DELAYED);
    }
}
