import api from './api'

// Tạo query params dùng chung cho các API lịch sử đơn hàng.
const buildOrderHistoryParams = ({ status, page = 0, size = 10 } = {}) => {
  const params = { page, size }
  if (status) {
    params.status = status
  }
  return params
}

// ==========================
// ĐƠN HÀNG CỦA KHÁCH HÀNG
// ==========================
export const getMyOrderHistory = async ({ status, page = 0, size = 10 } = {}) => {
  const { data } = await api.get('/api/customers/me/orders', {
    params: buildOrderHistoryParams({ status, page, size }),
  })
  return data.data
}

export const cancelMyOrder = async (orderId) => {
  const { data } = await api.put(`/api/customers/me/orders/${orderId}/cancel`)
  return data.data
}

export const getCustomerOrderHistory = async (customerId, { status, page = 0, size = 10 } = {}) => {
  const { data } = await api.get(`/api/customers/${customerId}/orders`, {
    params: buildOrderHistoryParams({ status, page, size }),
  })
  return data.data
}

export const getCustomerOrderDetail = async (customerId, orderId) => {
  const { data } = await api.get(`/api/customers/${customerId}/orders/${orderId}`)
  return data.data
}

// Tìm khách hàng để phục vụ màn hình lịch sử đơn hàng.
export const searchCustomersForOrders = async ({ keyword = '', page = 0, size = 10 } = {}) => {
  const { data } = await api.get('/api/customers', {
    params: { keyword: keyword || undefined, page, size, sort: 'createdAt,desc' },
  })
  return data.data
}

// ==========================
// QUẢN LÝ KHÁCH HÀNG
// ==========================
export const searchCustomers = async ({
  keyword,
  tier,
  segmentId,
  withoutTier = false,
  withoutSegment = false,
  page = 0,
  size = 10,
} = {}) => {
  const { data } = await api.get('/api/customers', {
    params: {
      keyword: keyword || undefined,
      tier: tier || undefined,
      segmentId: segmentId || undefined,
      withoutTier: withoutTier || undefined,
      withoutSegment: withoutSegment || undefined,
      page,
      size,
      sort: 'createdAt,desc',
    },
  })
  return data.data
}

// Only customers with ROLE_USER (for loyalty points adjustment)
export const searchRoleUsers = async ({
  keyword,
  tier,
  segmentId,
  withoutTier = false,
  withoutSegment = false,
  page = 0,
  size = 10,
} = {}) => {
  const { data } = await api.get('/api/customers/role-users', {
    params: {
      keyword: keyword || undefined,
      tier: tier || undefined,
      segmentId: segmentId || undefined,
      withoutTier: withoutTier || undefined,
      withoutSegment: withoutSegment || undefined,
      page,
      size,
      sort: 'createdAt,desc',
    },
  })
  return data.data
}

export const getCustomerById = async (customerId) => {
  const { data } = await api.get(`/api/customers/${customerId}`)
  return data.data
}

export const createCustomerAccount = async (payload) => {
  const { data } = await api.post('/api/customers', payload)
  return data.data
}

export const updateCustomerProfile = async (customerId, payload) => {
  const { data } = await api.put(`/api/customers/${customerId}`, payload)
  return data.data
}

// ==========================
// LOYALTY
// ==========================
export const getCustomerLoyalty = async (customerId) => {
  const { data } = await api.get(`/api/customers/${customerId}/loyalty`)
  return data.data
}

export const getMyLoyalty = async () => {
  const { data } = await api.get('/api/customers/me/loyalty')
  return data.data
}

// ==========================
// SEGMENT KHÁCH HÀNG
// ==========================
export const getSegments = async ({ page = 0, size = 20 } = {}) => {
  const { data } = await api.get('/api/customers/segments', { params: { page, size } })
  return data.data
}

export const createSegment = async (payload) => {
  const { data } = await api.post('/api/customers/segments', payload)
  return data.data
}

export const updateSegment = async (segmentId, payload) => {
  const { data } = await api.put(`/api/customers/segments/${segmentId}`, payload)
  return data.data
}

export const deleteSegment = async (segmentId) => {
  const { data } = await api.delete(`/api/customers/segments/${segmentId}`)
  return data
}

// Cập nhật trạng thái đơn hàng từ màn hình quản trị.
export const updateOrderStatus = async (orderId, status) => {
  const { data } = await api.put(`/api/customers/${orderId}/status`, { status })
  return data.data
}

export const getCustomersBySegment = async (segmentId, { page = 0, size = 10 } = {}) => {
  const { data } = await api.get(`/api/customers/segments/${segmentId}/customers`, {
    params: { page, size },
  })
  return data.data
}

export const assignCustomersToSegment = async (segmentId, customerIds) => {
  const { data } = await api.post(`/api/customers/segments/${segmentId}/assign`, {
    customerIds,
  })
  return data
}

export const removeCustomersFromSegment = async (segmentId, customerIds) => {
  const { data } = await api.post(`/api/customers/segments/${segmentId}/remove`, {
    customerIds,
  })
  return data
}
