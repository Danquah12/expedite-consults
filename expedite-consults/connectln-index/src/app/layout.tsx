import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { ToastProvider } from "@/components/ToastProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ConnectLn OpenIndex — Find Open Datasets & Copy Magnet Links",
  description:
    "Instantly search curated public metadata on ConnectLn OpenIndex (index.connectln.app) and copy standards-compliant magnet links for open-source, Creative Commons, and public-domain releases.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="magnet-canvas-bg min-h-screen font-sans antialiased text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-100 flex flex-col">
        <ToastProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-[#1E2634]/80 bg-[#070B10]/80 py-8 mt-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
              <div className="flex items-center gap-2.5">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
                <span>
                  ConnectLn OpenIndex · index.connectln.app · Curated Open-Source, Creative Commons &amp; Public Domain Metadata
                </span>
              </div>
              <div className="flex items-center gap-5">
                <a
                  href="/search"
                  className="hover:text-cyan-300 transition-colors"
                >
                  Browse Index
                </a>
                <a
                  href="/about"
                  className="hover:text-cyan-300 transition-colors"
                >
                  About &amp; Safety
                </a>
              </div>
            </div>
          </footer>
        </ToastProvider>
      </body>
    </html>
  );
}
