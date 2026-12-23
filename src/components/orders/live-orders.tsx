"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ORDER_UPDATED } from "@/lib/order-updates";
import { createClient } from "@/lib/supabase/client";

/**
 * Keeps a page of orders current. On the account pages it listens to the customer's
 * channel (the store paid, sent or delivered an order); on the dashboard to the admin
 * channel (a customer confirmed a delivery or paid again). The page reads its orders
 * again and redraws in place, keeping what is open and which tab is chosen.
 */
export function LiveOrders({ channel }: { channel: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // One redraw for a burst of updates.
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 150);
    };

    const ch = supabase.channel(channel).on("broadcast", { event: ORDER_UPDATED }, refresh).subscribe();

    // A phone that slept has lost its connection: catch up when the page is seen again.
    const onShow = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onShow);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onShow);
      void supabase.removeChannel(ch);
    };
  }, [router, channel]);

  return null;
}
