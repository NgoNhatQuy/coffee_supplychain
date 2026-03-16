import api from './api'

// ── Roles ──

export const getAllRoles = async () => {
  const { data } = await api.get('/api/roles')
  return data.data
}

export const getRoleById = async (id) => {
  const { data } = await api.get(`/api/roles/${id}`)
  return data.data
}

export const createRole = async ({ name, description }) => {
  const { data } = await api.post('/api/roles', { name, description })
  return data.data
}

export const updateRole = async (id, { name, description }) => {
  const { data } = await api.put(`/api/roles/${id}`, { name, description })
  return data.data
}

export const deleteRole = async (id) => {
  await api.delete(`/api/roles/${id}`)
}

export const assignPermissionsToRole = async (roleId, permissionIds) => {
  const { data } = await api.post(`/api/roles/${roleId}/assign-permissions`, { permissionIds })
  return data.data
}

// ── Permissions ──

export const getAllPermissions = async () => {
  const { data } = await api.get('/api/permissions')
  return data.data
}

export const createPermission = async ({ name, description }) => {
  const { data } = await api.post('/api/permissions', { name, description })
  return data.data
}

export const updatePermission = async (id, { name, description }) => {
  const { data } = await api.put(`/api/permissions/${id}`, { name, description })
  return data.data
}

export const deletePermission = async (id) => {
  await api.delete(`/api/permissions/${id}`)
}
