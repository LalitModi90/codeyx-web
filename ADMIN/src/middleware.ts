import { clerkMiddleware, createRouteMatcher, clerkClient } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isPublicRoute = createRouteMatcher(['/sign-in(.*)', '/sign-up(.*)']);
const ADMIN_WHITELIST = ['lalitkumargeloth16@gmail.com'];

export default clerkMiddleware(async (auth, request) => {
  const { userId } = await auth();

  // If requesting a protected admin route
  if (!isPublicRoute(request)) {
    if (!userId) {
      const signInUrl = new URL('/sign-in', request.url);
      return NextResponse.redirect(signInUrl);
    }

    try {
      // Fetch user email server-side via Clerk API
      const client = await clerkClient();
      const user = await client.users.getUser(userId);
      const email = user.emailAddresses?.[0]?.emailAddress?.toLowerCase()?.trim();

      if (!email || !ADMIN_WHITELIST.includes(email)) {
        return new NextResponse(
          "Forbidden: You do not have permission to access the Admin Portal.",
          { status: 403 }
        );
      }
    } catch (error: any) {
      console.error("Authorization check failed in Admin middleware:", error);
      return new NextResponse(
        "Authorization check failed. Please log in again.",
        { status: 401 }
      );
    }
  }
});

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
};



