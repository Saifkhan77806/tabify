"use client";

import { useSyncExternalStore } from "react";

/** Chrome / Edge / Android install prompt event (not in lib.dom). */
export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface Window {
    /** Set by the inline <head> script (lib/pwa.ts) if the event fired before this module loaded */
    __installPrompt?: BeforeInstallPromptEvent | null;
  }
}

export type InstallOutcome = "accepted" | "dismissed" | "unavailable";

type PWAState = {
  canInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isInstalling: boolean;
};

// ---------------------------------------------------------------------------
// Module-level store. The install event fires once and often before React
// mounts, so we listen here (on import), not inside a component.
// ---------------------------------------------------------------------------

const SERVER_STATE: PWAState = {
  canInstall: false,
  isInstalled: false,
  isIOS: false,
  isInstalling: false,
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedEventFired = false;
let pendingInstall: Promise<InstallOutcome> | null = null;
let state: PWAState = SERVER_STATE;
const listeners = new Set<() => void>();

function detectIOS() {
  const ua = navigator.userAgent;
  // iPadOS 13+ reports a Mac user agent, so also check for touch
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Recompute the snapshot; a new object only when something changed. */
function update() {
  const next: PWAState = {
    canInstall: deferredPrompt !== null,
    isInstalled: installedEventFired || isStandalone(),
    isIOS: detectIOS(),
    isInstalling: pendingInstall !== null,
  };
  if (
    next.canInstall !== state.canInstall ||
    next.isInstalled !== state.isInstalled ||
    next.isIOS !== state.isIOS ||
    next.isInstalling !== state.isInstalling
  ) {
    state = next;
    listeners.forEach((notify) => notify());
  }
}

if (typeof window !== "undefined") {
  // Picked up by the inline <head> script before this module loaded
  if (window.__installPrompt) deferredPrompt = window.__installPrompt;

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own install UI
    deferredPrompt = e as BeforeInstallPromptEvent;
    window.__installPrompt = deferredPrompt;
    update();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    window.__installPrompt = null;
    installedEventFired = true;
    update();
  });

  window.matchMedia("(display-mode: standalone)").addEventListener("change", update);

  update();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => state;
const getServerSnapshot = () => SERVER_STATE;

/**
 * Open the browser's install dialog.
 * Concurrent calls (double click, two buttons) share one pending promise,
 * because calling prompt() twice throws.
 */
export function promptInstall(): Promise<InstallOutcome> {
  if (pendingInstall) return pendingInstall;

  const prompt = deferredPrompt;
  if (!prompt) return Promise.resolve("unavailable");

  pendingInstall = (async (): Promise<InstallOutcome> => {
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      return outcome;
    } catch (err) {
      // Already used, or the page lost its chance to prompt
      if (err instanceof DOMException && err.name === "InvalidStateError") {
        return "unavailable";
      }
      throw err;
    } finally {
      // The event is single-use; the browser fires a new one if installing is allowed again
      if (deferredPrompt === prompt) {
        deferredPrompt = null;
        window.__installPrompt = null;
      }
      pendingInstall = null;
      update();
    }
  })();

  update(); // isInstalling -> true
  return pendingInstall;
}

/** Install state for the PWA, safe to use during SSR (everything false on the server). */
export function usePWAInstall() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { ...snapshot, promptInstall };
}
