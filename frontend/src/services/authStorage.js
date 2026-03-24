// Kiểm tra user có permission nào trong danh sách không
export function hasPermission(permissions) {
  const auth = getAuth();
  if (!auth || !Array.isArray(auth.user?.permissions)) return false;
  if (!permissions || permissions.length === 0) return true;
  return permissions.some((p) => auth.user.permissions.includes(p));
}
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
