import api from './api'

export const getAllUsers = async () => {
  const { data } = await api.get('/api/users')
  return data.data
}

export const getUserById = async (id) => {
  const { data } = await api.get(`/api/users/${id}`)
  return data.data
}

export const adminCreateUser = async ({ fullName, email, password, phone, address, roleNames }) => {
  const { data } = await api.post('/api/auth/admin/create-user', {
    fullName,
    email,
    password,
    phone,
    address,
    roleNames,
  })
  return data.data
}

export const assignRolesToUser = async (userId, roleIds) => {
  const { data } = await api.post(`/api/users/${userId}/assign-roles`, { roleIds })
  return data.data
}

export const lockUser = async (userId) => {
  const { data } = await api.patch(`/api/users/${userId}/lock`)
  return data.data
}

export const unlockUser = async (userId) => {
  const { data } = await api.patch(`/api/users/${userId}/unlock`)
  return data.data
}

export const updateAccount = async ({ fullName, phone, address, avatarFile }) => {
  const formData = new FormData()

  if (fullName !== undefined) formData.append('fullName', fullName)
  if (phone !== undefined) formData.append('phone', phone)
  if (address !== undefined) formData.append('address', address)
  if (avatarFile) formData.append('avatarFile', avatarFile)

  const { data } = await api.put('/api/auth/update-account', formData)
  return data.data
}

export const changePassword = async ({ currentPassword, newPassword, confirmPassword }) => {
  const { data } = await api.put('/api/auth/change-password', {
    currentPassword,
    newPassword,
    confirmPassword,
  })
  return data
}

export const getMe = async () => {
  const { data } = await api.get('/api/auth/me')
  return data.data
}
