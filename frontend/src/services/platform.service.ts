import { api } from '../lib/api';

export const platformService = {
  // Trigger a background sync job
  syncPlatform: async (platform: string, userId: string, platformUsername?: string, token?: string | null) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return api.post('/platforms/sync', { platform, userId, platformUsername }, { headers });
  },

  // Fetch the latest stats directly (to be used with React Query)
  getPlatformStats: async (platform: string, userId: string, token?: string | null) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return api.get(`/platforms/stats?platform=${platform}&userId=${userId}`, { headers });
  },

  connectPlatform: async (userId: string, platform: string, platformUsername: string, token?: string | null) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return api.post('/platforms/sync', { platform, userId, platformUsername }, { headers });
  },

  getAllPlatformStats: async (userId: string, token?: string | null) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return api.get(`/platforms/all?userId=${userId}`, { headers });
  },

  // Used for public profile views — no auth required, returns public platform data
  getPublicPlatformStats: async (userId: string) => {
    return api.get(`/platforms/public?userId=${userId}`);
  },

  disconnectPlatform: async (platform: string, userId: string, token?: string | null) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return api.post('/platforms/disconnect', { platform, userId }, { headers });
  }
};

