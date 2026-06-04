import { Router } from 'express';
import { getAllSheets, getSheetBySlug, createSheet, updateSheet, deleteSheet } from '../controllers/sheets.controller';
import { protectRoute } from '../middlewares/clerk.middleware';
import { requireAdmin } from '../middlewares/admin.middleware';

const router = Router();

router.get('/', getAllSheets);
router.get('/:slug', getSheetBySlug);

router.post('/', protectRoute, requireAdmin, createSheet);
router.put('/:id', protectRoute, requireAdmin, updateSheet);
router.delete('/:id', protectRoute, requireAdmin, deleteSheet);

export default router;
