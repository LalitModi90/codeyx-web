import { Request, Response } from 'express';
import { Profile } from '../models/profile.model';
import { User } from '../models/user.model';
import { University } from '../models/university.model';
import { ApiResponse } from '../utils/ApiResponse';
import { getSocketIo } from '../socket';
import { redisClient } from '../config/redis.config';

export const updateProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).auth?.userId;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const {
      name, username, bio, about, location, college, branch, year, degree,
      jobRole, portfolio, email, bannerUrl, skills, socialLinks, publicSettings, courses, isOnboarded
    } = req.body;

    const updatedData: any = {};
    const allowedFields = {
      name, username, bio, about, location, college, branch, year, degree,
      jobRole, portfolio, email, bannerUrl, skills, socialLinks, publicSettings, courses, isOnboarded
    };

    // Only assign defined values
    Object.entries(allowedFields).forEach(([key, val]) => {
      if (val !== undefined) {
        updatedData[key] = val;
      }
    });

    // Validate college if it's being updated
    if (updatedData.college && updatedData.college !== 'Other' && updatedData.college !== '—' && !updatedData.college.startsWith('Rejected: ')) {
      const currentProfile = await Profile.findOne({ userId });
      const currentCollege = currentProfile?.college || '';
      
      // If it doesn't match their current college, and doesn't start with "Pending Approval: "
      if (updatedData.college !== currentCollege && !updatedData.college.startsWith('Pending Approval: ')) {
        const exists = await University.findOne({ 
          name: updatedData.college, 
          verified: true 
        });
        
        if (!exists) {
          return res.status(400).json({ 
            success: false, 
            message: `"${updatedData.college}" is not a verified college. Please select a verified institution from the list, or request its approval.` 
          });
        }
      }
    }
    
    if (updatedData.username) {
      const exactUsername = String(updatedData.username);
      const existing = await Profile.findOne({ 
        username: exactUsername, 
        userId: { $ne: String(userId) } 
      }).collation({ locale: 'en', strength: 2 });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Username is already taken' });
      }

      // Sync the username to the User collection as well
      await User.findOneAndUpdate({ clerkUserId: userId }, { username: updatedData.username });
    }

    // Process Cloudinary images for courses if they exist
    if (updatedData.courses && Array.isArray(updatedData.courses)) {
      const { uploadBase64ToCloudinary } = require('../utils/cloudinary');
      for (let i = 0; i < updatedData.courses.length; i++) {
        const course = updatedData.courses[i];
        if (course.image && course.image.startsWith('data:')) {
           try {
             course.image = await uploadBase64ToCloudinary(course.image, userId);
           } catch (e) {
             console.error('[Profile Controller] Course image upload failed', e);
           }
        }
      }
    }

    const profile = await Profile.findOneAndUpdate(
      { userId },
      { $set: updatedData },
      { new: true, upsert: true }
    );

    // Invalidate Caches
    await redisClient.del(`profile:${userId}`);
    await redisClient.del('codeyx:leaderboard');

    // Emit Realtime Update to Viewer Rooms and the User
    const io = getSocketIo();
    io.to(userId).emit('profile.updated', profile);
    io.emit(`public.profile.updated.${userId}`, profile); // Broadcast to public viewers

    return res.status(200).json(new ApiResponse(200, profile, 'Profile updated successfully'));
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getProfile = async (req: Request, res: Response) => {
  try {
    const identifier = String(req.params.identifier || "").trim();

    const isValidClerkId = /^user_[A-Za-z0-9]+$/.test(identifier);
    const isValidUsername = /^[a-zA-Z0-9_]{3,50}$/.test(identifier);

    if (!isValidClerkId && !isValidUsername) {
      return res.status(400).json({
        success: false,
        message: "Invalid profile identifier",
      });
    }
    
    // Check Cache First
    let profileData: any = null;
    const cached = await redisClient.get(`profile:${identifier}`);
    if (cached) {
      profileData = JSON.parse(cached);
    } else {
      let profile;
      if (identifier.startsWith('user_')) {
        profile = await Profile.findOne({ userId: identifier });
      } else {
        profile = await Profile.findOne({ username: identifier }).collation({ locale: 'en', strength: 2 });
      }
      
      if (profile) {
        profileData = profile.toObject();
        
        // Fetch matching User model to merge university verification status
        const userRec = await User.findOne({ clerkUserId: profile.userId }).lean();
        if (userRec) {
          profileData.institutionId = userRec.institutionId || null;
          profileData.institutionName = userRec.institutionName || '';
          profileData.studentEmail = userRec.studentEmail || '';
          profileData.verificationStatus = userRec.verificationStatus || 'UNVERIFIED_STUDENT';
          profileData.emailVerified = userRec.emailVerified || false;
        }

        await redisClient.set(`profile:${identifier}`, JSON.stringify(profileData), 'EX', 3600); // 1 hour TTL
      }
    }

    if (!profileData || Object.keys(profileData).length === 0) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    // Determine ownership or admin status
    const requesterId = (req as any).auth?.userId;
    let isAuthorized = false;
    
    if (requesterId) {
      if (requesterId === profileData.userId) {
        isAuthorized = true;
      } else {
        const requester = await User.findOne({ clerkUserId: requesterId });
        if (requester?.role === 'admin') {
          isAuthorized = true;
        }
      }
    }

    // Enforce public check
    const isPublic = profileData.publicSettings?.isPublic !== false;
    if (!isPublic && !isAuthorized) {
      return res.status(403).json({ success: false, message: 'This profile is set to private by the owner.' });
    }

    // Strip email for non-authorized requesters
    if (!isAuthorized) {
      delete (profileData as any).email;
    }

    return res.status(200).json(new ApiResponse(200, profileData, 'Fetched profile'));
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const checkUsername = async (req: Request, res: Response) => {
  try {
    const { username } = req.query;
    if (!username || typeof username !== 'string') {
      return res.status(400).json({ available: false, error: 'Invalid username' });
    }

    const exactUsername = String(username).trim();
    if (!/^[a-zA-Z0-9_]{3,50}$/.test(exactUsername)) {
      return res.status(400).json({ available: false, error: 'Invalid username format' });
    }

    const existing = await Profile.findOne({ username: exactUsername }).collation({ locale: 'en', strength: 2 }).lean();
    
    if (existing) {
      // Generate suggestion candidates
      const random3 = Math.floor(Math.random() * 900) + 100;
      const random2 = Math.floor(Math.random() * 90) + 10;
      
      const candidates = [
        `${username}_${random3}`,
        `${username}2026`,
        `${username}_official`,
        `real_${username}`,
        `${username}_${random2}`
      ];

      // Check all candidates against DB to guarantee uniqueness
      const existingProfiles = await Profile.find({
        username: { $in: candidates }
      }).collation({ locale: 'en', strength: 2 }).select('username').lean();

      const takenUsernames = new Set(existingProfiles.map(p => p.username?.toLowerCase()));
      
      const verifiedSuggestions = candidates.filter(c => !takenUsernames.has(c.toLowerCase()));

      return res.json({ 
        available: false, 
        suggestions: verifiedSuggestions, 
        error: verifiedSuggestions.length > 0 
          ? 'This username is already taken. Try one of these available usernames:' 
          : 'This username is already taken. Please choose a different username.' 
      });
    }

    return res.json({ available: true });
  } catch (error: any) {
    return res.status(500).json({ available: false, error: 'Server error' });
  }
};
