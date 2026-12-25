package com.bussinesssahayata.app;

import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applySystemBars(false);
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
                getBridge().getWebView().addJavascriptInterface(new Object() {
                    @JavascriptInterface
                    public void setSystemBars(final boolean isDark) {
                        runOnUiThread(() -> applySystemBars(isDark));
                    }
                }, "AndroidSystemBars");
            }
        } catch (Exception ignored) {}
        handleNotificationIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleNotificationIntent(intent);
    }

    private void handleNotificationIntent(Intent intent) {
        if (intent == null) return;
        final String actionUrl = intent.getStringExtra("actionUrl");
        if (actionUrl != null && !actionUrl.trim().isEmpty() && (actionUrl.startsWith("/") || actionUrl.startsWith("http"))) {
            intent.removeExtra("actionUrl");
            runOnUiThread(() -> {
                try {
                    if (getBridge() != null && getBridge().getWebView() != null) {
                        String safe = actionUrl.replace("'", "\\'");
                        getBridge().getWebView().evaluateJavascript(
                            "window.location.href='" + safe + "';",
                            null
                        );
                    }
                } catch (Exception ignored) {}
            });
        }
    }

    private void applySystemBars(boolean isDark) {
        try {
            int bgColor = isDark ? Color.parseColor("#070B14") : Color.WHITE;
            Window window = getWindow();
            WindowCompat.setDecorFitsSystemWindows(window, true);
            window.setStatusBarColor(bgColor);
            window.setNavigationBarColor(bgColor);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                window.setStatusBarContrastEnforced(false);
                window.setNavigationBarContrastEnforced(false);
            }

            WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(window, window.getDecorView());
            if (controller != null) {
                controller.setAppearanceLightStatusBars(!isDark);
                controller.setAppearanceLightNavigationBars(!isDark);
            }

            window.getDecorView().setBackgroundColor(bgColor);

            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().setBackgroundColor(bgColor);
            }
        } catch (Exception ignored) {}
        handleNotificationIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleNotificationIntent(intent);
    }

    private void handleNotificationIntent(Intent intent) {
        if (intent == null) return;
        final String actionUrl = intent.getStringExtra("actionUrl");
        if (actionUrl != null && !actionUrl.trim().isEmpty() && (actionUrl.startsWith("/") || actionUrl.startsWith("http"))) {
            intent.removeExtra("actionUrl");
            runOnUiThread(() -> {
                try {
                    if (getBridge() != null && getBridge().getWebView() != null) {
                        String safe = actionUrl.replace("'", "\\'");
                        getBridge().getWebView().evaluateJavascript(
                            "window.location.href='" + safe + "';",
                            null
                        );
                    }
                } catch (Exception ignored) {}
            });
        }
    }
}

