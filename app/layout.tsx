import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { NetworkStatus } from "@/components/network-status";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { InstallFab } from "@/components/install-fab";
import {
  APP_DESCRIPTION,
  APP_SHORT_NAME,
  captureInstallPromptScript,
} from "@/lib/pwa";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sales Report Manager",
  description: APP_DESCRIPTION,
  applicationName: APP_SHORT_NAME,
  // iPhone / iPad "Add to Home Screen"
  appleWebApp: {
    capable: true,
    title: APP_SHORT_NAME,
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  // Colors the browser / installed-app title bar to match the page
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: next-themes sets the theme class before React hydrates
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Catch the browser's install event even if it fires before React loads */}
        <script dangerouslySetInnerHTML={{ __html: captureInstallPromptScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          {/* Follows the active theme (see components/ui/sonner.tsx) */}
          <Toaster richColors position="top-right" />
          <NetworkStatus />
          <ServiceWorkerRegister />
          <InstallFab />
        </ThemeProvider>
      </body>
    </html>
  );
}
