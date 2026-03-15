import { useState, useEffect, useCallback } from 'react'
import { getAllUsers, adminCreateUser, lockUser, unlockUser, assignRolesToUser } from '../../services/userApi'
import { getAllRoles } from '../../services/roleApi'
import { getAuth } from '../../services/authStorage'
import { LuUsers, LuUserCheck, LuLock, LuChevronDown } from 'react-icons/lu'

function UserManagement() {
    const [users, setUsers] = useState([])
    const [roles, setRoles] = useState([])
    const [loading, setLoading] = useState(true)
    const [msg, setMsg] = useState({ text: '', type: '' })

    // Filters
    const [search, setSearch] = useState('')
    const [roleFilter, setRoleFilter] = useState('')

    // Create user modal
    const [showCreate, setShowCreate] = useState(false)
    const [createForm, setCreateForm] = useState({
        fullName: '', email: '', password: '', phone: '', address: '', roleNames: [],
    })
    const [creating, setCreating] = useState(false)

    // Assign role modal
    const [showAssign, setShowAssign] = useState(false)
    const [assignUser, setAssignUser] = useState(null)
    const [selectedRoleIds, setSelectedRoleIds] = useState([])
    const [assignDropdownOpen, setAssignDropdownOpen] = useState(false)
    const [assigning, setAssigning] = useState(false)

    const currentUser = getAuth()?.user

    const loadData = useCallback(async () => {
        try {
            const [usersData, rolesData] = await Promise.all([getAllUsers(), getAllRoles()])
            setUsers(usersData || [])
            setRoles(rolesData || [])
        } catch {
            setMsg({ text: 'Không thể tải dữ liệu.', type: 'danger' })
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        loadData()
    }, [loadData])

    // ── Filters ──
    const filtered = users.filter((u) => {
        const matchSearch =
            !search ||
            u.fullName?.toLowerCase().includes(search.toLowerCase()) ||
            u.email?.toLowerCase().includes(search.toLowerCase())
        const matchRole = !roleFilter || (u.roles && u.roles.includes(roleFilter))
        return matchSearch && matchRole
    })

    // ── Create User ──
    const handleCreate = async (e) => {
        e.preventDefault()
        setCreating(true)
        try {
            await adminCreateUser(createForm)
            setShowCreate(false)
            setCreateForm({ fullName: '', email: '', password: '', phone: '', address: '', roleNames: [] })
            setMsg({ text: 'Tạo user thành công!', type: 'success' })
            await loadData()
        } catch (err) {
            setMsg({ text: err.response?.data?.message || 'Tạo user thất bại.', type: 'danger' })
        } finally {
            setCreating(false)
        }
    }

    // ── Lock / Unlock ──
    const handleToggleLock = async (user) => {
        try {
            if (user.isActive) {
                await lockUser(user.id)
                setMsg({ text: `Đã khóa tài khoản ${user.email}`, type: 'warning' })
            } else {
                await unlockUser(user.id)
                setMsg({ text: `Đã mở khóa tài khoản ${user.email}`, type: 'success' })
            }
            await loadData()
        } catch (err) {
            setMsg({ text: err.response?.data?.message || 'Thao tác thất bại.', type: 'danger' })
        }
    }

    // ── Assign Roles ──
    const openAssignModal = (user) => {
        setAssignUser(user)
        const currentRoleIds = roles
            .filter((r) => user.roles?.includes(r.name))
            .map((r) => r.id)
        setSelectedRoleIds(currentRoleIds)
        setAssignDropdownOpen(false)
        setShowAssign(true)
    }

    const isSelf = (user) => user?.email === currentUser?.email

    const handleAssign = async () => {
        if (isSelf(assignUser)) {
            const adminRole = roles.find((r) => r.name === 'ROLE_ADMIN')
            if (adminRole && !selectedRoleIds.includes(adminRole.id)) {
                setMsg({ text: 'Không thể bỏ ROLE_ADMIN khỏi chính bạn!', type: 'danger' })
                setAssigning(false)
                return
            }
        }
        setAssigning(true)
        try {
            await assignRolesToUser(assignUser.id, selectedRoleIds)
            setShowAssign(false)
            setMsg({ text: `Cập nhật role cho ${assignUser.email} thành công!`, type: 'success' })
            await loadData()
        } catch (err) {
            setMsg({ text: err.response?.data?.message || 'Gán role thất bại.', type: 'danger' })
        } finally {
            setAssigning(false)
        }
    }

    const toggleRoleId = (id) => {
        // Prevent removing ROLE_ADMIN from self
        if (isSelf(assignUser)) {
            const adminRole = roles.find((r) => r.name === 'ROLE_ADMIN')
            if (adminRole && adminRole.id === id && selectedRoleIds.includes(id)) {
                setMsg({ text: 'Không thể bỏ ROLE_ADMIN khỏi chính bạn!', type: 'danger' })
                return
            }
        }
        setSelectedRoleIds((prev) =>
            prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id],
        )
    }

    const handleCreateRoleChange = (roleName) => {
        setCreateForm((prev) => ({
            ...prev,
            roleNames: roleName ? [roleName] : [],
        }))
    }

    const formatDate = (dateStr) => {
        if (!dateStr) return '—'
        return new Date(dateStr).toLocaleDateString('vi-VN')
    }

    const selectedRoleNames = roles
        .filter((r) => selectedRoleIds.includes(r.id))
        .map((r) => r.name)

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--cf-text-muted)' }}>Đang tải...</div>
    }

    return (
        <>
            {/* Alert */}
            {msg.text && (
                <div className={`cf-alert ${msg.type}`}>
                    <span>{msg.text}</span>
                    <button className="cf-alert-close" onClick={() => setMsg({ text: '', type: '' })}>×</button>
                </div>
            )}

            {/* Stats row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                <div className="stat-card">
                    <div className="stat-icon primary"><LuUsers size={22} /></div>
                    <div className="stat-info">
                        <h3>{users.length}</h3>
                        <p>Tổng thành viên</p>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon success"><LuUserCheck size={22} /></div>
                    <div className="stat-info">
                        <h3>{users.filter((u) => u.isActive).length}</h3>
                        <p>Đang hoạt động</p>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon danger"><LuLock size={22} /></div>
                    <div className="stat-info">
                        <h3>{users.filter((u) => !u.isActive).length}</h3>
                        <p>Đã bị khóa</p>
                    </div>
                </div>
            </div>

            {/* User Table Card */}
            <div className="cf-card">
                <div className="cf-card-header">
                    <h5>Danh sách thành viên</h5>
                    <button className="cf-btn primary" onClick={() => setShowCreate(true)}>+ Thêm User</button>
                </div>

                {/* Search / Filter */}
                <div className="cf-search-bar">
                    <input
                        className="cf-input"
                        style={{ maxWidth: 300 }}
                        placeholder="Tìm theo tên hoặc email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    <select className="cf-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                        <option value="">Tất cả Role</option>
                        {roles.map((r) => (
                            <option key={r.id} value={r.name}>{r.name}</option>
                        ))}
                    </select>
                </div>

                {/* Table */}
                <div style={{ overflowX: 'auto' }}>
                    <table className="cf-table">
                        <thead>
                        <tr>
                            <th>#</th>
                            <th>Họ tên</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Trạng thái</th>
                            <th>Verified</th>
                            <th>Ngày tạo</th>
                            <th>Hành động</th>
                        </tr>
                        </thead>
                        <tbody>
                        {filtered.length === 0 ? (
                            <tr>
                                <td colSpan={8} style={{ textAlign: 'center', color: 'var(--cf-text-muted)', padding: '2rem' }}>
                                    Không tìm thấy user nào.
                                </td>
                            </tr>
                        ) : (
                            filtered.map((u, idx) => (
                                <tr key={u.id}>
                                    <td>{idx + 1}</td>
                                    <td style={{ fontWeight: 500 }}>{u.fullName || '—'}</td>
                                    <td>{u.email}</td>
                                    <td>
                                        {u.roles?.map((r) => (
                                            <span key={r} className="cf-badge role" style={{ marginRight: '0.25rem' }}>{r}</span>
                                        ))}
                                    </td>
                                    <td>
                      <span className={`cf-badge ${u.isActive ? 'active' : 'locked'}`}>
                        {u.isActive ? 'Active' : 'Locked'}
                      </span>
                                    </td>
                                    <td>
                      <span className={`cf-badge ${u.isVerified ? 'verified' : 'unverified'}`}>
                        {u.isVerified ? 'Đã xác thực' : 'Chưa'}
                      </span>
                                    </td>
                                    <td>{formatDate(u.createdAt)}</td>
                                    <td>
                                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                                            <button className="cf-btn outline sm" onClick={() => openAssignModal(u)}>Gán Role</button>
                                            {!isSelf(u) && (
                                                <button
                                                    className={`cf-btn sm ${u.isActive ? 'danger' : 'success'}`}
                                                    onClick={() => handleToggleLock(u)}
                                                >
                                                    {u.isActive ? 'Khóa' : 'Mở khóa'}
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ── Create User Modal ── */}
            {showCreate && (
                <div className="cf-modal-backdrop" onClick={() => setShowCreate(false)}>
                    <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="cf-modal-header">
                            <h4>Thêm User mới</h4>
                            <button className="cf-modal-close" aria-label="Đóng" onClick={() => setShowCreate(false)}>×</button>
                        </div>
                        <form onSubmit={handleCreate}>
                            <div className="cf-modal-body">
                                <div className="cf-form-group">
                                    <label className="cf-form-label">Họ và tên *</label>
                                    <input className="cf-input" required value={createForm.fullName}
                                           onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })} />
                                </div>
                                <div className="cf-form-group">
                                    <label className="cf-form-label">Email *</label>
                                    <input className="cf-input" type="email" required value={createForm.email}
                                           onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
                                </div>
                                <div className="cf-form-group">
                                    <label className="cf-form-label">Mật khẩu *</label>
                                    <input className="cf-input" type="password" required value={createForm.password}
                                           onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
                                </div>
                                <div className="cf-form-grid-2">
                                    <div className="cf-form-group">
                                        <label className="cf-form-label">Số điện thoại</label>
                                        <input className="cf-input" value={createForm.phone}
                                               onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} />
                                    </div>
                                    <div className="cf-form-group">
                                        <label className="cf-form-label">Địa chỉ</label>
                                        <input className="cf-input" value={createForm.address}
                                               onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })} />
                                    </div>
                                </div>
                                <div className="cf-form-group">
                                    <label className="cf-form-label">Roles</label>
                                    <select
                                        className="cf-select"
                                        value={createForm.roleNames[0] || ''}
                                        onChange={(e) => handleCreateRoleChange(e.target.value)}
                                    >
                                        <option value="">Chọn role</option>
                                        {roles.map((r) => (
                                            <option key={r.id} value={r.name}>{r.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="cf-modal-footer">
                                <button type="button" className="cf-btn outline" onClick={() => setShowCreate(false)}>Hủy</button>
                                <button type="submit" className="cf-btn primary" disabled={creating}>
                                    {creating ? 'Đang tạo...' : 'Tạo User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── Assign Roles Modal ── */}
            {showAssign && (
                <div className="cf-modal-backdrop" onClick={() => setShowAssign(false)}>
                    <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="cf-modal-header">
                            <h4>Gán Role — {assignUser?.email}</h4>
                            <button className="cf-modal-close" aria-label="Đóng" onClick={() => { setAssignDropdownOpen(false); setShowAssign(false) }}>×</button>
                        </div>
                        <div className="cf-modal-body">
                            <div className="cf-form-group" style={{ marginBottom: 0 }}>
                                <label className="cf-form-label">Roles</label>
                                <div className="cf-multiselect">
                                    <button
                                        type="button"
                                        className="cf-multiselect-trigger"
                                        onClick={() => setAssignDropdownOpen((prev) => !prev)}
                                        aria-expanded={assignDropdownOpen}
                                        aria-haspopup="listbox"
                                    >
                    <span className="cf-multiselect-value">
                      {selectedRoleNames.length > 0 ? selectedRoleNames.join(', ') : 'Chọn role'}
                    </span>
                                        <LuChevronDown size={16} />
                                    </button>

                                    {assignDropdownOpen && (
                                        <div className="cf-multiselect-menu" role="listbox" aria-multiselectable="true">
                                            {roles.map((r) => (
                                                <label key={r.id} className="cf-multiselect-option">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedRoleIds.includes(r.id)}
                                                        onChange={() => toggleRoleId(r.id)}
                                                    />
                                                    <div>
                                                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{r.name}</div>
                                                        {r.description && <div style={{ fontSize: '0.8rem', color: 'var(--cf-text-muted)' }}>{r.description}</div>}
                                                    </div>
                                                </label>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {selectedRoleNames.length > 0 && (
                                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.65rem' }}>
                                        {selectedRoleNames.map((name) => (
                                            <span key={name} className="cf-badge role">{name}</span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="cf-modal-footer">
                            <button className="cf-btn outline" onClick={() => { setAssignDropdownOpen(false); setShowAssign(false) }}>Hủy</button>
                            <button className="cf-btn primary" disabled={assigning} onClick={handleAssign}>
                                {assigning ? 'Đang lưu...' : 'Lưu thay đổi'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

export default UserManagement
