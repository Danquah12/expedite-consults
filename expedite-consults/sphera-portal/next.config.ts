import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["localhost:3004", "127.0.0.1:3004", "192.168.61.1:3004", "192.168.61.1", "localhost", "127.0.0.1"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "utfs.io" },
      { protocol: "https", hostname: "uploadthing.com" },
      { protocol: "https", hostname: "image.mux.com" },
      { protocol: "https", hostname: "stream.mux.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  outputFileTracingExcludes: {
    "/*": [
      "./public/videos/**/*",
      "public/videos/**/*",
      "./public/uploads/**/*",
      "public/uploads/**/*",
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  async headers() {
    const frameCsp =
      "frame-src 'self' blob: data: https://connectln-devhub.vercel.app https://*.vercel.app https://www.youtube.com https://youtube.com https://www.youtube-nocookie.com https://www.facebook.com https://web.facebook.com https://m.facebook.com https://*.facebook.com https://fb.watch https://www.tiktok.com https://*.tiktok.com https://player.vimeo.com https://vimeo.com https://*.vimeo.com https://geo.dailymotion.com https://www.dailymotion.com https://*.dailymotion.com https://dmcdn.net https://*.dmcdn.net https://archive.org https://*.archive.org https://embed.ted.com https://www.ted.com https://*.ted.com https://makertube.net https://tilvids.com https://video.blender.org https://diode.zone https://spectra.video https://framatube.org https://peertube.tv https://*.peertube.tv https://tube.tchncs.de https://video.tedomum.net https://peertube.cpy.re https://tube.kockatoo.org https://fediverse.tv https://dalek.zone https://tube.fdn.fr https://peertube.linuxrocks.online https://videos.trom.tf https://peertube.social https://tube.sp-codes.de https://peertube.iriseden.eu https://video.ploud.fr https://tube.aquilenet.fr https://tube.p2p.legal https://video.antopie.org https://tube.nuagelibre.fr https://skeptikon.fr https://peertube.stream https://peer.tube https://share.tube https://peertube.co.uk https://conf.tube https://video.fosdem.org https://media.ccc.de https://tuhousing.vercel.app https://dstrike.app https://*.dstrike.app https://noctis.social https://*.noctis.social https://expedite-consults.vercel.app; object-src 'self' blob: data:;"
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: frameCsp,
          },
        ],
      },
      {
        source: "/",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
      {
        source: "/connectin",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
