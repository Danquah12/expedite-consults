import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['ffmpeg-static', 'mongodb'],
  outputFileTracingIncludes: {
    '/api/v1/media/watermark': [
      './node_modules/ffmpeg-static/**/*',
      '../../node_modules/ffmpeg-static/**/*',
    ],
    '/api/v1/social/publish': [
      './node_modules/ffmpeg-static/**/*',
      '../../node_modules/ffmpeg-static/**/*',
    ],
    '/api/v1/og/podcast/[id]': [
      './node_modules/ffmpeg-static/**/*',
      '../../node_modules/ffmpeg-static/**/*',
    ],
    '/api/v1/og/[id]': [
      './node_modules/ffmpeg-static/**/*',
      '../../node_modules/ffmpeg-static/**/*',
    ],
    '/api/v1/ai/originals-studio': [
      './node_modules/ffmpeg-static/**/*',
      '../../node_modules/ffmpeg-static/**/*',
    ],
  },
  experimental: {
    externalDir: true,
  },
  async headers() {
    const privateNoStore = [
      { key: 'Cache-Control', value: 'private, no-store, no-cache, must-revalidate, max-age=0' },
      { key: 'Pragma', value: 'no-cache' },
      { key: 'Vary', value: 'Cookie' },
    ];
    return [
      { source: '/api/v1/auth', headers: privateNoStore },
      { source: '/api/v1/feed', headers: privateNoStore },
      { source: '/api/v1/live', headers: privateNoStore },
      { source: '/api/v1/invites', headers: privateNoStore },
      { source: '/api/v1/notifications', headers: privateNoStore },
      { source: '/api/v1/users/:path*', headers: privateNoStore },
      { source: '/api/v1/analytics', headers: privateNoStore },
      { source: '/api/v1/drafts', headers: privateNoStore },
      { source: '/api/v1/playlists', headers: privateNoStore },
      { source: '/api/v1/podcasts', headers: privateNoStore },
      { source: '/api/v1/presentations', headers: privateNoStore },
      { source: '/api/v1/presentations/:path*', headers: privateNoStore },
      { source: '/api/v1/admin/:path*', headers: privateNoStore },
    ];
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      canvas: false,
      '@vibeloop/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
      '@': __dirname,
    };
    return config;
  },
};

export default nextConfig;
