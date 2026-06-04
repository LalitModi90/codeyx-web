import { clerkMiddleware, getAuth } from '@clerk/express';

let clerkMiddlewareInstance: any = null;

// Middleware to parse Clerk tokens and add auth state to the request.
// NOTE: In @clerk/express v2.x, req.auth is a *function* (not a plain object).
// We normalize it to a plain object here so that all controllers can safely
// use `(req as any).auth?.userId` without changes.
export const withClerkAuth = (req: any, res: any, next: any) => {
  if (!clerkMiddlewareInstance) {
    console.log('[Clerk Middleware] Lazy initializing clerkMiddleware...');
    clerkMiddlewareInstance = clerkMiddleware();
  }
  return clerkMiddlewareInstance(req, res, () => {
    // Normalize: resolve req.auth from function to plain object (v2.x compat)
    try {
      const authData = getAuth(req);
      req.auth = authData;
    } catch {
      req.auth = {};
    }
    next();
  });
};

// Custom protect route to safely check req.auth
export const protectRoute = (req: any, res: any, next: any) => {
  const userId = req.auth?.userId;

  console.log('[Clerk Middleware] protectRoute check:', {
    hasAuth: !!req.auth,
    userId,
    hasToken: !!req.headers.authorization,
    authHeader: req.headers.authorization ? (req.headers.authorization.substring(0, 20) + '...') : 'none'
  });

  if (!userId) {
    console.log('[Clerk Middleware] protectRoute: UNAUTHORIZED access attempt!');
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  next();
};
