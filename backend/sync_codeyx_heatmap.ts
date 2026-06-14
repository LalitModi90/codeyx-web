import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import { UserProgress } from './src/models/UserProgress';
import { PlatformStats } from './src/models/platformStats.model';

async function syncCodeyxHeatmaps() {
  await mongoose.connect(process.env.MONGODB_URI || '');
  console.log('Connected to DB');

  // Find all unique users in UserProgress
  const userIds = await UserProgress.distinct('userId');
  
  for (const userId of userIds) {
    // Get all solved progress for this user
    const solvedProgress = await UserProgress.find({ userId, solved: true, solvedAt: { $ne: null } });
    
    // Group by YYYY-MM-DD
    const heatmapMap: Record<string, number> = {};
    for (const prog of solvedProgress) {
      if (prog.solvedAt) {
        const dateStr = new Date(prog.solvedAt).toISOString().split('T')[0];
        heatmapMap[dateStr] = (heatmapMap[dateStr] || 0) + 1;
      }
    }
    
    const heatmapArray = Object.entries(heatmapMap).map(([date, count]) => ({ date, count }));
    
    // Update PlatformStats for codeyx
    await PlatformStats.findOneAndUpdate(
      { userId, platform: 'codeyx' },
      { 
        $set: { 
          'stats.heatmap': heatmapArray,
          totalSolved: solvedProgress.length
        } 
      },
      { upsert: true }
    );
    
    console.log(`Updated heatmap for ${userId} with ${heatmapArray.length} days of activity`);
  }
  
  console.log('Codeyx heatmaps sync complete!');
  process.exit(0);
}

syncCodeyxHeatmaps().catch(console.error);
