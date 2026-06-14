import express from 'express';
import { submitFeedback, getFeedbacks, updateFeedbackStatus } from '../controllers/feedback.controller';
import { protectRoute } from '../middlewares/clerk.middleware';
import { requireAdmin } from '../middlewares/admin.middleware';
import { feedbackLimiter } from '../middlewares/rateLimiter.middleware';

const router = express.Router();

router.post('/', protectRoute, feedbackLimiter, submitFeedback);

router.get('/', protectRoute, requireAdmin, getFeedbacks);
router.patch('/:id/status', protectRoute, requireAdmin, updateFeedbackStatus);

export default router;
