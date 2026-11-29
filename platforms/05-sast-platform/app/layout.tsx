import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { DeveloperAssistAgent } from "@/components/DeveloperAssistAgent";
import TwoFactorAuthGate from "@/components/auth/TwoFactorAuthGate";

export const metadata: Metadata = {
  title: "XTRIKE SAST Desk | Proof-Driven Finding Validation & Hybrid AST Engine",
  description:
    "Deterministic XTRIKE SAST finding validation combining AST taint analysis, controlled runtime verification, XTRIKE-Solver security claims, and OWASP/CWE/NVD reference catalog.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Newsreader:opsz,wght@6..72,500;6..72,600;6..72,700&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <TwoFactorAuthGate>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <DeveloperAssistAgent />
        </TwoFactorAuthGate>
      </body>
    </html>
  );
}
