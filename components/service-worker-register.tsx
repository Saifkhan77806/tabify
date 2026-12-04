"use client";

import * as React from "react";

/** Set NEXT_PUBLIC_ENABLE_PWA_DEV=true in .env to test the service worker in `npm run dev`. */
const ENABLED =
  process.env.NODE_ENV === "production" ||
  process.env.NEXT_PUBLIC_ENABLE_PWA_DEV === "true";

/**
 * Registers /sw.js once, after the page has loaded.
 * In development it's skipped (its caches would fight hot reload), and any
 * worker left over from an earlier session is removed.
 */
export function ServiceWorkerRegister() {
  React.useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (!ENABLED) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((reg) => reg.unregister()))
        .catch(() => {});
      return;
    }

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });

        // A new version was found: activate it as soon as it's installed
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              worker.postMessage("SKIP_WAITING");
            }
          });
        });
      } catch (err) {
        console.error("Service worker registration failed:", err);
      }
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  return null;
}
