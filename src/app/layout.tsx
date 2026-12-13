import type { Metadata, Viewport } from "next";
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
  themeColor: "#fafaf9",
  // Lets the phone layout reach the screen edges; bars add safe-area padding themselves.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full">
        <MotionProvider />
        <SessionProvider>
          <LooksProvider>
            <StoreProvider>{children}</StoreProvider>
          </LooksProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
