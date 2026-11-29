import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ServicesProvider } from "@/components/ServicesProvider";
import { Navbar } from "@/components/Navbar";
import { TrustAndFooter } from "@/components/TrustAndFooter";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "CONNECTLN SERVICES · GET WORK DONE — Book Background-Checked Local Pros",
  description:
    "Book verified local professionals for Home Maintenance, Appliance Services, Deep Cleaning, Salon & Beauty, Home Healthcare, and Device & IT Setup across New York, Austin, San Francisco, and London.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen flex flex-col bg-white text-slate-900 font-sans antialiased">
        <ServicesProvider>
          <Navbar />
          <main className="flex-1 flex flex-col">{children}</main>
          <TrustAndFooter />
        </ServicesProvider>
      </body>
    </html>
  );
}
