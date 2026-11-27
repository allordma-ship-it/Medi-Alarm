package com.mediremind.app.alarm;

import android.app.Notification;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;

import org.json.JSONObject;

/**
 * Plays the dose alarm itself (instead of the notification sound), so the
 * app can use its own volume: the alarm stream is set to the chosen level
 * while ringing and the phone's level is restored afterwards.
 */
public class AlarmSoundService extends Service {

    private static AlarmSoundService running;
    private static int ringingId;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private MediaPlayer player;
    private Vibrator vibrator;
    private int savedVolume = -1;
    private PowerManager.WakeLock wakeLock;

    /** Starts ringing for an alarm. Returns false if Android refused the service. */
    static boolean start(Context ctx, int alarmId) {
        Intent i = new Intent(ctx, AlarmSoundService.class);
        i.putExtra(AlarmScheduler.EXTRA_ALARM_ID, alarmId);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) ctx.startForegroundService(i);
            else ctx.startService(i);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Puts the alarm volume back if a ringing alarm raised it (also after a crash / reboot). */
    static void restoreVolumeIfPending(Context ctx) {
        int level = AlarmStore.getVolumeToRestore(ctx);
        if (level < 0) return;
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am != null) {
            try {
                am.setStreamVolume(AudioManager.STREAM_ALARM, level, 0);
            } catch (SecurityException ignored) {
                // Do Not Disturb: leave as is
            }
        }
        AlarmStore.setVolumeToRestore(ctx, -1);
    }

    /** Id of the alarm that is ringing right now (0 = none). */
    static int ringingAlarmId() {
        return running != null ? ringingId : 0;
    }

    /** Stops ringing now (button pressed) and removes the alarm notification. */
    static void stopRinging() {
        final AlarmSoundService s = running;
        if (s == null) return;
        if (Looper.myLooper() == Looper.getMainLooper()) s.finish(true);
        else s.handler.post(() -> s.finish(true));
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        running = this;
        int id = intent != null ? intent.getIntExtra(AlarmScheduler.EXTRA_ALARM_ID, 0) : 0;
        JSONObject alarm = AlarmStore.findAlarm(this, id);
        Notification n = alarm != null ? AlarmScheduler.buildAlarmNotification(this, alarm, true) : null;
        if (n == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(id, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(id, n);
            }
        } catch (Exception e) {
            // Could not go foreground: fall back to the notification's own sound
            AlarmScheduler.showAlarm(this, alarm, false);
            stopSelf();
            return START_NOT_STICKY;
        }

        if (running == null || ringingId == 0) restoreVolumeIfPending(this); // left over from a killed process
        stopSound(); // a new alarm replaces one that is still ringing
        ringingId = id;
        startSound();
        int seconds = AlarmStore.getSettings(this).optInt("ringSeconds", 15);
        handler.removeCallbacksAndMessages(null);
        handler.postDelayed(() -> finish(false), seconds * 1000L + 300);
        return START_NOT_STICKY;
    }

    private void startSound() {
        JSONObject s = AlarmStore.getSettings(this);
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null && wakeLock == null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "mediremind:alarm");
            wakeLock.acquire(60_000L);
        }
        String tone = s.optString("tone", "gentle");
        int seconds = s.optInt("ringSeconds", 15);
        int volume = s.optInt("volume", -1); // -1 = keep the phone's alarm volume

        // App volume first (AlarmMath.planVolume): a level at or below the phone's
        // alarm volume only turns down our own player; only a HIGHER level raises
        // the alarm stream, and the previous level is saved so it can be restored
        // even if the process is killed while ringing.
        float gain = 1f;
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (am != null) {
            int current = am.getStreamVolume(AudioManager.STREAM_ALARM);
            AlarmMath.VolumePlan plan = AlarmMath.planVolume(current, am.getStreamMaxVolume(AudioManager.STREAM_ALARM), volume);
            gain = plan.playerGain;
            if (plan.streamLevel >= 0 && plan.streamLevel != current) {
                try {
                    AlarmStore.setVolumeToRestore(this, current);
                    am.setStreamVolume(AudioManager.STREAM_ALARM, plan.streamLevel, 0);
                    savedVolume = current;
                } catch (SecurityException e) {
                    AlarmStore.setVolumeToRestore(this, -1); // e.g. Do Not Disturb: keep the current level
                    savedVolume = -1;
                }
            }
        }

        int res = getResources().getIdentifier("mr_" + tone + "_" + seconds, "raw", getPackageName());
        if (res != 0) {
            try {
                player = new MediaPlayer();
                player.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());
                player.setDataSource(this, Uri.parse("android.resource://" + getPackageName() + "/" + res));
                player.setVolume(gain, gain);
                player.setOnErrorListener((mp, what, extra) -> {
                    releasePlayer();
                    return true;
                });
                player.prepare();
                player.start();
            } catch (Exception e) {
                releasePlayer();
            }
        }

        if (s.optBoolean("vibrate", true)) {
            vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator != null) {
                long[] pattern = {0, 600, 400};
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createWaveform(pattern, 1));
                } else {
                    vibrator.vibrate(pattern, 1);
                }
            }
        }
    }

    private void stopSound() {
        releasePlayer();
        if (wakeLock != null) {
            if (wakeLock.isHeld()) wakeLock.release();
            wakeLock = null;
        }
        if (vibrator != null) {
            vibrator.cancel();
            vibrator = null;
        }
        if (savedVolume >= 0) {
            restoreVolumeIfPending(this);
            savedVolume = -1;
        }
    }

    private void releasePlayer() {
        if (player != null) {
            try {
                player.stop();
            } catch (Exception ignored) {
                // not started
            }
            player.release();
            player = null;
        }
    }

    /**
     * Stop the sound. After the ring time the notification (with its buttons)
     * stays on screen; when a button was pressed it is removed.
     */
    private void finish(boolean removeNotification) {
        handler.removeCallbacksAndMessages(null);
        ringingId = 0;
        stopSound();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(removeNotification ? STOP_FOREGROUND_REMOVE : STOP_FOREGROUND_DETACH);
        } else {
            stopForeground(removeNotification);
        }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        stopSound();
        if (running == this) running = null;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
