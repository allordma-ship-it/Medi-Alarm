package com.mediremind.app.alarm;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import java.util.Calendar;
import java.util.TimeZone;

import org.junit.Test;

public class AlarmMathTest {

    private static final TimeZone BERLIN = TimeZone.getTimeZone("Europe/Berlin");
    private static final TimeZone DUBAI = TimeZone.getTimeZone("Asia/Dubai");

    private static int hourIn(long epoch, TimeZone tz) {
        Calendar c = Calendar.getInstance(tz);
        c.setTimeInMillis(epoch);
        return c.get(Calendar.HOUR_OF_DAY);
    }

    @Test
    public void keepsWallClockTimeInEachTimeZone() {
        long berlin = AlarmMath.localToEpoch("2026-11-27", "08:00", 0, BERLIN);
        long dubai = AlarmMath.localToEpoch("2026-11-27", "08:00", 0, DUBAI);
        assertEquals(8, hourIn(berlin, BERLIN));
        assertEquals(8, hourIn(dubai, DUBAI));
        assertEquals(3 * 3600_000L, berlin - dubai); // Dubai is 3 h ahead of Berlin in winter
    }

    @Test
    public void dstSpringForwardKeepsEightOClock() {
        // Berlin switches to summer time on 29 March 2026 (02:00 -> 03:00)
        long before = AlarmMath.localToEpoch("2026-03-28", "08:00", 0, BERLIN);
        long after = AlarmMath.localToEpoch("2026-03-29", "08:00", 0, BERLIN);
        assertEquals(8, hourIn(after, BERLIN));
        assertEquals(23 * 3600_000L, after - before); // the day is one hour shorter
    }

    @Test
    public void dstFallBackKeepsEightOClock() {
        long before = AlarmMath.localToEpoch("2026-10-24", "08:00", 0, BERLIN);
        long after = AlarmMath.localToEpoch("2026-10-25", "08:00", 0, BERLIN);
        assertEquals(8, hourIn(after, BERLIN));
        assertEquals(25 * 3600_000L, after - before);
    }

    @Test
    public void repeatOffsetCrossesMidnight() {
        long t = AlarmMath.localToEpoch("2026-11-27", "23:50", 20, BERLIN);
        Calendar c = Calendar.getInstance(BERLIN);
        c.setTimeInMillis(t);
        assertEquals(28, c.get(Calendar.DAY_OF_MONTH));
        assertEquals(0, c.get(Calendar.HOUR_OF_DAY));
        assertEquals(10, c.get(Calendar.MINUTE));
    }

    @Test
    public void malformedInputIsRejected() {
        assertEquals(-1, AlarmMath.localToEpoch("27.11.2026", "08:00", 0, BERLIN));
        assertEquals(-1, AlarmMath.localToEpoch("2026-11-27", "", 0, BERLIN));
    }

    @Test
    public void phoneVolumeIsKeptWhenNoLevelChosen() {
        AlarmMath.VolumePlan p = AlarmMath.planVolume(5, 7, -1);
        assertEquals(-1, p.streamLevel);
        assertEquals(1f, p.playerGain, 0.001f);
    }

    @Test
    public void lowerLevelUsesOnlyThePlayer() {
        // phone alarm at 6/7, app wants 50 % (= 4/7): system volume untouched
        AlarmMath.VolumePlan p = AlarmMath.planVolume(6, 7, 50);
        assertEquals(-1, p.streamLevel);
        assertEquals(4f / 6f, p.playerGain, 0.001f);
    }

    @Test
    public void higherLevelRaisesTheStreamOnlyAsFarAsNeeded() {
        AlarmMath.VolumePlan p = AlarmMath.planVolume(2, 7, 100);
        assertEquals(7, p.streamLevel);
        assertEquals(1f, p.playerGain, 0.001f);
    }

    @Test
    public void mutedAlarmStreamIsRaisedToTheChosenLevel() {
        AlarmMath.VolumePlan p = AlarmMath.planVolume(0, 7, 25);
        assertEquals(2, p.streamLevel);
        assertTrue(p.playerGain > 0.99f);
    }

    @Test
    public void sameLevelChangesNothing() {
        AlarmMath.VolumePlan p = AlarmMath.planVolume(4, 7, 50);
        assertEquals(-1, p.streamLevel);
        assertEquals(1f, p.playerGain, 0.001f);
    }
}
