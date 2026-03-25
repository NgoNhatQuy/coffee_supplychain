import api from './api'

const addToCart = async (productId, quantity = 1) => {
  const { data } = await api.post('/api/carts', { productId, quantity })
  return data.data || data
}

const cartApi = {
  addToCart,
}

export default cartApi
