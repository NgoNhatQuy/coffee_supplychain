import api from './api';

/**
 * Loyalty Configuration Service (Story 23 & 26)
 */
export const loyaltyConfigApi = {
  // Points Configuration (Story 23 AC 23.1, 23.3, 23.5)
  getConfig: () => api.get('/api/loyalty/config'),
  updatePointsConfig: (data) => api.put('/api/loyalty/config/points', data),

  // Tiers Management (Story 23 AC 23.2)
  getAllTiers: () => api.get('/api/loyalty/config/tiers'),
  getTierById: (tierId) => api.get(`/api/loyalty/config/tiers/${tierId}`),
  createTier: (data) => api.post('/api/loyalty/config/tiers', data),
  updateTier: (tierId, data) => api.put(`/api/loyalty/config/tiers/${tierId}`, data),
  deleteTier: (tierId) => api.delete(`/api/loyalty/config/tiers/${tierId}`),

  // Tier Benefits (Story 26 AC 26.1-26.4)
  getTierBenefits: (tierId) => api.get(`/api/loyalty/config/tiers/${tierId}/benefits`),
  addBenefit: (tierId, data) => api.post(`/api/loyalty/config/tiers/${tierId}/benefits`, data),
  updateBenefit: (tierId, benefitId, data) =>
    api.put(`/api/loyalty/config/tiers/${tierId}/benefits/${benefitId}`, data),
  deleteBenefit: (tierId, benefitId) =>
    api.delete(`/api/loyalty/config/tiers/${tierId}/benefits/${benefitId}`),
};

/**
 * Points Adjustment Service (Story 24)
 */
export const pointsAdjustmentApi = {
  // AC 24.1, 24.2: Adjust customer points
  adjustPoints: async (customerId, data) => {
    const { data: response } = await api.post(`/api/customers/${customerId}/loyalty/points/adjust`, data)
    return response.data
  },
  // AC 24.3: Get points adjustment history
  getPointsHistory: async (customerId, params) => {
    const { data: response } = await api.get(`/api/customers/${customerId}/loyalty/points/history`, { params })
    return response.data
  },
  // Customer self-history
  getMyPointsHistory: async (params) => {
    const { data: response } = await api.get('/api/customers/me/loyalty/points/history', { params })
    return response.data
  },
  // Admin dashboard activity feed
  getRecentPointsHistory: async (params) => {
    const { data: response } = await api.get('/api/customers/loyalty/points/history/recent', { params })
    return response.data
  },
};

/**
 * Loyalty Reports Service (Story 25)
 */
export const loyaltyReportApi = {
  // AC 25.1: Overview dashboard
  getOverview: () => api.get('/api/loyalty/reports/overview'),
  // AC 25.2: Tier distribution
  getTierDistribution: () => api.get('/api/loyalty/reports/tier-distribution'),
  // AC 25.3: Points activity
  getPointsActivity: (from, to, groupBy = 'day') =>
    api.get('/api/loyalty/reports/points-activity', {
      params: { from, to, groupBy },
    }),
  // AC 25.4: Engagement metrics
  getEngagementMetrics: () => api.get('/api/loyalty/reports/engagement'),
  // AC 25.5: Export reports
  exportReport: (format = 'csv', type = 'overview', from, to) =>
    api.get('/api/loyalty/reports/export', {
      params: { format, type, from, to },
      responseType: format === 'excel' ? 'arraybuffer' : 'text',
    }),
};

// API clients ready to use ✓
