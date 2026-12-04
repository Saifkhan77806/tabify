"use client";

import * as React from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePWAInstall } from "@/hooks/use-pwa-install";
import { APP_SHORT_NAME } from "@/lib/pwa";

type Browser = "ios" | "edge" | "chrome" | "android" | "samsung" | "safari-mac" | "firefox" | "other";

function detectBrowser(): Browser {
  const ua = navigator.userAgent;
  // iPadOS reports itself as Mac, but has touch
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/Edg\//.test(ua)) return "edge";
  if (/Firefox\//.test(ua)) return "firefox";
  if (/Chrome\//.test(ua)) return /Android/i.test(ua) ? "android" : "chrome";
  if (/Safari\//.test(ua) && /Macintosh/.test(ua)) return "safari-mac";
  return "other";
}

/** Manual install steps for when the browser hasn't offered its install prompt. */
const STEPS: Record<Browser, { intro: string; steps: React.ReactNode[] }> = {
  chrome: {
    intro: "Install Tabify from Chrome's menu:",
    steps: [
      <>Click the <b>⋮</b> menu at the top-right of Chrome</>,
      <>Choose <b>Cast, save and share</b> → <b>Install page as app…</b></>,
      <>Click <b>Install</b></>,
    ],
  },
  edge: {
    intro: "Install Tabify from Edge's menu:",
    steps: [
      <>Click the <b>⋯</b> menu at the top-right of Edge</>,
      <>Choose <b>Apps</b> → <b>Install this site as an app</b></>,
      <>Click <b>Install</b></>,
    ],
  },
  android: {
    intro: "Install Tabify from Chrome's menu:",
    steps: [
      <>Tap the <b>⋮</b> menu</>,
      <>Tap <b>Add to Home screen</b> or <b>Install app</b></>,
      <>Tap <b>Install</b></>,
    ],
  },
  samsung: {
    intro: "Install Tabify from Samsung Internet's menu:",
    steps: [
      <>Tap the <b>☰</b> menu</>,
      <>Tap <b>Add page to</b> → <b>Home screen</b></>,
      <>Tap <b>Add</b></>,
    ],
  },
  ios: {
    intro: "Add Tabify to your Home Screen in Safari:",
    steps: [
      <>Tap the <b>Share</b> button in Safari&apos;s toolbar</>,
      <>Choose <b>Add to Home Screen</b></>,
      <>Tap <b>Add</b></>,
    ],
  },
  "safari-mac": {
    intro: "Add Tabify to your Dock in Safari:",
    steps: [
      <>Open the <b>File</b> menu</>,
      <>Choose <b>Add to Dock…</b></>,
      <>Click <b>Add</b></>,
    ],
  },
  firefox: {
    intro: "Firefox on desktop can't install web apps.",
    steps: [<>Open this page in <b>Chrome</b> or <b>Edge</b> and click <b>Install app</b> again</>],
  },
  other: {
    intro: "Your browser didn't offer an install prompt.",
    steps: [
      <>Look for an <b>Install</b> or <b>Add to Home screen</b> option in the browser menu</>,
      <>Or open this page in <b>Chrome</b> or <b>Edge</b></>,
    ],
  },
};

/**
 * Header "Install app" button, visible unless already running as the installed app.
 * - When the browser has offered installation (Chrome / Edge / Android),
 *   clicking opens the browser's own install dialog (shared with InstallFab).
 * - Otherwise (browser not ready yet, iPhone/iPad, Safari, Firefox),
 *   clicking shows step-by-step instructions for that browser.
 */
export function InstallAppButton() {
  const { canInstall, isInstalled, isInstalling, promptInstall } = usePWAInstall();
  const [helpOpen, setHelpOpen] = React.useState(false);
  const [browser, setBrowser] = React.useState<Browser>("other");
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setBrowser(detectBrowser());
    setHydrated(true);
  }, []);

  const handleClick = async () => {
    if (!canInstall) {
      setHelpOpen(true); // browser hasn't offered installation: show manual steps
      return;
    }
    const outcome = await promptInstall();
    if (outcome === "accepted") {
      toast.success(`Installing ${APP_SHORT_NAME}`, {
        description: "You'll find it on your home screen in a moment.",
      });
    } else if (outcome === "unavailable") {
      setHelpOpen(true);
    }
  };

  if (!hydrated || isInstalled) return null;

  const { intro, steps } = STEPS[browser];

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={handleClick}
        disabled={isInstalling}
        aria-label={`Install ${APP_SHORT_NAME} app`}
      >
        {isInstalling ? <Loader2 className="animate-spin" /> : <Download />}
        <span className="hidden sm:inline">Install app</span>
      </Button>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Install Tabify</DialogTitle>
            <DialogDescription>{intro}</DialogDescription>
          </DialogHeader>
          <ol className="space-y-3 text-sm">
            {steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                  {i + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
          <DialogFooter>
            <p className="text-xs text-muted-foreground">
              Once installed, Tabify opens in its own window from your Start menu,
              desktop or home screen.
            </p>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
