package com.mediremind.app.alarm;

/**
 * What the alarm player does on audio-focus events (pure Java, unit-tested).
 * The int values are the public android.media.AudioManager constants.
 *
 * The alarm asks for transient focus: music / podcasts of other apps pause or
 * duck while it rings and continue afterwards. A phone call (transient loss)
 * pauses the alarm sound (vibration and notification continue); it resumes
 * when focus comes back within the ring time.
 */
final class AlarmFocusPolicy {

    static final int AUDIOFOCUS_GAIN = 1;
    static final int AUDIOFOCUS_LOSS = -1;
    static final int AUDIOFOCUS_LOSS_TRANSIENT = -2;
    static final int AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK = -3;

    static final int REQUEST_FAILED = 0;
    static final int REQUEST_GRANTED = 1;
    static final int REQUEST_DELAYED = 2;

    enum Action { NONE, PLAY, PAUSE, WAIT }

    private AlarmFocusPolicy() {}

    /** Result of the focus request when the alarm starts. */
    static Action onRequest(int result) {
        // Delayed (e.g. during a call): wait for the focus. Failed: play anyway,
        // a medication alarm must stay audible.
        return result == REQUEST_DELAYED ? Action.WAIT : Action.PLAY;
    }

    /** A later focus change while the alarm is ringing. */
    static Action onFocusChange(int change, boolean playing) {
        switch (change) {
            case AUDIOFOCUS_GAIN:
                return playing ? Action.NONE : Action.PLAY;
            case AUDIOFOCUS_LOSS:
            case AUDIOFOCUS_LOSS_TRANSIENT:
                return playing ? Action.PAUSE : Action.NONE;
            case AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK:
            default:
                return Action.NONE; // an alarm is not lowered for a navigation prompt
        }
    }
}
