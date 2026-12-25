"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import axios from "axios";
import stores from "../store/stores";

/**
 * Registers the native device for Firebase Cloud Messaging (FCM) push notifications
 * when running inside Capacitor on Android/iOS.
 */
export function usePushNotifications() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let isMounted = true;

    const setupPush = async () => {
      try {
        let permStatus = await PushNotifications.checkPermissions();
        if (permStatus.receive === "prompt") {
          permStatus = await PushNotifications.requestPermissions();
        }
        if (permStatus.receive !== "granted" || !isMounted) {
          return;
        }

        await PushNotifications.register();
      } catch (err) {
        console.error("[PushNotifications] Setup failed:", err);
      }
    };

    const regListener = PushNotifications.addListener("registration", (token) => {
      if (typeof window !== "undefined" && token?.value) {
        window.localStorage.setItem("fcm_token", token.value);
        axios.post("/notifications/register-token", { token: token.value }).catch(() => {});
      }
    });

    const errListener = PushNotifications.addListener("registrationError", (err) => {
      console.error("[PushNotifications] Registration error:", err);
    });

    const receivedListener = PushNotifications.addListener(
      "pushNotificationReceived",
      (notification) => {
        console.log("[PushNotifications] Received:", notification);
      }
    );

    const actionListener = PushNotifications.addListener(
      "pushNotificationActionPerformed",
      (action) => {
        const rawActionUrl = String(action?.notification?.data?.actionUrl || "").trim();
        const isSafeUrl = /^(https?:\/\/|\/(?!\/))/i.test(rawActionUrl);
        if (isSafeUrl && typeof window !== "undefined") {
          window.location.href = rawActionUrl;
        }
      }
    );

    setupPush();

    return () => {
      isMounted = false;
      regListener.then((l) => l.remove()).catch(() => {});
      errListener.then((l) => l.remove()).catch(() => {});
      receivedListener.then((l) => l.remove()).catch(() => {});
      actionListener.then((l) => l.remove()).catch(() => {});
    };
  }, []);

  const authToken = stores.auth?.token;
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !authToken || typeof window === "undefined") return;
    const fcmToken = window.localStorage.getItem("fcm_token");
    if (fcmToken) {
      axios.post("/notifications/register-token", { token: fcmToken }).catch(() => {});
    }
  }, [authToken]);
}
