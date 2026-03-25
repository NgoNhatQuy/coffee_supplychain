import axios from 'axios'
import { getAccessToken, getRefreshToken, saveAuth, clearAuth, getAuth } from './authStorage'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  if (config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type']
  }

  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error)
    } else {
      resolve(token)
    }
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error)
    }

    // Don't intercept auth endpoints (login/register) — they legitimately return 401
    const url = originalRequest.url || ''
    if (url.includes('/api/auth/login') || url.includes('/api/auth/register')) {
      return Promise.reject(error)
    }

    const refreshToken = getRefreshToken()
    if (!refreshToken) {
      clearAuth()
      window.location.href = '/login'
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`
        return api(originalRequest)
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const { data } = await axios.post(
        `${API_BASE_URL}/api/auth/refresh-token?refreshToken=${encodeURIComponent(refreshToken)}`,
      )

      const result = data.data || data
      const auth = getAuth()
      const isRemember = !!localStorage.getItem('coffeefc_auth')

      saveAuth(
        {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken || refreshToken,
          user: result.user || auth?.user,
        },
        isRemember,
      )

      processQueue(null, result.accessToken)
      originalRequest.headers.Authorization = `Bearer ${result.accessToken}`
      return api(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError, null)
      clearAuth()
      window.location.href = '/login'
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)

export default api

// ===== CATEGORIES =====
export const categoryService = {
  getAll: (params) => api.get('/categories', { params }),
  getById: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
  reorder: (items) => api.put('/categories/reorder', { items }),
}

// ===== PRODUCTS =====
export const productService = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  duplicate: (id) => api.post(`/products/${id}/duplicate`),
  
  // Ingredients
  assignIngredients: (productId, ingredients) => 
    api.post(`/products/${productId}/ingredients`, { ingredients }),
  getIngredients: (productId) => api.get(`/products/${productId}/ingredients`),
  updateIngredient: (productId, ingredientId, data) => 
    api.put(`/products/${productId}/ingredients/${ingredientId}`, data),
  removeIngredient: (productId, ingredientId) => 
    api.delete(`/products/${productId}/ingredients/${ingredientId}`),
  
  // Category
  assignCategory: (productId, categoryId) => 
    api.put(`/products/${productId}/category`, { categoryId }),
  assignTags: (productId, tagIds) => 
    api.post(`/products/${productId}/tags`, { tagIds }),
  bulkCategorize: (productIds, categoryId) => 
    api.put('/products/bulk/category', { productIds, categoryId }),
  
  // Images
  uploadImage: (productId, file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post(`/products/${productId}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  getImages: (productId) => api.get(`/products/${productId}/images`),
  deleteImage: (productId, imageId) => 
    api.delete(`/products/${productId}/images/${imageId}`),
  setPrimaryImage: (productId, imageId) => 
    api.put(`/products/${productId}/images/${imageId}/primary`),
  
  // Availability
  getAvailability: (productId) => api.get(`/products/${productId}/availability`),
  setGlobalAvailability: (productId, data) => 
    api.put(`/products/${productId}/availability`, data),
  setFranchiseAvailability: (productId, franchiseId, data) => 
    api.put(`/products/${productId}/availability/franchise/${franchiseId}`, data),
  bulkUpdateAvailability: (productIds, isAvailable) => 
    api.put('/products/bulk/availability', { productIds, isAvailable }),
}

// ===== INGREDIENTS =====
export const ingredientService = {
  getAll: (params) => api.get('/ingredients', { params }),
  getById: (id) => api.get(`/ingredients/${id}`),
  create: (data) => api.post('/ingredients', data),
  update: (id, data) => api.put(`/ingredients/${id}`, data),
  delete: (id) => api.delete(`/ingredients/${id}`),
}
