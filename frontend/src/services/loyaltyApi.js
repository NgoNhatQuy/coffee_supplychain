import { api } from './api';

/**
 * Loyalty Configuration Service (Story 23 & 26)
 */
export const loyaltyConfigApi = {
  // Points Configuration (Story 23 AC 23.1, 23.3, 23.5)
  getConfig: () => api.get('/loyalty/config'),
  updatePointsConfig: (data) => api.put('/loyalty/config/points', data),

  // Tiers Management (Story 23 AC 23.2)
  getAllTiers: () => api.get('/loyalty/config/tiers'),
  getTierById: (tierId) => api.get(`/loyalty/config/tiers/${tierId}`),
  createTier: (data) => api.post('/loyalty/config/tiers', data),
  updateTier: (tierId, data) => api.put(`/loyalty/config/tiers/${tierId}`, data),
  deleteTier: (tierId) => api.delete(`/loyalty/config/tiers/${tierId}`),

  // Tier Benefits (Story 26 AC 26.1-26.4)
  getTierBenefits: (tierId) => api.get(`/loyalty/config/tiers/${tierId}/benefits`),
  addBenefit: (tierId, data) => api.post(`/loyalty/config/tiers/${tierId}/benefits`, data),
  updateBenefit: (tierId, benefitId, data) =>
    api.put(`/loyalty/config/tiers/${tierId}/benefits/${benefitId}`, data),
  deleteBenefit: (tierId, benefitId) =>
    api.delete(`/loyalty/config/tiers/${tierId}/benefits/${benefitId}`),
};

/**
 * Points Adjustment Service (Story 24)
 */
export const pointsAdjustmentApi = {
  // AC 24.1, 24.2: Adjust customer points
  adjustPoints: (customerId, data) =>
    api.post(`/customers/${customerId}/loyalty/points/adjust`, data),
  // AC 24.3: Get points adjustment history
  getPointsHistory: (customerId, params) =>
    api.get(`/customers/${customerId}/loyalty/points/history`, { params }),
};

/**
 * Loyalty Reports Service (Story 25)
 */
export const loyaltyReportApi = {
  // AC 25.1: Overview dashboard
  getOverview: () => api.get('/loyalty/reports/overview'),
  // AC 25.2: Tier distribution
  getTierDistribution: () => api.get('/loyalty/reports/tier-distribution'),
  // AC 25.3: Points activity
  getPointsActivity: (from, to, groupBy = 'day') =>
    api.get('/loyalty/reports/points-activity', {
      params: { from, to, groupBy },
    }),
  // AC 25.4: Engagement metrics
  getEngagementMetrics: () => api.get('/loyalty/reports/engagement'),
  // AC 25.5: Export reports
  exportReport: (format = 'csv', type = 'overview', from, to) =>
    api.get('/loyalty/reports/export', {
      params: { format, type, from, to },
      responseType: format === 'excel' ? 'arraybuffer' : 'text',
    }),
};

// ════════════════════════════════════ Type Definitions ════════════════════════════════════

export interface LoyaltyConfig {
  id: number;
  pointsPerCurrency: number;
  minOrderAmount: number;
  excludedCategories: string;
  expirationMonths: number;
  evaluationPeriodMonths: number;
  isActive: boolean;
  lastUpdated: string;
}

export interface Tier {
  id: number;
  name: string;
  minPoints: number;
  maxPoints: number;
  level: number;
  description?: string;
  inheritFromLowerTiers: boolean;
  isActive: boolean;
  benefits?: TierBenefit[];
}

export interface TierBenefit {
  id: number;
  type: 'DISCOUNT' | 'FREE_SHIPPING' | 'EXCLUSIVE_ACCESS' | 'BONUS_POINTS' | 'GIFT';
  value: number;
  description?: string;
  isActive: boolean;
}

export interface PointsHistory {
  id: number;
  loyaltyAccountId: number;
  adjustmentType: 'EARN' | 'REDEEM' | 'ADD' | 'DEDUCT' | 'EXPIRE' | 'ADJUST';
  pointsAmount: number;
  previousBalance: number;
  newBalance: number;
  reason?: string;
  adjustedBy?: string;
  orderId?: number;
  createdAt: string;
}

export interface LoyaltyOverview {
  totalMembers: number;
  activeMembers: number;
  totalPointsIssued: number;
  totalPointsRedeemed: number;
  totalPointsExpired: number;
}

export interface TierDistribution {
  tier: string;
  count: number;
  percentage: number;
}

export interface LoyaltyEngagement {
  avgPointsPerCustomer: number;
  redemptionRate: number;
  tierUpgradeRate: number;
  tierDowngradeRate: number;
}
