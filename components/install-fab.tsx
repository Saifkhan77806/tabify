"use client";

import * as React from "react";
import { Download, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { usePWAInstall } from "@/hooks/use-pwa-install";
import { APP_SHORT_NAME, BRAND_COLOR } from "@/lib/pwa";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// "Hidden by the user" flag: localStorage, with an in-memory fallback for
// private mode / blocked storage. Read through useSyncExternalStore.
// ---------------------------------------------------------------------------

const DISMISS_KEY = "tabify:install-fab-dismissed";
let memoryDismissed = false;
const dismissListeners = new Set<() => void>();

function readDismissed() {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === "1" || memoryDismissed;
  } catch {
    return memoryDismissed;
  }
}

function writeDismissed() {
  memoryDismissed = true;
  try {
    window.localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // storage unavailable: the in-memory flag still hides it for this session
  }
  dismissListeners.forEach((notify) => notify());
}

function subscribeDismissed(listener: () => void) {
  dismissListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === DISMISS_KEY) listener();
  };
  window.addEventListener("storage", onStorage); // other tabs
  return () => {
    dismissListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function useDismissed() {
  // Server snapshot = hidden, so the button never flashes before hydration
  return React.useSyncExternalStore(subscribeDismissed, readDismissed, () => true);
}

// ---------------------------------------------------------------------------

const EXIT_MS = 200;

/**
 * Floating "Install app" button, bottom-right.
 * Shown when the browser can install the app (or on iPhone/iPad, which has no
 * install prompt), the app isn't installed, and the user hasn't hidden it.
 */
export function InstallFab() {
  const { canInstall, isInstalled, isIOS, isInstalling, promptInstall } = usePWAInstall();
  const dismissed = useDismissed();

  const show = (canInstall || isIOS) && !isInstalled && !dismissed;

  // Keep it mounted briefly after hiding so the exit animation can play
  const [mounted, setMounted] = React.useState(show);
  React.useEffect(() => {
    if (show) {
      setMounted(true);
      return;
    }
    const t = setTimeout(() => setMounted(false), EXIT_MS);
    return () => clearTimeout(t);
  }, [show]);

  if (!mounted) return null;

  const handleInstall = async () => {
    if (isIOS) {
      toast.info("Tap Share, then Add to Home Screen", {
        description: `Safari on iPhone and iPad installs ${APP_SHORT_NAME} from the Share menu.`,
      });
      return;
    }
    try {
      const outcome = await promptInstall();
      if (outcome === "accepted") {
        toast.success(`Installing ${APP_SHORT_NAME}`, {
          description: "You'll find it on your home screen in a moment.",
        });
      } else if (outcome === "unavailable") {
        toast.info("Install isn't available right now", {
          description: "Use your browser menu: Install page as app / Add to Home screen.",
        });
      }
    } catch (err) {
      console.error("Install prompt failed:", err);
      toast.error("Couldn't open the install dialog");
    }
  };

  return (
    <div
      className={cn(
        "group fixed right-5 bottom-5 z-50 sm:right-6 sm:bottom-6",
        "duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]", // springy overshoot
        show ? "animate-in fade-in zoom-in-50" : "animate-out fade-out zoom-out-50 fill-mode-forwards"
      )}
    >
      {/* Desktop hover label */}
      <span
        className={cn(
          "pointer-events-none absolute top-1/2 right-full mr-3 hidden -translate-y-1/2 whitespace-nowrap rounded-md border bg-popover px-2.5 py-1 text-xs font-medium text-popover-foreground shadow-md md:block",
          "translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
        )}
      >
        Install app
      </span>

      {/* Soft pulsing ring */}
      {!isInstalling && (
        <span
          aria-hidden
          className="absolute inset-0 rounded-full opacity-40 motion-safe:animate-ping"
          style={{ backgroundColor: BRAND_COLOR, animationDuration: "2.2s" }}
        />
      )}

      <button
        type="button"
        onClick={handleInstall}
        disabled={isInstalling}
        aria-label={`Install ${APP_SHORT_NAME} app`}
        className={cn(
          "relative flex size-14 items-center justify-center rounded-full text-white",
          "transition-transform duration-200 hover:scale-110 active:scale-95",
          "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50",
          "disabled:cursor-wait disabled:hover:scale-100"
        )}
        style={{
          backgroundColor: BRAND_COLOR,
          boxShadow: `0 10px 28px -6px ${BRAND_COLOR}b3, 0 4px 10px -4px ${BRAND_COLOR}80`,
        }}
      >
        {isInstalling ? (
          <Loader2 className="size-6 animate-spin" />
        ) : (
          <Download className="size-6" />
        )}
      </button>

      {/* Hide badge */}
      <button
        type="button"
        onClick={writeDismissed}
        aria-label="Hide install button"
        className={cn(
          "absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm",
          "transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        )}
      >
        <X className="size-3" />
      </button>
    </div>
  );
}
