import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  serverExternalPackages: ['ffmpeg-static', 'mongodb'],
  outputFileTracingIncludes: {
    '/api/v1/media/watermark': [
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
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      '@vibeloop/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
      '@': __dirname,
    };
    return config;
  },
};

export default nextConfig;
