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

  if (!userId) {
    console.log('[Clerk Middleware] protectRoute: UNAUTHORIZED access attempt!');
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  // Self-healing database user sync — only calls Clerk API when needed
  try {
    const UserModel = mongoose.model('User');
    const ProfileModel = mongoose.model('Profile');

    // Fast path: user found by clerkUserId — no Clerk API call needed
    const userByClerkId = await UserModel.findOne({ clerkUserId: userId });
    if (!userByClerkId) {
      // Slow path: fetch from Clerk to create or heal the record
      const clerkUser = await clerkClient.users.getUser(userId);
      const email = clerkUser.emailAddresses?.[0]?.emailAddress || '';
      const firstName = clerkUser.firstName || '';
      const lastName = clerkUser.lastName || '';
      const fullName = `${firstName} ${lastName}`.trim();

      const userByEmail = email ? await UserModel.findOne({ email }) : null;

      if (!userByEmail) {
        console.log(`[Self-healing] User ${userId} not found in MongoDB. Creating...`);

        // Generate a unique username
        let baseName = firstName ? firstName.toLowerCase().replace(/[^a-z0-9_]/g, '') : 'user';
        if (!baseName && email) {
          baseName = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '');
        }

        let isUnique = false;
        let newUsername = '';
        let attempts = 0;
        while (!isUnique && attempts < 10) {
          const randomDigits = Math.floor(Math.random() * 900000) + 100000;
          newUsername = `${baseName}_${randomDigits}`;
          const exactUsername = String(newUsername);
          const existing = await ProfileModel.findOne({ username: exactUsername }).collation({ locale: 'en', strength: 2 });
          if (!existing) isUnique = true;
          attempts++;
        }

        // Upsert to prevent E11000 race conditions
        await UserModel.findOneAndUpdate(
          { $or: [{ clerkUserId: userId }, ...(email ? [{ email }] : [])] },
          { $setOnInsert: { clerkUserId: userId, email, firstName, lastName, avatarUrl: clerkUser.imageUrl || '', username: newUsername } },
          { upsert: true, new: true }
        );
        await ProfileModel.findOneAndUpdate(
          { $or: [{ userId }, ...(email ? [{ email }] : [])] },
          { $setOnInsert: { userId, name: fullName, username: newUsername, email: email || '' } },
          { upsert: true, new: true }
        );
        console.log(`[Self-healing] Successfully upserted user and profile for Clerk ID: ${userId}`);
      } else {
        // User exists by email but missing clerkUserId — backfill it
        await UserModel.findByIdAndUpdate(userByEmail._id, { $set: { clerkUserId: userId } });
        console.log(`[Self-healing] Backfilled clerkUserId for existing user with email: ${email}`);
      }
    }
  } catch (error) {
    console.error('[Self-healing] Error syncing user details from Clerk:', error);
  }

  next();
};
