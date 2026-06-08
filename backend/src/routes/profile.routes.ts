import { Router } from 'express';
import { getProfile, updateProfile, checkUsername } from '../controllers/profile.controller';
import { protectRoute } from '../middlewares/clerk.middleware';
import { profileUpdateLimiter } from '../middlewares/rateLimiter.middleware';
import { validate } from '../middlewares/validate.middleware';
import { profileUpdateSchema } from '../schemas/validation.schemas';

const router = Router();

router.get('/check-username', checkUsername);
router.post('/update', protectRoute, profileUpdateLimiter, validate(profileUpdateSchema), updateProfile);
router.get('/:identifier', getProfile);

export default router;
