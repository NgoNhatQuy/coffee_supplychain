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

export const registerRequest = async ({ email, password, confirmPassword, fullName, phone, address }) => {
  try {
    const { data: payload } = await api.post('/api/auth/register', {
      email,
      password,
      confirmPassword,
      fullName,
      phone,
      address,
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
    if (!refreshToken) return
    await api.post('/api/auth/logout', { refreshToken })
  } catch (error) {
    return { ignored: true, message: extractError(error) }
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

export const verifyEmailRequest = async (token) => {
  try {
    const { data: payload } = await api.get('/api/auth/verify-email', {
      params: { token },
    })
    return { message: payload.message || 'Xác thực email thành công.' }
  } catch (error) {
    throw new Error(extractError(error))
  }
}

export const resendVerificationRequest = async (email) => {
  try {
    const { data: payload } = await api.post('/api/auth/resend-verification', null, {
      params: { email },
    })
    return { message: payload.message || 'Email xác thực đã được gửi.' }
  } catch (error) {
    throw new Error(extractError(error))
  }
}

export const requestRegistrationVerificationRequest = async (email) => {
  try {
    const { data: payload } = await api.post('/api/auth/request-registration-verification', {
      email,
    })
    return { message: payload.message || 'Email xác thực đã được gửi.' }
  } catch (error) {
    throw new Error(extractError(error))
  }
}

export const getVerificationStatusRequest = async (email) => {
  try {
    const { data: payload } = await api.get('/api/auth/verification-status', {
      params: { email },
    })
    return { verified: Boolean(payload.data), message: payload.message || '' }
  } catch (error) {
    throw new Error(extractError(error))
  }
}

export const resetPasswordRequest = async ({ token, newPassword, confirmPassword }) => {
  try {
    const { data: payload } = await api.post('/api/auth/reset-password', {
      token,
      newPassword,
      confirmPassword,
    })
    return { message: payload.message || 'Đặt lại mật khẩu thành công.' }
  } catch (error) {
    throw new Error(extractError(error))
  }
}

