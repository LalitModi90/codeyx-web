import mongoose from 'mongoose';
import { PlatformStats } from './src/models/platformStats.model';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || '');
  
  const stats = await PlatformStats.find({ userId: 'user_3EOG2Gt8xauudBD5yxKSHpz381G' }).lean();
  
  stats.forEach(s => {
    const hm = (s.stats as any)?.heatmap || (s.stats as any)?.metadata?.heatmap;
    console.log(`Platform: ${s.platform}`);
    console.log(`Heatmap exists: ${!!hm}`);
    if (hm) console.log(`Heatmap length: ${hm.length}`);
  });
  
  mongoose.disconnect();
}
run();
