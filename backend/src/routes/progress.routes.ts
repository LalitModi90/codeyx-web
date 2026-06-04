import { Router } from 'express';
import { protectRoute } from '../middlewares/clerk.middleware';
import { requireAdmin } from '../middlewares/admin.middleware';
import {
  toggleProgress,
  updateProgress,
  updateRevision,
  updateNote,
  getSheetProgress,
  getAllProgress,
  getStepProgress,
  getSheetBySlug,
  getProgressStats,
  deleteSheetProgress,
  extensionSync,
  manualSyncFix,
  debugMasterProblem,
  debugActivities
} from '../controllers/progress.controller';

import { extensionSyncLimiter } from '../middlewares/rateLimiter.middleware';

const router = Router();

// Extension Webhook (now protected via Clerk JWT authentication)
router.post('/extension-sync', protectRoute, extensionSyncLimiter, extensionSync);

// Backend Fix Route (Protected - Admin only)
router.get('/manual-fix', protectRoute, requireAdmin, manualSyncFix);
router.get('/debug-problem', protectRoute, requireAdmin, debugMasterProblem);
router.get('/debug-activities', protectRoute, requireAdmin, debugActivities);

router.use(protectRoute);

// Write operations
router.post('/toggle', toggleProgress);
router.post('/update', updateProgress);
router.post('/revision', updateRevision);
router.post('/note', updateNote);

// Read operations
router.get('/stats', getProgressStats);
router.get('/all', getAllProgress);
router.get('/slug/:slug', getSheetBySlug);
router.get('/step/:stepId', getStepProgress);
router.get('/:sheetId', getSheetProgress);

// Delete
router.delete('/sheet/:slug', deleteSheetProgress);

export default router;
