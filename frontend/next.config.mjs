/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'img.clerk.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' }
    ]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()'
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.clerk.accounts.dev https://clerk.codeyx.com https://pagead2.googlesyndication.com https://adservice.google.com; connect-src 'self' https://*.clerk.accounts.dev https://clerk.codeyx.com https://api.codeyx.com http://localhost:5005 ws://localhost:5005 wss://api.codeyx.com https://codeyx-web.onrender.com wss://codeyx-web.onrender.com https://pagead2.googlesyndication.com https://*.google.com https://vitals.vercel-insights.com; img-src 'self' data: blob: https://img.clerk.com https://res.cloudinary.com https://avatars.githubusercontent.com https://images.unsplash.com https://pagead2.googlesyndication.com https://adservice.google.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; frame-src 'self' https://*.clerk.accounts.dev https://clerk.codeyx.com https://googleads.g.doubleclick.net https://*.google.com https://*.googlesyndication.com; object-src 'none'; base-uri 'self'; form-action 'self';"
          }
        ]
      }
    ];
  }
};
export default nextConfig;
