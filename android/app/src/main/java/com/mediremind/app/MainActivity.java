package com.mediremind.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;
import com.mediremind.app.alarm.DoseAlarmPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DoseAlarmPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
