import api from './api'

const extractError = (error) => {
  const data = error.response?.data
  if (data?.data && typeof data.data === 'object') {
    const messages = Object.values(data.data).filter((v) => typeof v === 'string' && v.trim())
    if (messages.length) return messages.join('. ')
  }
  if (data?.message) return data.message
  if (data?.error) return data.error
  return error.message || 'Yêu cầu thất bại.'
}

export const loginRequest = async ({ email, password }) => {
  try {
    const { data: payload } = await api.post('/api/auth/login', { email, password })
    const data = payload.data || payload

    return {
      message: payload.message || '',
      accessToken: data.accessToken || data.token || '',
      refreshToken: data.refreshToken || '',
      user: data.user || null,
    }
  } catch (error) {
    throw new Error(extractError(error))
  }
}

export const registerRequest = async ({ email, password, confirmPassword, fullName, phone }) => {
  try {
    const { data: payload } = await api.post('/api/auth/register', {
      email,
      password,
      confirmPassword,
      fullName,
      phone,
    })

    return {
      message: payload.message || 'Đăng ký thành công.',
      data: payload.data || null,
    }
  } catch (error) {
    throw new Error(extractError(error))
  }
}

export const logoutRequest = async (refreshToken) => {
  try {
    await api.post(`/api/auth/logout?refreshToken=${encodeURIComponent(refreshToken)}`)
  } catch {
    // silent fail — still clear local auth
  }
}

export const forgotPasswordRequest = async (email) => {
  try {
    const { data: payload } = await api.post('/api/auth/forgot-password', { email })
    return { message: payload.message || 'Link đặt lại mật khẩu đã được gửi.' }
  } catch (error) {
    throw new Error(extractError(error))
  }
}
