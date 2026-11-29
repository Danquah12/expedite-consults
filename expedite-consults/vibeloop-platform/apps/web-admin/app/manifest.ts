import type { MetadataRoute } from 'next';

// Lets Android (Chrome) and iOS (Safari → Add to Home Screen) install VibeLoop like a native app
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'VibeLoop',
    short_name: 'VibeLoop',
    description: 'Watch & create short videos, duets and live TV on VibeLoop',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#09090B',
    theme_color: '#09090B',
    icons: [
      { src: '/icon', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
    ],
  };
}
