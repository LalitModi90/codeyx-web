import { Router } from 'express';
import { 
  createProject, 
  getProjects, 
  updateProject, 
  deleteProject, 
  toggleVisibility, 
  toggleFeatured,
  getPublicPortfolio,
  syncGithubProjectsExplicit,
  getAllPublicProjects,
  addProjectRating
} from '../controllers/project.controller';
import { protectRoute } from '../middlewares/clerk.middleware';
import { validate } from '../middlewares/validate.middleware';
import { projectCreateSchema, projectUpdateSchema, projectRatingSchema } from '../schemas/validation.schemas';

const router = Router();

// Public routes
router.get('/public/all/explore', getAllPublicProjects);
router.get('/public/:username', getPublicPortfolio);

// Protected routes
router.get('/:userId', protectRoute, getProjects);
router.post('/create', protectRoute, validate(projectCreateSchema), createProject);
router.put('/update/:projectId', protectRoute, validate(projectUpdateSchema), updateProject);
router.delete('/delete/:projectId', protectRoute, deleteProject);
router.put('/toggle-visibility/:projectId', protectRoute, toggleVisibility);
router.put('/toggle-featured/:projectId', protectRoute, toggleFeatured);
router.post('/sync-github', protectRoute, syncGithubProjectsExplicit);
router.post('/rate/:projectId', protectRoute, validate(projectRatingSchema), addProjectRating);

export default router;

