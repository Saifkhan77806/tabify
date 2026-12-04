"use client";

import * as React from "react";
import { toast } from "sonner";

const TOAST_ID = "network-status";

/**
 * Shows a persistent toast while the browser is offline, and a short
 * "Back online" toast when the connection returns. Renders nothing itself.
 */
export function NetworkStatus() {
  React.useEffect(() => {
    const showOffline = () =>
      toast.error("You're offline", {
        id: TOAST_ID,
        description:
          "Check your internet connection. HSN codes can't be saved or loaded until you're back online.",
        duration: Infinity,
      });

    const showOnline = () =>
      toast.success("Back online", {
        id: TOAST_ID, // replaces the offline toast
        description: "Your connection has been restored.",
        duration: 3000,
      });

    if (!navigator.onLine) showOffline();

    window.addEventListener("offline", showOffline);
    window.addEventListener("online", showOnline);
    return () => {
      window.removeEventListener("offline", showOffline);
      window.removeEventListener("online", showOnline);
    };
  }, []);

  return null;
}
