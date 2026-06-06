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
          const exactUsername = String(newUsername);
          const existing = await Profile.findOne({ username: exactUsername }).collation({ locale: 'en', strength: 2 });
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

const seedCustomUniversities = async () => {
  try {
    const { University } = require('../models/university.model');
    const { normalizeUniversityName } = require('../controllers/university.controller');

    const customUniversities = [
      // Gujarat
      "Gujarat Technological University",
      "Gati Shakti Vishwavidyalaya",
      "Dhirubhai Ambani Institute of Information and Communication Technology",
      "Institute of Infrastructure Technology Research and Management",
      "Pandit Deendayal Energy University",
      "Nirma University",
      "Charotar University of Science and Technology",
      "Dharmsinh Desai University",
      // Maharashtra
      "Dr. Babasaheb Ambedkar Technological University (DBATU)",
      "Dr. Babasaheb Ambedkar Technological University",
      "COEP Technological University",
      "Indian Institute of Technology Bombay",
      "Visvesvaraya National Institute of Technology",
      "MIT World Peace University",
      "Symbiosis Skills and Professional University",
      "Bharati Vidyapeeth Deemed University",
      "D Y Patil International University",
      "D Y Patil University",
      "Sandip University",
      "MIT Art Design and Technology University",
      // Rajasthan
      "Rajasthan Technical University",
      "Birla Institute of Technology and Science Pilani",
      "Malaviya National Institute of Technology Jaipur",
      "Indian Institute of Technology Jodhpur",
      "JK Lakshmipat University",
      "Manipal University Jaipur",
      "Poornima University",
      "Mody University of Science and Technology",
      "Mewar University",
      "Career Point University",
      // Karnataka
      "Visvesvaraya Technological University (VTU)",
      "Visvesvaraya Technological University",
      "Indian Institute of Science (IISc)",
      "Indian Institute of Science",
      "National Institute of Technology Karnataka (NITK)",
      "National Institute of Technology Karnataka",
      "Indian Institute of Technology Dharwad",
      "International Institute of Information Technology Bangalore (IIIT-B)",
      "International Institute of Information Technology Bangalore",
      "PES University",
      "RV University",
      "REVA University",
      "Jain University",
      "Dayananda Sagar University",
      "CMR University",
      "Presidency University",
      "KLE Technological University",
      "BMS University of Applied Sciences",
      // Tamil Nadu
      "Anna University",
      "Indian Institute of Technology Madras",
      "National Institute of Technology Tiruchirappalli",
      "Vellore Institute of Technology",
      "SRM Institute of Science and Technology",
      "SRM IST",
      "SASTRA",
      "SSN",
      "Hindustan Institute of Technology & Science",
      "Vel Tech",
      "Karunya University",
      "Amrita Vishwa Vidyapeetham",
      // Telangana
      "Jawaharlal Nehru Technological University Hyderabad",
      "Indian Institute of Technology Hyderabad",
      "International Institute of Information Technology Hyderabad",
      // Andhra Pradesh
      "Jawaharlal Nehru Technological University Anantapur",
      "Jawaharlal Nehru Technological University Kakinada",
      "VIT-AP University",
      "SRM University AP",
      "GITAM Deemed University",
      // Kerala
      "APJ Abdul Kalam Technological University",
      "Indian Institute of Technology Palakkad",
      "National Institute of Technology Calicut",
      "Cochin University of Science and Technology",
      // Uttar Pradesh
      "Dr APJ Abdul Kalam Technical University",
      "Indian Institute of Technology Kanpur",
      "Indian Institute of Information Technology Allahabad",
      "Harcourt Butler Technical University",
      // Delhi
      "Indian Institute of Technology Delhi",
      "Indraprastha Institute of Information Technology Delhi",
      "Delhi Technological University",
      "Netaji Subhas University of Technology",
      // Madhya Pradesh
      "Indian Institute of Technology Indore",
      "IIITDM Jabalpur",
      "Rajiv Gandhi Proudyogiki Vishwavidyalaya",
      "ABV-IIITM Gwalior",
      // Haryana
      "National Institute of Technology Kurukshetra",
      "Deenbandhu Chhotu Ram University of Science and Technology",
      "YMCA University of Science and Technology",
      // Punjab
      "Indian Institute of Technology Ropar",
      "Dr BR Ambedkar National Institute of Technology Jalandhar",
      "IK Gujral Punjab Technical University",
      "Thapar Institute of Engineering and Technology",
      // West Bengal
      "Indian Institute of Technology Kharagpur",
      "Jadavpur University",
      "IIEST Shibpur",
      "NIT Durgapur",
      // Odisha
      "Indian Institute of Technology Bhubaneswar",
      "National Institute of Technology Rourkela",
      "Veer Surendra Sai University of Technology",
      "KIIT University",
      // Bihar
      "Indian Institute of Technology Patna",
      "National Institute of Technology Patna",
      "IIIT Bhagalpur",
      // Jharkhand
      "Indian Institute of Technology ISM Dhanbad",
      "National Institute of Technology Jamshedpur",
      "BIT Mesra",
      // Chhattisgarh
      "National Institute of Technology Raipur",
      "IIIT Naya Raipur",
      "Chhattisgarh Swami Vivekanand Technical University",
      // Assam
      "Indian Institute of Technology Guwahati",
      "National Institute of Technology Silchar",
      "IIIT Guwahati",
      // Uttarakhand
      "Indian Institute of Technology Roorkee",
      "University of Petroleum and Energy Studies",
      "Graphic Era University",
      // Himachal Pradesh
      "Indian Institute of Technology Mandi",
      "National Institute of Technology Hamirpur",
      // Jammu & Kashmir
      "Indian Institute of Technology Jammu",
      "National Institute of Technology Srinagar",
      // North-East
      "North Eastern Regional Institute of Science and Technology",
      "National Institute of Technology Sikkim",
      "National Institute of Technology Meghalaya",
      "National Institute of Technology Manipur",
      "IIIT Manipur",
      "National Institute of Technology Agartala",
      "National Institute of Technology Nagaland",
      "National Institute of Technology Mizoram",
      // Goa
      "Indian Institute of Technology Goa",
      "BITS Pilani Goa Campus"
    ];

    let addedCount = 0;
    let skippedCount = 0;

    for (const name of customUniversities) {
      const normalizedName = normalizeUniversityName(name);
      const exists = await University.findOne({ normalizedName });
      if (!exists) {
        await University.create({
          name,
          normalizedName,
          country: 'India',
          verified: true,
          status: 'approved'
        });
        addedCount++;
      } else {
        skippedCount++;
      }
    }
    const totalCount = await University.countDocuments();
    logDebug(`[University Seed] Seeding complete. Added: ${addedCount}, Skipped: ${skippedCount}. Total universities in database: ${totalCount}`);
    console.log(`[University Seed] Seeding complete. Added: ${addedCount}, Skipped: ${skippedCount}. Total universities in database: ${totalCount}`);
  } catch (error) {
    logDebug(`[University Seed] Seeding error: ${error}`);
    console.error('[University Seed] Seeding error:', error);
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
    await seedCustomUniversities();
  } catch (error) {
    console.error('⚠️ MONGODB connection FAILED (running without MongoDB): ', error);
  }
};
