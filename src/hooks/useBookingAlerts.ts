import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type BookingRow = {
  id: string;
  customer_name: string;
  phone: string;
  bike_model: string;
  preferred_date: string;
  status: string;
};

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
    setTimeout(() => ctx.close(), 600);
  } catch {
    /* audio not available */
  }
}

function showSystemNotification(b: BookingRow) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification("New Service Booking", {
      body: `${b.customer_name} • ${b.bike_model} • ${b.preferred_date}`,
      tag: b.id,
      icon: "/favicon.ico",
    });
  } catch {
    /* notifications blocked */
  }
}

/**
 * Staff/owner ke liye: nayi service booking aate hi turant alert (toast + phone notification + beep)
 * aur pending bookings ka live count.
 */
export function useBookingAlerts(enabled: boolean) {
  const [pendingCount, setPendingCount] = useState(0);

  const refreshPending = useCallback(async () => {
    const { count } = await supabase
      .from("service_bookings")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    setPendingCount(count ?? 0);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void refreshPending();

    const channel = supabase
      .channel("service-bookings-alerts")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "service_bookings" },
        (payload) => {
          const b = payload.new as BookingRow;
          toast.success("New service booking received!", {
            description: `${b.customer_name} • ${b.bike_model} • ${b.preferred_date} • ${b.phone}`,
            duration: 10000,
          });
          showSystemNotification(b);
          beep();
          void refreshPending();
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "service_bookings" },
        () => void refreshPending(),
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "service_bookings" },
        () => void refreshPending(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [enabled, refreshPending]);

  return { pendingCount, refreshPending };
}

export function useNotificationPermission(enabled: boolean) {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    setPermission(Notification.permission);
  }, [enabled]);

  const request = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const res = await Notification.requestPermission();
    setPermission(res);
    if (res === "granted") {
      toast.success("Notifications enabled", { description: "You will receive an alert for new bookings while the app is open." });
    } else {
      toast.error("Notification permission was not granted");
    }
  }, []);

  return { permission, request };
}
