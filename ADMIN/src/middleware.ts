import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isPublicRoute = createRouteMatcher(['/sign-in(.*)', '/sign-up(.*)']);

export default clerkMiddleware(async (auth, request) => {
  const { userId, getToken } = await auth();

  // If requesting a protected admin route
  if (!isPublicRoute(request)) {
    if (!userId) {
      const signInUrl = new URL('/sign-in', request.url);
      return NextResponse.redirect(signInUrl);
    }

    try {
      const token = await getToken();
      if (!token) {
        return new NextResponse(
          "Unauthorized: No valid session token.",
          { status: 401 }
        );
      }

      // Check user's role against the backend API (server-side session check)
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5005/api";
      const res = await fetch(`${apiUrl}/admin/check-role`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!res.ok) {
        return new NextResponse(
          "Forbidden: You do not have permission to access the Admin Portal.",
          { status: 403 }
        );
      }

      const data = await res.json();
      if (!data.success || !data.isAdmin) {
        console.warn(`[Admin Middleware] Access denied. Redirecting user to main app.`);
        const mainAppUrl = process.env.NEXT_PUBLIC_MAIN_APP_URL || "http://localhost:3000";
        return NextResponse.redirect(new URL(mainAppUrl));
      }
    } catch (error: any) {
      console.error("Authorization check failed in Admin middleware:", error);
      return new NextResponse(
        "Forbidden: Authorization check failed.",
        { status: 403 }
      );
    }
  }
});

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
};



