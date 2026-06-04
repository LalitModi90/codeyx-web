import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import { User } from './models/user.model';
import { Profile } from './models/profile.model';

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI as string);
    const users = await User.find({});
    const profiles = await Profile.find({});
    
    console.log(`TOTAL_USERS: ${users.length}`);
    console.log(`TOTAL_PROFILES: ${profiles.length}`);
    
    console.log('\n--- USERS IN DATABASE ---');
    for (const u of users) {
      const p = profiles.find(profile => profile.userId === u.clerkUserId);
      console.log(`Clerk ID: ${u.clerkUserId} | Name: ${u.firstName} ${u.lastName} | Email: ${u.email} | Profile Email: ${p ? p.email : 'No Profile'}`);
    }
    
    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
};

run();
