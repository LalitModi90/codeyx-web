import mongoose from 'mongoose';
import { Profile } from '../models/profile.model';
import { User } from '../models/user.model';
import { createClerkClient } from '@clerk/backend';
import fs from 'fs';
import path from 'path';

const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

const logDebug = (msg: string) => {
  try {
    const logPath = path.join(process.cwd(), 'sync_debug.log');
    fs.appendFileSync(logPath, `${new Date().toISOString()} - ${msg}\n`);
  } catch (e) {
    console.error(e);
  }
};

const syncAllClerkUsers = async () => {
  try {
    logDebug('🔄 Starting Clerk to MongoDB sync...');
    const result = await clerkClient.users.getUserList({
      limit: 100,
    });
    
    logDebug(`Clerk API result type: ${typeof result}, isArray: ${Array.isArray(result)}`);
    
    // Support both array and object formats depending on Clerk Backend version
    let clerkUsers: any[] = [];
    if (Array.isArray(result)) {
      clerkUsers = result;
    } else if (result && typeof result === 'object' && Array.isArray((result as any).data)) {
      clerkUsers = (result as any).data;
    } else if (result && typeof result === 'object') {
      // Try to extract users from key values
      const possibleArray = Object.values(result).find(val => Array.isArray(val));
      if (possibleArray) {
        clerkUsers = possibleArray as any[];
      } else {
        clerkUsers = [result]; // fallback if single user object
      }
    }

    logDebug(`Resolved clerkUsers count: ${clerkUsers.length}`);
    let createdCount = 0;
    
    for (const clerkUser of clerkUsers) {
      if (!clerkUser || !clerkUser.id) {
        logDebug(`Skipping invalid clerkUser object: ${JSON.stringify(clerkUser)}`);
        continue;
      }
      
      const userId = clerkUser.id;
      let userExists = await User.findOne({ clerkUserId: userId });
      let profileExists = await Profile.findOne({ userId: userId });
      
      if (!userExists || !profileExists) {
        logDebug(`[Startup Sync] Missing User/Profile for Clerk ID ${userId}. Syncing...`);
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
          const existing = await Profile.findOne({ username: { $regex: new RegExp(`^${newUsername}$`, 'i') } });
          if (!existing) isUnique = true;
          attempts++;
        }

        if (!userExists) {
          logDebug(`[Startup Sync] Creating User record for Clerk ID ${userId}...`);
          await User.create({
            clerkUserId: userId,
            email: email,
            firstName,
            lastName,
            avatarUrl: clerkUser.imageUrl || '',
            username: newUsername,
          });
        }

        if (!profileExists) {
          logDebug(`[Startup Sync] Creating Profile record for Clerk ID ${userId}...`);
          await Profile.create({
            userId: userId,
            name: fullName,
            username: newUsername,
            email: email || '',
          });
        }
        
        createdCount++;
      }
    }
    
    logDebug(`✅ Clerk sync complete: imported ${createdCount} missing users to MongoDB.`);
  } catch (error: any) {
    logDebug(`⚠️ Error during Clerk to MongoDB sync: ${error.message}\nStack: ${error.stack}`);
  }
};

const syncProfileEmails = async () => {
  try {
    console.log('🔄 Starting one-time profile email synchronization migration...');
    const profilesToUpdate = await Profile.find({
      $or: [
        { email: { $exists: false } },
        { email: null },
        { email: '' }
      ]
    });
    
    console.log(`Found ${profilesToUpdate.length} profiles with missing email address.`);
    let updatedCount = 0;
    
    for (const profile of profilesToUpdate) {
      if (!profile.userId) continue;
      const user = await User.findOne({ clerkUserId: profile.userId });
      if (user && user.email) {
        profile.email = user.email;
        await profile.save();
        updatedCount++;
      }
    }
    
    console.log(`✅ Successfully synced ${updatedCount} profiles with email addresses from User model.`);
  } catch (error) {
    console.error('⚠️ Error during profile email migration:', error);
  }
};

const syncProfileUsernames = async () => {
  try {
    logDebug('🔄 Starting profile username synchronization migration...');
    const testProfile = await Profile.findOne({ userId: 'user_3EeqDtUU9MIiq7YlAQILLfhZ6OV' });
    logDebug(`[Debug Profile] Profile for user_3EeqDtUU9MIiq7YlAQILLfhZ6OV: ${JSON.stringify(testProfile)}`);
    const profilesToUpdate = await Profile.find({
      $or: [
        { username: { $exists: false } },
        { username: null },
        { username: '' }
      ]
    });
    
    logDebug(`Found ${profilesToUpdate.length} profiles with missing username.`);
    let updatedCount = 0;
    
    for (const profile of profilesToUpdate) {
      if (!profile.userId) continue;
      const user = await User.findOne({ clerkUserId: profile.userId });
      if (user && user.username) {
        profile.username = user.username;
        if (!profile.name && (user.firstName || user.lastName)) {
          profile.name = `${user.firstName || ''} ${user.lastName || ''}`.trim();
        }
        await profile.save();
        updatedCount++;
      }
    }
    
    logDebug(`✅ Successfully synced ${updatedCount} profiles with usernames.`);
  } catch (error) {
    logDebug(`⚠️ Error during profile username migration: ${error}`);
  }
};

const syncUserUsernamesToProfile = async () => {
  try {
    logDebug('🔄 Synchronizing User collection usernames to match Profile collection usernames...');
    const profiles = await Profile.find({});
    let updatedCount = 0;
    
    for (const profile of profiles) {
      if (!profile.userId || !profile.username) continue;
      const user = await User.findOne({ clerkUserId: profile.userId });
      if (user && user.username !== profile.username) {
        logDebug(`Syncing username for ${profile.userId}: changing User username from "${user.username}" to "${profile.username}"`);
        user.username = profile.username;
        await user.save();
        updatedCount++;
      }
    }
    logDebug(`✅ Successfully matched ${updatedCount} User usernames with their Profile usernames.`);
  } catch (error) {
    logDebug(`⚠️ Error matching User usernames to Profile: ${error}`);
  }
};

export const connectDB = async () => {
  try {
    const connectionInstance = await mongoose.connect(process.env.MONGODB_URI as string);
    console.log(`\n MongoDB connected !! DB HOST: ${connectionInstance.connection.host}`);
    await syncAllClerkUsers();
    await syncProfileEmails();
    await syncProfileUsernames();
    await syncUserUsernamesToProfile();
  } catch (error) {
    console.error('⚠️ MONGODB connection FAILED (running without MongoDB): ', error);
  }
};
