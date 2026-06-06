import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { Profile } from '../src/models/profile.model';
import { User } from '../src/models/user.model';

dotenv.config({ path: path.join(__dirname, '../.env') });

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is not defined in env');
    return;
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  try {
    const users = await User.find({}).lean();
    console.log('Total users in DB:', users.length);
    console.log('All Users:', users.map(u => ({ id: u._id, clerkUserId: u.clerkUserId, username: u.username, role: u.role })));

    const profiles = await Profile.find({}).lean();
    console.log('Total profiles in DB:', profiles.length);
    for (const p of profiles) {
      console.log('Profile:', {
        userId: p.userId,
        username: p.username,
        name: p.name,
        college: p.college,
        degree: p.degree,
        branch: p.branch,
        skillsCount: p.skills?.length || 0,
      });
    }
  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
}

main();
