import { Router } from 'express';
import { getResumeData, analyzeResumeAI, tailorResumeAI, getAnalyticsInsightsAI } from '../controllers/resume.controller';
import { protectRoute } from '../middlewares/clerk.middleware';

const router = Router();

import { aiLimiter } from '../middlewares/rateLimiter.middleware';

router.use(protectRoute);

// GET /api/resume - Fetch aggregated profile, stats, and projects
router.get('/', getResumeData);

// POST /api/resume/analyze - Perform deep-scan ATS evaluation
router.post('/analyze', aiLimiter, analyzeResumeAI);

// POST /api/resume/tailor - Automatically tailor resume content to a Job Description
router.post('/tailor', aiLimiter, tailorResumeAI);

// POST /api/resume/analytics-insights - Generate study plans and mentorship tips from analytics
router.post('/analytics-insights', aiLimiter, getAnalyticsInsightsAI);

export default router;
