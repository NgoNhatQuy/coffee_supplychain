const AUTH_STORAGE_KEY = 'coffeefc_auth'

export function getAuth() {
  const raw =
    localStorage.getItem(AUTH_STORAGE_KEY) ||
    sessionStorage.getItem(AUTH_STORAGE_KEY)

  if (!raw) return null

  try {
    const parsed = JSON.parse(raw)
    return parsed?.accessToken ? parsed : null
  } catch {
    return null
  }
}

export function saveAuth({ accessToken, refreshToken, user }, remember = false) {
  const storage = remember ? localStorage : sessionStorage
  localStorage.removeItem(AUTH_STORAGE_KEY)
  sessionStorage.removeItem(AUTH_STORAGE_KEY)

  storage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({ accessToken, refreshToken, user }),
  )
}

export function clearAuth() {
  localStorage.removeItem(AUTH_STORAGE_KEY)
  sessionStorage.removeItem(AUTH_STORAGE_KEY)
}

export function getAccessToken() {
  return getAuth()?.accessToken || ''
}

export function getRefreshToken() {
  return getAuth()?.refreshToken || ''
}
