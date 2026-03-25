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
  getCustomerOrderHistory,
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
            // State cho tab modal Sửa
            const [editTab, setEditTab] = useState('profile');
            // State và logic lịch sử đơn hàng cho modal Sửa
            const [editOrderHistory, setEditOrderHistory] = useState([]);
            const [editLoadingOrderHistory, setEditLoadingOrderHistory] = useState(false);
            const [editOrderPage, setEditOrderPage] = useState(0);
            const [editOrderTotalPages, setEditOrderTotalPages] = useState(1);
            const [editOpenOrderItems, setEditOpenOrderItems] = useState({});
            const [editOrderStatusFilter, setEditOrderStatusFilter] = useState('');

            const fetchEditOrderHistory = async (customerId, page = 0, status = '') => {
              setEditLoadingOrderHistory(true);
              try {
                const params = { size: 5, page };
                if (status) params.status = status;
                const orders = await getCustomerOrderHistory(customerId, params);
                setEditOrderHistory(orders.content || orders || []);
                setEditOrderTotalPages(orders.totalPages || 1);
              } catch {
                setEditOrderHistory([]);
                setEditOrderTotalPages(1);
              }
              setEditLoadingOrderHistory(false);
            };

            const toggleEditOrderItems = (orderId) => {
              setEditOpenOrderItems((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
            };

            const handleEditOrderPageChange = (page) => {
              setEditOrderPage(page);
              fetchEditOrderHistory(editCustomerForm.id, page, editOrderStatusFilter);
            };

            const handleEditOrderStatusFilter = (e) => {
              const value = e.target.value;
              setEditOrderStatusFilter(value);
              setEditOrderPage(0);
              fetchEditOrderHistory(editCustomerForm.id, 0, value);
            };

            // Badge UI cho trạng thái đơn hàng
            const getOrderStatusBadge = (status) => {
              const map = {
                PENDING: { label: 'Chờ xác nhận', className: 'cf-badge warning' },
                CONFIRMED: { label: 'Đã xác nhận', className: 'cf-badge info' },
                DELIVERING: { label: 'Đang giao', className: 'cf-badge primary' },
                COMPLETED: { label: 'Hoàn thành', className: 'cf-badge active' },
                CANCELLED: { label: 'Đã hủy', className: 'cf-badge locked' },
                REFUNDED: { label: 'Đã hoàn tiền', className: 'cf-badge' },
              };
              return map[status] || { label: status, className: 'cf-badge' };
            };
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

  const [showCreateCustomer, setShowCreateCustomer] = useState(false)
  const [creatingCustomer, setCreatingCustomer] = useState(false)
  const [createCustomerModalError, setCreateCustomerModalError] = useState('')
  const [createCustomerFieldErrors, setCreateCustomerFieldErrors] = useState({})
  const [createCustomerForm, setCreateCustomerForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    segmentId: '',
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
    segments: [],
  })

  // Khi mở modal Sửa, fetch lịch sử đơn hàng
  useEffect(() => {
    if (showEditCustomer && editCustomerForm.id) {
      setEditOrderPage(0);
      fetchEditOrderHistory(editCustomerForm.id, 0, editOrderStatusFilter);
      setEditOpenOrderItems({});
    }
    // eslint-disable-next-line
  }, [showEditCustomer, editCustomerForm.id]);

  const [segmentsPage, setSegmentsPage] = useState(null)
  const [loadingSegments, setLoadingSegments] = useState(false)
  const [selectedSegment, setSelectedSegment] = useState(null)
  const [segmentCustomersPage, setSegmentCustomersPage] = useState(null)
  const [segmentCustomersQuery, setSegmentCustomersQuery] = useState({ page: 0, size: 8 })
  const [loadingSegmentCustomers, setLoadingSegmentCustomers] = useState(false)
  const [segmentCustomersError, setSegmentCustomersError] = useState('')
  const [segmentMemberKeyword, setSegmentMemberKeyword] = useState('')
  const [segmentMemberSearchResults, setSegmentMemberSearchResults] = useState([])
  const [segmentMemberSearchError, setSegmentMemberSearchError] = useState('')
  const [loadingSegmentMemberSearch, setLoadingSegmentMemberSearch] = useState(false)
  const [segmentMemberActionId, setSegmentMemberActionId] = useState('')

  const [showSegmentModal, setShowSegmentModal] = useState(false)
  const [showSegmentCustomersModal, setShowSegmentCustomersModal] = useState(false)
  const [segmentModalMode, setSegmentModalMode] = useState('create')
  const [savingSegment, setSavingSegment] = useState(false)
  const [segmentModalError, setSegmentModalError] = useState('')
  const [segmentDeleteNotice, setSegmentDeleteNotice] = useState({ open: false, message: '' })
  const [segmentDeleteConfirm, setSegmentDeleteConfirm] = useState({
    open: false,
    segmentId: null,
    segmentName: '',
  })
  const [segmentForm, setSegmentForm] = useState({
    name: '',
    description: '',
    type: 'MANUAL',
    loyaltyTier: '',
  })

  const getErrorMessage = useCallback((err, fallback) => (
    err?.response?.data?.message
      || err?.response?.data?.error
      || err?.message
      || fallback
  ), [])

  const getValidationErrors = useCallback((err) => {
    const validationErrors = err?.response?.data?.data
    if (validationErrors && typeof validationErrors === 'object' && !Array.isArray(validationErrors)) {
      return validationErrors
    }
    return {}
  }, [])

  const pickFirstValidationError = useCallback((errors) => {
    const entries = Object.entries(errors || {})
    if (entries.length === 0) return {}
    const [firstKey, firstMessage] = entries[0]
    return { [firstKey]: firstMessage }
  }, [])

  const setError = useCallback((err, fallback) => {
    setMessage({ text: getErrorMessage(err, fallback), type: 'danger' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [getErrorMessage])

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
    [customerQuery, setError],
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
  }, [setError])

  useEffect(() => {
    fetchCustomers(0)
  }, [fetchCustomers])

  useEffect(() => {
    fetchSegments(0)
  }, [fetchSegments])

  const fetchSegmentCustomers = useCallback(async (segmentId, page = 0, size = segmentCustomersQuery.size) => {
    if (!segmentId) {
      setSegmentCustomersPage(null)
      setSegmentCustomersError('')
      return
    }

    setLoadingSegmentCustomers(true)
    setSegmentCustomersError('')
    try {
      const data = await getCustomersBySegment(segmentId, { page, size })
      setSegmentCustomersPage(data)
      setSegmentCustomersQuery({ page: data?.number || 0, size })
    } catch (err) {
      setSegmentCustomersPage(null)
      setSegmentCustomersError(getErrorMessage(err, 'Không thể tải khách hàng theo segment.'))
    } finally {
      setLoadingSegmentCustomers(false)
    }
  }, [getErrorMessage, segmentCustomersQuery.size])

  const searchCustomersForSegmentMember = async () => {
    if (!selectedSegment?.id || selectedSegment.type !== 'MANUAL') return

    setLoadingSegmentMemberSearch(true)
    setSegmentMemberSearchError('')
    try {
      const data = await searchCustomers({ keyword: segmentMemberKeyword.trim(), page: 0, size: 10 })
      const existingIds = new Set((segmentCustomersPage?.content || []).map((customer) => customer.id))
      const candidates = (data?.content || []).filter((customer) => !existingIds.has(customer.id))
      setSegmentMemberSearchResults(candidates)
    } catch (err) {
      setSegmentMemberSearchResults([])
      setSegmentMemberSearchError(getErrorMessage(err, 'Không thể tìm khách hàng để thêm vào segment.'))
    } finally {
      setLoadingSegmentMemberSearch(false)
    }
  }

  const refreshSegmentAndCustomerViews = async () => {
    await Promise.all([
      fetchSegments(segmentsPage?.number || 0),
      fetchCustomers(customersPage?.number || 0),
      fetchSegmentCustomers(selectedSegment?.id, segmentCustomersPage?.number || 0, segmentCustomersQuery.size),
    ])
  }

  const handleAssignCustomerToCurrentSegment = async (customerId) => {
    if (!selectedSegment?.id || selectedSegment.type !== 'MANUAL') return

    setSegmentMemberActionId(`add-${customerId}`)
    try {
      await assignCustomersToSegment(selectedSegment.id, [customerId])
      setMessage({ text: 'Đã thêm khách hàng vào segment.', type: 'success' })
      setSegmentMemberSearchResults((prev) => prev.filter((customer) => customer.id !== customerId))
      await refreshSegmentAndCustomerViews()
    } catch (err) {
      setMessage({ text: getErrorMessage(err, 'Không thể thêm khách hàng vào segment.'), type: 'danger' })
    } finally {
      setSegmentMemberActionId('')
    }
  }

  const handleRemoveCustomerFromCurrentSegment = async (customerId) => {
    if (!selectedSegment?.id || selectedSegment.type !== 'MANUAL') return

    setSegmentMemberActionId(`remove-${customerId}`)
    try {
      await removeCustomersFromSegment(selectedSegment.id, [customerId])
      setMessage({ text: 'Đã gỡ khách hàng khỏi segment.', type: 'success' })
      await refreshSegmentAndCustomerViews()
    } catch (err) {
      setMessage({ text: getErrorMessage(err, 'Không thể gỡ khách hàng khỏi segment.'), type: 'danger' })
    } finally {
      setSegmentMemberActionId('')
    }
  }

  useEffect(() => {
    if (!selectedSegment?.id) {
      setSegmentCustomersPage(null)
      setSegmentCustomersError('')
      return
    }
    fetchSegmentCustomers(selectedSegment.id, 0, segmentCustomersQuery.size)
  }, [fetchSegmentCustomers, selectedSegment?.id, segmentCustomersQuery.size])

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
      const selectedManualSegmentIds = manualSegments
        .filter((segment) => (profile.segments || customerFallback?.segments || []).includes(segment.name))
        .map((segment) => segment.id)
      setEditCustomerForm({
        id: profile.id || customerFallback?.id || '',
        fullName: profile.fullName || '',
        email: profile.email || '',
        phone: profile.phone || '',
        address: profile.address || '',
        loyaltyTier: loyalty?.tier || customerFallback?.loyalty?.tier || '',
        segments: selectedManualSegmentIds,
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
      segments: [],
    })
    setShowEditCustomer(true)
    loadCustomerDetail(customer.id, customer)
  }

  const handleViewCustomerLoyalty = (customer) => {
    setSelectedCustomer(customer)
    setSelectedCustomerLoyalty(customer.loyalty || null)
    loadCustomerDetail(customer.id, customer)
  }

  const handleCreateCustomer = async (e) => {
    e.preventDefault()
    setCreateCustomerModalError('')
    setCreateCustomerFieldErrors({})

    const fullName = createCustomerForm.fullName.trim()
    const email = createCustomerForm.email.trim()
    const phone = createCustomerForm.phone.trim()
    const address = createCustomerForm.address.trim()

    let singleLocalError = {}
    if (!fullName) {
      singleLocalError = { fullName: 'Họ tên không được để trống' }
    } else if (!email) {
      singleLocalError = { email: 'Email không được để trống' }
    } else if (!phone) {
      singleLocalError = { phone: 'Số điện thoại không được để trống' }
    } else if (!/^[0-9]{10,11}$/.test(phone)) {
      singleLocalError = { phone: 'Số điện thoại không hợp lệ' }
    } else if (!address) {
      singleLocalError = { address: 'Địa chỉ không được để trống' }
    }

    if (Object.keys(singleLocalError).length > 0) {
      setCreateCustomerModalError('')
      setCreateCustomerFieldErrors(singleLocalError)
      return
    }

    setCreatingCustomer(true)
    try {
      await createCustomerAccount({
        fullName,
        email,
        phone,
        address,
        segmentId: createCustomerForm.segmentId ? Number(createCustomerForm.segmentId) : undefined,
      })
      setShowCreateCustomer(false)
      setCreateCustomerModalError('')
      setCreateCustomerFieldErrors({})
      setCreateCustomerForm({ fullName: '', email: '', phone: '', address: '', segmentId: '' })
      setMessage({ text: 'Tạo customer thành công.', type: 'success' })
      fetchCustomers(0)
    } catch (err) {
      const validationErrors = getValidationErrors(err)
      if (Object.keys(validationErrors).length > 0) {
        setCreateCustomerModalError('')
        setCreateCustomerFieldErrors(pickFirstValidationError(validationErrors))
      } else {
        setCreateCustomerModalError(getErrorMessage(err, 'Tạo customer thất bại.'))
        setCreateCustomerFieldErrors({})
      }
    } finally {
      setCreatingCustomer(false)
    }
  }

  const openCreateCustomerModal = () => {
    setCreateCustomerModalError('')
    setCreateCustomerFieldErrors({})
    setShowCreateCustomer(true)
  }

  const closeCreateCustomerModal = () => {
    setCreateCustomerModalError('')
    setCreateCustomerFieldErrors({})
    setShowCreateCustomer(false)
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
      const selectedManualSegmentIds = (editCustomerForm.segments || [])
        .map((segmentId) => Number(segmentId))
        .filter((segmentId) => !Number.isNaN(segmentId))

      const updated = await updateCustomerProfile(targetCustomerId, {
        fullName: editCustomerForm.fullName.trim() || undefined,
        email: editCustomerForm.email.trim() || undefined,
        phone: editCustomerForm.phone.trim() || undefined,
        address: editCustomerForm.address.trim() || undefined,
      })

      let segmentSyncFailed = false
      try {
        const removedSegmentIds = currentSegmentIds
          .filter((segmentId) => !selectedManualSegmentIds.includes(segmentId))
        const addedSegmentIds = selectedManualSegmentIds
          .filter((segmentId) => !currentSegmentIds.includes(segmentId))

        if (removedSegmentIds.length > 0) {
          await Promise.all(
            removedSegmentIds.map((segmentId) => removeCustomersFromSegment(segmentId, [targetCustomerId])),
          )
        }

        if (addedSegmentIds.length > 0) {
          await Promise.all(
            addedSegmentIds.map((segmentId) => assignCustomersToSegment(segmentId, [targetCustomerId])),
          )
        }
      } catch {
        segmentSyncFailed = true
      }

      setSelectedCustomer(updated)
      setShowEditCustomer(false)
      setMessage({
        text: segmentSyncFailed
          ? 'Đã cập nhật hồ sơ, nhưng chưa đồng bộ được Segment.'
          : 'Cập nhật customer thành công.',
        type: segmentSyncFailed ? 'warning' : 'success',
      })
      await loadCustomerDetail(targetCustomerId)
      fetchCustomers(customersPage?.number || 0)
      fetchSegments(segmentsPage?.number || 0)
      if (selectedSegment?.id) {
        fetchSegmentCustomers(selectedSegment.id, segmentCustomersQuery.page, segmentCustomersQuery.size)
      }
    } catch (err) {
      setError(err, 'Cập nhật customer thất bại.')
    } finally {
      setUpdatingCustomer(false)
    }
  }

  const openCreateSegmentModal = () => {
    setSegmentModalMode('create')
    setSegmentForm({ name: '', description: '', type: 'MANUAL', loyaltyTier: '' })
    setSegmentModalError('')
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
    setSegmentModalError('')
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
      setSegmentModalError('')
      fetchSegments(segmentsPage?.number || 0)
    } catch (err) {
      setSegmentModalError(err.response?.data?.message || 'Lưu segment thất bại.')
    } finally {
      setSavingSegment(false)
    }
  }

  const handleDeleteSegment = async (segmentId, segmentFromRow = null) => {
    if (!canDeleteSegment) return

    const segment = segmentFromRow || segments.find((s) => s.id === segmentId)

    //thông báo xác nhận với các trường hợp chắc chắn xóa thất bại.
    if (segment?.type === 'AUTO') {
      setSegmentDeleteNotice({ open: true, message: 'Không thể xóa AUTO segment.' })
      return
    }

    if (Number(segment?.customerCount || 0) > 0) {
      setSegmentDeleteNotice({ open: true, message: 'Segment đang có customer, không thể xóa.' })
      return
    }

    setSegmentDeleteConfirm({
      open: true,
      segmentId,
      segmentName: segment?.name || '',
    })
  }

  const openSegmentCustomersModal = (segment) => {
    if (!segment?.id) return
    setSelectedSegment(segment)
    setSegmentMemberKeyword('')
    setSegmentMemberSearchResults([])
    setSegmentMemberSearchError('')
    setShowSegmentCustomersModal(true)
  }

  const confirmDeleteSegment = async () => {
    const targetSegmentId = Number(segmentDeleteConfirm.segmentId)
    if (!targetSegmentId) {
      setSegmentDeleteConfirm({ open: false, segmentId: null, segmentName: '' })
      return
    }

    try {
      await deleteSegment(targetSegmentId)
      if (selectedSegment?.id === targetSegmentId) {
        setSelectedSegment(null)
        setSegmentCustomersPage(null)
        setSegmentCustomersError('')
      }
      setSegmentDeleteConfirm({ open: false, segmentId: null, segmentName: '' })
      setMessage({ text: 'Xóa segment thành công.', type: 'success' })
      fetchSegments(segmentsPage?.number || 0)
    } catch (err) {
      setSegmentDeleteConfirm({ open: false, segmentId: null, segmentName: '' })
      setSegmentDeleteNotice({ open: true, message: getErrorMessage(err, 'Xóa segment thất bại.') })
    }
  }

  const customers = customersPage?.content || []
  const segments = segmentsPage?.content || []
  const customersInSelectedSegment = segmentCustomersPage?.content || []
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
              <div style={{ color: '#40634a', fontWeight: 700 }}>Segment khách hàng</div>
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
          <button className="cf-btn primary" onClick={openCreateCustomerModal}>+ Thêm khách hàng</button>
        </div>
        <div className="cf-card-body" style={{ paddingBottom: '0.7rem', background: 'linear-gradient(180deg, #fffaf6 0%, #fff 100%)' }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'end', flexWrap: 'wrap', padding: '0.45rem', border: '1px solid #f1ddcd', borderRadius: 14, background: '#fff' }}>
            <div style={{ flex: '2 1 320px', minWidth: 260 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--cf-text-muted)', marginBottom: '0.25rem' }}>Tìm kiếm</label>
              <input
                className="cf-input"
                placeholder="Tên / Email / SĐT"
                value={keywordDraft}
                onChange={(e) => setKeywordDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setCustomerQuery((prev) => ({ ...prev, keyword: keywordDraft.trim() })) } }}
              />
            </div>
            <div style={{ flex: '1 1 170px', minWidth: 170 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--cf-text-muted)', marginBottom: '0.25rem' }}>Loyalty</label>
              <select
                className="cf-select"
                value={customerQuery.tier}
                onChange={(e) => setCustomerQuery((prev) => ({ ...prev, tier: e.target.value }))}
                style={{ width: '100%' }}
              >
                <option value="">Tất cả</option>
                {LOYALTY_TIERS.filter(Boolean).map((tier) => (
                  <option key={tier} value={tier}>{tier}</option>
                ))}
              </select>
            </div>
            <div style={{ flex: '1 1 170px', minWidth: 170 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--cf-text-muted)', marginBottom: '0.25rem' }}>Segment</label>
              <select
                className="cf-select"
                value={customerQuery.segmentId}
                onChange={(e) => setCustomerQuery((prev) => ({ ...prev, segmentId: e.target.value }))}
                style={{ width: '100%' }}
              >
                <option value="">Tất cả</option>
                {segments.map((segment) => (
                  <option key={segment.id} value={segment.id}>{segment.name}</option>
                ))}
              </select>
            </div>
            <div style={{ flex: '0 1 140px', minWidth: 140 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--cf-text-muted)', marginBottom: '0.25rem' }}>Hiển thị</label>
              <select
                className="cf-select"
                value={customerQuery.size}
                onChange={(e) => setCustomerQuery((prev) => ({ ...prev, size: Number(e.target.value) }))}
                style={{ width: '100%' }}
              >
                <option value={10}>10 / trang</option>
                <option value={20}>20 / trang</option>
                <option value={50}>50 / trang</option>
              </select>
            </div>
            <button className="cf-btn primary" style={{ alignSelf: 'end', width: '110px', flex: '0 0 110px' }} onClick={() => setCustomerQuery((prev) => ({ ...prev, keyword: keywordDraft.trim() }))} disabled={loadingCustomers}>
              {loadingCustomers ? 'Đang tải...' : 'Lọc'}
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto', borderTop: '1px solid #f1e3d7' }}>
          <table className="cf-table">
            <thead>
              <tr>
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
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--cf-text-muted)', padding: '2rem' }}>
                    Không có khách hàng phù hợp.
                  </td>
                </tr>
              )}

              {customers.map((customer) => (
                <tr key={customer.id}>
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


      {/* Full-width Segment Card */}
      <div style={{ width: '100%', marginTop: 0 }}>
        <div className="cf-card" style={{ borderRadius: 18, overflow: 'hidden', width: '100%' }}>
          <div className="cf-card-header">
            <h5>Segment khách hàng</h5>
            {canManageSegments && (
              <button className="cf-btn primary sm" onClick={openCreateSegmentModal}>+ Tạo segment</button>
            )}
          </div>
          <div className="cf-card-body" style={{ paddingTop: '0.25rem' }}>
            {loadingSegments && <div style={{ color: 'var(--cf-text-muted)', marginBottom: '0.6rem', fontSize: '0.85rem' }}>Đang tải segment...</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: 320, overflowY: 'auto' }}>
              {segments.map((segment) => (
                <div
                  key={segment.id}
                  onClick={() => setSelectedSegment(segment)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', padding: '0.65rem 0.85rem', border: selectedSegment?.id === segment.id ? '1px solid #c58b57' : '1px solid var(--cf-border)', borderRadius: 10, background: selectedSegment?.id === segment.id ? '#fff7f1' : '#fff', cursor: 'pointer', transition: 'all 0.15s ease' }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{segment.name}</span>
                      <span style={{ ...getSegmentTone(segment.type), padding: '0.15rem 0.42rem', borderRadius: 999, border: '1px solid', fontSize: '0.7rem', fontWeight: 700 }}>{getSegmentTone(segment.type).label}</span>
                    </div>
                    <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.78rem', marginTop: '0.15rem' }}>
                      {segment.loyaltyTier || 'Không ràng buộc hạng'} • {segment.customerCount} khách
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.3rem', flexShrink: 0 }}>
                    <button
                      className="cf-btn outline sm"
                      onClick={(e) => { e.stopPropagation(); openSegmentCustomersModal(segment) }}
                    >
                      Hiện
                    </button>
                    {canManageSegments && (
                      <button className="cf-btn outline sm" onClick={(e) => { e.stopPropagation(); openEditSegmentModal(segment) }}>Sửa</button>
                    )}
                    {canDeleteSegment && (
                      <button className="cf-btn danger sm" onClick={(e) => { e.stopPropagation(); handleDeleteSegment(segment.id, segment) }}>Xóa</button>
                    )}
                  </div>
                </div>
              ))}
              {segments.length === 0 && <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.88rem', textAlign: 'center', padding: '1rem 0' }}>Chưa có segment nào.</div>}
            </div>
          </div>
        </div>
      </div>

      {showCreateCustomer && (
        <div className="cf-modal-backdrop" onClick={closeCreateCustomerModal}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Thêm khách hàng mới</h4>
              <button className="cf-modal-close" onClick={closeCreateCustomerModal}>x</button>
            </div>
            <form onSubmit={handleCreateCustomer}>
              <div className="cf-modal-body">
                {createCustomerModalError && (
                  <div className="cf-alert danger" style={{ marginBottom: '0.85rem' }}>
                    <span>{createCustomerModalError}</span>
                    <button type="button" className="cf-alert-close" onClick={() => setCreateCustomerModalError('')}>x</button>
                  </div>
                )}
                <div className="cf-form-group">
                  <label className="cf-form-label">Họ tên *</label>
                  <input
                    className="cf-input"
                    required
                    value={createCustomerForm.fullName}
                    onChange={(e) => setCreateCustomerForm((prev) => ({ ...prev, fullName: e.target.value }))}
                  />
                  {createCustomerFieldErrors.fullName && (
                    <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: '#b91c1c' }}>{createCustomerFieldErrors.fullName}</div>
                  )}
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Email *</label>
                  <input
                    className="cf-input"
                    type="email"
                    required
                    value={createCustomerForm.email}
                    onChange={(e) => setCreateCustomerForm((prev) => ({ ...prev, email: e.target.value }))}
                  />
                  {createCustomerFieldErrors.email && (
                    <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: '#b91c1c' }}>{createCustomerFieldErrors.email}</div>
                  )}
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Số điện thoại *</label>
                  <input
                    className="cf-input"
                    required
                    value={createCustomerForm.phone}
                    onChange={(e) => setCreateCustomerForm((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                  {createCustomerFieldErrors.phone && (
                    <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: '#b91c1c' }}>{createCustomerFieldErrors.phone}</div>
                  )}
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Địa chỉ *</label>
                  <input
                    className="cf-input"
                    required
                    value={createCustomerForm.address}
                    onChange={(e) => setCreateCustomerForm((prev) => ({ ...prev, address: e.target.value }))}
                  />
                  {createCustomerFieldErrors.address && (
                    <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: '#b91c1c' }}>{createCustomerFieldErrors.address}</div>
                  )}
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Segment</label>
                  <select
                    className="cf-select"
                    value={createCustomerForm.segmentId}
                    onChange={(e) => setCreateCustomerForm((prev) => ({ ...prev, segmentId: e.target.value }))}
                    style={{ width: '100%' }}
                  >
                    <option value="">Không chọn Segment</option>
                    {segments
                      .filter((segment) => segment.type === 'MANUAL')
                      .map((segment) => (
                        <option key={segment.id} value={String(segment.id)}>{segment.name}</option>
                      ))}
                  </select>
                  <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>
                    Tùy chọn. Chỉ Segment MANUAL mới gán khi tạo khách hàng.
                  </div>
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={closeCreateCustomerModal}>Hủy</button>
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
            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid #eee', marginBottom: 0 }}>
              {['profile', 'orders', 'loyalty'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setEditTab(tab)}
                  style={{
                    flex: 1,
                    padding: '0.85rem 0',
                    background: editTab === tab ? '#fff7f1' : 'transparent',
                    border: 'none',
                    borderBottom: editTab === tab ? '2.5px solid #c58b57' : '2.5px solid transparent',
                    fontWeight: 700,
                    color: editTab === tab ? '#7d4d27' : 'var(--cf-text-muted)',
                    fontSize: 16,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  {tab === 'profile' ? 'Thông tin' : tab === 'orders' ? 'Lịch sử đơn hàng' : 'Loyalty'}
                </button>
              ))}
            </div>
            <form onSubmit={handleUpdateCustomer}>
              <div className="cf-modal-body" style={{ paddingTop: 18 }}>
                {/* Tab content */}
                {editTab === 'profile' && (
                  <>
                    <div className="cf-form-group">
                      <label className="cf-form-label">ID</label>
                      <input className="cf-input" value={editCustomerForm.id} readOnly />
                      <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>ID không thể thay đổi.</div>
                    </div>
                    <div className="cf-form-group">
                      <label className="cf-form-label">Họ tên</label>
                      <input className="cf-input" disabled={loadingCustomerDetail} value={editCustomerForm.fullName} onChange={(e) => setEditCustomerForm((prev) => ({ ...prev, fullName: e.target.value }))} />
                    </div>
                    <div className="cf-form-group">
                      <label className="cf-form-label">Email</label>
                      <input className="cf-input" type="email" readOnly value={editCustomerForm.email} />
                      <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>Email không thể thay đổi.</div>
                    </div>
                    <div className="cf-form-group">
                      <label className="cf-form-label">Số điện thoại</label>
                      <input className="cf-input" disabled={loadingCustomerDetail} value={editCustomerForm.phone} onChange={(e) => setEditCustomerForm((prev) => ({ ...prev, phone: e.target.value }))} />
                    </div>
                    <div className="cf-form-group">
                      <label className="cf-form-label">Segment</label>
                      <div style={{ border: '1px solid var(--cf-border)', borderRadius: 10, padding: '0.6rem 0.7rem', maxHeight: 190, overflowY: 'auto', background: '#fff' }}>
                        {segments.filter((segment) => segment.type === 'MANUAL').map((segment) => {
                          const isChecked = (editCustomerForm.segments || []).includes(segment.id)
                          return (
                            <label key={segment.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.28rem 0' }}>
                              <input
                                type="checkbox"
                                disabled={loadingCustomerDetail}
                                checked={isChecked}
                                onChange={(e) => {
                                  const checked = e.target.checked
                                  setEditCustomerForm((prev) => {
                                    const current = prev.segments || []
                                    return {
                                      ...prev,
                                      segments: checked
                                        ? [...current, segment.id]
                                        : current.filter((id) => id !== segment.id),
                                    }
                                  })
                                }}
                              />
                              <span>{segment.name}</span>
                            </label>
                          )
                        })}
                        {segments.filter((segment) => segment.type === 'MANUAL').length === 0 && (
                          <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.84rem' }}>Chưa có segment MANUAL để gán.</div>
                        )}
                      </div>
                      <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>Có thể chọn nhiều segment MANUAL. Segment AUTO được tính tự động theo loyalty tier.</div>
                    </div>
                    <div className="cf-form-group">
                      <label className="cf-form-label">Địa chỉ</label>
                      <input className="cf-input" disabled={loadingCustomerDetail} value={editCustomerForm.address} onChange={(e) => setEditCustomerForm((prev) => ({ ...prev, address: e.target.value }))} />
                    </div>
                  </>
                )}
                {editTab === 'orders' && (
                  <div style={{ marginTop: 0 }}>
                    {/* Lịch sử đơn hàng  */}
                    <h5 style={{ marginBottom: 12 }}>Lịch sử đơn hàng gần đây</h5>
                    <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
                      <label style={{ fontSize: 14, color: 'var(--cf-text-muted)' }}>Lọc trạng thái:</label>
                      <select className="cf-select" style={{ width: 180 }} value={editOrderStatusFilter} onChange={handleEditOrderStatusFilter}>
                        <option value="">Tất cả</option>
                        <option value="PENDING">Chờ xác nhận</option>
                        <option value="CONFIRMED">Đã xác nhận</option>
                        <option value="DELIVERING">Đang giao</option>
                        <option value="COMPLETED">Hoàn thành</option>
                        <option value="CANCELLED">Đã hủy</option>
                        <option value="REFUNDED">Đã hoàn tiền</option>
                      </select>
                    </div>
                    {editLoadingOrderHistory ? (
                      <div>Đang tải...</div>
                    ) : editOrderHistory.length === 0 ? (
                      <div>Không có đơn hàng nào.</div>
                    ) : (
                      <>
                        <div style={{ overflowX: 'auto' }}>
                          <table className="cf-table" style={{ minWidth: 700 }}>
                            <thead>
                              <tr>
                                <th>ID</th>
                                <th>Ngày tạo</th>
                                <th>Trạng thái</th>
                                <th>Tổng tiền</th>
                                <th>Số sản phẩm</th>
                                <th>Ghi chú</th>
                              </tr>
                            </thead>
                            <tbody>
                              {editOrderHistory.map(order => (
                                <>
                                  <tr key={order.id}>
                                    <td>{order.id}</td>
                                    <td>{order.createdAt ? new Date(order.createdAt).toLocaleString('vi-VN') : ''}</td>
                                    <td>
                                      {(() => {
                                        const badge = getOrderStatusBadge(order.status);
                                        return <span className={badge.className}>{badge.label}</span>;
                                      })()}
                                    </td>
                                    <td>{order.total ? order.total.toLocaleString('vi-VN') : ''}</td>
                                    <td style={{ whiteSpace: 'nowrap' }}>
                                      {order.items ? order.items.length : ''}
                                      {order.items && order.items.length > 0 && (
                                        <button
                                          type="button"
                                          className="cf-btn outline sm"
                                          style={{ marginLeft: 8, padding: '2px 10px', fontSize: 13, display: 'inline-block' }}
                                          onClick={() => toggleEditOrderItems(order.id)}
                                        >
                                          {editOpenOrderItems[order.id] ? 'Ẩn' : 'Xem'}
                                        </button>
                                      )}
                                    </td>
                                    <td>{order.note || ''}</td>
                                  </tr>
                                  {order.items && order.items.length > 0 && editOpenOrderItems[order.id] && (
                                    <tr>
                                      <td colSpan={6} style={{ background: '#faf9f6', padding: 0 }}>
                                        <div style={{ padding: '8px 12px' }}>
                                          <div style={{ overflowX: 'auto', marginTop: 6 }}>
                                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                                              <thead>
                                                <tr style={{ background: '#f3f3f3' }}>
                                                  <th style={{ padding: '4px 8px', border: '1px solid #eee' }}>Tên sản phẩm</th>
                                                  <th style={{ padding: '4px 8px', border: '1px solid #eee' }}>SL</th>
                                                  <th style={{ padding: '4px 8px', border: '1px solid #eee' }}>Giá</th>
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {order.items.map((item, idx) => (
                                                  <tr key={idx}>
                                                    <td style={{ padding: '4px 8px', border: '1px solid #eee' }}>{item.productName || item.name}</td>
                                                    <td style={{ padding: '4px 8px', border: '1px solid #eee', textAlign: 'center' }}>{item.quantity}</td>
                                                    <td style={{ padding: '4px 8px', border: '1px solid #eee', textAlign: 'right' }}>{item.price ? item.price.toLocaleString('vi-VN') : ''}đ</td>
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          </div>
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {/* Phân trang nâng cao */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                          <button className="cf-btn outline sm" disabled={editOrderPage <= 0} onClick={() => handleEditOrderPageChange(editOrderPage - 1)}>Trang trước</button>
                          <span style={{ fontSize: 14 }}>Trang {editOrderPage + 1} / {editOrderTotalPages}</span>
                          <select className="cf-select" style={{ width: 70 }} value={editOrderPage} onChange={e => handleEditOrderPageChange(Number(e.target.value))} disabled={editOrderTotalPages <= 1}>
                            {Array.from({ length: editOrderTotalPages }, (_, i) => (
                              <option key={i} value={i}>Trang {i + 1}</option>
                            ))}
                          </select>
                          <button className="cf-btn outline sm" disabled={editOrderPage + 1 >= editOrderTotalPages} onClick={() => handleEditOrderPageChange(editOrderPage + 1)}>Trang sau</button>
                        </div>
                      </>
                    )}
                  </div>
                )}
                {editTab === 'loyalty' && (
                  <div style={{ marginTop: 0 }}>
                    <h5 style={{ marginBottom: 12 }}>Thông tin Loyalty</h5>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.7rem 0.9rem', borderRadius: 12, background: 'linear-gradient(135deg, #fff6ec 0%, #fff 100%)', border: '1px solid #f1ddcd', marginBottom: '0.85rem' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.98rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selectedCustomer?.fullName || '—'}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--cf-text-muted)', marginTop: '0.1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selectedCustomer?.email || '—'}</div>
                      </div>
                      <span style={{ ...getTierTone(selectedCustomerLoyalty?.tier), padding: '0.28rem 0.65rem', borderRadius: 999, border: '1px solid', fontWeight: 700, fontSize: '0.76rem', whiteSpace: 'nowrap' }}>{selectedCustomerLoyalty?.tier || '---'}</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
                      {[
                        { label: 'Điểm tích lũy', value: selectedCustomerLoyalty?.points ?? 0 },
                        { label: 'Giảm giá', value: `${selectedCustomerLoyalty?.discountPercent ?? 0}%` },
                        { label: 'Tổng chi tiêu', value: formatMoney(selectedCustomerLoyalty?.totalSpent) },
                        { label: 'Điểm lên hạng tiếp', value: selectedCustomerLoyalty?.pointsToNextTier ?? 0 },
                      ].map(({ label, value }) => (
                        <div key={label} style={{ padding: '0.65rem 0.85rem', border: '1px solid #ede7df', borderRadius: 10, background: '#fafaf9' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--cf-text-muted)', marginBottom: '0.25rem' }}>{label}</div>
                          <div style={{ fontWeight: 700, fontSize: '1rem' }}>{value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn outline" onClick={() => setShowEditCustomer(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary" disabled={updatingCustomer || loadingCustomerDetail}>{updatingCustomer ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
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
                {segmentModalError && (
                  <div className="cf-alert danger" style={{ marginBottom: '0.85rem' }}>
                    <span>{segmentModalError}</span>
                    <button type="button" className="cf-alert-close" onClick={() => setSegmentModalError('')}>x</button>
                  </div>
                )}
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
                      style={{ width: '100%' }}
                      value={segmentForm.loyaltyTier}
                      onChange={(e) => setSegmentForm((prev) => ({ ...prev, loyaltyTier: e.target.value }))}
                      required
                    >
                      <option value="">Chọn loyalty tier</option>
                      {LOYALTY_TIERS.filter(Boolean).map((tier) => (
                        <option key={tier} value={tier}>{tier}</option>
                      ))}
                    </select>
                    <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>
                      Segment AUTO bắt buộc chọn Loyalty tier, không có tùy chọn không ràng buộc hạng.
                    </div>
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

      {showSegmentCustomersModal && (
        <div className="cf-modal-backdrop" onClick={() => setShowSegmentCustomersModal(false)}>
          <div className="cf-modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>
                Khách hàng trong segment
                {selectedSegment ? `: ${selectedSegment.name}` : ''}
              </h4>
              <button className="cf-modal-close" onClick={() => setShowSegmentCustomersModal(false)}>x</button>
            </div>
            <div className="cf-modal-body" style={{ maxHeight: '58vh', overflowY: 'auto' }}>
              {selectedSegment?.type === 'MANUAL' && (
                <div style={{ marginBottom: '0.75rem', padding: '0.7rem', border: '1px solid #efe4d8', borderRadius: 12, background: '#fffaf6' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: '0.45rem' }}>Thêm khách vào segment MANUAL</div>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <input
                      className="cf-input"
                      style={{ flex: '1 1 260px' }}
                      placeholder="Nhập tên / email / SĐT"
                      value={segmentMemberKeyword}
                      onChange={(e) => setSegmentMemberKeyword(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          searchCustomersForSegmentMember()
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="cf-btn outline"
                      onClick={searchCustomersForSegmentMember}
                      disabled={loadingSegmentMemberSearch}
                    >
                      {loadingSegmentMemberSearch ? 'Đang tìm...' : 'Tìm khách'}
                    </button>
                  </div>

                  {segmentMemberSearchError && (
                    <div style={{ marginTop: '0.45rem', color: '#b91c1c', fontSize: '0.82rem' }}>{segmentMemberSearchError}</div>
                  )}

                  {segmentMemberSearchResults.length > 0 && (
                    <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', maxHeight: 170, overflowY: 'auto' }}>
                      {segmentMemberSearchResults.map((customer) => (
                        <div
                          key={`candidate-${selectedSegment.id}-${customer.id}`}
                          style={{ border: '1px solid #efe4d8', borderRadius: 10, padding: '0.5rem 0.62rem', background: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.45rem' }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{customer.fullName || '—'}</div>
                            <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.76rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{customer.email || '—'}</div>
                          </div>
                          <button
                            type="button"
                            className="cf-btn primary sm"
                            onClick={() => handleAssignCustomerToCurrentSegment(customer.id)}
                            disabled={segmentMemberActionId === `add-${customer.id}`}
                          >
                            {segmentMemberActionId === `add-${customer.id}` ? 'Đang thêm...' : 'Thêm'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {selectedSegment?.type === 'AUTO' && (
                <div style={{ marginBottom: '0.75rem', color: 'var(--cf-text-muted)', fontSize: '0.84rem' }}>
                  Segment AUTO được tính tự động theo loyalty tier, không hỗ trợ thêm/xóa thủ công.
                </div>
              )}

              {loadingSegmentCustomers && (
                <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.86rem' }}>
                  Đang tải khách hàng trong segment...
                </div>
              )}

              {!loadingSegmentCustomers && segmentCustomersError && (
                <div style={{ color: '#b91c1c', fontSize: '0.86rem' }}>
                  {segmentCustomersError}
                </div>
              )}

              {!loadingSegmentCustomers && !segmentCustomersError && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {customersInSelectedSegment.map((customer) => (
                    <div
                      key={`segment-modal-${selectedSegment?.id || 'na'}-${customer.id}`}
                      style={{
                        border: '1px solid #efe4d8',
                        borderRadius: 10,
                        padding: '0.62rem 0.75rem',
                        background: '#fff',
                        display: 'grid',
                        gap: '0.2rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.55rem' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{customer.fullName || '—'}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          {customer.loyalty?.tier && (
                            <span style={{ ...getTierTone(customer.loyalty.tier), padding: '0.12rem 0.48rem', borderRadius: 999, border: '1px solid', fontSize: '0.7rem', fontWeight: 700 }}>
                              {customer.loyalty.tier}
                            </span>
                          )}
                          {selectedSegment?.type === 'MANUAL' && (
                            <button
                              type="button"
                              className="cf-btn danger sm"
                              onClick={() => handleRemoveCustomerFromCurrentSegment(customer.id)}
                              disabled={segmentMemberActionId === `remove-${customer.id}`}
                            >
                              {segmentMemberActionId === `remove-${customer.id}` ? 'Đang xóa...' : 'Xóa'}
                            </button>
                          )}
                        </div>
                      </div>
                      <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.8rem' }}>{customer.email || '—'}</div>
                      <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.8rem' }}>{customer.phone || '—'}</div>
                    </div>
                  ))}

                  {customersInSelectedSegment.length === 0 && (
                    <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.86rem' }}>
                      Segment này hiện chưa có khách hàng.
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="cf-modal-footer" style={{ justifyContent: 'space-between' }}>
              <div style={{ fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>
                {selectedSegment ? `Tổng: ${segmentCustomersPage?.totalElements || 0} khách` : ''}
              </div>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="cf-btn outline sm"
                  disabled={!selectedSegment || (segmentCustomersPage?.number || 0) <= 0}
                  onClick={() => selectedSegment && fetchSegmentCustomers(selectedSegment.id, (segmentCustomersPage?.number || 0) - 1, segmentCustomersQuery.size)}
                >
                  Trang trước
                </button>
                <button
                  type="button"
                  className="cf-btn outline sm"
                  disabled={!selectedSegment || (segmentCustomersPage?.number || 0) + 1 >= (segmentCustomersPage?.totalPages || 0)}
                  onClick={() => selectedSegment && fetchSegmentCustomers(selectedSegment.id, (segmentCustomersPage?.number || 0) + 1, segmentCustomersQuery.size)}
                >
                  Trang sau
                </button>
                <button type="button" className="cf-btn primary" onClick={() => setShowSegmentCustomersModal(false)}>
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {segmentDeleteNotice.open && (
        <div className="cf-modal-backdrop" onClick={() => setSegmentDeleteNotice({ open: false, message: '' })}>
          <div className="cf-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Thông báo</h4>
              <button className="cf-modal-close" onClick={() => setSegmentDeleteNotice({ open: false, message: '' })}>x</button>
            </div>
            <div className="cf-modal-body">
              <p style={{ margin: 0 }}>{segmentDeleteNotice.message}</p>
            </div>
            <div className="cf-modal-footer">
              <button className="cf-btn primary" onClick={() => setSegmentDeleteNotice({ open: false, message: '' })}>OK</button>
            </div>
          </div>
        </div>
      )}

      {segmentDeleteConfirm.open && (
        <div className="cf-modal-backdrop" onClick={() => setSegmentDeleteConfirm({ open: false, segmentId: null, segmentName: '' })}>
          <div className="cf-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="cf-modal-header">
              <h4>Xác nhận xóa segment</h4>
              <button className="cf-modal-close" onClick={() => setSegmentDeleteConfirm({ open: false, segmentId: null, segmentName: '' })}>x</button>
            </div>
            <div className="cf-modal-body">
              <p style={{ margin: 0 }}>
                Xóa segment "{segmentDeleteConfirm.segmentName}"? Hành động này không thể hoàn tác.
              </p>
            </div>
            <div className="cf-modal-footer">
              <button
                type="button"
                className="cf-btn outline"
                onClick={() => setSegmentDeleteConfirm({ open: false, segmentId: null, segmentName: '' })}
              >
                Hủy
              </button>
              <button type="button" className="cf-btn danger" onClick={confirmDeleteSegment}>
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default CustomerServiceManagement
