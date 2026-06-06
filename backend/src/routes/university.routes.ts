import { Router } from 'express';
import { 
  getUniversities, 
  addUniversity, 
  verifyUniversity, 
  updateUniversity, 
  deleteUniversity
} from '../controllers/university.controller';
import { protectRoute } from '../middlewares/clerk.middleware';
import { requireAdmin } from '../middlewares/admin.middleware';

const router = Router();

// Publicly accessible to search for universities
router.get('/', getUniversities);

// Add a new university (protected by clerk auth middleware)
router.post('/', protectRoute, addUniversity);

// Admin route to verify university
router.patch('/:id/verify', protectRoute, requireAdmin, verifyUniversity);

// Admin route to update university
router.put('/:id', protectRoute, requireAdmin, updateUniversity);

// Admin route to delete university
router.delete('/:id', protectRoute, requireAdmin, deleteUniversity);

export default router;
