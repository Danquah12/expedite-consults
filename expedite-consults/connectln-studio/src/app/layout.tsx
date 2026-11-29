import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ConnectLn Studio | Next-Gen Engineering & Digital Solutions",
  description:
    "ConnectLn Studio (studio.connectln.app) delivers Custom Software Development, Mobile Apps, Web Solutions, AI Integration, Digital Marketing, and Influencer Campaigns for US & Global enterprises.",
  keywords: [
    "ConnectLn Studio",
    "studio.connectln.app",
    "Custom Software Development",
    "Mobile App Engineering",
    "Web Solutions & SaaS",
    "AI & LLM Integration",
    "Performance Digital Marketing",
    "Influencer Campaigns",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#0B0D12] text-slate-100 antialiased selection:bg-[#3B6EF6]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
