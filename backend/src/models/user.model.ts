import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  clerkUserId: string;
  email: string;
  firstName: string;
  lastName: string;
  username?: string;
  avatarUrl: string;
  isPremium: boolean;
  role?: string;
  institutionId?: mongoose.Types.ObjectId | string | null;
  institutionName?: string;
  studentEmail?: string;
  verificationStatus: 'VERIFIED_STUDENT' | 'UNVERIFIED_STUDENT' | 'PENDING_INSTITUTION_REVIEW';
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    clerkUserId: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    firstName: { type: String, default: '' },
    lastName: { type: String, default: '' },
    username: { type: String, unique: true, sparse: true },
    avatarUrl: { type: String, default: '' },
    isPremium: { type: Boolean, default: false },
    role: { type: String, enum: ['user', 'admin', 'super_admin'], default: 'user' },
    institutionId: { type: Schema.Types.ObjectId, ref: 'University', default: null },
    institutionName: { type: String, default: '' },
    studentEmail: { type: String, default: '' },
    verificationStatus: { 
      type: String, 
      enum: ['VERIFIED_STUDENT', 'UNVERIFIED_STUDENT', 'PENDING_INSTITUTION_REVIEW'], 
      default: 'UNVERIFIED_STUDENT' 
    },
    emailVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
