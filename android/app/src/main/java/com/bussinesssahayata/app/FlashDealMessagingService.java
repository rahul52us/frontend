package com.bussinesssahayata.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.SystemClock;
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;
import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

public class FlashDealMessagingService extends MessagingService {
    private static final String CHANNEL_ID = "flash_deals";

    @Override
    public void onMessageReceived(RemoteMessage remoteMessage) {
        Map<String, String> data = remoteMessage.getData();
        String countdownMode = data.get("countdownMode");
        String endsAtStr = data.get("endsAtMs");

        if ("true".equals(countdownMode) && endsAtStr != null) {
            try {
                long endsAtMs = Long.parseLong(endsAtStr);
                long remainingMs = endsAtMs - System.currentTimeMillis();
                if (remainingMs > 0) {
                    showCountdownNotification(data, remainingMs);
                    return;
                }
            } catch (Exception ignored) {}
        }

        super.onMessageReceived(remoteMessage);
    }

    private int resolveThemeColor(String themeColor) {
        if ("teal".equalsIgnoreCase(themeColor)) return Color.parseColor("#065F68");
        if ("sunset".equalsIgnoreCase(themeColor)) return Color.parseColor("#EA580C");
        if ("midnight".equalsIgnoreCase(themeColor)) return Color.parseColor("#1E293B");
        return Color.parseColor("#7C3AED");
    }

    private void showCountdownNotification(Map<String, String> data, long remainingMs) {
        Context context = getApplicationContext();
        NotificationManager manager =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Flash Deals & Live Offers",
                    NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Live countdown alerts for Business Sahayata Flash Deals");
            manager.createNotificationChannel(channel);
        }

        String title = data.get("title") != null ? data.get("title") : "Business Sahayata Flash Deal";
        String body = data.get("body") != null ? data.get("body") : "Limited-time offer is live!";
        String actionUrl = data.get("actionUrl") != null ? data.get("actionUrl") : "/shops";
        String broadcastId = data.get("broadcastId") != null ? data.get("broadcastId") : "";
        int bgColor = resolveThemeColor(data.get("themeColor"));

        RemoteViews customView = new RemoteViews(context.getPackageName(), R.layout.notification_countdown);
        customView.setInt(R.id.notif_root, "setBackgroundColor", bgColor);
        customView.setTextViewText(R.id.notif_title, title);
        customView.setTextViewText(R.id.notif_body, body);

        long baseTime = SystemClock.elapsedRealtime() + remainingMs;
        customView.setChronometer(R.id.notif_chronometer, baseTime, null, true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            customView.setChronometerCountDown(R.id.notif_chronometer, true);
        }

        Intent intent = new Intent(context, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        intent.putExtra("actionUrl", actionUrl);
        intent.putExtra("broadcastId", broadcastId);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        int notifId = (int) (System.currentTimeMillis() & 0x7FFFFFFF);
        PendingIntent pendingIntent = PendingIntent.getActivity(context, notifId, intent, flags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText(body)
                .setCustomContentView(customView)
                .setCustomBigContentView(customView)
                .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
                .setAutoCancel(true)
                .setTimeoutAfter(remainingMs)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setContentIntent(pendingIntent);

        manager.notify(notifId, builder.build());
    }
}
