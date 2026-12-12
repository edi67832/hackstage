import type { Metadata, Viewport } from "next";
import { Darker_Grotesque, Hanken_Grotesk } from "next/font/google";
import { SessionProvider } from "@/lib/session";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

const casting = Darker_Grotesque({
  variable: "--font-casting",
  subsets: ["latin", "latin-ext"],
});

const text = Hanken_Grotesk({
  variable: "--font-text",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "CREATORMATCH",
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
          <StoreProvider>{children}</StoreProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
