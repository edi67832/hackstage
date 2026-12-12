import type { Metadata, Viewport } from "next";
import { Anybody, Hanken_Grotesk } from "next/font/google";
import { LooksProvider } from "@/lib/looks";
import { SessionProvider } from "@/lib/session";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

// The display face has a width axis. Names get wider the better they fit (see .by-fit in globals.css).
const casting = Anybody({
  variable: "--font-casting",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

const text = Hanken_Grotesk({
  variable: "--font-text",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "CreatorMatch: cast creators by fit",
  description: "Stop choosing creators by followers. Start choosing them by fit.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  // Lets the phone layout reach the screen edges; bars add safe-area padding themselves.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${casting.variable} ${text.variable} h-full`}>
      <body className="min-h-full">
        <SessionProvider>
          <LooksProvider>
            <StoreProvider>{children}</StoreProvider>
          </LooksProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
