import { useState, useEffect, useCallback } from 'react'
import {
  getAllRoles, getRoleById, createRole, updateRole, deleteRole,
  assignPermissionsToRole, getAllPermissions, createPermission,
} from '../../services/roleApi'

function RoleManagement() {
  const [roles, setRoles] = useState([])
  const [permissions, setPermissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState({ text: '', type: '' })

  // Selected role
  const [selectedRole, setSelectedRole] = useState(null)
  const [rolePermIds, setRolePermIds] = useState([])
  const [saving, setSaving] = useState(false)

  // Create role modal
  const [showCreateRole, setShowCreateRole] = useState(false)
  const [newRole, setNewRole] = useState({ name: '', description: '' })
  const [creatingRole, setCreatingRole] = useState(false)

  // Edit role modal
  const [showEditRole, setShowEditRole] = useState(false)
  const [editRole, setEditRole] = useState({ name: '', description: '' })
  const [editingRole, setEditingRole] = useState(false)

  // Create permission modal
  const [showCreatePerm, setShowCreatePerm] = useState(false)
  const [newPerm, setNewPerm] = useState({ name: '', description: '' })
  const [creatingPerm, setCreatingPerm] = useState(false)

  const loadData = useCallback(async () => {
    try {
      const [rolesData, permsData] = await Promise.all([getAllRoles(), getAllPermissions()])
      setRoles(rolesData || [])
      setPermissions(permsData || [])
    } catch {
      setMsg({ text: 'Không thể tải dữ liệu.', type: 'danger' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleSelectRole = async (role) => {
    try {
      const detail = await getRoleById(role.id)
      setSelectedRole(detail)
      setRolePermIds((detail.permissions || []).map((p) => p.id))
    } catch {
      setMsg({ text: 'Không thể tải chi tiết role.', type: 'danger' })
    }
  }

  const togglePerm = (permId) => {
    setRolePermIds((prev) =>
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId],
    )
  }

  const handleSavePermissions = async () => {
    setSaving(true)
    try {
      const updated = await assignPermissionsToRole(selectedRole.id, rolePermIds)
      setSelectedRole(updated)
      setMsg({ text: `Cập nhật permission cho ${selectedRole.name} thành công!`, type: 'success' })
    } catch (err) {
      setMsg({ text: err.response?.data?.message || 'Lưu thất bại.', type: 'danger' })
    } finally {
      setSaving(false)
    }
  }

  const handleCreateRole = async (e) => {
    e.preventDefault()
    setCreatingRole(true)
    try {
      await createRole(newRole)
      setShowCreateRole(false)
      setNewRole({ name: '', description: '' })
      setMsg({ text: 'Tạo role thành công!', type: 'success' })
      await loadData()
    } catch (err) {
      setMsg({ text: err.response?.data?.message || 'Tạo role thất bại.', type: 'danger' })
    } finally {
      setCreatingRole(false)
    }
  }

  const openEditRole = () => {
    if (!selectedRole) return
    setEditRole({ name: selectedRole.name, description: selectedRole.description || '' })
    setShowEditRole(true)
  }

  const handleEditRole = async (e) => {
    e.preventDefault()
    setEditingRole(true)
    try {
      const updated = await updateRole(selectedRole.id, editRole)
      setSelectedRole(updated)
      setShowEditRole(false)
      setMsg({ text: 'Cập nhật role thành công!', type: 'success' })
      await loadData()
    } catch (err) {
      setMsg({ text: err.response?.data?.message || 'Cập nhật role thất bại.', type: 'danger' })
    } finally {
      setEditingRole(false)
    }
  }

  const handleDeleteRole = async () => {
    if (!selectedRole) return
    if (!window.confirm(`Xóa role "${selectedRole.name}"? Thao tác này không thể hoàn tác.`)) return
    try {
      await deleteRole(selectedRole.id)
      setSelectedRole(null)
      setRolePermIds([])
      setMsg({ text: 'Xóa role thành công!', type: 'success' })
      await loadData()
    } catch (err) {
      setMsg({ text: err.response?.data?.message || 'Xóa role thất bại.', type: 'danger' })
    }
  }

  const handleCreatePerm = async (e) => {
    e.preventDefault()
    setCreatingPerm(true)
    try {
      await createPermission(newPerm)
      setShowCreatePerm(false)
      setNewPerm({ name: '', description: '' })
      setMsg({ text: 'Tạo permission thành công!', type: 'success' })
      await loadData()
    } catch (err) {
      setMsg({ text: err.response?.data?.message || 'Tạo permission thất bại.', type: 'danger' })
    } finally {
      setCreatingPerm(false)
    }
  }

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--cf-text-muted)' }}>Đang tải...</div>
  }

  return (
    <>
      {msg.text && (
        <div className={`cf-alert ${msg.type}`}>
          <span>{msg.text}</span>
          <button className="cf-alert-close" onClick={() => setMsg({ text: '', type: '' })}>×</button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* ── Left: Roles ── */}
        <div className="cf-card">
          <div className="cf-card-header">
            <h6>Roles</h6>
            <button className="cf-btn primary sm" onClick={() => setShowCreateRole(true)}>+ Tạo Role</button>
          </div>
          {roles.length === 0 ? (
            <div className="cf-card-body" style={{ textAlign: 'center', color: 'var(--cf-text-muted)' }}>Chưa có role nào.</div>
          ) : (
            roles.map((r) => (
              <div
                key={r.id}
                className={`cf-list-item ${selectedRole?.id === r.id ? 'active' : ''}`}
                onClick={() => handleSelectRole(r)}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{r.name}</div>
                  {r.description && <div style={{ fontSize: '0.8rem', color: 'var(--cf-text-muted)' }}>{r.description}</div>}
                </div>
                <span className="cf-badge role">{r.permissions?.length || 0}</span>
              </div>
            ))
          )}
        </div>

        {/* ── Right: Permissions ── */}
        <div className="cf-card">
          {selectedRole ? (
            <>
              <div className="cf-card-header">
                <div>
                  <span style={{ fontWeight: 600 }}>Permissions cho: </span>
                  <span className="cf-badge role">{selectedRole.name}</span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="cf-btn outline sm" onClick={openEditRole}>Sửa Role</button>
                  <button className="cf-btn danger sm" onClick={handleDeleteRole}>Xóa Role</button>
                </div>
              </div>
              <div className="cf-card-body">
                {permissions.length === 0 ? (
                  <p style={{ color: 'var(--cf-text-muted)' }}>Chưa có permission nào trong hệ thống.</p>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.75rem' }}>
                    {permissions.map((p) => (
                      <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0.75rem', background: rolePermIds.includes(p.id) ? 'rgba(125,77,39,0.06)' : 'transparent', borderRadius: '8px', cursor: 'pointer', border: '1px solid #f0e8e0' }}>
                        <span className="cf-switch">
                          <input type="checkbox" checked={rolePermIds.includes(p.id)} onChange={() => togglePerm(p.id)} />
                          <span className="cf-switch-slider" />
                        </span>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{p.name}</div>
                          {p.description && <div style={{ fontSize: '0.75rem', color: 'var(--cf-text-muted)' }}>{p.description}</div>}
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                <div style={{ borderTop: '1px solid var(--cf-border)', marginTop: '1.25rem', paddingTop: '1rem', display: 'flex', gap: '0.75rem' }}>
                  <button className="cf-btn primary" disabled={saving} onClick={handleSavePermissions}>
                    {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                  <button className="cf-btn outline" onClick={() => setShowCreatePerm(true)}>+ Tạo Permission mới</button>
                </div>
              </div>
            </>
          ) : (
            <div className="cf-card-body" style={{ textAlign: 'center', color: 'var(--cf-text-muted)', padding: '3rem 1.5rem' }}>
              <p style={{ marginBottom: '1rem' }}>← Chọn một Role bên trái để xem và quản lý permissions.</p>
              <button className="cf-btn outline" onClick={() => setShowCreatePerm(true)}>+ Tạo Permission mới</button>
            </div>
          )}
        </div>
      </div>

      {/* ── Create Role Modal ── */}
      {showCreateRole && (
        <div className="cf-modal-backdrop" onClick={() => setShowCreateRole(false)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Tạo Role mới</h4>
              <button className="cf-modal-close" onClick={() => setShowCreateRole(false)}>×</button>
            </div>
            <form onSubmit={handleCreateRole}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">Tên Role *</label>
                  <input className="cf-input" required placeholder="VD: ROLE_MANAGER" value={newRole.name}
                    onChange={(e) => setNewRole({ ...newRole, name: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Mô tả</label>
                  <input className="cf-input" placeholder="Mô tả vai trò" value={newRole.description}
                    onChange={(e) => setNewRole({ ...newRole, description: e.target.value })} />
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowCreateRole(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary" disabled={creatingRole}>
                  {creatingRole ? 'Đang tạo...' : 'Tạo Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Role Modal ── */}
      {showEditRole && (
        <div className="cf-modal-backdrop" onClick={() => setShowEditRole(false)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Sửa Role</h4>
              <button className="cf-modal-close" onClick={() => setShowEditRole(false)}>×</button>
            </div>
            <form onSubmit={handleEditRole}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">Tên Role *</label>
                  <input className="cf-input" required value={editRole.name}
                    onChange={(e) => setEditRole({ ...editRole, name: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Mô tả</label>
                  <input className="cf-input" value={editRole.description}
                    onChange={(e) => setEditRole({ ...editRole, description: e.target.value })} />
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowEditRole(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary" disabled={editingRole}>
                  {editingRole ? 'Đang lưu...' : 'Cập nhật'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Create Permission Modal ── */}
      {showCreatePerm && (
        <div className="cf-modal-backdrop" onClick={() => setShowCreatePerm(false)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Tạo Permission mới</h4>
              <button className="cf-modal-close" onClick={() => setShowCreatePerm(false)}>×</button>
            </div>
            <form onSubmit={handleCreatePerm}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">Tên Permission *</label>
                  <input className="cf-input" required placeholder="VD: user:read, product:create" value={newPerm.name}
                    onChange={(e) => setNewPerm({ ...newPerm, name: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Mô tả</label>
                  <input className="cf-input" placeholder="Mô tả quyền" value={newPerm.description}
                    onChange={(e) => setNewPerm({ ...newPerm, description: e.target.value })} />
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowCreatePerm(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary" disabled={creatingPerm}>
                  {creatingPerm ? 'Đang tạo...' : 'Tạo Permission'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default RoleManagement
