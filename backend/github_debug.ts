import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || '');
  console.log('Connected to DB');

  const githubStats = await mongoose.connection.db?.collection('platformstats').find({ platform: 'github' }).limit(5).toArray();
  console.log(JSON.stringify(githubStats, null, 2));

  mongoose.disconnect();
}

run();
