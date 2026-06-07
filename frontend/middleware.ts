import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)'
]);

export default clerkMiddleware(async (auth, req) => {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' https://*.clerk.accounts.dev https://clerk.codeyx.com https://pagead2.googlesyndication.com https://adservice.google.com https://vitals.vercel-insights.com;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    img-src 'self' data: blob: https://img.clerk.com https://res.cloudinary.com https://avatars.githubusercontent.com https://images.unsplash.com https://pagead2.googlesyndication.com https://adservice.google.com;
    font-src 'self' https://fonts.gstatic.com;
    connect-src 'self' https://*.clerk.accounts.dev https://clerk.codeyx.com https://api.codeyx.com http://localhost:5005 ws://localhost:5005 wss://api.codeyx.com https://codeyx-web.onrender.com wss://codeyx-web.onrender.com https://pagead2.googlesyndication.com https://*.google.com https://vitals.vercel-insights.com;
    frame-src 'self' https://*.clerk.accounts.dev https://clerk.codeyx.com https://googleads.g.doubleclick.net https://*.google.com https://*.googlesyndication.com;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    upgrade-insecure-requests;
  `.replace(/\s{2,}/g, ' ').trim();

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', cspHeader);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set('Content-Security-Policy', cspHeader);
  response.headers.set('x-nonce', nonce);
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');

  if (isProtectedRoute(req)) (await auth()).protect();

  return response;
});

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
};
