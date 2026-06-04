import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from './models/user.model';
import { Profile } from './models/profile.model';

dotenv.config();

const runSync = async () => {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGODB_URI as string);
    console.log('Connected!');

    const profiles = await Profile.find({});
    console.log(`Total profiles found: ${profiles.length}`);

    let updatedUsers = 0;
    let updatedProfiles = 0;

    for (const profile of profiles) {
      if (!profile.userId) continue;
      const user = await User.findOne({ clerkUserId: profile.userId });
      if (!user) {
        console.log(`⚠️ User not found for profile.userId: ${profile.userId}`);
        continue;
      }

      // Check if usernames don't match
      if (user.username !== profile.username) {
        console.log(`Mismatch for user ${profile.userId}: User.username="${user.username}", Profile.username="${profile.username}"`);
        
        // Let's decide which one is the correct one.
        // If Profile.username is empty, update it from User.username
        if (!profile.username && user.username) {
          console.log(`Updating Profile.username to "${user.username}"`);
          profile.username = user.username;
          await profile.save();
          updatedProfiles++;
        }
        // If User.username is empty, or if Profile.username exists and is different, make them match
        else if (profile.username && user.username !== profile.username) {
          console.log(`Updating User.username to match Profile.username: "${profile.username}"`);
          user.username = profile.username;
          await user.save();
          updatedUsers++;
        }
      }
    }

    console.log(`✅ Done! Updated ${updatedUsers} Users and ${updatedProfiles} Profiles.`);
    await mongoose.disconnect();
  } catch (error) {
    console.error('Error during runSync:', error);
  }
};

runSync();
