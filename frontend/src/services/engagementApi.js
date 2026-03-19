import api from './api'

export const getPromotions = async ({ page = 0, size = 20 } = {}) => {
  const { data } = await api.get('/api/promotions', { params: { page, size } })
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

export const getPromotionStats = async (id) => {
  const { data } = await api.get(`/api/promotions/${id}/stats`)
  return data
}

export const assignPromotionToSegment = async (promotionId, segmentId) => {
  const { data } = await api.post(`/api/promotions/${promotionId}/segments/${segmentId}/apply`)
  return data
}

export default {
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  getPromotionStats,
  assignPromotionToSegment,
}
