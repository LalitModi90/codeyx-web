import express from 'express';
import { addCustomSuggestion, getSuggestions } from '../controllers/suggestion.controller';
import { protectRoute } from '../middlewares/clerk.middleware';

const router = express.Router();

router.post('/', protectRoute, addCustomSuggestion);
router.get('/', getSuggestions);

export default router;
