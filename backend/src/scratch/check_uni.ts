import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import { Profile } from '../models/profile.model';
import { University } from '../models/university.model';
import { User } from '../models/user.model';

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI as string);
    console.log('Connected to DB');

    const profiles = await Profile.find({ college: { $exists: true } });
    console.log('Profiles with college info:');
    for (const p of profiles) {
      if (p.college && p.college.trim() !== '' && p.college !== '—' && p.college !== 'Other') {
        console.log(`Profile: ${p.name} (@${p.username}) | UserId: ${p.userId} | College: "${p.college}" | Email: "${p.email}"`);
      }
    }

    const unis = await University.find({});
    console.log('\nUniversities in database:');
    for (const u of unis) {
      console.log(`Uni: "${u.name}" | Verified: ${u.verified} | CreatedBy: ${u.createdBy} | ID: ${u._id}`);
    }

    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
};

run();
