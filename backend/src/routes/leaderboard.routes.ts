import { Router } from 'express';
import { getLeaderboard, getUserLeaderboardProfile, debugLeaderboard } from '../controllers/leaderboard.controller';
import { protectRoute } from '../middlewares/clerk.middleware';
import { requireAdmin } from '../middlewares/admin.middleware';

const router = Router();

router.get('/', getLeaderboard);
router.get('/debug', protectRoute, requireAdmin, debugLeaderboard);
router.get('/user/:userId', getUserLeaderboardProfile);

export default router;
