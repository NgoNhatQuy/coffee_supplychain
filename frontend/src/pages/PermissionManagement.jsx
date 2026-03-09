import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Badge, Button, Spinner, Table, Form } from 'react-bootstrap'
import { getAllPermissions, createPermission, updatePermission } from '../services/adminApi'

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

function PermissionManagement() {
  const navigate = useNavigate()
  const [authData] = useState(getAuthFromStorage)
  const [permissions, setPermissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  // form state
  const [formMode, setFormMode] = useState('') // 'create' or 'edit'
  const [formData, setFormData] = useState({ id: null, name: '', description: '' })
  const [formErrors, setFormErrors] = useState({})

  useEffect(() => {
    if (!authData) {
      navigate('/login')
      return
    }
    if (!isAdmin(authData)) {
      navigate('/')
      return
    }
    fetchPermissions()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchPermissions() {
    setLoading(true)
    setError('')
    try {
      const payload = await getAllPermissions()
      setPermissions(payload?.data || [])
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách permissions')
    } finally {
      setLoading(false)
    }
  }

  const openCreateForm = () => {
    setFormMode('create')
    setFormData({ id: null, name: '', description: '' })
    setFormErrors({})
  }

  const openEditForm = (permission) => {
    setFormMode('edit')
    setFormData({ ...permission })
    setFormErrors({})
  }

  const closeForm = () => {
    setFormMode('')
    setFormData({ id: null, name: '', description: '' })
    setFormErrors({})
  }

  const validateForm = () => {
    const errs = {}
    if (!formData.name.trim()) {
      errs.name = 'Tên không được để trống'
    }
    setFormErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return

    setActionLoading(true)
    setError('')

    try {
      if (formMode === 'create') {
        const resp = await createPermission({
          name: formData.name.trim(),
          description: formData.description,
        })
        const created = resp?.data
        if (created) {
          setPermissions((prev) => [...prev, created])
        }
      } else if (formMode === 'edit') {
        const resp = await updatePermission(formData.id, {
          name: formData.name.trim(),
          description: formData.description,
        })
        const updated = resp?.data
        if (updated) {
          setPermissions((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
        }
      }
      closeForm()
    } catch (err) {
      setError(err.message || 'Không thể lưu permission')
    } finally {
      setActionLoading(false)
    }
  }

  if (!authData || !isAdmin(authData)) return null

  return (
    <main className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h4 mb-0">Quản lý Permissions</h2>
        <div>
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={fetchPermissions}
            disabled={loading || actionLoading}
            className="me-2"
          >
            Làm mới
          </Button>
          <Button variant="primary" size="sm" onClick={openCreateForm} disabled={actionLoading}>
            Thêm permission
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {formMode && (
        <div className="card mb-4">
          <div className="card-body">
            <h5 className="card-title">
              {formMode === 'create' ? 'Tạo permission mới' : 'Cập nhật permission'}
            </h5>
            <Form onSubmit={handleSubmit}>
              <Form.Group className="mb-3" controlId="permName">
                <Form.Label>Tên</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="nhập tên"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value })
                    setFormErrors({ ...formErrors, name: '' })
                  }}
                  isInvalid={!!formErrors.name}
                />
                <Form.Control.Feedback type="invalid">
                  {formErrors.name}
                </Form.Control.Feedback>
              </Form.Group>

              <Form.Group className="mb-3" controlId="permDesc">
                <Form.Label>Mô tả</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  placeholder="mô tả..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </Form.Group>

              <div className="d-flex justify-content-end">
                <Button
                  variant="secondary"
                  size="sm"
                  className="me-2"
                  onClick={closeForm}
                  disabled={actionLoading}
                >
                  Hủy
                </Button>
                <Button type="submit" variant="success" size="sm" disabled={actionLoading}>
                  {actionLoading ? <Spinner animation="border" size="sm" /> : 'Lưu'}
                </Button>
              </div>
            </Form>
          </div>
        </div>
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
                  <th>Tên</th>
                  <th>Mô tả</th>
                  <th style={{ width: 120 }}>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {permissions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center text-muted py-4">
                      Không có permission nào
                    </td>
                  </tr>
                ) : (
                  permissions.map((perm, index) => (
                    <tr key={perm.id}>
                      <td>{index + 1}</td>
                      <td>{perm.name}</td>
                      <td>{perm.description || '—'}</td>
                      <td>
                        <Button
                          size="sm"
                          variant="outline-primary"
                          disabled={actionLoading === perm.id}
                          onClick={() => openEditForm(perm)}
                        >
                          Sửa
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

export default PermissionManagement
