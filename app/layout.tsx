import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";

// Display: chunky, hand-painted-signboard energy. Body: Plus Jakarta Sans (made in Jakarta) for clean reading.
const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display", display: "swap" });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "KirimLah — send money home",
  description: "Phone-first remittance prototype: pay in ringgit, family receives taka in bKash in seconds.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101a3a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="font-sans antialiased">
        <StoreProvider>
          <main className="kl-shell mx-auto min-h-dvh w-full max-w-md">{children}</main>
        </StoreProvider>
      </body>
    </html>
  );
}
