import api from './api'

const CART_STORAGE_KEY = 'cf_cart_items'

const readLocalCart = () => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const writeLocalCart = (items) => {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
}

const upsertLocalItem = ({ id, name, price, quantity }) => {
  if (!id) return readLocalCart()

  const current = readLocalCart()
  const existing = current.find((item) => String(item.id) === String(id))

  if (existing) {
    const next = current.map((item) =>
      String(item.id) === String(id)
        ? { ...item, quantity: Number(item.quantity || 0) + Number(quantity || 1) }
        : item,
    )
    writeLocalCart(next)
    return next
  }

  const next = [
    ...current,
    {
      id: String(id),
      name: name || 'Sản phẩm',
      price: Number(price || 0),
      quantity: Number(quantity || 1),
    },
  ]
  writeLocalCart(next)
  return next
}

const addToCart = async (productOrId, quantity = 1) => {
  const productId = typeof productOrId === 'object' ? productOrId?.id : productOrId

  try {
    const { data } = await api.post('/api/carts', { productId, quantity })
    return data.data || data
  } catch {
    // Fallback local cart so users can continue checkout flow even if cart API is unavailable.
    return upsertLocalItem({
      id: productId,
      name: typeof productOrId === 'object' ? productOrId?.name : undefined,
      price: typeof productOrId === 'object' ? productOrId?.price : undefined,
      quantity,
    })
  }
}

const getLocalCart = () => readLocalCart()

const clearLocalCart = () => writeLocalCart([])

const cartApi = {
  addToCart,
  getLocalCart,
  clearLocalCart,
}

export default cartApi
