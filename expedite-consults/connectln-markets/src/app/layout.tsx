import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ConnectLn Markets AI | World Markets Quantitative Terminal",
  description:
    "Institutional World Markets Quantitative Terminal (markets.connectln.app) covering US, Europe, UK, APAC, FX & Commodities, and Crypto with multi-currency portfolio & AI forecasting.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#090E1A] text-slate-100 antialiased selection:bg-[#38BDF8]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
