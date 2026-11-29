import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'ConnectLn Fetch — Multi-Segment Download Manager & Cloud Vault',
  description:
    'ConnectLn Fetch 1.0 multi-segment desktop download accelerator with live segment telemetry and integrated ConnectLn Cloud Vault (fetch.connectln.app).',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased font-sans overflow-hidden">{children}</body>
    </html>
  );
}
