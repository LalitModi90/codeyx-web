import mongoose from 'mongoose';
import { Profile } from './src/models/profile.model';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || '');
  
  const userId = 'user_3EOG2Gt8xauudBD5yxKSHpz381G';
  const profile = await Profile.findOne({ userId });
  if (!profile) {
    console.log("No profile found");
    process.exit(1);
  }

  const { PlatformStats } = require('./src/models/platformStats.model');
  const existingStats = await PlatformStats.find({ userId });
  const platforms = existingStats.map((s: any) => ({ platformId: s.platform, username: s.username }));
  console.log(`Syncing ${platforms.length} platforms for ${profile.username}`);

  for (const p of platforms) {
    if (p.platformId === 'codeyx') continue;
    try {
      console.log(`Syncing ${p.platformId}...`);
      const req = {
        auth: { userId },
        body: { platform: p.platformId, username: p.username, forceSync: true }
      };
      let resData: any = null;
      const res = {
        status: (code: number) => ({
          json: (data: any) => { resData = data; }
        })
      };
      
      const { triggerPlatformSync } = require('./src/controllers/platform.controller');
      await triggerPlatformSync(req as any, res as any);
      console.log(`Result for ${p.platformId}:`, resData ? resData.success : 'Unknown');
    } catch (e: any) {
      console.error(`Failed ${p.platformId}:`, e.message);
    }
  }
  
  mongoose.disconnect();
}
run();
