import { Request, Response, NextFunction } from 'express';
import { User } from '../models/user.model';
import { clerkClient } from '@clerk/express';

/**
 * Helper to fetch or sync user from Clerk/DB
 */
const getAuthenticatedUser = async (req: Request) => {
  const userId = (req as any).auth?.userId;
  if (!userId) return null;

  let user = await User.findOne({ clerkUserId: userId });
  if (!user) {
    try {
      // Sync user from Clerk to MongoDB if they exist on Clerk but not in MongoDB yet
      const clerkUser = await clerkClient.users.getUser(userId);
      const email = clerkUser.emailAddresses?.[0]?.emailAddress?.toLowerCase()?.trim();
      if (email) {
        user = await User.create({
          clerkUserId: userId,
          email,
          firstName: clerkUser.firstName || '',
          lastName: clerkUser.lastName || '',
          username: clerkUser.username || undefined,
          avatarUrl: clerkUser.imageUrl || '',
          role: 'user', // Default to normal user
        });
      }
    } catch (err: any) {
      console.error(`[AdminGuard] Error syncing user from Clerk:`, err.message);
    }
  }
  return user;
};

/**
 * requireAdmin - Protects endpoints, allowing only admin or super_admin
 */
export const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Unauthorized: No valid session' });
    }

    if (user.role !== 'admin' && user.role !== 'super_admin') {
      console.warn(`[AdminGuard] ❌ User ${user.clerkUserId} (role: ${user.role}) denied access to Admin endpoint`);
      return res.status(403).json({ success: false, message: 'Forbidden: Admin access required' });
    }

    console.log(`[AdminGuard] ✅ Admin access granted to: ${user.clerkUserId} (role: ${user.role})`);
    next();
  } catch (err: any) {
    console.error('[AdminGuard] ❌ Error in requireAdmin:', err.message);
    return res.status(500).json({ success: false, message: 'Internal server error during role validation' });
  }
};

/**
 * requireSuperAdmin - Protects endpoints, allowing only super_admin
 */
export const requireSuperAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Unauthorized: No valid session' });
    }

    if (user.role !== 'super_admin') {
      console.warn(`[AdminGuard] ❌ User ${user.clerkUserId} (role: ${user.role}) denied access to Super Admin endpoint`);
      return res.status(403).json({ success: false, message: 'Forbidden: Super Admin access required' });
    }

    console.log(`[AdminGuard] ✅ Super Admin access granted to: ${user.clerkUserId}`);
    next();
  } catch (err: any) {
    console.error('[AdminGuard] ❌ Error in requireSuperAdmin:', err.message);
    return res.status(500).json({ success: false, message: 'Internal server error during role validation' });
  }
};
