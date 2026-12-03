package com.mediremind.app.alarm;

import android.app.Notification;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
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
 * Plays the dose alarm itself (instead of the notification sound), so the app
 * can use its own volume. The app volume is applied to its own MediaPlayer
 * only; the phone's alarm volume is the ceiling and is not changed (single
 * audibility exception and its crash-safe undo: AlarmVolumeSession).
 * Transient audio focus pauses other apps' audio while ringing; they resume
 * afterwards.
 */
public class AlarmSoundService extends Service {

    private static AlarmSoundService running;
    private static int ringingId;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private MediaPlayer player;
    private Vibrator vibrator;
    private AlarmVolumeSession volumeSession;
    private PowerManager.WakeLock wakeLock;
    private PowerManager.WakeLock screenWakeLock;
    private AudioManager audioManager;
    private AudioFocusRequest focusRequest;
    private boolean focusHeld;
    private boolean pausedForFocus;
    private final AudioManager.OnAudioFocusChangeListener focusListener = this::onFocusChange;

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

    static AlarmVolumeSession volumeSession(Context ctx) {
        final AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        AlarmVolumeSession.Stream stream = new AlarmVolumeSession.Stream() {
            public int get() { return am != null ? am.getStreamVolume(AudioManager.STREAM_ALARM) : 0; }
            public int max() { return am != null ? am.getStreamMaxVolume(AudioManager.STREAM_ALARM) : 0; }
            public void set(int level) {
                if (am == null) throw new SecurityException("no audio service");
                am.setStreamVolume(AudioManager.STREAM_ALARM, level, 0);
            }
        };
        return new AlarmVolumeSession(stream, AlarmStore.volumeLedger(ctx));
    }

    /** Undoes a volume change left by a killed process (boot, app start, next alarm). */
    static void restoreVolumeIfPending(Context ctx) {
        if (ringingAlarmId() != 0) return; // the ringing alarm undoes its own change
        volumeSession(ctx).recover();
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

        stopSound(); // a new alarm replaces one that is still ringing (and undoes its volume change)
        ringingId = id;
        startSound();

        // Ensure the full-screen lock-screen alarm UI opens even when launched via safety-net BroadcastReceiver
        if (!AlarmActivity.isShowing(id)) {
            try {
                Intent openAlarm = new Intent(this, AlarmActivity.class);
                openAlarm.putExtra(AlarmScheduler.EXTRA_ALARM_ID, id);
                openAlarm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                startActivity(openAlarm);
            } catch (Exception ignored) {
                // Full-screen intent notification remains active as fallback
            }
        }

        int seconds = AlarmStore.getSettings(this).optInt("ringSeconds", 15);
        handler.removeCallbacksAndMessages(null);
        handler.postDelayed(() -> finish(false), seconds * 1000L + 300);
        return START_NOT_STICKY;
    }

    @SuppressWarnings("deprecation")
    private void startSound() {
        JSONObject s = AlarmStore.getSettings(this);
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null && wakeLock == null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "mediremind:alarm");
            wakeLock.acquire(60_000L);
        }
        // Wake up the locked screen so AlarmActivity is immediately visible
        if (pm != null && screenWakeLock == null) {
            try {
                screenWakeLock = pm.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE,
                    "mediremind:alarm_screen");
                screenWakeLock.acquire(10_000L);
            } catch (Exception ignored) {
                screenWakeLock = null;
            }
        }
        String tone = s.optString("tone", "gentle");
        int seconds = s.optInt("ringSeconds", 15);
        int volume = s.optInt("volume", -1); // -1 = keep the phone's alarm volume

        // App-level volume: gain of our own player; also undoes a leftover change
        volumeSession = volumeSession(this);
        float gain = volumeSession.begin(volume);
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);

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
                    abandonFocus();
                    return true;
                });
                player.setOnCompletionListener(mp -> abandonFocus()); // tone ended: others may resume
                player.prepare();
                if (AlarmFocusPolicy.onRequest(requestFocus()) == AlarmFocusPolicy.Action.PLAY) {
                    player.start();
                } else {
                    pausedForFocus = true; // e.g. during a call: starts when the focus is granted
                }
            } catch (Exception e) {
                releasePlayer();
                abandonFocus();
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
        if (screenWakeLock != null) {
            if (screenWakeLock.isHeld()) screenWakeLock.release();
            screenWakeLock = null;
        }
        if (vibrator != null) {
            vibrator.cancel();
            vibrator = null;
        }
        abandonFocus();
        if (volumeSession != null) {
            volumeSession.end();
            volumeSession = null;
        }
    }

    @SuppressWarnings("deprecation")
    private int requestFocus() {
        if (audioManager == null) return AlarmFocusPolicy.REQUEST_FAILED;
        int result;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build())
                .setAcceptsDelayedFocusGain(true)
                .setOnAudioFocusChangeListener(focusListener, handler)
                .build();
            result = audioManager.requestAudioFocus(focusRequest);
        } else {
            result = audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_ALARM,
                AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
        }
        focusHeld = result != AlarmFocusPolicy.REQUEST_FAILED;
        return result;
    }

    @SuppressWarnings("deprecation")
    private void abandonFocus() {
        if (!focusHeld || audioManager == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && focusRequest != null) {
            audioManager.abandonAudioFocusRequest(focusRequest);
        } else {
            audioManager.abandonAudioFocus(focusListener);
        }
        focusHeld = false;
        focusRequest = null;
    }

    private void onFocusChange(int change) {
        if (player == null) return;
        boolean playing;
        try {
            playing = player.isPlaying();
        } catch (IllegalStateException e) {
            return;
        }
        switch (AlarmFocusPolicy.onFocusChange(change, playing)) {
            case PAUSE:
                try { player.pause(); pausedForFocus = true; } catch (IllegalStateException ignored) { }
                break;
            case PLAY:
                if (pausedForFocus) {
                    try { player.start(); pausedForFocus = false; } catch (IllegalStateException ignored) { }
                }
                break;
            default:
                break;
        }
    }

    private void releasePlayer() {
        pausedForFocus = false;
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
    public void onTimeout(int startId, int fgsType) {
        // Android 15+ foreground-service time limit: stop cleanly (sound, focus, volume)
        finish(false);
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        ringingId = 0;
        stopSound();
        if (running == this) running = null;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
