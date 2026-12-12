"use client";

import { apiRequest } from "@/lib/api";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function isIosDevice() {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandaloneMode() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)")?.matches || Boolean(window.navigator?.standalone);
}

export async function getPushStatus() {
  if (typeof window === "undefined") {
    return { supported: false, iosNeedsInstall: false, permission: "default", subscribed: false };
  }
  const iosNeedsInstall = isIosDevice() && !isStandaloneMode();
  const hasApis = "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
  if (!hasApis) {
    return { supported: false, iosNeedsInstall, permission: "unsupported", subscribed: false };
  }

  const permission = Notification.permission;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    return {
      supported: true,
      iosNeedsInstall,
      permission,
      subscribed: Boolean(sub) && permission === "granted",
    };
  } catch {
    return { supported: true, iosNeedsInstall, permission, subscribed: false };
  }
}

export async function enablePushNotifications() {
  if (typeof window === "undefined") {
    return { ok: false, error: "Not running in a browser." };
  }
  if (isIosDevice() && !isStandaloneMode()) {
    return {
      ok: false,
      error: "On iPhone, tap Share → Add to Home Screen first, then enable alerts from the installed app.",
    };
  }
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { ok: false, error: "Push notifications are not supported in this browser." };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return {
      ok: false,
      error:
        permission === "denied"
          ? "Notifications are blocked. Allow notifications for Explore FUNAAB in your browser/app settings."
          : "Notification permission was dismissed.",
    };
  }

  try {
    const keyRes = await apiRequest("/notifications/vapid-key/", { auth: false });
    const publicKey = keyRes.data?.public_key;
    if (!keyRes.ok || !publicKey) {
      return { ok: false, error: "Could not load push configuration from server." };
    }

    let reg = await navigator.serviceWorker.getRegistration();
    if (!reg) {
      reg = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
    } else {
      reg.update().catch(() => {});
    }
    reg = await navigator.serviceWorker.ready;

    const appServerKey = urlBase64ToUint8Array(publicKey);
    let sub = await reg.pushManager.getSubscription();
    if (sub) {
      const existingKeyBuf = sub.options?.applicationServerKey;
      const existingBytes = existingKeyBuf ? new Uint8Array(existingKeyBuf) : null;
      const keyMatches =
        existingBytes &&
        existingBytes.length === appServerKey.length &&
        existingBytes.every((b, idx) => b === appServerKey[idx]);
      if (!keyMatches) {
        await sub.unsubscribe().catch(() => {});
        sub = null;
      }
    }
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey,
      });
    }

    const jsonSub = sub.toJSON();
    const saveRes = await apiRequest("/notifications/subscribe/", {
      method: "POST",
      body: {
        endpoint: jsonSub.endpoint,
        p256dh: jsonSub.keys?.p256dh || "",
        auth: jsonSub.keys?.auth || "",
      },
    });
    if (!saveRes.ok) {
      return { ok: false, error: saveRes.error || "Could not save push subscription." };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: "Unable to enable mobile notifications on this device." };
  }
}

export async function disablePushNotifications() {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    if (sub) {
      await apiRequest("/notifications/unsubscribe/", {
        method: "POST",
        body: { endpoint: sub.endpoint },
      });
      await sub.unsubscribe();
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not disable notifications." };
  }
}

export async function sendTestPushNotification() {
  return await apiRequest("/notifications/test/", { method: "POST" });
}
