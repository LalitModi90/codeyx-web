import { clerkMiddleware, getAuth } from '@clerk/express';
import { createClerkClient } from '@clerk/backend';
import mongoose from 'mongoose';

const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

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
export const protectRoute = async (req: any, res: any, next: any) => {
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

  // Self-healing database user creation
  try {
    const UserModel = mongoose.model('User');
    const ProfileModel = mongoose.model('Profile');
    
    let userExists = await UserModel.findOne({ clerkUserId: userId });
    if (!userExists) {
      console.log(`[Self-healing] User ${userId} not found in MongoDB. Fetching details from Clerk API...`);
      const clerkUser = await clerkClient.users.getUser(userId);
      const email = clerkUser.emailAddresses?.[0]?.emailAddress || '';
      const firstName = clerkUser.firstName || '';
      const lastName = clerkUser.lastName || '';
      const fullName = `${firstName} ${lastName}`.trim();
      
      // Generate base name for username
      let baseName = firstName ? firstName.toLowerCase().replace(/[^a-z0-9_]/g, '') : 'user';
      if (!baseName && email) {
        baseName = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '');
      }

      // Ensure uniqueness
      let isUnique = false;
      let newUsername = '';
      let attempts = 0;
      while (!isUnique && attempts < 10) {
        const randomDigits = Math.floor(Math.random() * 900000) + 100000;
        newUsername = `${baseName}_${randomDigits}`;
        const existing = await ProfileModel.findOne({ username: { $regex: new RegExp(`^${newUsername}$`, 'i') } });
        if (!existing) isUnique = true;
        attempts++;
      }

      await UserModel.create({
        clerkUserId: userId,
        email: email,
        firstName,
        lastName,
        avatarUrl: clerkUser.imageUrl || '',
        username: newUsername,
      });

      await ProfileModel.create({
        userId: userId,
        name: fullName,
        username: newUsername,
        email: email || '',
      });

      console.log(`[Self-healing] Successfully created user and profile for Clerk ID: ${userId}`);
    }
  } catch (error) {
    console.error('[Self-healing] Error syncing user details from Clerk:', error);
  }

  next();
};
