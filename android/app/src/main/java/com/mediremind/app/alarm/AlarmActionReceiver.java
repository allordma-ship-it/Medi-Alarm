package com.mediremind.app.alarm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import org.json.JSONObject;

/** Buttons on the alarm notification: handled in the background, no unlock needed. */
public class AlarmActionReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        int id = intent.getIntExtra(AlarmScheduler.EXTRA_ALARM_ID, 0);
        String action = intent.getStringExtra(AlarmScheduler.EXTRA_ACTION);
        JSONObject alarm = AlarmStore.findAlarm(ctx, id);
        if (alarm == null) {
            AlarmScheduler.dismiss(ctx, id);
            return;
        }
        if (AlarmScheduler.ACTION_TAKE.equals(action)) AlarmActions.take(ctx, alarm);
        else if (AlarmScheduler.ACTION_SNOOZE.equals(action)) AlarmActions.snooze(ctx, alarm);
        else AlarmActions.stop(ctx, alarm);
        AlarmActivity.finishIfShowing(id);
    }
}
