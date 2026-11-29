import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { DeveloperAssistAgent } from "@/components/DeveloperAssistAgent";

export const metadata: Metadata = {
  title: "AXIOM Mobile | Mobile AppSec SAST/DAST & Reverse Engineering",
  description: "Next-generation Mobile Application Security Testing with MobSF decompiler, Frida dynamic hooking, and OWASP MASVS compliance.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen flex flex-col antialiased">
        <Navbar />
        <main className="flex-1">
          {children}
        </main>
        <Footer />
        <DeveloperAssistAgent />
      </body>
    </html>
  );
}
