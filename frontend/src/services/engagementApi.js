import api from './api'

export const getPromotions = async ({ page = 0, size = 20, status, type, sortBy, sortDir } = {}) => {
  const { data } = await api.get('/api/promotions', {
    params: {
      page,
      size,
      status,
      type,
      sort_by: sortBy,
      sort_dir: sortDir,
    },
  })
  return data
}

export const createPromotion = async (payload) => {
  const { data } = await api.post('/api/promotions', payload)
  return data
}

export const updatePromotion = async (id, payload) => {
  const { data } = await api.put(`/api/promotions/${id}`, payload)
  return data
}

export const deletePromotion = async (id) => {
  const { data } = await api.delete(`/api/promotions/${id}`)
  return data
}

export const activatePromotion = async (id) => {
  const { data } = await api.post(`/api/promotions/${id}/activate`)
  return data
}

export const deactivatePromotion = async (id) => {
  const { data } = await api.post(`/api/promotions/${id}/deactivate`)
  return data
}

export const getPromotionStats = async (id) => {
  const { data } = await api.get(`/api/promotions/${id}/stats`)
  return data
}

export const issueCouponsToSegment = async (promotionId, segmentId) => {
  const { data } = await api.post(`/api/promotions/${promotionId}/segments/${segmentId}/issue-coupons`)
  return data
}

export const createCoupon = async (payload) => {
  const { data } = await api.post('/api/coupons', payload)
  return data
}

export const generateCoupons = async (payload) => {
  const { data } = await api.post('/api/coupons/bulk', payload)
  return data
}

export const getAllCoupons = async ({ page = 0, size = 20, promotionId, status, code, sortBy, sortDir } = {}) => {
  const { data } = await api.get('/api/coupons', {
    params: {
      page,
      size,
      promotion_id: promotionId,
      status,
      code,
      sort_by: sortBy,
      sort_dir: sortDir,
    },
  })
  return data
}

export const validateCoupon = async (payload) => {
  const { data } = await api.post('/api/coupons/validate', payload)
  return data
}

export const deactivateCoupon = async (id) => {
  const { data } = await api.post(`/api/coupons/${id}/deactivate`)
  return data
}

export const getTargetSegments = async (promotionId) => {
  const { data } = await api.get(`/api/promotions/${promotionId}/target-segments`)
  return data
}

export const assignTargetSegments = async (promotionId, payload) => {
  const { data } = await api.post(`/api/promotions/${promotionId}/target-segments`, payload)
  return data
}

export const removeTargetSegment = async (promotionId, segmentId) => {
  const { data } = await api.delete(`/api/promotions/${promotionId}/target-segments/${segmentId}`)
  return data
}

export const getPromotionPreviewReach = async (promotionId) => {
  const { data } = await api.get(`/api/promotions/${promotionId}/preview-reach`)
  return data
}

export const getPromotionAnalytics = async (id, format) => {
  const { data } = await api.get(`/api/promotions/${id}/analytics`, {
    params: { format },
  })
  return data
}

export const getPromotionUsageOverTime = async (id, groupBy = 'day', format) => {
  const { data } = await api.get(`/api/promotions/${id}/analytics/usage`, {
    params: { group_by: groupBy, format },
  })
  return data
}

export const getPromotionCustomerAnalytics = async (id, format) => {
  const { data } = await api.get(`/api/promotions/${id}/analytics/customers`, {
    params: { format },
  })
  return data
}

export const comparePromotions = async (ids, format) => {
  const { data } = await api.get('/api/promotions/analytics/compare', {
    params: { ids: ids.join(','), format },
  })
  return data
}

export const exportPromotionAnalytics = async ({ promotionId, promotionName = 'Analytics', analyticsType = 'main', groupBy = 'day' }) => {
  if (!promotionId) throw new Error('promotionId is required')

  let endpoint = `/api/promotions/${promotionId}/analytics`
  const params = { format: 'excel' }

  if (analyticsType === 'usage') {
    endpoint = `/api/promotions/${promotionId}/analytics/usage`
    params.group_by = groupBy
  } else if (analyticsType === 'customers') {
    endpoint = `/api/promotions/${promotionId}/analytics/customers`
  }

  const response = await api.get(endpoint, {
    params,
    responseType: 'blob',
  })

  const contentType = response.headers?.['content-type'] || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  
  // Convert promotion name to PascalCase (remove spaces and capitalize)
  const pascalName = (promotionName || 'Analytics').replace(/\s+/g, '').replace(/^./, (c) => c.toUpperCase())
  const fileName = `${pascalName}.xlsx`
  
  const blob = response.data instanceof Blob ? response.data : new Blob([response.data], { type: contentType })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

export default {
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  activatePromotion,
  deactivatePromotion,
  getPromotionStats,
  issueCouponsToSegment,
  createCoupon,
  generateCoupons,
  getAllCoupons,
  validateCoupon,
  deactivateCoupon,
  getTargetSegments,
  assignTargetSegments,
  removeTargetSegment,
  getPromotionAnalytics,
  getPromotionUsageOverTime,
  getPromotionCustomerAnalytics,
  comparePromotions,
  exportPromotionAnalytics,
}
