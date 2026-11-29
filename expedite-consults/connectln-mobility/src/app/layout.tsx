import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ConsultationProvider } from "@/components/ConsultationProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingWidgets } from "@/components/FloatingWidgets";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
});

export const metadata: Metadata = {
  title:
    "ConnectLn Global Mobility | Certified Global Talent & Immigration Advisory",
  description:
    "Certified Global Talent & Immigration Advisory (USA & International) headquartered in New York, NY with hubs in London, Toronto & Singapore. License No: US-DOL-2026-88412.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="min-h-screen flex flex-col bg-white text-slate-900 font-[family-name:var(--font-plus-jakarta)]">
        <ConsultationProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <FloatingWidgets />
        </ConsultationProvider>
      </body>
    </html>
  );
}
