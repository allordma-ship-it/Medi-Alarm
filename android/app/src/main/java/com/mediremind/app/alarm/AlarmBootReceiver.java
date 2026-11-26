package com.mediremind.app.alarm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Alarms are wiped by a reboot or an app update: put them back. */
public class AlarmBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        AlarmScheduler.rescheduleAll(ctx, null);
        NextDoseWidget.updateAll(ctx);
    }
}
