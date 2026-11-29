import type { Metadata } from "next";
import "./globals.css";
import { ConnectLnProvider } from "@/components/ConnectLnContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  metadataBase: new URL("https://social.connectln.app"),
  title: "ConnectLn Social — Connect, Share & Discover",
  description:
    "Modern editorial social community for builders, designers, and global innovators at social.connectln.app.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-white text-[#0F172A] antialiased">
        <ConnectLnProvider>
          <AppShell>{children}</AppShell>
        </ConnectLnProvider>
      </body>
    </html>
  );
}
