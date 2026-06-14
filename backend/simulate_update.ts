import { updateProfile } from './src/controllers/profile.controller';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || '');
  
  const req = {
    auth: { userId: 'user_3EOG2Gt8xauudBD5yxKSHpz381G' },
    body: { isOnboarded: true }
  };
  
  const res = {
    status: (code: number) => {
      console.log('Status:', code);
      return {
        json: (data: any) => console.log('JSON:', data)
      };
    }
  };
  
  await updateProfile(req as any, res as any);
  mongoose.disconnect();
}
run();
