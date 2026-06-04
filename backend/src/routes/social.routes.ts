import { Router } from 'express';
import { followUser } from '../controllers/social.controller';
import { protectRoute } from '../middlewares/clerk.middleware';

const router = Router();

router.post('/follow', protectRoute, followUser);

export default router;
