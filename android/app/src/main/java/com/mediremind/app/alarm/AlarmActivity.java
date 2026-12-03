package com.mediremind.app.alarm;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONObject;

import java.lang.ref.WeakReference;

/**
 * Full-screen alarm shown over the lock screen (like the clock app):
 * Taken / Snooze / Stop work without unlocking the phone.
 */
public class AlarmActivity extends Activity {

    private static WeakReference<AlarmActivity> current = new WeakReference<>(null);
    private int alarmId;

    /** Close the screen when the same alarm was handled from the notification buttons. */
    static void finishIfShowing(int id) {
        AlarmActivity a = current.get();
        if (a != null && a.alarmId == id) a.runOnUiThread(a::finish);
    }

    /** Whether AlarmActivity is already displayed for this alarm id. */
    static boolean isShowing(int id) {
        AlarmActivity a = current.get();
        return a != null && !a.isFinishing() && !a.isDestroyed() && a.alarmId == id;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        showOverLockScreen();
        current = new WeakReference<>(this);
        if (!startRingingIfFromAlarm(getIntent())) return;
        render(getIntent());
    }

    /**
     * Opened by the alarm itself: start the sound + notification. Returns false
     * (and closes) when the dose was already handled in the meantime.
     */
    private boolean startRingingIfFromAlarm(Intent intent) {
        if (!intent.getBooleanExtra(AlarmScheduler.EXTRA_FROM_ALARM, false)) return true;
        int id = intent.getIntExtra(AlarmScheduler.EXTRA_ALARM_ID, 0);
        JSONObject alarm = AlarmStore.findAlarm(this, id);
        NextDoseWidget.updateAll(this);
        if (alarm == null || AlarmStore.allDone(this, alarm)) {
            finish();
            return false;
        }
        if (!AlarmSoundService.start(this, id)) AlarmScheduler.showAlarm(this, alarm, false);
        intent.removeExtra(AlarmScheduler.EXTRA_FROM_ALARM); // don't ring again on rotation / re-render
        return true;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (!startRingingIfFromAlarm(intent)) return;
        render(intent);
    }

    @SuppressWarnings("deprecation")
    private void showOverLockScreen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
            | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
            | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void render(Intent intent) {
        alarmId = intent.getIntExtra(AlarmScheduler.EXTRA_ALARM_ID, 0);
        final JSONObject alarm = AlarmStore.findAlarm(this, alarmId);
        if (alarm == null) {
            finish();
            return;
        }
        boolean rtl = AlarmStore.getSettings(this).optBoolean("rtl", true);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setLayoutDirection(rtl ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        root.setPadding(dp(24), dp(48), dp(24), dp(32));
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
            new int[] {0xFF0A9C90, 0xFF00302E});
        root.setBackground(bg);

        TextView badge = text(AlarmStore.label(this, "heading", "Medication reminder"), 15, 0xFFC4ECE9, false);
        root.addView(badge, wrap());

        TextView time = text(alarm.optString("time"), 56, Color.WHITE, true);
        time.setPadding(0, dp(12), 0, dp(4));
        root.addView(time, wrap());

        TextView title = text(alarm.optString("title"), 24, Color.WHITE, true);
        title.setPadding(0, dp(8), 0, dp(4));
        root.addView(title, wrap());

        TextView body = text(alarm.optString("body"), 16, 0xFFE0F4F3, false);
        body.setPadding(0, 0, 0, dp(40));
        root.addView(body, wrap());

        // Several medications at this time: one "taken" button each
        org.json.JSONArray ids = alarm.optJSONArray("medIds");
        org.json.JSONArray names = alarm.optJSONArray("medNames");
        if (ids != null && names != null && ids.length() > 1) {
            java.util.Set<String> done = AlarmStore.getDone(this);
            String prefix = alarm.optString("date") + "|" + alarm.optString("time") + "|";
            for (int i = 0; i < ids.length(); i++) {
                final String medId = ids.optString(i);
                boolean isDone = done.contains(prefix + medId);
                Button one = button((isDone ? "✓ " : "") + names.optString(i) + " — " + AlarmStore.label(this, "takeOne", "Taken"),
                    isDone ? 0x22FFFFFF : 0x330D9488, Color.WHITE, v -> {
                        AlarmActions.takeMeds(this, alarm, new org.json.JSONArray().put(medId));
                        if (AlarmStore.allDone(this, alarm)) finish();
                        else render(getIntent());
                    });
                one.setEnabled(!isDone);
                root.addView(one, full());
            }
        }

        boolean several = ids != null && ids.length() > 1;
        root.addView(button(AlarmStore.label(this, several ? "takeAll" : "take", "Taken"), 0xFF0D9488, Color.WHITE, v -> {
            AlarmActions.take(this, alarm);
            finish();
        }), full());
        root.addView(button(AlarmStore.label(this, "snooze", "Snooze"), 0x33FFFFFF, Color.WHITE, v -> {
            AlarmActions.snooze(this, alarm);
            finish();
        }), full());

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams half = new LinearLayout.LayoutParams(0, dp(52), 1f);
        half.setMargins(dp(4), dp(6), dp(4), dp(6));
        row.addView(button(AlarmStore.label(this, "skip", "Skip"), 0x00000000, 0xFFC4ECE9, v -> {
            AlarmActions.skip(this, alarm);
            finish();
        }), half);
        row.addView(button(AlarmStore.label(this, "stop", "Stop"), 0x00000000, 0xFFC4ECE9, v -> {
            AlarmActions.stop(this, alarm);
            finish();
        }), half);
        root.addView(row, wrap());

        setContentView(root);
    }

    private TextView text(String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(color);
        t.setGravity(Gravity.CENTER);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    private Button button(String label, int fill, int textColor, View.OnClickListener onClick) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        b.setTextColor(textColor);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(fill);
        shape.setCornerRadius(dp(18));
        b.setBackground(shape);
        b.setOnClickListener(onClick);
        return b;
    }

    private LinearLayout.LayoutParams wrap() {
        return new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
    }

    private LinearLayout.LayoutParams full() {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(60));
        p.setMargins(0, dp(6), 0, dp(6));
        return p;
    }

    private int dp(int v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    @Override
    protected void onDestroy() {
        if (current.get() == this) current = new WeakReference<>(null);
        super.onDestroy();
    }
}
