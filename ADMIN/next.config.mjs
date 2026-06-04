/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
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
            value: 'DENY' // Force full frame protection on Admin Dashboard
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'same-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()'
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.clerk.accounts.dev https://clerk.codeyx.com; connect-src 'self' https://*.clerk.accounts.dev https://clerk.codeyx.com https://api.codeyx.com http://localhost:5005 ws://localhost:5005 wss://api.codeyx.com https://vitals.vercel-insights.com; img-src 'self' data: blob: https://img.clerk.com https://res.cloudinary.com https://avatars.githubusercontent.com; style-src 'self' 'unsafe-inline'; font-src 'self'; frame-src 'self' https://*.clerk.accounts.dev https://clerk.codeyx.com; object-src 'none'; base-uri 'self'; form-action 'self';"
          }
        ]
      }
    ];
  }
};

export default nextConfig;
