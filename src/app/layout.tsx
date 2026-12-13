import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { MotionProvider } from "@/components/MotionProvider";
import { LooksProvider } from "@/lib/looks";
import { SessionProvider } from "@/lib/session";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "CREATORMATCH",
  description: "Stop choosing creators by followers. Start choosing them by fit.",
};

export const viewport: Viewport = {
  themeColor: "#f4f8fc",
  // Lets the phone layout reach the screen edges; bars add safe-area padding themselves.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full">
        <Suspense fallback={null}>
          <MotionProvider />
        </Suspense>
        <SessionProvider>
          <LooksProvider>
            <StoreProvider>{children}</StoreProvider>
          </LooksProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
