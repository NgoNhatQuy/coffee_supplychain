import { useCallback, useEffect, useState } from 'react'
import {
  assignCustomersToSegment,
  createCustomerAccount,
  createSegment,
  deleteSegment,
  getCustomerById,
  getCustomerLoyalty,
  getCustomersBySegment,
  getSegments,
  removeCustomersFromSegment,
  searchCustomers,
  updateCustomerProfile,
  updateSegment,
} from '../../services/customerApi'
import { getAuth } from '../../services/authStorage'

const LOYALTY_TIERS = ['', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM']
const SEGMENT_TYPES = ['MANUAL', 'AUTO']

const formatDateTime = (value) => {
  if (!value) return '—'
  return new Date(value).toLocaleString('vi-VN')
}

const formatMoney = (value) => {
  const amount = Number(value || 0)
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount)
}

function CustomerServiceManagement() {
  const roles = getAuth()?.user?.roles || []
  const canManageSegments = roles.some((role) => ['ROLE_ADMIN', 'ROLE_MANAGER'].includes(role))
  const canDeleteSegment = roles.includes('ROLE_ADMIN')

  const [message, setMessage] = useState({ text: '', type: '' })
  const [keywordDraft, setKeywordDraft] = useState('')

  useEffect(() => {
    if (!message.text) return
    const timer = setTimeout(() => setMessage({ text: '', type: '' }), 4000)
    return () => clearTimeout(timer)
  }, [message.text])

  const [customersPage, setCustomersPage] = useState(null)
  const [customerQuery, setCustomerQuery] = useState({ keyword: '', tier: '', segmentId: '', size: 10 })
  const [loadingCustomers, setLoadingCustomers] = useState(false)

  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [selectedCustomerLoyalty, setSelectedCustomerLoyalty] = useState(null)
  const [loadingCustomerDetail, setLoadingCustomerDetail] = useState(false)

  const [selectedCustomerIds, setSelectedCustomerIds] = useState([])

  const [showCreateCustomer, setShowCreateCustomer] = useState(false)
  const [creatingCustomer, setCreatingCustomer] = useState(false)
  const [createCustomerForm, setCreateCustomerForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
  })

  const [showEditCustomer, setShowEditCustomer] = useState(false)
  const [updatingCustomer, setUpdatingCustomer] = useState(false)
  const [editCustomerForm, setEditCustomerForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
  })

  const [segmentsPage, setSegmentsPage] = useState(null)
  const [loadingSegments, setLoadingSegments] = useState(false)
  const [selectedSegment, setSelectedSegment] = useState(null)
  const [segmentCustomersPage, setSegmentCustomersPage] = useState(null)

  const [showSegmentModal, setShowSegmentModal] = useState(false)
  const [segmentModalMode, setSegmentModalMode] = useState('create')
  const [savingSegment, setSavingSegment] = useState(false)
  const [segmentForm, setSegmentForm] = useState({
    name: '',
    description: '',
    type: 'MANUAL',
    loyaltyTier: '',
  })

  const setError = (err, fallback) => {
    setMessage({ text: err.response?.data?.message || fallback, type: 'danger' })
  }

  const fetchCustomers = useCallback(
    async (page = 0) => {
      setLoadingCustomers(true)
      try {
        const data = await searchCustomers({
          keyword: customerQuery.keyword,
          tier: customerQuery.tier,
          segmentId: customerQuery.segmentId,
          page,
          size: customerQuery.size,
        })
        setCustomersPage(data)
      } catch (err) {
        setError(err, 'Không thể tải danh sách customer.')
      } finally {
        setLoadingCustomers(false)
      }
    },
    [customerQuery],
  )

  const fetchSegments = useCallback(async (page = 0) => {
    setLoadingSegments(true)
    try {
      const data = await getSegments({ page, size: 20 })
      setSegmentsPage(data)
    } catch (err) {
      setError(err, 'Không thể tải danh sách segment.')
    } finally {
      setLoadingSegments(false)
    }
  }, [])

  useEffect(() => {
    fetchCustomers(0)
  }, [fetchCustomers])

  useEffect(() => {
    fetchSegments(0)
  }, [fetchSegments])

  const loadCustomerDetail = async (customerId) => {
    setLoadingCustomerDetail(true)
    try {
      const [profile, loyalty] = await Promise.all([
        getCustomerById(customerId),
        getCustomerLoyalty(customerId),
      ])
      setSelectedCustomer(profile)
      setSelectedCustomerLoyalty(loyalty)
      setEditCustomerForm({
        fullName: profile.fullName || '',
        email: profile.email || '',
        phone: profile.phone || '',
        address: profile.address || '',
      })
    } catch (err) {
      setError(err, 'Không thể tải chi tiết customer.')
    } finally {
      setLoadingCustomerDetail(false)
    }
  }

  const toggleSelectCustomer = (customerId) => {
    setSelectedCustomerIds((prev) =>
      prev.includes(customerId) ? prev.filter((id) => id !== customerId) : [...prev, customerId],
    )
  }

  const handleCreateCustomer = async (e) => {
    e.preventDefault()
    setCreatingCustomer(true)
    try {
      await createCustomerAccount({
        fullName: createCustomerForm.fullName.trim(),
        email: createCustomerForm.email.trim(),
        phone: createCustomerForm.phone.trim() || undefined,
        address: createCustomerForm.address.trim() || undefined,
      })
      setShowCreateCustomer(false)
      setCreateCustomerForm({ fullName: '', email: '', phone: '', address: '' })
      setMessage({ text: 'Tạo customer thành công.', type: 'success' })
      fetchCustomers(0)
    } catch (err) {
      setError(err, 'Tạo customer thất bại.')
    } finally {
      setCreatingCustomer(false)
    }
  }

  const handleUpdateCustomer = async (e) => {
    e.preventDefault()
    if (!selectedCustomer?.id) return

    setUpdatingCustomer(true)
    try {
      const updated = await updateCustomerProfile(selectedCustomer.id, {
        fullName: editCustomerForm.fullName.trim() || undefined,
        email: editCustomerForm.email.trim() || undefined,
        phone: editCustomerForm.phone.trim() || undefined,
        address: editCustomerForm.address.trim() || undefined,
      })
      setSelectedCustomer(updated)
      setShowEditCustomer(false)
      setMessage({ text: 'Cập nhật customer thành công.', type: 'success' })
      fetchCustomers(customersPage?.number || 0)
    } catch (err) {
      setError(err, 'Cập nhật customer thất bại.')
    } finally {
      setUpdatingCustomer(false)
    }
  }

  const openCreateSegmentModal = () => {
    setSegmentModalMode('create')
    setSegmentForm({ name: '', description: '', type: 'MANUAL', loyaltyTier: '' })
    setShowSegmentModal(true)
  }

  const openEditSegmentModal = (segment) => {
    setSegmentModalMode('edit')
    setSegmentForm({
      name: segment.name || '',
      description: segment.description || '',
      type: segment.type || 'MANUAL',
      loyaltyTier: segment.loyaltyTier || '',
    })
    setSelectedSegment(segment)
    setShowSegmentModal(true)
  }

  const handleSaveSegment = async (e) => {
    e.preventDefault()
    if (!canManageSegments) return

    setSavingSegment(true)
    const payload = {
      name: segmentForm.name.trim(),
      description: segmentForm.description.trim() || undefined,
      type: segmentForm.type,
      loyaltyTier: segmentForm.type === 'AUTO' ? segmentForm.loyaltyTier || undefined : undefined,
    }

    try {
      if (segmentModalMode === 'create') {
        await createSegment(payload)
        setMessage({ text: 'Tạo segment thành công.', type: 'success' })
      } else if (selectedSegment?.id) {
        const updated = await updateSegment(selectedSegment.id, payload)
        setSelectedSegment(updated)
        setMessage({ text: 'Cập nhật segment thành công.', type: 'success' })
      }
      setShowSegmentModal(false)
      fetchSegments(segmentsPage?.number || 0)
    } catch (err) {
      setError(err, 'Lưu segment thất bại.')
    } finally {
      setSavingSegment(false)
    }
  }

  const handleDeleteSegment = async (segmentId) => {
    if (!canDeleteSegment) return
    if (!window.confirm('Bạn chắc chắn muốn xóa segment này?')) return

    try {
      await deleteSegment(segmentId)
      if (selectedSegment?.id === segmentId) {
        setSelectedSegment(null)
        setSegmentCustomersPage(null)
      }
      setMessage({ text: 'Xóa segment thành công.', type: 'success' })
      fetchSegments(segmentsPage?.number || 0)
    } catch (err) {
      setError(err, 'Xóa segment thất bại.')
    }
  }

  const loadSegmentCustomers = async (segment, page = 0) => {
    setSelectedSegment(segment)
    try {
      const data = await getCustomersBySegment(segment.id, { page, size: 10 })
      setSegmentCustomersPage(data)
    } catch (err) {
      setError(err, 'Không thể tải danh sách customer trong segment.')
    }
  }

  const handleAssignOrRemoveSegment = async (action) => {
    if (!canManageSegments) return
    if (!selectedSegment?.id) {
      setMessage({ text: 'Vui lòng chọn segment trước.', type: 'warning' })
      return
    }
    if (selectedCustomerIds.length === 0) {
      setMessage({ text: 'Vui lòng tick chọn ít nhất một customer.', type: 'warning' })
      return
    }

    try {
      if (action === 'assign') {
        await assignCustomersToSegment(selectedSegment.id, selectedCustomerIds)
        setMessage({ text: 'Gán customer vào segment thành công.', type: 'success' })
      } else {
        await removeCustomersFromSegment(selectedSegment.id, selectedCustomerIds)
        setMessage({ text: 'Gỡ customer khỏi segment thành công.', type: 'success' })
      }
      setSelectedCustomerIds([])
      loadSegmentCustomers(selectedSegment, 0)
      fetchCustomers(customersPage?.number || 0)
    } catch (err) {
      setError(err, 'Thao tác segment thất bại.')
    }
  }

  const customers = customersPage?.content || []
  const segments = segmentsPage?.content || []
  const segmentCustomers = segmentCustomersPage?.content || []

  return (
    <>
      {message.text && (
        <div className={`cf-alert ${message.type}`}>
          <span>{message.text}</span>
          <button className="cf-alert-close" onClick={() => setMessage({ text: '', type: '' })}>x</button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
        <div className="cf-card" style={{ borderRadius: 8 }}>
          <div className="cf-card-body">
            <div style={{ color: '#5d6b7a', fontWeight: 600, marginBottom: '0.45rem' }}>Tổng khách hàng</div>
            <div style={{ fontSize: '1.9rem', fontWeight: 700, color: '#2f3c4d', lineHeight: 1.1 }}>{customersPage?.totalElements || 0}</div>
            <div style={{ fontSize: '0.8rem', color: '#8a97a6', marginTop: '0.35rem' }}>Theo bộ lọc hiện tại</div>
          </div>
        </div>
        <div className="cf-card" style={{ borderRadius: 8 }}>
          <div className="cf-card-body">
            <div style={{ color: '#5d6b7a', fontWeight: 600, marginBottom: '0.45rem' }}>Tổng phân khúc</div>
            <div style={{ fontSize: '1.9rem', fontWeight: 700, color: '#2f3c4d', lineHeight: 1.1 }}>{segmentsPage?.totalElements || 0}</div>
            <div style={{ fontSize: '0.8rem', color: '#8a97a6', marginTop: '0.35rem' }}>Phân khúc đang có</div>
          </div>
        </div>
      </div>

      <div className="cf-card" style={{ marginBottom: '1rem' }}>
        <div className="cf-card-header">
          <h5>Danh sách khách hàng</h5>
          <button className="cf-btn primary" onClick={() => setShowCreateCustomer(true)}>+ Thêm khách hàng</button>
        </div>
        <div className="cf-card-body" style={{ paddingBottom: '0.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px,2fr) 1fr 1fr 1fr auto', gap: '0.75rem', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--cf-text-muted)', marginBottom: '0.25rem' }}>Tìm kiếm</label>
              <input
                className="cf-input"
                placeholder="Tên / Email / SĐT"
                value={keywordDraft}
                onChange={(e) => setKeywordDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setCustomerQuery((prev) => ({ ...prev, keyword: keywordDraft.trim() })) } }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--cf-text-muted)', marginBottom: '0.25rem' }}>Hạng thành viên</label>
              <select
                className="cf-select"
                value={customerQuery.tier}
                onChange={(e) => setCustomerQuery((prev) => ({ ...prev, tier: e.target.value }))}
              >
                <option value="">Tất cả hạng</option>
                {LOYALTY_TIERS.filter(Boolean).map((tier) => (
                  <option key={tier} value={tier}>{tier}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--cf-text-muted)', marginBottom: '0.25rem' }}>Phân khúc</label>
              <select
                className="cf-select"
                value={customerQuery.segmentId}
                onChange={(e) => setCustomerQuery((prev) => ({ ...prev, segmentId: e.target.value }))}
              >
                <option value="">Tất cả phân khúc</option>
                {segments.map((segment) => (
                  <option key={segment.id} value={segment.id}>{segment.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--cf-text-muted)', marginBottom: '0.25rem' }}>Hiển thị</label>
              <select
                className="cf-select"
                value={customerQuery.size}
                onChange={(e) => setCustomerQuery((prev) => ({ ...prev, size: Number(e.target.value) }))}
              >
                <option value={10}>10 / trang</option>
                <option value={20}>20 / trang</option>
                <option value={50}>50 / trang</option>
              </select>
            </div>
            <button className="cf-btn primary" style={{ alignSelf: 'end' }} onClick={() => setCustomerQuery((prev) => ({ ...prev, keyword: keywordDraft.trim() }))} disabled={loadingCustomers}>
              {loadingCustomers ? 'Đang tải...' : 'Lọc'}
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="cf-table">
            <thead>
              <tr>
                <th>Chọn</th>
                <th>ID</th>
                <th>Họ tên</th>
                <th>Email</th>
                <th>SĐT</th>
                <th>Loyalty</th>
                <th>Segment</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {!loadingCustomers && customers.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--cf-text-muted)', padding: '2rem' }}>
                    Không có khách hàng phù hợp.
                  </td>
                </tr>
              )}

              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedCustomerIds.includes(customer.id)}
                      onChange={() => toggleSelectCustomer(customer.id)}
                    />
                  </td>
                  <td>{customer.id}</td>
                  <td style={{ fontWeight: 600 }}>{customer.fullName || '—'}</td>
                  <td>{customer.email || '—'}</td>
                  <td>{customer.phone || '—'}</td>
                  <td>{customer.loyalty?.tier || '—'}</td>
                  <td>{(customer.segments || []).join(', ') || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button className="cf-btn outline sm" onClick={() => loadCustomerDetail(customer.id)}>Xem</button>
                      <button
                        className="cf-btn outline sm"
                        onClick={() => {
                          loadCustomerDetail(customer.id)
                          setShowEditCustomer(true)
                        }}
                      >
                        Sửa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="cf-card-body" style={{ borderTop: '1px solid var(--cf-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ color: 'var(--cf-text-muted)' }}>
            Trang {(customersPage?.number || 0) + 1} / {Math.max(customersPage?.totalPages || 1, 1)}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className="cf-btn outline sm"
              disabled={(customersPage?.number || 0) <= 0}
              onClick={() => fetchCustomers((customersPage?.number || 0) - 1)}
            >
              Trang trước
            </button>
            <button
              className="cf-btn outline sm"
              disabled={(customersPage?.number || 0) + 1 >= (customersPage?.totalPages || 0)}
              onClick={() => fetchCustomers((customersPage?.number || 0) + 1)}
            >
              Trang sau
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '1rem' }}>
        <div className="cf-card">
          <div className="cf-card-header">
            <h5>Hồ sơ khách hàng</h5>
            {loadingCustomerDetail && <span style={{ color: 'var(--cf-text-muted)', fontSize: '0.85rem' }}>Đang tải...</span>}
          </div>
          <div className="cf-card-body">
            {selectedCustomer ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem 1.25rem', marginBottom: '0.85rem' }}>
                  {[['ID', selectedCustomer.id], ['Họ tên', selectedCustomer.fullName], ['Email', selectedCustomer.email], ['SĐT', selectedCustomer.phone], ['Địa chỉ', selectedCustomer.address], ['Ngày tạo', formatDateTime(selectedCustomer.createdAt)]].map(([label, val]) => (
                    <div key={label}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--cf-text-muted)', fontWeight: 600, marginBottom: '0.1rem' }}>{label}</div>
                      <div style={{ fontWeight: 500, wordBreak: 'break-all' }}>{val || '—'}</div>
                    </div>
                  ))}
                </div>
                <div style={{ borderTop: '1px solid var(--cf-border)', paddingTop: '0.75rem' }}>
                  <div style={{ fontWeight: 700, marginBottom: '0.55rem', fontSize: '0.9rem' }}>Hạng thành viên & Điểm tích lũy</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem 1.25rem' }}>
                    {[['Hạng', selectedCustomerLoyalty?.tier], ['Điểm', selectedCustomerLoyalty?.points], ['Giảm giá', `${selectedCustomerLoyalty?.discountPercent ?? 0}%`], ['Tổng chi tiêu', formatMoney(selectedCustomerLoyalty?.totalSpent)], ['Điểm lên hạng tiếp', selectedCustomerLoyalty?.pointsToNextTier ?? 0]].map(([label, val]) => (
                      <div key={label}>
                        <div style={{ fontSize: '0.75rem', color: 'var(--cf-text-muted)', fontWeight: 600, marginBottom: '0.1rem' }}>{label}</div>
                        <div style={{ fontWeight: 500 }}>{val ?? '—'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div style={{ color: 'var(--cf-text-muted)' }}>Chọn một khách hàng ở bảng bên trên để xem chi tiết.</div>
            )}
          </div>
        </div>

        <div className="cf-card">
          <div className="cf-card-header">
            <h5>Phân khúc khách hàng</h5>
            {canManageSegments && (
              <button className="cf-btn primary sm" onClick={openCreateSegmentModal}>+ Tạo segment</button>
            )}
          </div>
          <div className="cf-card-body" style={{ paddingTop: '0.25rem' }}>
            {loadingSegments && <div style={{ color: 'var(--cf-text-muted)', marginBottom: '0.75rem' }}>Đang tải segment...</div>}
            <div style={{ display: 'grid', gap: '0.5rem', maxHeight: 270, overflowY: 'auto', marginBottom: '0.85rem' }}>
              {segments.map((segment) => (
                <div
                  key={segment.id}
                  className={`cf-list-item ${selectedSegment?.id === segment.id ? 'active' : ''}`}
                  onClick={() => loadSegmentCustomers(segment, 0)}
                  style={{ border: '1px solid var(--cf-border)', borderRadius: 8, padding: '0.6rem 0.75rem' }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{segment.name}</div>
                    <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.8rem' }}>
                      {segment.type} • {segment.loyaltyTier || '—'} • {segment.customerCount} khách
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    {canManageSegments && (
                      <button
                        className="cf-btn outline sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          openEditSegmentModal(segment)
                        }}
                      >
                        Sửa
                      </button>
                    )}
                    {canDeleteSegment && (
                      <button
                        className="cf-btn danger sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteSegment(segment.id)
                        }}
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {segments.length === 0 && <div style={{ color: 'var(--cf-text-muted)' }}>Chưa có segment nào.</div>}
            </div>

            {canManageSegments && (
              <div style={{ borderTop: '1px solid var(--cf-border)', paddingTop: '0.8rem' }}>
                <div style={{ marginBottom: '0.5rem', color: 'var(--cf-text-muted)', fontSize: '0.85rem' }}>
                  Tích chọn khách hàng ở bảng bên trái rồi thao tác với phân khúc đã chọn.
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button className="cf-btn primary sm" onClick={() => handleAssignOrRemoveSegment('assign')}>
                    Gán vào segment
                  </button>
                  <button className="cf-btn outline sm" onClick={() => handleAssignOrRemoveSegment('remove')}>
                    Gỡ khỏi segment
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedSegment && (
        <div className="cf-card" style={{ marginTop: '1rem' }}>
          <div className="cf-card-header">
            <h5>Khách hàng trong phân khúc: {selectedSegment.name}</h5>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="cf-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Họ tên</th>
                  <th>Email</th>
                  <th>SĐT</th>
                  <th>Loyalty</th>
                </tr>
              </thead>
              <tbody>
                {segmentCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td>{customer.id}</td>
                    <td>{customer.fullName || '—'}</td>
                    <td>{customer.email || '—'}</td>
                    <td>{customer.phone || '—'}</td>
                    <td>{customer.loyalty?.tier || '—'}</td>
                  </tr>
                ))}
                {segmentCustomers.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--cf-text-muted)', padding: '1.5rem' }}>
                      Segment chưa có customer.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="cf-card-body" style={{ borderTop: '1px solid var(--cf-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ color: 'var(--cf-text-muted)' }}>
              Trang {(segmentCustomersPage?.number || 0) + 1} / {Math.max(segmentCustomersPage?.totalPages || 1, 1)}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                className="cf-btn outline sm"
                disabled={(segmentCustomersPage?.number || 0) <= 0}
                onClick={() => loadSegmentCustomers(selectedSegment, (segmentCustomersPage?.number || 0) - 1)}
              >
                Trang trước
              </button>
              <button
                className="cf-btn outline sm"
                disabled={(segmentCustomersPage?.number || 0) + 1 >= (segmentCustomersPage?.totalPages || 0)}
                onClick={() => loadSegmentCustomers(selectedSegment, (segmentCustomersPage?.number || 0) + 1)}
              >
                Trang sau
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateCustomer && (
        <div className="cf-modal-backdrop" onClick={() => setShowCreateCustomer(false)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Thêm khách hàng mới</h4>
              <button className="cf-modal-close" onClick={() => setShowCreateCustomer(false)}>x</button>
            </div>
            <form onSubmit={handleCreateCustomer}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">Họ tên *</label>
                  <input
                    className="cf-input"
                    required
                    value={createCustomerForm.fullName}
                    onChange={(e) => setCreateCustomerForm((prev) => ({ ...prev, fullName: e.target.value }))}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Email</label>
                  <input
                    className="cf-input"
                    type="email"
                    value={createCustomerForm.email}
                    onChange={(e) => setCreateCustomerForm((prev) => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Số điện thoại</label>
                  <input
                    className="cf-input"
                    value={createCustomerForm.phone}
                    onChange={(e) => setCreateCustomerForm((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Địa chỉ</label>
                  <input
                    className="cf-input"
                    value={createCustomerForm.address}
                    onChange={(e) => setCreateCustomerForm((prev) => ({ ...prev, address: e.target.value }))}
                  />
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowCreateCustomer(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary" disabled={creatingCustomer}>
                  {creatingCustomer ? 'Đang tạo...' : 'Thêm khách hàng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditCustomer && (
        <div className="cf-modal-backdrop" onClick={() => setShowEditCustomer(false)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Cập nhật thông tin khách hàng</h4>
              <button className="cf-modal-close" onClick={() => setShowEditCustomer(false)}>x</button>
            </div>
            <form onSubmit={handleUpdateCustomer}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">Họ tên</label>
                  <input
                    className="cf-input"
                    value={editCustomerForm.fullName}
                    onChange={(e) => setEditCustomerForm((prev) => ({ ...prev, fullName: e.target.value }))}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Email</label>
                  <input
                    className="cf-input"
                    type="email"
                    value={editCustomerForm.email}
                    onChange={(e) => setEditCustomerForm((prev) => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Số điện thoại</label>
                  <input
                    className="cf-input"
                    value={editCustomerForm.phone}
                    onChange={(e) => setEditCustomerForm((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Địa chỉ</label>
                  <input
                    className="cf-input"
                    value={editCustomerForm.address}
                    onChange={(e) => setEditCustomerForm((prev) => ({ ...prev, address: e.target.value }))}
                  />
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowEditCustomer(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary" disabled={updatingCustomer}>
                  {updatingCustomer ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSegmentModal && (
        <div className="cf-modal-backdrop" onClick={() => setShowSegmentModal(false)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>{segmentModalMode === 'create' ? 'Tạo Segment' : 'Cập nhật Segment'}</h4>
              <button className="cf-modal-close" onClick={() => setShowSegmentModal(false)}>x</button>
            </div>
            <form onSubmit={handleSaveSegment}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">Tên segment *</label>
                  <input
                    className="cf-input"
                    required
                    value={segmentForm.name}
                    onChange={(e) => setSegmentForm((prev) => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Mô tả</label>
                  <input
                    className="cf-input"
                    value={segmentForm.description}
                    onChange={(e) => setSegmentForm((prev) => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Loại segment *</label>
                  <select
                    className="cf-select"
                    value={segmentForm.type}
                    onChange={(e) => setSegmentForm((prev) => ({ ...prev, type: e.target.value }))}
                  >
                    {SEGMENT_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                {segmentForm.type === 'AUTO' && (
                  <div className="cf-form-group">
                    <label className="cf-form-label">Loyalty tier (AUTO)</label>
                    <select
                      className="cf-select"
                      value={segmentForm.loyaltyTier}
                      onChange={(e) => setSegmentForm((prev) => ({ ...prev, loyaltyTier: e.target.value }))}
                      required
                    >
                      <option value="">Chọn loyalty tier</option>
                      {LOYALTY_TIERS.filter(Boolean).map((tier) => (
                        <option key={tier} value={tier}>{tier}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowSegmentModal(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary" disabled={savingSegment}>
                  {savingSegment ? 'Đang lưu...' : 'Lưu segment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default CustomerServiceManagement
