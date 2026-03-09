import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Badge, Button, Spinner, Table } from 'react-bootstrap'
import { getAllUsers, lockUser, unlockUser } from '../services/adminApi'

const AUTH_STORAGE_KEY = 'coffeefc_auth'

function getAuthFromStorage() {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY) || sessionStorage.getItem(AUTH_STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    return parsed?.accessToken ? parsed : null
  } catch {
    return null
  }
}

function isAdmin(authData) {
  const roles = authData?.user?.roles
  if (!Array.isArray(roles)) return false
  return roles.includes('ROLE_ADMIN')
}

function UserManagement() {
  const navigate = useNavigate()
  const [authData] = useState(getAuthFromStorage)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(null)

  useEffect(() => {
    if (!authData) {
      navigate('/login')
      return
    }
    if (!isAdmin(authData)) {
      navigate('/')
      return
    }
    fetchUsers()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchUsers() {
    setLoading(true)
    setError('')
    try {
      const payload = await getAllUsers()
      setUsers(payload?.data || [])
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách người dùng')
    } finally {
      setLoading(false)
    }
  }

  async function handleToggleLock(user) {
    const action = user.isActive ? lockUser : unlockUser
    const label = user.isActive ? 'khóa' : 'mở khóa'
    if (!window.confirm(`Bạn có chắc muốn ${label} tài khoản "${user.email}" không?`)) return

    setActionLoading(user.id)
    setError('')
    try {
      const payload = await action(user.id)
      const updated = payload?.data
      if (updated) {
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      }
    } catch (err) {
      setError(err.message || `Không thể ${label} tài khoản`)
    } finally {
      setActionLoading(null)
    }
  }

  if (!authData || !isAdmin(authData)) return null

  return (
    <main className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h4 mb-0">Quản lý tài khoản người dùng</h2>
        <Button variant="outline-secondary" size="sm" onClick={fetchUsers} disabled={loading}>
          Làm mới
        </Button>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="secondary" />
        </div>
      ) : (
        <div className="card shadow-sm">
          <div className="card-body p-0">
            <Table hover responsive className="mb-0">
              <thead className="table-dark">
                <tr>
                  <th style={{ width: 50 }}>#</th>
                  <th>Email</th>
                  <th>Họ tên</th>
                  <th>Roles</th>
                  <th>Trạng thái</th>
                  <th style={{ width: 120 }}>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-muted py-4">
                      Không có người dùng nào
                    </td>
                  </tr>
                ) : (
                  users.map((user, index) => (
                    <tr key={user.id}>
                      <td>{index + 1}</td>
                      <td>{user.email}</td>
                      <td>{user.fullName || '—'}</td>
                      <td>
                        {Array.isArray(user.roles) && user.roles.length > 0
                          ? user.roles.map((role) => (
                              <Badge key={role} bg="secondary" className="me-1">
                                {role.replace('ROLE_', '')}
                              </Badge>
                            ))
                          : '—'}
                      </td>
                      <td>
                        {user.isActive ? (
                          <Badge bg="success">Hoạt động</Badge>
                        ) : (
                          <Badge bg="danger">Đã khóa</Badge>
                        )}
                      </td>
                      <td>
                        <Button
                          size="sm"
                          variant={user.isActive ? 'outline-danger' : 'outline-success'}
                          disabled={actionLoading === user.id}
                          onClick={() => handleToggleLock(user)}
                        >
                          {actionLoading === user.id ? (
                            <Spinner animation="border" size="sm" />
                          ) : user.isActive ? (
                            'Khóa'
                          ) : (
                            'Mở khóa'
                          )}
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>
        </div>
      )}
    </main>
  )
}

export default UserManagement
