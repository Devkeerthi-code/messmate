"use client";

import React, { useState, useEffect } from "react";
import { Bell, BellOff, Check, AlertCircle } from "lucide-react";

interface PushSubscriberProps {
  hostelSlug: string;
}

export function PushSubscriber({ hostelSlug }: PushSubscriberProps) {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [supported, setSupported] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window) {
      setSupported(true);
      navigator.serviceWorker.ready.then((reg) => {
        reg.pushManager.getSubscription().then((sub) => {
          if (sub) setIsSubscribed(true);
        });
      });
    }
  }, []);

  const subscribeUser = async () => {
    setLoading(true);
    setMessage(null);

    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidPublicKey) {
        throw new Error("VAPID public key is missing on the client");
      }

      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlB64ToUint8Array(vapidPublicKey),
      });

      const res = await fetch(`/api/hostels/${hostelSlug}/push/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription),
      });

      if (!res.ok) throw new Error("Failed to save push subscription on server");

      setIsSubscribed(true);
      setMessage("Subscribed! You will receive reminders 10 mins before meals.");
    } catch (err: any) {
      console.error("Push subscribe error:", err);
      setMessage(err.message || "Failed to enable notifications.");
    } finally {
      setLoading(false);
    }
  };

  if (!supported) return null;

  return (
    <div className="flex flex-col items-end">
      <button
        onClick={subscribeUser}
        disabled={loading || isSubscribed}
        className={`px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-wider border-2 border-[var(--border-ink)] flex items-center gap-1.5 shadow-brutalSm transition-all ${
          isSubscribed
            ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-600"
            : "bg-[var(--surface-card)] hover:bg-accent hover:text-white"
        }`}
      >
        {isSubscribed ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>Reminders Active</span>
          </>
        ) : (
          <>
            <Bell className="w-3.5 h-3.5" />
            <span>{loading ? "Enabling..." : "Notify Me At Meals"}</span>
          </>
        )}
      </button>
      {message && (
        <span className="text-[10px] text-[var(--text-muted)] mt-1 font-mono">
          {message}
        </span>
      )}
    </div>
  );
}

function urlB64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

