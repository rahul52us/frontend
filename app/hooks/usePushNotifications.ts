"use client";

import { useEffect } from "react";
import { useToast } from "@chakra-ui/react";
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import axios from "axios";
import stores from "../store/stores";

/**
 * Registers the native device for Firebase Cloud Messaging (FCM) push notifications
 * when running inside Capacitor on Android/iOS.
 */
export function usePushNotifications() {
  const toast = useToast();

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
        const title = String(notification?.title || "Business Sahayata").trim();
        const body = String(notification?.body || "").trim();
        const rawActionUrl = String(notification?.data?.actionUrl || "").trim();
        const isSafeUrl = /^(https?:\/\/|\/(?!\/))/i.test(rawActionUrl);

        toast({
          title,
          description: isSafeUrl && body ? `${body} (Tap notification to open)` : body,
          status: "info",
          duration: 5000,
          isClosable: true,
          position: "top",
        });
      }
    );

    const actionListener = PushNotifications.addListener(
      "pushNotificationActionPerformed",
      (action) => {
        const broadcastId = String(action?.notification?.data?.broadcastId || "").trim();
        if (broadcastId) {
          axios.post("/notifications/track-click", { broadcastId }).catch(() => {});
        }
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
  }, [toast]);

  const authToken = stores.auth?.token;
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !authToken || typeof window === "undefined") return;
    const fcmToken = window.localStorage.getItem("fcm_token");
    if (fcmToken) {
      axios.post("/notifications/register-token", { token: fcmToken }).catch(() => {});
    }
  }, [authToken]);
}
