import { useCallback, useEffect, useState } from 'react'
import {
  assignCustomersToSegment,
  createCustomerAccount,
  createSegment,
  deleteSegment,
  getCustomerById,
  getCustomerLoyalty,
  getSegments,
  removeCustomersFromSegment,
  searchCustomers,
  updateCustomerProfile,
  updateSegment,
} from '../../services/customerApi'
import { getAuth } from '../../services/authStorage'

const LOYALTY_TIERS = ['', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM']
const SEGMENT_TYPES = ['MANUAL', 'AUTO']

const formatMoney = (value) => {
  const amount = Number(value || 0)
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount)
}

const getTierTone = (tier) => {
  switch (tier) {
    case 'PLATINUM':
      return { background: '#e8f7f4', color: '#0f766e', border: '#99f6e4' }
    case 'GOLD':
      return { background: '#fff7db', color: '#a16207', border: '#fde68a' }
    case 'SILVER':
      return { background: '#eef2f7', color: '#475569', border: '#cbd5e1' }
    case 'BRONZE':
      return { background: '#fdf0e7', color: '#9a3412', border: '#fdba74' }
    default:
      return { background: '#f5f5f4', color: '#57534e', border: '#e7e5e4' }
  }
}

const getSegmentTone = (type) => {
  if (type === 'AUTO') {
    return { background: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe', label: 'AUTO' }
  }
  return { background: '#ecfdf5', color: '#047857', border: '#a7f3d0', label: 'MANUAL' }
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
    id: '',
    fullName: '',
    email: '',
    phone: '',
    address: '',
    loyaltyTier: '',
    segments: '',
  })

  const [segmentsPage, setSegmentsPage] = useState(null)
  const [loadingSegments, setLoadingSegments] = useState(false)
  const [selectedSegment, setSelectedSegment] = useState(null)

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

  const loadCustomerDetail = async (customerId, customerFallback = null) => {
    setLoadingCustomerDetail(true)
    try {
      const [profile, loyalty] = await Promise.all([
        getCustomerById(customerId),
        getCustomerLoyalty(customerId),
      ])
      setSelectedCustomer(profile)
      setSelectedCustomerLoyalty(loyalty)
      const manualSegments = (segmentsPage?.content || []).filter((segment) => segment.type === 'MANUAL')
      const selectedManualSegment = manualSegments.find((segment) =>
        (profile.segments || customerFallback?.segments || []).includes(segment.name),
      )
      setEditCustomerForm({
        id: profile.id || customerFallback?.id || '',
        fullName: profile.fullName || '',
        email: profile.email || '',
        phone: profile.phone || '',
        address: profile.address || '',
        loyaltyTier: loyalty?.tier || customerFallback?.loyalty?.tier || '',
        segments: selectedManualSegment ? String(selectedManualSegment.id) : '',
      })
    } catch (err) {
      setError(err, 'Không thể tải chi tiết customer.')
    } finally {
      setLoadingCustomerDetail(false)
    }
  }

  const openEditCustomerModal = (customer) => {
    setSelectedCustomer(customer)
    setSelectedCustomerLoyalty(customer.loyalty || null)
    setEditCustomerForm({
      id: customer.id || '',
      fullName: customer.fullName || '',
      email: customer.email || '',
      phone: customer.phone || '',
      address: customer.address || '',
      loyaltyTier: customer.loyalty?.tier || '',
      segments: '',
    })
    setShowEditCustomer(true)
    loadCustomerDetail(customer.id, customer)
  }

  const handleViewCustomerLoyalty = (customer) => {
    setSelectedCustomer(customer)
    setSelectedCustomerLoyalty(customer.loyalty || null)
    loadCustomerDetail(customer.id, customer)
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
    const targetCustomerId = Number(selectedCustomer?.id)
    if (!targetCustomerId) return

    setUpdatingCustomer(true)
    try {
      const currentSegmentNames = selectedCustomer?.segments || []
      const manualSegments = segments.filter((segment) => segment.type === 'MANUAL')
      const currentSegmentIds = manualSegments
        .filter((segment) => currentSegmentNames.includes(segment.name))
        .map((segment) => segment.id)
      const selectedSegmentId = editCustomerForm.segments ? Number(editCustomerForm.segments) : null
      const selectedSegment = segments.find((segment) => segment.id === selectedSegmentId)

      const updated = await updateCustomerProfile(targetCustomerId, {
        fullName: editCustomerForm.fullName.trim() || undefined,
        email: editCustomerForm.email.trim() || undefined,
        phone: editCustomerForm.phone.trim() || undefined,
        address: editCustomerForm.address.trim() || undefined,
      })

      let segmentSyncFailed = false
      try {
        if (selectedSegment && selectedSegment.type === 'MANUAL') {
          await Promise.all(
            currentSegmentIds
              .filter((segmentId) => segmentId !== selectedSegment.id)
              .map((segmentId) => removeCustomersFromSegment(segmentId, [targetCustomerId])),
          )

          if (!currentSegmentIds.includes(selectedSegment.id)) {
            await assignCustomersToSegment(selectedSegment.id, [targetCustomerId])
          }
        } else if (!selectedSegment && currentSegmentIds.length > 0) {
          await Promise.all(
            currentSegmentIds.map((segmentId) => removeCustomersFromSegment(segmentId, [targetCustomerId])),
          )
        }
      } catch (segmentErr) {
        segmentSyncFailed = true
      }

      setSelectedCustomer(updated)
      setShowEditCustomer(false)
      setMessage({
        text: segmentSyncFailed
          ? 'Đã cập nhật hồ sơ, nhưng chưa đồng bộ được phân khúc.'
          : 'Cập nhật customer thành công.',
        type: segmentSyncFailed ? 'warning' : 'success',
      })
      await loadCustomerDetail(targetCustomerId)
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
      }
      setMessage({ text: 'Xóa segment thành công.', type: 'success' })
      fetchSegments(segmentsPage?.number || 0)
    } catch (err) {
      setError(err, 'Xóa segment thất bại.')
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
      fetchCustomers(customersPage?.number || 0)
    } catch (err) {
      setError(err, 'Thao tác segment thất bại.')
    }
  }

  const customers = customersPage?.content || []
  const segments = segmentsPage?.content || []
  const autoSegmentsCount = segments.filter((segment) => segment.type === 'AUTO').length
  const manualSegmentsCount = segments.filter((segment) => segment.type === 'MANUAL').length

  return (
    <>
      {message.text && (
        <div className={`cf-alert ${message.type}`}>
          <span>{message.text}</span>
          <button className="cf-alert-close" onClick={() => setMessage({ text: '', type: '' })}>x</button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
        <div className="cf-card" style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid #f2cfb4', background: 'linear-gradient(135deg, #fff8f2 0%, #fff 100%)' }}>
          <div className="cf-card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
              <div style={{ color: '#7c5b45', fontWeight: 700 }}>Tổng khách hàng</div>
              <span style={{ fontSize: '0.74rem', padding: '0.28rem 0.55rem', borderRadius: 999, background: '#4a2f1d', color: '#fff' }}>Customer Service</span>
            </div>
            <div style={{ fontSize: '2.1rem', fontWeight: 800, color: '#2f3c4d', lineHeight: 1 }}>{customersPage?.totalElements || 0}</div>
            <div style={{ fontSize: '0.82rem', color: '#8a97a6', marginTop: '0.45rem' }}>Theo bộ lọc hiện tại và trạng thái tìm kiếm</div>
          </div>
        </div>
        <div className="cf-card" style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid #d9e6da', background: 'linear-gradient(135deg, #f5fff7 0%, #fff 100%)' }}>
          <div className="cf-card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
              <div style={{ color: '#40634a', fontWeight: 700 }}>Phân khúc khách hàng</div>
              <span style={{ fontSize: '0.74rem', padding: '0.28rem 0.55rem', borderRadius: 999, background: '#14532d', color: '#fff' }}>Segment</span>
            </div>
            <div style={{ fontSize: '2.1rem', fontWeight: 800, color: '#2f3c4d', lineHeight: 1 }}>{segmentsPage?.totalElements || 0}</div>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
              <span style={{ fontSize: '0.78rem', padding: '0.24rem 0.55rem', borderRadius: 999, background: '#eff6ff', color: '#1d4ed8' }}>AUTO: {autoSegmentsCount}</span>
              <span style={{ fontSize: '0.78rem', padding: '0.24rem 0.55rem', borderRadius: 999, background: '#ecfdf5', color: '#047857' }}>MANUAL: {manualSegmentsCount}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="cf-card" style={{ marginBottom: '1rem', borderRadius: 18, overflow: 'hidden' }}>
        <div className="cf-card-header">
          <h5>Danh sách khách hàng</h5>
          <button className="cf-btn primary" onClick={() => setShowCreateCustomer(true)}>+ Thêm khách hàng</button>
        </div>
        <div className="cf-card-body" style={{ paddingBottom: '0.7rem', background: 'linear-gradient(180deg, #fffaf6 0%, #fff 100%)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px,2fr) 1fr 1fr 1fr auto', gap: '0.75rem', alignItems: 'end', padding: '0.35rem', border: '1px solid #f1ddcd', borderRadius: 14, background: '#fff' }}>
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

        <div style={{ overflowX: 'auto', borderTop: '1px solid #f1e3d7' }}>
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
                  <td>
                    {customer.loyalty?.tier ? (
                      <span style={{ ...getTierTone(customer.loyalty.tier), display: 'inline-flex', alignItems: 'center', padding: '0.28rem 0.62rem', borderRadius: 999, fontSize: '0.76rem', fontWeight: 700, border: '1px solid' }}>
                        {customer.loyalty.tier}
                      </span>
                    ) : '—'}
                  </td>
                  <td>
                    {(customer.segments || []).length > 0 ? (
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        {(customer.segments || []).map((segmentName) => (
                          <span key={`${customer.id}-${segmentName}`} style={{ padding: '0.24rem 0.52rem', borderRadius: 999, background: '#f5f5f4', color: '#57534e', fontSize: '0.74rem', fontWeight: 600 }}>
                            {segmentName}
                          </span>
                        ))}
                      </div>
                    ) : '—'}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button
                        className="cf-btn outline sm"
                        onClick={() => handleViewCustomerLoyalty(customer)}
                      >
                        Loyalty
                      </button>
                      <button
                        className="cf-btn outline sm"
                        onClick={() => openEditCustomerModal(customer)}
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

      <div className="cf-card" style={{ marginBottom: '1rem', borderRadius: 18, overflow: 'hidden' }}>
        <div className="cf-card-header">
          <h5>Loyalty Tier & Điểm tích lũy</h5>
          {loadingCustomerDetail && <span style={{ color: 'var(--cf-text-muted)', fontSize: '0.85rem' }}>Đang tải...</span>}
        </div>
        <div className="cf-card-body" style={{ background: 'linear-gradient(180deg, #fff 0%, #fffaf5 100%)' }}>
          {selectedCustomer ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 1.3fr) repeat(auto-fit, minmax(160px, 1fr))', gap: '0.9rem' }}>
              <div style={{ padding: '1rem', border: '1px solid #f1ddcd', borderRadius: 16, background: 'linear-gradient(135deg, #fff6ec 0%, #fff 100%)', boxShadow: '0 10px 30px rgba(74, 47, 29, 0.06)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)', marginBottom: '0.35rem' }}>Khách hàng</div>
                <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{selectedCustomer.fullName || '—'}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--cf-text-muted)', marginTop: '0.2rem' }}>{selectedCustomer.email || '—'}</div>
                <div style={{ display: 'inline-flex', marginTop: '0.75rem', ...getTierTone(selectedCustomerLoyalty?.tier), padding: '0.34rem 0.7rem', borderRadius: 999, border: '1px solid', fontWeight: 700, fontSize: '0.78rem' }}>
                  {selectedCustomerLoyalty?.tierDisplayName || selectedCustomerLoyalty?.tier || '---'}
                </div>
              </div>
              <div style={{ padding: '0.95rem', border: '1px solid #ede7df', borderRadius: 14, background: '#fff' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)', marginBottom: '0.35rem' }}>Hạng hiện tại</div>
                <div style={{ fontWeight: 800 }}>{selectedCustomerLoyalty?.tierDisplayName || selectedCustomerLoyalty?.tier || '---'}</div>
              </div>
              <div style={{ padding: '0.95rem', border: '1px solid #ede7df', borderRadius: 14, background: '#fff' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)', marginBottom: '0.35rem' }}>Điểm tích lũy</div>
                <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>{selectedCustomerLoyalty?.points ?? 0}</div>
              </div>
              <div style={{ padding: '0.95rem', border: '1px solid #ede7df', borderRadius: 14, background: '#fff' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)', marginBottom: '0.35rem' }}>Giảm giá</div>
                <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>{selectedCustomerLoyalty?.discountPercent ?? 0}%</div>
              </div>
              <div style={{ padding: '0.95rem', border: '1px solid #ede7df', borderRadius: 14, background: '#fff' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)', marginBottom: '0.35rem' }}>Tổng chi tiêu</div>
                <div style={{ fontWeight: 800 }}>{formatMoney(selectedCustomerLoyalty?.totalSpent)}</div>
              </div>
              <div style={{ padding: '0.95rem', border: '1px solid #ede7df', borderRadius: 14, background: '#fff' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)', marginBottom: '0.35rem' }}>Điểm lên hạng tiếp</div>
                <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>{selectedCustomerLoyalty?.pointsToNextTier ?? 0}</div>
              </div>
            </div>
          ) : (
            <div style={{ color: 'var(--cf-text-muted)', padding: '0.5rem 0' }}>Chọn nút Loyalty ở bảng khách hàng để xem hạng thành viên và điểm tích lũy.</div>
          )}
        </div>
      </div>

      <div className="cf-card" style={{ borderRadius: 18, overflow: 'hidden' }}>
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
                  onClick={() => setSelectedSegment(segment)}
                  style={{ border: selectedSegment?.id === segment.id ? '1px solid #c58b57' : '1px solid var(--cf-border)', borderRadius: 14, padding: '0.9rem 1rem', background: selectedSegment?.id === segment.id ? '#fff7f1' : '#fff', boxShadow: selectedSegment?.id === segment.id ? '0 10px 22px rgba(197, 139, 87, 0.12)' : 'none', transition: 'all 0.18s ease' }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <div style={{ fontWeight: 700 }}>{segment.name}</div>
                      <span style={{ ...getSegmentTone(segment.type), padding: '0.22rem 0.5rem', borderRadius: 999, border: '1px solid', fontSize: '0.72rem', fontWeight: 700 }}>{getSegmentTone(segment.type).label}</span>
                    </div>
                    <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                      {segment.loyaltyTier || 'Không ràng buộc hạng'} • {segment.customerCount} khách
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
              {loadingCustomerDetail && <span style={{ color: 'var(--cf-text-muted)', fontSize: '0.82rem' }}>Đang tải dữ liệu...</span>}
              <button className="cf-modal-close" onClick={() => setShowEditCustomer(false)}>x</button>
            </div>
            <form onSubmit={handleUpdateCustomer}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">ID</label>
                  <input
                    className="cf-input"
                    value={editCustomerForm.id}
                    readOnly
                  />
                  <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>
                    ID không thể thay đổi.
                  </div>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Họ tên</label>
                  <input
                    className="cf-input"
                    disabled={loadingCustomerDetail}
                    value={editCustomerForm.fullName}
                    onChange={(e) => setEditCustomerForm((prev) => ({ ...prev, fullName: e.target.value }))}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Email</label>
                  <input
                    className="cf-input"
                    type="email"
                    readOnly
                    value={editCustomerForm.email}
                  />
                  <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>
                    Email không thể thay đổi.
                  </div>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Số điện thoại</label>
                  <input
                    className="cf-input"
                    disabled={loadingCustomerDetail}
                    value={editCustomerForm.phone}
                    onChange={(e) => setEditCustomerForm((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Hạng thành viên</label>
                  <input className="cf-input" value={editCustomerForm.loyaltyTier || '---'} readOnly />
                  <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>
                    Hạng thành viên được tính tự động theo điểm tích lũy hiện tại: {selectedCustomerLoyalty?.points ?? 0} điểm.
                  </div>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Phân khúc</label>
                  <select
                    className="cf-select"
                    disabled={loadingCustomerDetail}
                    value={editCustomerForm.segments}
                    onChange={(e) => setEditCustomerForm((prev) => ({ ...prev, segments: e.target.value }))}
                  >
                    <option value="">Không chọn phân khúc</option>
                    {segments.map((segment) => (
                      <option
                        key={segment.id}
                        value={String(segment.id)}
                        disabled={segment.type === 'AUTO'}
                      >
                        {segment.type === 'MANUAL' ? segment.name : `${segment.name} (AUTO)`}
                      </option>
                    ))}
                  </select>
                  <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>
                    Chỉ phân khúc MANUAL mới gán thủ công được.
                  </div>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Địa chỉ</label>
                  <input
                    className="cf-input"
                    disabled={loadingCustomerDetail}
                    value={editCustomerForm.address}
                    onChange={(e) => setEditCustomerForm((prev) => ({ ...prev, address: e.target.value }))}
                  />
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowEditCustomer(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary" disabled={updatingCustomer || loadingCustomerDetail}>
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
