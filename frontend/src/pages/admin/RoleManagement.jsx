import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  getAllRoles,
  getRoleById,
  getAllPermissions,
  createRole,
  updateRole,
  deleteRole,
  assignPermissionsToRole,
  createPermission,
  updatePermission,
  deletePermission,
} from '../../services/roleApi'
function RoleManagement() {
  const [roles, setRoles] = useState([])
  const [permissions, setPermissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState({ text: '', type: '' })

  const [selectedRole, setSelectedRole] = useState(null)
  const [rolePermIds, setRolePermIds] = useState([])
  const [originalRolePermIds, setOriginalRolePermIds] = useState([])
  const [permSearch, setPermSearch] = useState('')
  const [permFilter, setPermFilter] = useState('all')
  const [saving, setSaving] = useState(false)

  const [showCreateRole, setShowCreateRole] = useState(false)
  const [newRole, setNewRole] = useState({ name: '', description: '' })
  const [creatingRole, setCreatingRole] = useState(false)
  const [createRoleMsg, setCreateRoleMsg] = useState({ text: '', type: '' })

  const [showEditRole, setShowEditRole] = useState(false)
  const [editRole, setEditRole] = useState({ name: '', description: '' })
  const [editingRole, setEditingRole] = useState(false)
  const [editRoleMsg, setEditRoleMsg] = useState({ text: '', type: '' })

  const [showCreatePerm, setShowCreatePerm] = useState(false)
  const [newPerm, setNewPerm] = useState({ name: '', description: '' })
  const [creatingPerm, setCreatingPerm] = useState(false)
  const [createPermMsg, setCreatePermMsg] = useState({ text: '', type: '' })

  const [showEditPerm, setShowEditPerm] = useState(false)
  const [editPerm, setEditPerm] = useState({ id: null, name: '', description: '' })
  const [editingPerm, setEditingPerm] = useState(false)
  const [editPermMsg, setEditPermMsg] = useState({ text: '', type: '' })

  const [openMenuPermId, setOpenMenuPermId] = useState(null)
  const [openRoleMenu, setOpenRoleMenu] = useState(false)

  const selectedRoleId = selectedRole?.id || null

  const sortedCurrentPermIds = useMemo(
    () => [...rolePermIds].sort((a, b) => a - b),
    [rolePermIds]
  )

  const sortedOriginalPermIds = useMemo(
    () => [...originalRolePermIds].sort((a, b) => a - b),
    [originalRolePermIds]
  )

  const hasUnsavedChanges = useMemo(() => {
    if (sortedCurrentPermIds.length !== sortedOriginalPermIds.length) return true
    return sortedCurrentPermIds.some((id, idx) => id !== sortedOriginalPermIds[idx])
  }, [sortedCurrentPermIds, sortedOriginalPermIds])

  const permissionGroupLabel = useCallback((permName = '') => {
    if (permName.startsWith('PERMISSION_')) return 'Core'
    if (permName.includes(':')) {
      const prefix = permName.split(':')[0] || 'other'
      return prefix.toUpperCase()
    }
    if (permName.includes('_')) {
      const prefix = permName.split('_')[0] || 'other'
      return prefix.toUpperCase()
    }
    return 'OTHER'
  }, [])

  const handleSelectRole = useCallback(async (role) => {
    if (!role?.id) {
      setMsg({ text: 'Role khong hop le (thieu id).', type: 'danger' })
      return
    }

    try {
      const detail = await getRoleById(role.id)
      setSelectedRole(detail)
      const selectedPermIds = (detail.permissions || []).map((p) => p.id)
      setRolePermIds(selectedPermIds)
      setOriginalRolePermIds(selectedPermIds)
      setPermSearch('')
      setPermFilter('all')
      setMsg((prev) => (prev.type === 'danger' ? { text: '', type: '' } : prev))
    } catch (err) {
      const backendMsg = err.response?.data?.message || err.response?.data?.error
      const status = err.response?.status
      setMsg({
        text: backendMsg || `Khong the tai chi tiet role${status ? ` (HTTP ${status})` : ''}.`,
        type: 'danger',
      })
    }
  }, [])

  const loadData = useCallback(async () => {
    try {
      const [rolesData, permsData] = await Promise.all([getAllRoles(), getAllPermissions()])
      const safeRoles = rolesData || []

      setRoles(safeRoles)
      setPermissions(permsData || [])

      if (safeRoles.length === 0) {
        setSelectedRole(null)
        setRolePermIds([])
        return
      }

      const shouldKeepCurrent = selectedRoleId && safeRoles.some((r) => r.id === selectedRoleId)
      const nextRole = shouldKeepCurrent
        ? safeRoles.find((r) => r.id === selectedRoleId)
        : safeRoles[0]

      if (nextRole) {
        await handleSelectRole(nextRole)
      }
    } catch {
      setMsg({ text: 'Khong the tai du lieu.', type: 'danger' })
    } finally {
      setLoading(false)
    }
  }, [selectedRoleId, handleSelectRole])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (!loading && roles.length > 0 && !selectedRole) {
      handleSelectRole(roles[0])
    }
  }, [loading, roles, selectedRole, handleSelectRole])

  const togglePerm = (permId) => {
    setRolePermIds((prev) => (
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId]
    ))
  }

  const handleBulkGroup = (groupName, checked) => {
    const idsInGroup = permissions
      .filter((p) => permissionGroupLabel(p.name) === groupName)
      .map((p) => p.id)

    if (!idsInGroup.length) return

    setRolePermIds((prev) => {
      const next = new Set(prev)
      idsInGroup.forEach((id) => {
        if (checked) next.add(id)
        else next.delete(id)
      })
      return [...next]
    })
  }

  const filteredPermissions = useMemo(() => {
    const keyword = permSearch.trim().toLowerCase()

    return permissions.filter((p) => {
      const isEnabled = rolePermIds.includes(p.id)

      if (permFilter === 'enabled' && !isEnabled) return false
      if (permFilter === 'disabled' && isEnabled) return false
      if (permFilter === 'changed') {
        const wasEnabled = originalRolePermIds.includes(p.id)
        if (wasEnabled === isEnabled) return false
      }

      if (!keyword) return true

      return (
        p.name?.toLowerCase().includes(keyword) ||
        p.description?.toLowerCase().includes(keyword)
      )
    })
  }, [permissions, rolePermIds, originalRolePermIds, permSearch, permFilter])

  const groupedPermissions = useMemo(() => {
    return filteredPermissions.reduce((acc, p) => {
      const key = permissionGroupLabel(p.name)
      if (!acc[key]) acc[key] = []
      acc[key].push(p)
      return acc
    }, {})
  }, [filteredPermissions, permissionGroupLabel])

  const permissionGroups = useMemo(
    () => Object.entries(groupedPermissions).sort((a, b) => a[0].localeCompare(b[0])),
    [groupedPermissions]
  )

  const handleSavePermissions = async () => {
    if (!selectedRole) return

    setSaving(true)
    try {
      const updated = await assignPermissionsToRole(selectedRole.id, rolePermIds)
      setSelectedRole(updated)
      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
      setOriginalRolePermIds((updated.permissions || []).map((p) => p.id))
      setMsg({ text: `Cap nhat permission cho ${selectedRole.name} thanh cong!`, type: 'success' })
    } catch (err) {
      setMsg({ text: err.response?.data?.message || 'Luu that bai.', type: 'danger' })
    } finally {
      setSaving(false)
    }
  }

  const handleCreateRole = async (e) => {
    e.preventDefault()
    setCreatingRole(true)
    try {
      const created = await createRole({
        name: newRole.name.trim(),
        description: newRole.description.trim(),
      })
      setShowCreateRole(false)
      setNewRole({ name: '', description: '' })
      setMsg({ text: 'Tao role thanh cong!', type: 'success' })
      await loadData()
      if (created?.id) {
        await handleSelectRole(created)
      }
    } catch (err) {
      setCreateRoleMsg({ text: err.response?.data?.message || 'Tao role that bai.', type: 'danger' })
    } finally {
      setCreatingRole(false)
    }
  }

  const openEditRole = () => {
    if (!selectedRole) return
    setEditRoleMsg({ text: '', type: '' })
    setEditRole({ name: selectedRole.name, description: selectedRole.description || '' })
    setShowEditRole(true)
  }

  const handleEditRole = async (e) => {
    e.preventDefault()
    if (!selectedRole) return

    setEditingRole(true)
    try {
      const updated = await updateRole(selectedRole.id, {
        name: editRole.name.trim(),
        description: editRole.description.trim(),
      })
      setSelectedRole(updated)
      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
      setShowEditRole(false)
      setMsg({ text: 'Cap nhat role thanh cong!', type: 'success' })
      await loadData()
    } catch (err) {
      setEditRoleMsg({ text: err.response?.data?.message || 'Cap nhat role that bai.', type: 'danger' })
    } finally {
      setEditingRole(false)
    }
  }

  const handleDeleteRole = async () => {
    if (!selectedRole) return

    const ok = window.confirm(`Xoa role "${selectedRole.name}"? Thao tac nay khong the hoan tac.`)
    if (!ok) return

    try {
      await deleteRole(selectedRole.id)
      setSelectedRole(null)
      setRolePermIds([])
      setMsg({ text: 'Xoa role thanh cong!', type: 'success' })
      await loadData()
    } catch (err) {
      setMsg({ text: err.response?.data?.message || 'Xoa role that bai.', type: 'danger' })
    }
  }

  const handleCreatePerm = async (e) => {
    e.preventDefault()
    setCreatingPerm(true)
    try {
      await createPermission({
        name: newPerm.name.trim(),
        description: newPerm.description.trim(),
      })
      setShowCreatePerm(false)
      setNewPerm({ name: '', description: '' })
      setMsg({ text: 'Tao permission thanh cong!', type: 'success' })
      await loadData()
    } catch (err) {
      setCreatePermMsg({ text: err.response?.data?.message || 'Tao permission that bai.', type: 'danger' })
    } finally {
      setCreatingPerm(false)
    }
  }

  const openEditPerm = (perm) => {
    setEditPermMsg({ text: '', type: '' })
    setEditPerm({ id: perm.id, name: perm.name, description: perm.description || '' })
    setShowEditPerm(true)
  }

  const handleEditPerm = async (e) => {
    e.preventDefault()
    setEditingPerm(true)
    try {
      await updatePermission(editPerm.id, {
        name: editPerm.name.trim(),
        description: editPerm.description.trim(),
      })
      setShowEditPerm(false)
      setMsg({ text: 'Cap nhat permission thanh cong!', type: 'success' })
      await loadData()
    } catch (err) {
      setEditPermMsg({ text: err.response?.data?.message || 'Cap nhat permission that bai.', type: 'danger' })
    } finally {
      setEditingPerm(false)
    }
  }

  const handleDeletePerm = async (perm) => {
    const ok = window.confirm(`Xoa permission "${perm.name}"? Thao tac nay khong the hoan tac.`)
    if (!ok) return
    try {
      await deletePermission(perm.id)
      setMsg({ text: 'Xoa permission thanh cong!', type: 'success' })
      await loadData()
    } catch (err) {
      setMsg({ text: err.response?.data?.message || 'Xoa permission that bai.', type: 'danger' })
    }
  }

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--cf-text-muted)' }}>Dang tai...</div>
  }

  return (
    <>
      {msg.text && (
        <div className={`cf-alert ${msg.type}`}>
          <span>{msg.text}</span>
          <button className="cf-alert-close" onClick={() => setMsg({ text: '', type: '' })}>x</button>
        </div>
      )}

      <div className="cf-card rm-permissions-card rm-fullscreen-card">
          {selectedRole ? (
            <>
              <div className="cf-card-header">
                <div>
                  <span style={{ fontWeight: 600 }}>Permissions cho: </span>
                  <span className="cf-badge role">{selectedRole.name}</span>
                  {hasUnsavedChanges && <span className="rm-unsaved-chip">Unsaved</span>}
                </div>
                <div className="rm-header-actions">
                  <select
                    className="cf-select rm-role-select"
                    value={selectedRole.id}
                    onChange={(e) => {
                      const nextRole = roles.find((r) => String(r.id) === e.target.value)
                      if (nextRole) handleSelectRole(nextRole)
                    }}
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>

                  <div style={{ position: 'relative' }}>
                    <button
                      className="rm-role-menu-btn"
                      title="Tuy chon role"
                      onClick={() => setOpenRoleMenu((prev) => !prev)}
                    >
                      <i className="bi bi-three-dots-vertical" />
                    </button>
                    {openRoleMenu && (
                      <>
                        <div className="rm-role-menu-overlay" onClick={() => setOpenRoleMenu(false)} />
                        <div className="rm-role-menu-dropdown">
                          <button
                            className="rm-role-menu-item"
                            onClick={() => {
                              setOpenRoleMenu(false)
                              setShowCreateRole(true)
                            }}
                          >
                            <i className="bi bi-plus-circle" /> Tao Role
                          </button>
                          <button
                            className="rm-role-menu-item"
                            disabled={!selectedRole}
                            onClick={() => {
                              setOpenRoleMenu(false)
                              openEditRole()
                            }}
                          >
                            <i className="bi bi-pencil" /> Sua Role
                          </button>
                          <button
                            className="rm-role-menu-item danger"
                            disabled={!selectedRole}
                            onClick={() => {
                              setOpenRoleMenu(false)
                              handleDeleteRole()
                            }}
                          >
                            <i className="bi bi-trash" /> Xoa Role
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="cf-card-body rm-perm-body">
                {permissions.length === 0 ? (
                  <p style={{ color: 'var(--cf-text-muted)' }}>Chua co permission nao trong he thong.</p>
                ) : (
                  <>
                    <div className="rm-toolbar">
                      <input
                        className="cf-input"
                        placeholder="Tim permission..."
                        value={permSearch}
                        onChange={(e) => setPermSearch(e.target.value)}
                      />
                      <div className="rm-filter-row">
                        <button className={`cf-btn outline sm ${permFilter === 'all' ? 'rm-filter-active' : ''}`} onClick={() => setPermFilter('all')}>All</button>
                        <button className={`cf-btn outline sm ${permFilter === 'enabled' ? 'rm-filter-active' : ''}`} onClick={() => setPermFilter('enabled')}>Enabled</button>
                        <button className={`cf-btn outline sm ${permFilter === 'disabled' ? 'rm-filter-active' : ''}`} onClick={() => setPermFilter('disabled')}>Disabled</button>
                        <button className={`cf-btn outline sm ${permFilter === 'changed' ? 'rm-filter-active' : ''}`} onClick={() => setPermFilter('changed')}>Changed</button>
                      </div>
                    </div>

                    {openMenuPermId && (
                      <div
                        style={{ position: 'fixed', inset: 0, zIndex: 99 }}
                        onClick={() => setOpenMenuPermId(null)}
                      />
                    )}
                    {permissionGroups.length === 0 && (
                      <div className="rm-empty-state">
                        <div className="rm-empty-state-icon"><i className="bi bi-funnel" /></div>
                        <div className="rm-empty-state-title">Khong co permission phu hop</div>
                        <div className="rm-empty-state-text">
                          Thu doi bo loc hoac tim kiem de hien thi du lieu phu hop cho role nay.
                        </div>
                        <button
                          className="cf-btn outline sm rm-empty-reset-btn"
                          onClick={() => {
                            setPermFilter('all')
                            setPermSearch('')
                          }}
                        >
                          Reset bo loc
                        </button>
                      </div>
                    )}

                    {permissionGroups.map(([groupName, list]) => {
                      const enabledCount = list.filter((p) => rolePermIds.includes(p.id)).length
                      const groupState = enabledCount === 0
                        ? 'off'
                        : enabledCount === list.length
                          ? 'on'
                          : 'partial'

                      return (
                        <div key={groupName} className="rm-group-wrap">
                          <div className="rm-group-header">
                            <div>
                              <strong>{groupName}</strong>
                              <span>{enabledCount}/{list.length} dang bat</span>
                            </div>
                            <div className={`rm-group-control ${groupState}`}>
                              <button
                                type="button"
                                className={`rm-group-action on ${groupState === 'on' ? 'active' : ''}`}
                                onClick={() => handleBulkGroup(groupName, true)}
                              >
                                Bật nhóm
                              </button>
                              <button
                                type="button"
                                className={`rm-group-action off ${groupState === 'off' ? 'active' : ''}`}
                                onClick={() => handleBulkGroup(groupName, false)}
                              >
                                Tắt nhóm
                              </button>
                              {groupState === 'partial' && <span className="rm-group-state-pill">Một phần</span>}
                            </div>
                          </div>

                          <div className="rm-perm-grid">
                            {list.map((p) => (
                              <div key={p.id} style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.75rem', background: rolePermIds.includes(p.id) ? 'rgba(125,77,39,0.06)' : 'transparent', borderRadius: '8px', border: '1px solid #f0e8e0' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, cursor: 'pointer', margin: 0 }}>
                                  <span className="cf-switch">
                                    <input type="checkbox" checked={rolePermIds.includes(p.id)} onChange={() => togglePerm(p.id)} />
                                    <span className="cf-switch-slider" />
                                  </span>
                                  <div>
                                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{p.name}</div>
                                    {p.description && <div style={{ fontSize: '0.75rem', color: 'var(--cf-text-muted)' }}>{p.description}</div>}
                                  </div>
                                </label>
                                <div style={{ position: 'relative', flexShrink: 0 }}>
                                  <button
                                    title="Tuy chon"
                                    onClick={() => setOpenMenuPermId(openMenuPermId === p.id ? null : p.id)}
                                    style={{ background: 'none', border: 'none', borderRadius: '4px', width: '24px', height: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cf-text-muted)', fontSize: '16px', padding: 0, lineHeight: 1 }}
                                  ><i className="bi bi-three-dots-vertical" /></button>
                                  {openMenuPermId === p.id && (
                                    <div style={{ position: 'absolute', top: '28px', right: 0, background: '#fff', border: '1px solid #e8ddd4', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.12)', zIndex: 100, minWidth: '130px', overflow: 'hidden' }}>
                                      <button
                                        onClick={() => { setOpenMenuPermId(null); openEditPerm(p) }}
                                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.82rem', color: 'var(--cf-text)', textAlign: 'left' }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = '#fdf6f0'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                                      >
                                        <i className="bi bi-pencil" style={{ fontSize: '12px' }} /> Chinh sua
                                      </button>
                                      <div style={{ height: '1px', background: '#f0e8e0' }} />
                                      <button
                                        onClick={() => { setOpenMenuPermId(null); handleDeletePerm(p) }}
                                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.82rem', color: '#c0392b', textAlign: 'left' }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = '#fff5f5'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                                      >
                                        <i className="bi bi-trash" style={{ fontSize: '12px' }} /> Xoa
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </>
                )}
              </div>
              <div className="rm-sticky-savebar">
                <div className="rm-save-left-actions">
                  <button className="cf-btn outline" onClick={() => setShowCreatePerm(true)}>+ Tao Permission moi</button>
                </div>
                <div className="rm-save-right-actions">
                  <button className="cf-btn outline" onClick={() => setRolePermIds(originalRolePermIds)} disabled={!hasUnsavedChanges || saving}>Hoan tac</button>
                  <button className="cf-btn primary" disabled={saving || !hasUnsavedChanges} onClick={handleSavePermissions}>
                    {saving ? 'Dang luu...' : 'Luu thay doi'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="cf-card-body" style={{ textAlign: 'center', color: 'var(--cf-text-muted)', padding: '3rem 1.5rem' }}>
              <p style={{ marginBottom: '1rem' }}>Chua co role nao de gan permission.</p>
              <button className="cf-btn primary" onClick={() => setShowCreateRole(true)}>+ Tao Role</button>
            </div>
          )}
      </div>

      {showCreateRole && (
        <div className="cf-modal-backdrop" onClick={() => setShowCreateRole(false)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Tao Role moi</h4>
              <button className="cf-modal-close" aria-label="Dong" onClick={() => setShowCreateRole(false)}>x</button>
            </div>
            <form onSubmit={handleCreateRole}>
              <div className="cf-modal-body">
                {createRoleMsg.text && (
                  <div className={`cf-alert ${createRoleMsg.type}`} style={{ marginBottom: '1rem' }}>
                    <span>{createRoleMsg.text}</span>
                    <button type="button" className="cf-alert-close" onClick={() => setCreateRoleMsg({ text: '', type: '' })}>x</button>
                  </div>
                )}
                <div className="cf-form-group">
                  <label className="cf-form-label">Ten Role *</label>
                  <input className="cf-input" required placeholder="VD: ROLE_MANAGER" value={newRole.name}
                    onChange={(e) => setNewRole({ ...newRole, name: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Mo ta</label>
                  <input className="cf-input" placeholder="Mo ta vai tro" value={newRole.description}
                    onChange={(e) => setNewRole({ ...newRole, description: e.target.value })} />
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowCreateRole(false)}>Huy</button>
                <button type="submit" className="cf-btn primary" disabled={creatingRole}>
                  {creatingRole ? 'Dang tao...' : 'Tao Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditRole && (
        <div className="cf-modal-backdrop" onClick={() => setShowEditRole(false)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Sua Role</h4>
              <button className="cf-modal-close" aria-label="Dong" onClick={() => setShowEditRole(false)}>x</button>
            </div>
            <form onSubmit={handleEditRole}>
              <div className="cf-modal-body">
                {editRoleMsg.text && (
                  <div className={`cf-alert ${editRoleMsg.type}`} style={{ marginBottom: '1rem' }}>
                    <span>{editRoleMsg.text}</span>
                    <button type="button" className="cf-alert-close" onClick={() => setEditRoleMsg({ text: '', type: '' })}>x</button>
                  </div>
                )}
                <div className="cf-form-group">
                  <label className="cf-form-label">Ten Role *</label>
                  <input className="cf-input" required value={editRole.name}
                    onChange={(e) => setEditRole({ ...editRole, name: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Mo ta</label>
                  <input className="cf-input" value={editRole.description}
                    onChange={(e) => setEditRole({ ...editRole, description: e.target.value })} />
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowEditRole(false)}>Huy</button>
                <button type="submit" className="cf-btn primary" disabled={editingRole}>
                  {editingRole ? 'Dang luu...' : 'Cap nhat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditPerm && (
        <div className="cf-modal-backdrop" onClick={() => setShowEditPerm(false)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Sua Permission</h4>
              <button className="cf-modal-close" aria-label="Dong" onClick={() => setShowEditPerm(false)}>x</button>
            </div>
            <form onSubmit={handleEditPerm}>
              <div className="cf-modal-body">
                {editPermMsg.text && (
                  <div className={`cf-alert ${editPermMsg.type}`} style={{ marginBottom: '1rem' }}>
                    <span>{editPermMsg.text}</span>
                    <button type="button" className="cf-alert-close" onClick={() => setEditPermMsg({ text: '', type: '' })}>x</button>
                  </div>
                )}
                <div className="cf-form-group">
                  <label className="cf-form-label">Ten Permission *</label>
                  <input className="cf-input" required value={editPerm.name}
                    onChange={(e) => setEditPerm({ ...editPerm, name: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Mo ta</label>
                  <input className="cf-input" placeholder="Mo ta quyen" value={editPerm.description}
                    onChange={(e) => setEditPerm({ ...editPerm, description: e.target.value })} />
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowEditPerm(false)}>Huy</button>
                <button type="submit" className="cf-btn primary" disabled={editingPerm}>
                  {editingPerm ? 'Dang luu...' : 'Cap nhat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCreatePerm && (
        <div className="cf-modal-backdrop" onClick={() => setShowCreatePerm(false)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Tao Permission moi</h4>
              <button className="cf-modal-close" aria-label="Dong" onClick={() => setShowCreatePerm(false)}>x</button>
            </div>
            <form onSubmit={handleCreatePerm}>
              <div className="cf-modal-body">
                {createPermMsg.text && (
                  <div className={`cf-alert ${createPermMsg.type}`} style={{ marginBottom: '1rem' }}>
                    <span>{createPermMsg.text}</span>
                    <button type="button" className="cf-alert-close" onClick={() => setCreatePermMsg({ text: '', type: '' })}>x</button>
                  </div>
                )}
                <div className="cf-form-group">
                  <label className="cf-form-label">Ten Permission *</label>
                  <input className="cf-input" required placeholder="VD: user:read, product:create" value={newPerm.name}
                    onChange={(e) => setNewPerm({ ...newPerm, name: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Mo ta</label>
                  <input className="cf-input" placeholder="Mo ta quyen" value={newPerm.description}
                    onChange={(e) => setNewPerm({ ...newPerm, description: e.target.value })} />
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowCreatePerm(false)}>Huy</button>
                <button type="submit" className="cf-btn primary" disabled={creatingPerm}>
                  {creatingPerm ? 'Dang tao...' : 'Tao Permission'}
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
