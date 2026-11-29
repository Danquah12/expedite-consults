import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ConsultationProvider } from "@/components/ConsultationContext";
import { ConsultationModal } from "@/components/ConsultationModal";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "ConnectLn Shield | Cyber Security & Secure Software Engineering (USA & Global)",
  description:
    "Protect your enterprise and build software that stays secure. Managed cyber security, manual VAPT, SOC 2 Type II / HIPAA / ISO 27001, GDPR & CCPA compliance, 24/7 incident response, and DevSecOps globally.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#07101E] text-slate-900">
        <ConsultationProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <ConsultationModal />
        </ConsultationProvider>
      </body>
    </html>
  );
}
