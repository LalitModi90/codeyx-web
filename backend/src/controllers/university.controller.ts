import { Request, Response } from 'express';
import { University } from '../models/university.model';
import { Profile } from '../models/profile.model';
import { User } from '../models/user.model';
import { sendUniversityRejectionEmail, sendVerificationOtpEmail } from '../services/mail.service';
import { redisClient } from '../config/redis.config';


// Normalization Helper
export const normalizeUniversityName = (name: string): string => {
  let normalized = name.toLowerCase();
  
  // Remove special characters except spaces
  normalized = normalized.replace(/[^a-z0-9\s]/g, ' ');
  
  // Normalize common abbreviations
  normalized = normalized.replace(/\b(iit)\b/g, 'indian institute of technology');
  normalized = normalized.replace(/\b(nit)\b/g, 'national institute of technology');
  normalized = normalized.replace(/\b(iiit)\b/g, 'indian institute of information technology');
  normalized = normalized.replace(/\b(bits)\b/g, 'birla institute of technology and science');
  
  // Trim spaces and remove multiple spaces
  normalized = normalized.replace(/\s+/g, ' ').trim();
  
  return normalized;
};

export const getUniversities = async (req: Request, res: Response) => {
  try {
    const { query, all } = req.query;
    
    let filter: any = { verified: true };
    if (all === 'true') {
      filter = {};
    }
    
    if (query && typeof query === 'string') {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = { $regex: escapedQuery, $options: 'i' };
    }
    
    // Sort unverified/pending (false) first, then verified (true). Show newest first.
    const universities = await University.find(filter).limit(100).sort({ verified: 1, createdAt: -1 });
    
    if (query && typeof query === 'string' && universities.length > 0) {
      const FuseModule = await import('fuse.js');
      const Fuse = FuseModule.default || FuseModule;
      const fuse = new (Fuse as any)(universities.map((u: any) => u.toObject()), {
        keys: ['name', 'shortName', 'city'],
        threshold: 0.3,
        includeScore: true,
      });
      const results = fuse.search(query);
      return res.status(200).json({ success: true, data: results.map((r: any) => r.item) });
    }
    
    res.status(200).json({ success: true, data: universities });
  } catch (error: any) {
    console.error('Error fetching universities:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const addUniversity = async (req: Request, res: Response) => {
  try {
    const { name, shortName, city, state, country } = req.body;
    const userId = (req as any).auth?.userId;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    if (!name) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }

    const normalizedName = normalizeUniversityName(name);

    // Exact Match Check
    const existing = await University.findOne({ normalizedName });
    if (existing) {
      return res.status(409).json({ success: false, message: 'University already exists', data: existing });
    }

    // Similarity Check
    // Fetch recent/all universities to check similarity (simplified)
    const allUniversities = await University.find({}, 'name normalizedName').lean();
    
    const FuseModule = await import('fuse.js');
    const Fuse = FuseModule.default || FuseModule;
    const fuse = new (Fuse as any)(allUniversities as any[], {
      keys: ['normalizedName'],
      includeScore: true,
      threshold: 0.2 // low threshold for strict similarity
    });
    
    const similar = fuse.search(normalizedName);
    if (similar.length > 0 && similar[0].score !== undefined && similar[0].score < 0.15) { // Score closer to 0 is better match
      return res.status(409).json({ 
        success: false, 
        message: 'Similar institution already exists', 
        similar: similar.slice(0, 3).map((s: any) => s.item)
      });
    }

    const newUniversity = await University.create({
      name,
      normalizedName,
      shortName,
      city,
      state,
      country: country || 'India',
      verified: false, // Community added
      createdBy: userId,
    });

    res.status(201).json({ success: true, data: newUniversity });
  } catch (error: any) {
    console.error('Error adding university:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Admin route to verify/merge
export const verifyUniversity = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { verified } = req.body;
    
    const existingUni = await University.findById(id);
    if (!existingUni) {
      return res.status(404).json({ success: false, message: 'University not found' });
    }

    const status = verified ? 'approved' : 'rejected';
    const university = await University.findByIdAndUpdate(id, { verified, status }, { new: true });
    
    // If approved, update all user profiles from "Pending Approval: [Name]" to "[Name]"
    if (verified) {
      const targetCollege = `Pending Approval: ${existingUni.name}`;
      const affectedProfiles = await Profile.find({ college: targetCollege }, 'userId').lean();
      
      await Profile.updateMany(
        { college: targetCollege },
        { $set: { college: existingUni.name } }
      );

      // Update User Verification Statuses
      await User.updateMany(
        { institutionId: id, verificationStatus: 'PENDING_INSTITUTION_REVIEW' },
        { $set: { verificationStatus: 'VERIFIED_STUDENT', emailVerified: true } }
      );

      // Collect all affected user IDs to invalidate cache
      const affectedUserIds = new Set<string>();
      affectedProfiles.forEach(p => p.userId && affectedUserIds.add(p.userId));
      
      const affectedUsers = await User.find({ institutionId: id }, 'clerkUserId').lean();
      affectedUsers.forEach(u => u.clerkUserId && affectedUserIds.add(u.clerkUserId));

      // Invalidate cache for all affected users
      for (const uid of affectedUserIds) {
        await redisClient.del(`profile:${uid}`).catch(() => {});
      }
    } else {
      // If rejected
      const affectedUsers = await User.find({ institutionId: id }, 'clerkUserId').lean();

      // Update User verificationStatus back to UNVERIFIED_STUDENT
      await User.updateMany(
        { institutionId: id },
        { $set: { verificationStatus: 'UNVERIFIED_STUDENT', emailVerified: false, institutionId: null, institutionName: '' } }
      );

      // Update Profile college back to Rejected status
      for (const u of affectedUsers) {
        if (u.clerkUserId) {
          const creatorProfile = await Profile.findOneAndUpdate(
            { userId: u.clerkUserId, college: { $in: [`Pending Approval: ${existingUni.name}`, existingUni.name] } },
            { $set: { college: `Rejected: ${existingUni.name}` } },
            { new: true }
          );
          
          await redisClient.del(`profile:${u.clerkUserId}`).catch(() => {});
          
          let emailToNotify = creatorProfile?.email;
          if (!emailToNotify) {
            const userRec = await User.findOne({ clerkUserId: u.clerkUserId });
            if (userRec) {
              emailToNotify = userRec.email;
            }
          }
          
          if (emailToNotify) {
            sendUniversityRejectionEmail(emailToNotify, creatorProfile?.name || 'Developer', existingUni.name)
              .catch(err => console.error('[SMTP Error] Failed to send rejection email:', err));
          }
        }
      }
      
      // Delete rejected university to prevent clutter
      await University.findByIdAndDelete(id);
    }
    
    res.status(200).json({ success: true, data: university });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Admin route to update university details
export const updateUniversity = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const existingUni = await University.findById(id);
    if (!existingUni) {
      return res.status(404).json({ success: false, message: 'University not found' });
    }

    if (updateData.name) {
      updateData.normalizedName = normalizeUniversityName(updateData.name);
    }
    
    const university = await University.findByIdAndUpdate(id, updateData, { new: true });
    
    // Cascade update to user profiles if the name changed
    if (updateData.name && existingUni.name !== updateData.name) {
      const affectedProfiles = await Profile.find({ college: existingUni.name }, 'userId').lean();

      await Profile.updateMany(
        { college: existingUni.name },
        { $set: { college: updateData.name } }
      );

      // Invalidate cache for all affected users
      for (const p of affectedProfiles) {
        if (p.userId) {
          await redisClient.del(`profile:${p.userId}`).catch(() => {});
        }
      }
    }
    
    res.status(200).json({ success: true, data: university });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Admin route to delete university
export const deleteUniversity = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const existingUni = await University.findById(id);
    if (!existingUni) {
      return res.status(404).json({ success: false, message: 'University not found' });
    }

    await University.findByIdAndDelete(id);

    // If unverified/pending, reject it and update creator profile
    if (!existingUni.verified && existingUni.createdBy) {
      const creatorProfile = await Profile.findOneAndUpdate(
        { userId: existingUni.createdBy, college: { $in: [`Pending Approval: ${existingUni.name}`, existingUni.name] } },
        { $set: { college: `Rejected: ${existingUni.name}` } },
        { new: true }
      );
      
      // Invalidate cache for creator profile
      await redisClient.del(`profile:${existingUni.createdBy}`).catch(() => {});
      
      let emailToNotify = creatorProfile?.email;
      if (!emailToNotify && existingUni.createdBy) {
        const userRec = await User.findOne({ clerkUserId: existingUni.createdBy });
        if (userRec) {
          emailToNotify = userRec.email;
        }
      }
      
      if (emailToNotify) {
        sendUniversityRejectionEmail(emailToNotify, creatorProfile?.name || 'Developer', existingUni.name)
          .catch(err => console.error('[SMTP Error] Failed to send rejection email:', err));
      }
    } else {
      const affectedProfiles = await Profile.find({ college: existingUni.name }, 'userId').lean();

      // Just clear from all profiles
      await Profile.updateMany(
        { college: existingUni.name },
        { $set: { college: '' } }
      );

      // Invalidate cache for all affected users
      for (const p of affectedProfiles) {
        if (p.userId) {
          await redisClient.del(`profile:${p.userId}`).catch(() => {});
        }
      }
    }

    res.status(200).json({ success: true, message: 'University deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};



