import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Instrument_Sans } from "next/font/google";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

const poster = Big_Shoulders({
  variable: "--font-poster",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "800", "900"],
});

const body = Instrument_Sans({
  variable: "--font-body",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "CREATORMATCH",
  description: "Stop choosing creators by followers. Start choosing them by fit.",
};

export const viewport: Viewport = {
  themeColor: "#1d1452",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${poster.variable} ${body.variable} h-full`}>
      <body className="min-h-full">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
