import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Offline · Tabify",
};

/**
 * Shown by the service worker (public/sw.js) when a page is opened offline
 * and no cached copy exists. Kept static: no data fetching, works without the network.
 */
export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="items-center">
          <div className="mx-auto mb-2 flex size-14 items-center justify-center rounded-full bg-muted">
            <WifiOff className="size-7 text-muted-foreground" />
          </div>
          <CardTitle className="text-xl">You&apos;re offline</CardTitle>
          <CardDescription>
            Tabify needs an internet connection to load reports and save HSN
            codes. Check your connection and try again.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Plain link: works even if no JavaScript is cached */}
          <Button asChild className="w-full">
            <a href="/">Try again</a>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
