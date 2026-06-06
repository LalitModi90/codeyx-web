import { Router } from 'express';
import { getProfile, updateProfile, checkUsername } from '../controllers/profile.controller';
import { protectRoute } from '../middlewares/clerk.middleware';

import { profileUpdateLimiter } from '../middlewares/rateLimiter.middleware';

const router = Router();

// In a real app with Clerk, use `requireAuth` middleware for the POST/PUT routes
router.get('/check-username', checkUsername);
router.post('/update', protectRoute, profileUpdateLimiter, updateProfile); 
router.get('/:identifier', getProfile); 

export default router;

