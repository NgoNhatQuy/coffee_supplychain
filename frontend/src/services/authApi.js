const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

const LOGIN_PATH = import.meta.env.VITE_AUTH_LOGIN_PATH || '/api/auth/login'
const REGISTER_PATH = import.meta.env.VITE_AUTH_REGISTER_PATH || '/api/auth/register'

const getFullUrl = (path) => {
  if (!API_BASE_URL) {
    return path
  }

  const normalizedBase = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return normalizedBase + normalizedPath
}

const getErrorMessage = (payload) => {
  if (!payload) {
    return 'Yêu cầu thất bại.'
  }

  if (payload.message) {
    return payload.message
  }

  if (payload.data && typeof payload.data === 'object') {
    const firstError = Object.values(payload.data).find((value) => typeof value === 'string' && value.trim())
    if (firstError) {
      return firstError
    }
  }

  if (payload.error) {
    return payload.error
  }

  return 'Yêu cầu thất bại.'
}

const postData = async (path, body) => {
  const response = await fetch(getFullUrl(path), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload))
  }

  return payload || {}
}

export const loginRequest = async ({ email, password }) => {
  const payload = await postData(LOGIN_PATH, {
    email,
    password,
  })

  const data = payload.data || payload

  let accessToken = ''
  let refreshToken = ''
  let user = null

  if (data.accessToken) {
    accessToken = data.accessToken
  } else if (data.token) {
    accessToken = data.token
  }

  if (data.refreshToken) {
    refreshToken = data.refreshToken
  }

  if (data.user) {
    user = data.user
  }

  return {
    message: payload.message || '',
    accessToken,
    refreshToken,
    user,
  }
}

export const registerRequest = async ({ email, password, fullName }) => {
  const payload = await postData(REGISTER_PATH, {
    email,
    password,
    fullName,
  })

  return {
    message: payload.message || 'Đăng ký thành công.',
    data: payload.data || null,
  }
}
