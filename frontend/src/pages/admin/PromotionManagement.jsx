import { useCallback, useEffect, useState } from 'react'
import {
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  getPromotionStats,
  assignPromotionToSegment,
} from '../../services/engagementApi'
import { getSegments } from '../../services/customerApi'
import { getAuth } from '../../services/authStorage'

const formatMoney = (value) => {
  const amount = Number(value || 0)
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount)
}

function PromotionManagement() {
  const roles = getAuth()?.user?.roles || []
  const canManage = roles.some((r) => ['ROLE_ADMIN', 'ROLE_MANAGER'].includes(r))

  const [message, setMessage] = useState({ text: '', type: '' })
  const [promotionsPage, setPromotionsPage] = useState(null)
  const [promotionQuery, setPromotionQuery] = useState({ status: '', type: '', page: 0, size: 10 })
  const [loading, setLoading] = useState(false)

  const [segmentsPage, setSegmentsPage] = useState(null)
  const [loadingSegments, setLoadingSegments] = useState(false)

  const [showCreate, setShowCreate] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createForm, setCreateForm] = useState({
    name: '',
    discountType: 'PERCENTAGE_DISCOUNT',
    discountValue: 0,
    maxQuantity: null,
    currentQuantity: 0,
    minOrderAmount: null,
    minQuantity: null,
    applicableCategoryIds: '',
    applicableProductIds: '',
    maxUsesPerCustomer: null,
    maxDiscountAmount: null,
    startDate: '',
    endDate: '',
    status: 'DRAFT',
  })

  const [showEdit, setShowEdit] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [editForm, setEditForm] = useState(null)

  const [showApply, setShowApply] = useState(false)
  const [applyPromotion, setApplyPromotion] = useState(null)
  const [applySegmentId, setApplySegmentId] = useState('')

  const [showStatsModal, setShowStatsModal] = useState(false)
  const [selectedStats, setSelectedStats] = useState(null)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [updatingPromotionId, setUpdatingPromotionId] = useState(null)

  useEffect(() => {
    if (!message.text) return
    const t = setTimeout(() => setMessage({ text: '', type: '' }), 3500)
    return () => clearTimeout(t)
  }, [message.text])

  const setError = (err, fallback) => {
    setMessage({ text: err.response?.data?.message || fallback, type: 'danger' })
  }

  const fetchPromotions = useCallback(
    async (page = 0) => {
      setLoading(true)
      try {
        const data = await getPromotions({ page, size: promotionQuery.size, status: promotionQuery.status || undefined, type: promotionQuery.type || undefined })
        setPromotionsPage(data)
      } catch (err) {
        setError(err, 'Không thể tải danh sách promotion.')
      } finally {
        setLoading(false)
      }
    },
    [promotionQuery],
  )

  const fetchSegments = useCallback(async (page = 0) => {
    setLoadingSegments(true)
    try {
      const data = await getSegments({ page, size: 50 })
      setSegmentsPage(data)
    } catch (err) {
      setError(err, 'Không thể tải danh sách segment.')
    } finally {
      setLoadingSegments(false)
    }
  }, [])

  useEffect(() => {
    fetchPromotions(0)
  }, [fetchPromotions])

  useEffect(() => {
    fetchSegments(0)
  }, [fetchSegments])

  const openCreate = () => {
    setCreateForm({
      name: '',
      discountType: 'PERCENTAGE_DISCOUNT',
      discountValue: 0,
      maxQuantity: null,
      currentQuantity: 0,
      minOrderAmount: null,
      minQuantity: null,
      applicableCategoryIds: '',
      applicableProductIds: '',
      maxUsesPerCustomer: null,
      maxDiscountAmount: null,
      startDate: '',
      endDate: '',
      status: 'DRAFT',
    })
    setShowCreate(true)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      const payload = {
        name: createForm.name.trim(),
        discountType: createForm.discountType,
        discountValue: Number(createForm.discountValue) || 0,
        maxQuantity: createForm.maxQuantity ? Number(createForm.maxQuantity) : null,
        minOrderAmount: createForm.minOrderAmount ? Number(createForm.minOrderAmount) : null,
        minQuantity: createForm.minQuantity ? Number(createForm.minQuantity) : null,
        applicableCategoryIds: createForm.applicableCategoryIds || null,
        applicableProductIds: createForm.applicableProductIds || null,
        maxUsesPerCustomer: createForm.maxUsesPerCustomer ? Number(createForm.maxUsesPerCustomer) : null,
        maxDiscountAmount: createForm.maxDiscountAmount ? Number(createForm.maxDiscountAmount) : null,
        startDate: createForm.startDate || null,
        endDate: createForm.endDate || null,
        status: createForm.status || 'DRAFT',
      }
      await createPromotion(payload)
      setShowCreate(false)
      setMessage({ text: 'Tạo promotion thành công.', type: 'success' })
      fetchPromotions(0)
    } catch (err) {
      setError(err, 'Tạo promotion thất bại.')
    } finally {
      setCreating(false)
    }
  }

  const openEdit = (promo) => {
    setEditForm({ ...promo })
    setShowEdit(true)
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (!editForm?.id) return
    setUpdating(true)
    try {
      const payload = {
        name: editForm.name,
        discountType: editForm.discountType,
        discountValue: Number(editForm.discountValue) || 0,
        maxQuantity: editForm.maxQuantity ? Number(editForm.maxQuantity) : null,
        minOrderAmount: editForm.minOrderAmount ? Number(editForm.minOrderAmount) : null,
        minQuantity: editForm.minQuantity ? Number(editForm.minQuantity) : null,
        applicableCategoryIds: editForm.applicableCategoryIds || null,
        applicableProductIds: editForm.applicableProductIds || null,
        maxUsesPerCustomer: editForm.maxUsesPerCustomer ? Number(editForm.maxUsesPerCustomer) : null,
        maxDiscountAmount: editForm.maxDiscountAmount ? Number(editForm.maxDiscountAmount) : null,
        startDate: editForm.startDate || null,
        endDate: editForm.endDate || null,
        status: editForm.status || 'ACTIVE',
      }
      await updatePromotion(editForm.id, payload)
      setShowEdit(false)
      setMessage({ text: 'Cập nhật promotion thành công.', type: 'success' })
      fetchPromotions(promotionsPage?.number || 0)
    } catch (err) {
      setError(err, 'Cập nhật promotion thất bại.')
    } finally {
      setUpdating(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn chắc chắn muốn xóa promotion này?')) return
    try {
      await deletePromotion(id)
      setMessage({ text: 'Xóa promotion thành công.', type: 'success' })
      fetchPromotions(promotionsPage?.number || 0)
    } catch (err) {
      setError(err, 'Xóa promotion thất bại.')
    }
  }

  const openApplyModal = (promo) => {
    setApplyPromotion(promo)
    setApplySegmentId('')
    setShowApply(true)
  }

  const handleApply = async (e) => {
    e.preventDefault()
    if (!applyPromotion?.id || !applySegmentId) return
    try {
      await assignPromotionToSegment(applyPromotion.id, Number(applySegmentId))
      setShowApply(false)
      setMessage({ text: 'Áp dụng promotion cho segment thành công.', type: 'success' })
      // Refresh promotions list after applying to segment
      fetchPromotions(promotionsPage?.number || 0)
    } catch (err) {
      setError(err, 'Áp dụng promotion thất bại.')
    }
  }

  const openStats = async (promo) => {
    try {
      const s = await getPromotionStats(promo.id)
      setSelectedStats({ promo, stats: s })
      setShowStatsModal(true)
    } catch (err) {
      setError(err, 'Không thể tải stats')
    }
  }

  const promotions = promotionsPage?.content || []
  const segments = segmentsPage?.content || []

  const visiblePromotions = promotions.filter((p) => (p.status || '').toUpperCase() !== 'DELETED')

  const totalActive = (visiblePromotions.filter((p) => p.status === 'ACTIVE') || []).length
  const totalRevenue = promotions.reduce((sum, p) => {
    return sum
  }, 0)

  const PROMO_STATUSES = ['', 'DRAFT', 'ACTIVE', 'INACTIVE', 'EXPIRED', 'DELETED']

  const normalizePromoStatusLabel = (status) => {
    switch (status) {
      case 'DRAFT':
        return 'Bản nháp'
      case 'ACTIVE':
        return 'Đang hoạt động'
      case 'INACTIVE':
        return 'Không hoạt động'
      case 'EXPIRED':
        return 'Hết hạn'
      case 'DELETED':
        return 'Đã xóa'
      default:
        return status || 'Không xác định'
    }
  }

  const getPromoStatusBadgeStyle = (status) => {
    switch (status) {
      case 'ACTIVE':
        return { background: '#e6ffef', color: '#047857' }
      case 'INACTIVE':
        return { background: '#f3f4f6', color: '#475569' }
      case 'EXPIRED':
        return { background: '#fff4e6', color: '#92400e' }
      case 'DRAFT':
        return { background: '#f0f0f0', color: '#6b7280' }
      case 'DELETED':
        return { background: '#fff0f0', color: '#9b1c1c' }
      default:
        return { background: '#f5f5f5', color: '#6b7280' }
    }
  }

  const handleStatusChange = async (promotionId, newStatus) => {
    setUpdatingPromotionId(promotionId)
    const snapshot = promotionsPage ? { ...promotionsPage, content: [...promotionsPage.content] } : null
    try {
      if (promotionsPage) {
        const updatedPage = { ...promotionsPage }
        updatedPage.content = updatedPage.content.map((pr) => (pr.id === promotionId ? { ...pr, status: newStatus } : pr))
        setPromotionsPage(updatedPage)
      }
      await updatePromotion(promotionId, { status: newStatus })
      setMessage({ text: 'Cập nhật trạng thái promotion thành công.', type: 'success' })
    } catch (err) {
      if (snapshot) setPromotionsPage(snapshot)
      setMessage({ text: err.response?.data?.message || 'Cập nhật trạng thái thất bại.', type: 'danger' })
    } finally {
      setUpdatingPromotionId(null)
    }
  }

  return (
    <div>
      {message.text && (
        <div className={`cf-alert ${message.type}`}>
          <span>{message.text}</span>
          <button className="cf-alert-close" onClick={() => setMessage({ text: '', type: '' })}>x</button>
        </div>
      )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <div className="cf-card" style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid #f2cfb4', background: 'linear-gradient(135deg, #fff8f2 0%, #fff 100%)' }}>
          <div className="cf-card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700 }}>Tổng Active Promotion</div>
              <span style={{ fontSize: '0.8rem', padding: '0.2rem 0.4rem', borderRadius: 8, background: '#f3f4f6' }}>Promotion</span>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800 }}>{totalActive}</div>
            <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Active promotions</div>
          </div>
        </div>
        <div className="cf-card" style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid #d9e6da', background: 'linear-gradient(135deg, #f5fff7 0%, #fff 100%)' }}>
          <div className="cf-card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700 }}>Tổng Revenue</div>
              <span style={{ fontSize: '0.8rem', padding: '0.2rem 0.4rem', borderRadius: 8, background: '#eef2ff' }}>Stats</span>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800 }}>{formatMoney(0)}</div>
            <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Total revenue from promotions (approx)</div>
          </div>
        </div>
      </div>

      <div className="cf-card" style={{ marginBottom: '1rem', borderRadius: 18, overflow: 'hidden' }}>
        <div className="cf-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h5>Danh sách Promotion</h5>
          <div>
            <button className="cf-btn" onClick={() => fetchPromotions(0)}>Refresh</button>
            {canManage && <button className="cf-btn primary" style={{ marginLeft: 8 }} onClick={openCreate}>+ Create Promotion</button>}
          </div>
        </div>
        <div className="cf-card-body">
          {loading ? (
            <div>Loading...</div>
          ) : (
            <table className="cf-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Value</th>
                  <th>Start</th>
                  <th>End</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visiblePromotions.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.name}</td>
                    <td>{p.discountType}</td>
                    <td>{p.discountValue}</td>
                    <td>{p.startDate ? new Date(p.startDate).toLocaleDateString() : '-'}</td>
                    <td>{p.endDate ? new Date(p.endDate).toLocaleDateString() : '-'}</td>
                    <td>
                      {canManage ? (
                        <select
                          value={p.status}
                          disabled={updatingPromotionId === p.id}
                          onChange={(e) => handleStatusChange(p.id, e.target.value)}
                          style={{
                            ...getPromoStatusBadgeStyle(p.status),
                            border: 'none',
                            borderRadius: 999,
                            padding: '0.15rem 0.55rem',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: updatingPromotionId === p.id ? 'not-allowed' : 'pointer',
                            outline: 'none',
                            appearance: 'auto',
                          }}
                        >
                          {PROMO_STATUSES.filter(Boolean).map((s) => (
                            <option key={s} value={s}>{normalizePromoStatusLabel(s)}</option>
                          ))}
                        </select>
                      ) : (
                        <span style={{
                          ...getPromoStatusBadgeStyle(p.status),
                          display: 'inline-flex',
                          alignItems: 'center',
                          borderRadius: 999,
                          padding: '0.15rem 0.55rem',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                        }}>{normalizePromoStatusLabel(p.status)}</span>
                      )}
                    </td>
                    <td style={{ position: 'relative' }}>
                      {openMenuId === p.id && (
                        <div
                          style={{ position: 'fixed', inset: 0, zIndex: 99 }}
                          onClick={() => setOpenMenuId(null)}
                        />
                      )}
                      <div style={{ position: 'relative', display: 'inline-block' }}>
                        <button
                          title="Tùy chọn"
                          onClick={() => setOpenMenuId(openMenuId === p.id ? null : p.id)}
                          style={{ background: 'none', border: 'none', borderRadius: '4px', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cf-text-muted)', fontSize: '16px', padding: 0, lineHeight: 1 }}
                        >
                          <i className="bi bi-three-dots-vertical" />
                        </button>

                        {openMenuId === p.id && (
                          <div style={{ position: 'absolute', top: '36px', right: 0, background: '#fff', border: '1px solid #e8ddd4', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.12)', zIndex: 100, minWidth: '160px', overflow: 'hidden' }}>
                            <button
                              onClick={() => { openEdit(p); setOpenMenuId(null); }}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--cf-text)', textAlign: 'left' }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#fdf6f0'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                              <i className="bi bi-pencil" style={{ fontSize: '12px' }} /> Chỉnh sửa
                            </button>
                            <div style={{ height: '1px', background: '#f0e8e0' }} />
                            <button
                              onClick={() => { openApplyModal(p); setOpenMenuId(null); }}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--cf-text)', textAlign: 'left' }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#fdf6f0'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                              <i className="bi bi-person-plus" style={{ fontSize: '12px' }} /> Áp dụng tới Segment
                            </button>
                            <div style={{ height: '1px', background: '#f0e8e0' }} />
                            <button
                              onClick={() => { openStats(p); setOpenMenuId(null); }}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--cf-text)', textAlign: 'left' }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#fdf6f0'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                              <i className="bi bi-graph-up" style={{ fontSize: '12px' }} /> Xem hiệu quả
                            </button>
                            <div style={{ height: '1px', background: '#f0e8e0' }} />
                            <button
                              onClick={() => { handleDelete(p.id); setOpenMenuId(null); }}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.92rem', color: '#c0392b', textAlign: 'left' }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#fff5f5'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                              <i className="bi bi-trash" style={{ fontSize: '12px' }} /> Xóa
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {promotions.length === 0 && (
                  <tr>
                    <td colSpan={8}>No promotions found</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showCreate && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal">
            <div className="cf-modal-header">
              <h4>Create Promotion</h4>
              <button className="cf-modal-close" onClick={() => setShowCreate(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">Name</label>
                  <input className="cf-input" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} required />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Discount Type</label>
                  <select className="cf-select" value={createForm.discountType} onChange={(e) => setCreateForm({ ...createForm, discountType: e.target.value })}>
                    <option value="PERCENTAGE_DISCOUNT">PERCENTAGE_DISCOUNT</option>
                    <option value="FIXED_DISCOUNT">FIXED_DISCOUNT</option>
                    <option value="FREE_SHIPPING">FREE_SHIPPING</option>
                    <option value="BUY_X_GET_Y">BUY_X_GET_Y</option>
                  </select>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Discount Value</label>
                  <input className="cf-input" type="number" value={createForm.discountValue} onChange={(e) => setCreateForm({ ...createForm, discountValue: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Applicable Product IDs (comma) (Optional)</label>
                  <input className="cf-input" value={createForm.applicableProductIds} onChange={(e) => setCreateForm({ ...createForm, applicableProductIds: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Applicable Category IDs (comma) (Optional)</label>
                  <input className="cf-input" value={createForm.applicableCategoryIds} onChange={(e) => setCreateForm({ ...createForm, applicableCategoryIds: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Start Date (Optional)</label>
                  <input className="cf-input" type="datetime-local" value={createForm.startDate} onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">End Date (Optional)</label>
                  <input className="cf-input" type="datetime-local" value={createForm.endDate} onChange={(e) => setCreateForm({ ...createForm, endDate: e.target.value })} />
                </div>
                  <div className="cf-form-group">
                    <label className="cf-form-label">Min Order Amount (Optional)</label>
                    <input className="cf-input" type="number" min={0} value={createForm.minOrderAmount ?? ''} onChange={(e) => setCreateForm({ ...createForm, minOrderAmount: e.target.value })} />
                  </div>
                  <div className="cf-form-group">
                    <label className="cf-form-label">Min Quantity (Optional)</label>
                    <input className="cf-input" type="number" min={0} value={createForm.minQuantity ?? ''} onChange={(e) => setCreateForm({ ...createForm, minQuantity: e.target.value })} />
                  </div>
                  <div className="cf-form-group">
                    <label className="cf-form-label">Max Quantity (Optional)</label>
                    <input className="cf-input" type="number" min={0} value={createForm.maxQuantity ?? ''} onChange={(e) => setCreateForm({ ...createForm, maxQuantity: e.target.value })} />
                  </div>
                  <div className="cf-form-group">
                    <label className="cf-form-label">Max Uses Per Customer (Optional)</label>
                    <input className="cf-input" type="number" min={0} value={createForm.maxUsesPerCustomer ?? ''} onChange={(e) => setCreateForm({ ...createForm, maxUsesPerCustomer: e.target.value })} />
                  </div>
                  <div className="cf-form-group">
                    <label className="cf-form-label">Max Discount Amount (Optional)</label>
                    <input className="cf-input" type="number" min={0} value={createForm.maxDiscountAmount ?? ''} onChange={(e) => setCreateForm({ ...createForm, maxDiscountAmount: e.target.value })} />
                  </div>
                  <div className="cf-form-group">
                    <label className="cf-form-label">Status</label>
                    <select className="cf-select" value={createForm.status} onChange={(e) => setCreateForm({ ...createForm, status: e.target.value })}>
                      <option value="DRAFT">DRAFT</option>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="INACTIVE">INACTIVE</option>
                      <option value="EXPIRED">EXPIRED</option>
                    </select>
                  </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="cf-btn primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEdit && editForm && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal">
            <div className="cf-modal-header">
              <h4>Edit Promotion</h4>
              <button className="cf-modal-close" onClick={() => setShowEdit(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">ID</label>
                  <input className="cf-input" value={editForm.id || ''} readOnly />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Current Quantity</label>
                  <input className="cf-input" value={editForm.currentQuantity ?? 0} readOnly />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Name</label>
                  <input className="cf-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Discount Type</label>
                  <select className="cf-select" value={editForm.discountType || 'PERCENTAGE_DISCOUNT'} onChange={(e) => setEditForm({ ...editForm, discountType: e.target.value })}>
                    <option value="PERCENTAGE_DISCOUNT">PERCENTAGE_DISCOUNT</option>
                    <option value="FIXED_DISCOUNT">FIXED_DISCOUNT</option>
                    <option value="FREE_SHIPPING">FREE_SHIPPING</option>
                    <option value="BUY_X_GET_Y">BUY_X_GET_Y</option>
                  </select>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Discount Value</label>
                  <input className="cf-input" type="number" min={0} value={editForm.discountValue ?? ''} onChange={(e) => setEditForm({ ...editForm, discountValue: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Applicable Product IDs (comma) (Optional)</label>
                  <input className="cf-input" value={editForm.applicableProductIds || ''} onChange={(e) => setEditForm({ ...editForm, applicableProductIds: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Applicable Category IDs (comma) (Optional)</label>
                  <input className="cf-input" value={editForm.applicableCategoryIds || ''} onChange={(e) => setEditForm({ ...editForm, applicableCategoryIds: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Start Date (Optional)</label>
                  <input className="cf-input" type="datetime-local" value={editForm.startDate || ''} onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">End Date (Optional)</label>
                  <input className="cf-input" type="datetime-local" value={editForm.endDate || ''} onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Min Order Amount (Optional)</label>
                  <input className="cf-input" type="number" min={0} value={editForm.minOrderAmount ?? ''} onChange={(e) => setEditForm({ ...editForm, minOrderAmount: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Min Quantity (Optional)</label>
                  <input className="cf-input" type="number" min={0} value={editForm.minQuantity ?? ''} onChange={(e) => setEditForm({ ...editForm, minQuantity: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Max Quantity (Optional)</label>
                  <input className="cf-input" type="number" min={0} value={editForm.maxQuantity ?? ''} onChange={(e) => setEditForm({ ...editForm, maxQuantity: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Max Uses Per Customer (Optional)</label>
                  <input className="cf-input" type="number" min={0} value={editForm.maxUsesPerCustomer ?? ''} onChange={(e) => setEditForm({ ...editForm, maxUsesPerCustomer: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Max Discount Amount (Optional)</label>
                  <input className="cf-input" type="number" min={0} value={editForm.maxDiscountAmount ?? ''} onChange={(e) => setEditForm({ ...editForm, maxDiscountAmount: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Status</label>
                  <select className="cf-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                    <option value="DRAFT">DRAFT</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="EXPIRED">EXPIRED</option>
                  </select>
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn" onClick={() => setShowEdit(false)}>Cancel</button>
                <button type="submit" className="cf-btn primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApply && applyPromotion && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal">
            <div className="cf-modal-header">
              <h4>Apply Promotion to Segment</h4>
              <button className="cf-modal-close" onClick={() => setShowApply(false)}>×</button>
            </div>
            <form onSubmit={handleApply}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">Promotion</label>
                  <input className="cf-input" value={applyPromotion.name} readOnly />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Select Segment</label>
                  <select className="cf-select" value={applySegmentId} onChange={(e) => setApplySegmentId(e.target.value)}>
                    <option value="">(Select)</option>
                    {segments.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.type})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn" onClick={() => setShowApply(false)}>Cancel</button>
                <button type="submit" className="cf-btn primary">Apply</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStatsModal && selectedStats && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal">
            <div className="cf-modal-header">
              <h4>Promotion Effectiveness: {selectedStats.promo.name}</h4>
              <button className="cf-modal-close" onClick={() => setShowStatsModal(false)}>×</button>
            </div>
            <div className="cf-modal-body">
              <div className="cf-form-group"><label className="cf-form-label">Sent</label><input className="cf-input" value={selectedStats.stats?.sent ?? 0} readOnly /></div>
              <div className="cf-form-group"><label className="cf-form-label">Clicks</label><input className="cf-input" value={selectedStats.stats?.clicks ?? 0} readOnly /></div>
              <div className="cf-form-group"><label className="cf-form-label">Redemptions</label><input className="cf-input" value={selectedStats.stats?.redemptions ?? 0} readOnly /></div>
              <div className="cf-form-group"><label className="cf-form-label">Revenue</label><input className="cf-input" value={selectedStats.stats?.revenue ?? 0} readOnly /></div>
            </div>
            <div className="cf-modal-footer"><button className="cf-btn" onClick={() => setShowStatsModal(false)}>Close</button></div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PromotionManagement
