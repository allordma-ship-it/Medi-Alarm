package com.mediremind.app.alarm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import org.json.JSONObject;

/** Fired by AlarmManager at the dose time. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        int id = intent.getIntExtra(AlarmScheduler.EXTRA_ALARM_ID, 0);
        JSONObject alarm = AlarmStore.findAlarm(ctx, id);
        NextDoseWidget.updateAll(ctx); // the dose shown on the widget is now due: move on
        if (alarm == null) return;
        // Dose already taken/skipped (in the app or from another alert): stay quiet
        if (AlarmStore.allDone(ctx, alarm)) return;
        // Already ringing (the alarm screen opened and started it): nothing to do
        if (AlarmSoundService.ringingAlarmId() == id || AlarmActions.wasSilenced(id)) return;
        // Ring through our own player (app volume); if Android refuses, use the notification sound
        if (!AlarmSoundService.start(ctx, id)) AlarmScheduler.showAlarm(ctx, alarm, false);
    }
}
