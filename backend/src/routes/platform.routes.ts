import { Router } from 'express';
import { triggerPlatformSync, getPlatformStats, getAllPlatformStats, getPublicPlatformStats, disconnectPlatform } from '../controllers/platform.controller';
import { protectRoute } from '../middlewares/clerk.middleware';
import { requireAdmin } from '../middlewares/admin.middleware';
import { publicStatsLimiter } from '../middlewares/rateLimiter.middleware';

const router = Router();

// Test Route (Public Health Check)
router.get('/health', (req, res) => res.json({ status: 'Platform Service Active' }));

// Live HackerRank API test (Diagnostic - Admin Only)
router.get('/test-hr', protectRoute, requireAdmin, async (req, res) => {
  const username = (req.query.username as string) || '';
  if (!username) return res.status(400).json({ success: false, message: 'username query param is required' });
  const url = `https://www.hackerrank.com/rest/contests/master/hackers/${username}/profile`;
  const badgesUrl = `https://www.hackerrank.com/rest/hackers/${username}/badges`;

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Accept': 'application/json',
    'Referer': 'https://www.hackerrank.com/'
  };

  try {
    const { axios } = require('../utils/httpClient');
    const [profileRes, badgesRes] = await Promise.all([
      axios.get(url, { headers }),
      axios.get(badgesUrl, { headers }).catch((e: any) => ({ data: { models: [], error: e.message } }))
    ]);

    const payload = {
      success: true,
      profile: profileRes.data,
      badges: badgesRes.data
    };

    return res.json(payload);
  } catch (err: any) {
    console.error('[test-hr] Diagnostic error:', err.message);
    return res.status(500).json({ success: false, message: 'Diagnostic request failed' });
  }
});

// Diagnostic route for CodeChef scraping (Admin Only)
router.get('/test-chef', protectRoute, requireAdmin, async (req, res) => {
  const username = (req.query.username as string) || '';
  if (!username) return res.status(400).json({ success: false, message: 'username query param is required' });
  const url = `https://www.codechef.com/users/${username}`;
  
  try {
    const { axios } = require('../utils/httpClient');
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    });

    const html = response.data;
    
    // Search for chart variables inside the HTML using regex
    const matches: string[] = [];
    const scriptRegex = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
    let match;
    
    while ((match = scriptRegex.exec(html)) !== null) {
      const content = match[1];
      if (content.includes('all_rating') || content.includes('date_versus_rating') || content.includes('Highcharts.chart')) {
        matches.push(content.substring(0, 1000) + '... (truncated)');
      }
    }


    return res.json({
      success: true,
      matchesFound: matches.length,
      snippet: matches
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Fetch Stats Route (GET)
router.get('/stats', protectRoute, getPlatformStats);

// Fetch All Platforms for a user (GET) — owner only
router.get('/all', protectRoute, getAllPlatformStats);

// Public: Fetch platform stats for any user (used by profile view pages)
// Rate-limited to prevent mass scraping of user stats
router.get('/public', publicStatsLimiter, getPublicPlatformStats);

// Sync Route (POST)
router.post('/sync', protectRoute, triggerPlatformSync); 

// Disconnect Route (POST)
router.post('/disconnect', protectRoute, disconnectPlatform); 

export default router;
