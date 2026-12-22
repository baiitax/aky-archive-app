import type { NextConfig } from 'next';

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "media-src 'self' blob: data: https://*.supabase.co https:",
  "frame-src 'self' blob: https://www.google.com https://maps.google.com https://www.youtube.com https://www.youtube-nocookie.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), fullscreen=(self)' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  { key: 'Content-Security-Policy', value: csp },
];

const nextConfig: NextConfig = {
  // TypeScript is verified as a dedicated standalone gate (`npm run typecheck` -> `tsc --noEmit`).
  // Keeping Next's internal `tsc` fork enabled alongside Turbopack on 2GB RAM exhausts memory and stalls the build.
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  experimental: {
    cpus: 1,
    workerThreads: false,
    proxyClientMaxBodySize: '50mb',
    serverActions: {
      bodySizeLimit: '32mb',
    },
  },
  staticPageGenerationTimeout: 180,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    // Literal HTTP 301 redirects via explicit `statusCode: 301`. All 127 legacy `.php` paths (incl. `?id=N`)
    // are handled in src/proxy.ts exporting `proxy`.
    return [
      { source: '/index', destination: '/', statusCode: 301 },
      { source: '/project-tracker', destination: '/projects', statusCode: 301 },
      { source: '/project-tracker.php', destination: '/projects', statusCode: 301 },
      { source: '/about-us', destination: '/kano/about-kano', statusCode: 301 },
    ];
  },
};

export default nextConfig;
