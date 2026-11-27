package com.mediremind.app.alarm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Puts the alarms back after a reboot or app update, re-plans them when the
 * exact-alarm permission is granted again, and recomputes their times after a
 * time-zone or clock change. Also restores an alarm volume left raised by a
 * ringing alarm whose process was killed.
 */
public class AlarmBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        AlarmSoundService.restoreVolumeIfPending(ctx);
        String action = intent.getAction();
        if (Intent.ACTION_TIMEZONE_CHANGED.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action)) {
            AlarmScheduler.recomputeAfterTimeChange(ctx);
        } else {
            AlarmScheduler.rescheduleAll(ctx, AlarmStore.getAlarms(ctx));
        }
        NextDoseWidget.updateAll(ctx);
    }
}
