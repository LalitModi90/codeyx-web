import { Router } from 'express';
import { askHelpAI } from '../controllers/ai.controller';
import { aiLimiter } from '../middlewares/rateLimiter.middleware';

const router = Router();

// POST /api/ai/ask - Public endpoint for AI Help Assistant
router.post('/ask', aiLimiter, askHelpAI);

export default router;
