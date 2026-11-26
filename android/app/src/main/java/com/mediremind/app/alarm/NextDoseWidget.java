package com.mediremind.app.alarm;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;

import com.mediremind.app.R;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;

/** Home-screen widget: the next dose (time + medications). Tapping opens the app. */
public class NextDoseWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context ctx, AppWidgetManager manager, int[] ids) {
        render(ctx, manager, ids);
    }

    /** Refresh every placed widget (called whenever the schedule or a dose changes). */
    public static void updateAll(Context ctx) {
        AppWidgetManager manager = AppWidgetManager.getInstance(ctx);
        if (manager == null) return;
        int[] ids = manager.getAppWidgetIds(new ComponentName(ctx, NextDoseWidget.class));
        if (ids != null && ids.length > 0) render(ctx, manager, ids);
    }

    private static void render(Context ctx, AppWidgetManager manager, int[] ids) {
        JSONObject next = nextDose(ctx);
        RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_next_dose);

        views.setTextViewText(R.id.widget_label, AlarmStore.label(ctx, "nextDose", "Next dose"));
        if (next == null) {
            views.setTextViewText(R.id.widget_time, "—");
            views.setTextViewText(R.id.widget_meds, AlarmStore.label(ctx, "noDose", "No upcoming doses"));
        } else {
            views.setTextViewText(R.id.widget_time, next.optString("time"));
            String day = dayLabel(ctx, next.optString("date"));
            JSONArray names = next.optJSONArray("medNames");
            StringBuilder meds = new StringBuilder();
            if (names != null) {
                for (int i = 0; i < names.length(); i++) {
                    if (i > 0) meds.append("، ");
                    meds.append(names.optString(i));
                }
            }
            if (meds.length() == 0) meds.append(next.optString("title"));
            views.setTextViewText(R.id.widget_meds, (day.isEmpty() ? "" : day + " · ") + meds);
        }

        PendingIntent open = PendingIntent.getActivity(ctx, 0, AlarmScheduler.launchAppIntent(ctx),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, open);

        for (int id : ids) manager.updateAppWidget(id, views);
    }

    /** Earliest future first alert of a dose that isn't handled yet. */
    private static JSONObject nextDose(Context ctx) {
        long now = System.currentTimeMillis();
        JSONArray alarms = AlarmStore.getAlarms(ctx);
        JSONObject best = null;
        for (int i = 0; i < alarms.length(); i++) {
            JSONObject a = alarms.optJSONObject(i);
            if (a == null || a.optInt("repeat", 0) != 0 || "snooze".equals(a.optString("kind"))) continue;
            if (a.optLong("at") <= now || AlarmStore.allDone(ctx, a)) continue;
            if (best == null || a.optLong("at") < best.optLong("at")) best = a;
        }
        return best;
    }

    /** "" for today, "tomorrow" label, otherwise the date. */
    private static String dayLabel(Context ctx, String ymd) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        Calendar c = Calendar.getInstance();
        String today = f.format(c.getTime());
        c.add(Calendar.DAY_OF_YEAR, 1);
        String tomorrow = f.format(c.getTime());
        if (ymd.equals(today)) return AlarmStore.label(ctx, "today", "");
        if (ymd.equals(tomorrow)) return AlarmStore.label(ctx, "tomorrow", "Tomorrow");
        return ymd;
    }
}
