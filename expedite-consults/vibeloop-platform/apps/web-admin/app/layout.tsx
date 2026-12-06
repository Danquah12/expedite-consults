import React from 'react';
import type { Viewport } from 'next';
import { BRAND_CONFIG } from '@vibeloop/shared';
import './responsive.css';
import { GlobalPlatformBackgroundShell } from './components/PlatformBackgroundPicker';
import { GlobalCountryLanguageShell } from './components/GlobalCountryLanguageShell';
import { PlatformVisitTracker } from './components/PlatformVisitTracker';

export const metadata = {
  title: `${BRAND_CONFIG.appName} — Web Viewer & Admin Console`,
  description: BRAND_CONFIG.tagline,
  applicationName: BRAND_CONFIG.appName,
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: BRAND_CONFIG.appName,
    statusBarStyle: 'black-translucent' as const,
  },
  formatDetection: { telephone: false },
  other: { google: 'notranslate' },
};

// Phones: real device width, no accidental zoom-out, draws under notches (safe-area handled in CSS)
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#10131D',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" translate="no" className="notranslate" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        style={{
          margin: 0,
          backgroundColor: BRAND_CONFIG.colors.background,
          color: BRAND_CONFIG.colors.textPrimary,
          fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        }}
      >
        <GlobalPlatformBackgroundShell />
        <GlobalCountryLanguageShell />
        <PlatformVisitTracker />
        <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
      </body>
    </html>
  );
}
