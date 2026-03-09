const AUTH_STORAGE_KEY = 'coffeefc_auth'

function getToken() {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY) || sessionStorage.getItem(AUTH_STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw)?.accessToken || null
  } catch {
    return null
  }
}

async function authFetch(path, options = {}) {
  const token = getToken()
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(payload?.message || 'Yêu cầu thất bại')
  }

  return payload
}

export const getAllUsers = () => authFetch('/api/users')

export const lockUser = (id) => authFetch(`/api/users/${id}/lock`, { method: 'PATCH' })

export const unlockUser = (id) => authFetch(`/api/users/${id}/unlock`, { method: 'PATCH' })

// permission-related endpoints
export const getAllPermissions = () => authFetch('/api/permissions')

export const createPermission = (data) =>
  authFetch('/api/permissions', { method: 'POST', body: JSON.stringify(data) })

export const updatePermission = (id, data) =>
  authFetch(`/api/permissions/${id}`, { method: 'PUT', body: JSON.stringify(data) })
