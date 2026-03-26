import { useCallback, useEffect, useState } from 'react'
import {
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  activatePromotion,
  deactivatePromotion,
  getPromotionStats,
  issueCouponsToSegment,
  createCoupon,
  generateCoupons,
  getAllCoupons,
  validateCoupon,
  deactivateCoupon,
  getTargetSegments,
  assignTargetSegments,
  removeTargetSegment,
  getPromotionAnalytics,
  getPromotionUsageOverTime,
  getPromotionCustomerAnalytics,
  exportPromotionAnalytics,
  comparePromotions,
} from '../../services/engagementApi'
import { getSegments } from '../../services/customerApi'
import api from '../../services/api'
import { getAuth } from '../../services/authStorage'

function PromotionManagement() {
  const roles = getAuth()?.user?.roles || []
  const canManage = roles.some((r) => ['ROLE_ADMIN', 'ROLE_MANAGER'].includes(r))

  const [message, setMessage] = useState({ text: '', type: '' })
  const [promotionsPage, setPromotionsPage] = useState(null)
  const [totalActive, setTotalActive] = useState(0)
  const [promotionQuery, setPromotionQuery] = useState({ status: '', type: '', sortBy: 'created_at', sortDir: 'desc', page: 0, size: 10 })
  const [loading, setLoading] = useState(false)

  const [segmentsPage, setSegmentsPage] = useState(null)

  const [productOptions, setProductOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([])
  const [selectedProductIds, setSelectedProductIds] = useState([])
  const [selectedCategoryIds, setSelectedCategoryIds] = useState([])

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
  const [showSegmentsModal, setShowSegmentsModal] = useState(false)
  const [targetSegments, setTargetSegments] = useState([])
  const [targetPromo, setTargetPromo] = useState(null)
  const [targetMode, setTargetMode] = useState('INCLUSIVE')
  const [targetSegmentIds, setTargetSegmentIds] = useState([])
  const [showCouponsModal, setShowCouponsModal] = useState(false)
  const [promoCoupons, setPromoCoupons] = useState([])
  const [selectedPromoForCoupons, setSelectedPromoForCoupons] = useState(null)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [openCouponMenuId, setOpenCouponMenuId] = useState(null)
  const [updatingPromotionId, setUpdatingPromotionId] = useState(null)
  const [activatingPromotionId, setActivatingPromotionId] = useState(null)

  const [showGenerate, setShowGenerate] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [generateForm, setGenerateForm] = useState({
    promotionId: '',
    quantity: 1,
    code: '',
    prefix: '',
    maxUsesPerCode: 1,
    maxUses: 1,
  })
  const [generatedCoupons, setGeneratedCoupons] = useState([])

  const [couponsPage, setCouponsPage] = useState(null)
  const [couponQuery, setCouponQuery] = useState({ status: '', sortBy: 'created_at', sortDir: 'desc', page: 0, size: 10 })
  const [loadingCoupons, setLoadingCoupons] = useState(false)
  const [showValidateCoupon, setShowValidateCoupon] = useState(false)
  const [validatingCoupon, setValidatingCoupon] = useState(false)
  const [deactivatingCouponId, setDeactivatingCouponId] = useState(null)
  const [selectedCouponForValidation, setSelectedCouponForValidation] = useState(null)
  const [validateCouponResult, setValidateCouponResult] = useState(null)

  // New: Error handling for forms
  const [createError, setCreateError] = useState('')
  const [editError, setEditError] = useState('')
  const [generateError, setGenerateError] = useState('')

  // New: Delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletingPromotionId, setDeletingPromotionId] = useState(null)

  // New: Analytics modals
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false)
  const [analyticsType, setAnalyticsType] = useState(null) // 'main', 'usage', 'customers'
  const [selectedPromoForAnalytics, setSelectedPromoForAnalytics] = useState(null)
  const [analyticsData, setAnalyticsData] = useState(null)
  const [loadingAnalytics, setLoadingAnalytics] = useState(false)

  // New: Comparison modal
  const [showComparisonModal, setShowComparisonModal] = useState(false)
  const [selectedPromosForComparison, setSelectedPromosForComparison] = useState([])
  const [comparisonData, setComparisonData] = useState(null)
  const [loadingComparison, setLoadingComparison] = useState(false)

  useEffect(() => {
    if (!message.text) return
    const t = setTimeout(() => setMessage({ text: '', type: '' }), 3500)
    return () => clearTimeout(t)
  }, [message.text])

  const setError = (err, fallback) => {
    setMessage({ text: err.response?.data?.message || fallback, type: 'danger' })
  }

  const fetchProducts = useCallback(async () => {
    try {
      const response = await api.get('/api/products/active')
      const products = Array.isArray(response.data?.data ? response.data.data : response.data)
        ? (response.data?.data || response.data)
        : []
      setProductOptions(products)
    } catch (err) {
      setError(err, 'Không thể tải danh sách sản phẩm')
    }
  }, [])

  const fetchCategories = useCallback(async () => {
    try {
      const response = await api.get('/api/categories/active')
      const categories = Array.isArray(response.data?.data ? response.data.data : response.data)
        ? (response.data?.data || response.data)
        : []
      setCategoryOptions(categories)
    } catch (err) {
      setError(err, 'Không thể tải danh sách danh mục')
    }
  }, [])

  useEffect(() => {
    fetchProducts()
    fetchCategories()
  }, [fetchProducts, fetchCategories])

  // Validation functions
  const validatePromotionForm = (form) => {
    if (!form.name?.trim()) return 'Tên promotion không được để trống'
    if (form.discountValue == null || Number(form.discountValue) <= 0) return 'Giá trị giảm phải lớn hơn 0'
    if (!form.startDate) return 'Ngày bắt đầu là bắt buộc'
    if (!form.endDate) return 'Ngày kết thúc là bắt buộc'
    if (form.discountType === 'PERCENTAGE_DISCOUNT' && form.discountValue > 100) return 'Phần trăm giảm không được vượt quá 100%'
    if (form.discountValue < 0) return 'Giá trị giảm không được âm'
    if (form.startDate && form.endDate && new Date(form.startDate) >= new Date(form.endDate)) return 'Ngày kết thúc phải lớn hơn ngày bắt đầu'
    return ''
  }

  const validateCouponCode = (code) => {
    if (!code?.trim()) return 'Mã coupon không được để trống'
    const codeRegex = /^[A-Z0-9-]+$/
    if (!codeRegex.test(code.toUpperCase())) return 'Mã coupon chỉ được chứa A-Z, 0-9, và dấu gạch ngang (-)'
    return ''
  }

  const validateGenerateForm = (form) => {
    if (!form.promotionId) return 'Vui lòng chọn khuyến mãi'
    if (!form.quantity || form.quantity < 1) return 'Số lượng phải lớn hơn bằng 1'
    return ''
  }

  const toDateTimeLocalInput = (value) => {
    if (!value) return ''
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return ''
    const offset = d.getTimezoneOffset() * 60000
    return new Date(d.getTime() - offset).toISOString().slice(0, 16)
  }

  const defaultValueByType = (discountType) => {
    switch (discountType) {
      case 'PERCENTAGE_DISCOUNT':
        return 10
      case 'FIXED_DISCOUNT':
        return 20000
      case 'FREE_SHIPPING':
        return 1
      case 'BUY_X_GET_Y':
        return 1
      case 'BUNDLE':
        return 1
      default:
        return 10
    }
  }

  const discountTypeHelpText = (discountType) => {
    switch (discountType) {
      case 'PERCENTAGE_DISCOUNT':
        return '\nGiảm theo phần trăm. Ví dụ: 10 = giảm 10% (tối đa 100%).'
      case 'FIXED_DISCOUNT':
        return '\nGiảm số tiền cố định.Ví dụ: 20000 = giảm 20,000đ.'
      case 'FREE_SHIPPING':
        return '\nMiễn phí vận chuyển. Giá trị có thể để 1.'
      case 'BUY_X_GET_Y':
        return '\nMua X tặng Y. Cần cấu hình logic chi tiết ở backend nếu có.'
      case 'BUNDLE':
        return '\nKhuyến mãi theo combo sản phẩm. Áp dụng cho nhóm sản phẩm đi kèm.'
      default:
        return ''
    }
  }

  const getDiscountTypeLabel = (discountType) => {
    switch (discountType) {
      case 'PERCENTAGE_DISCOUNT':
        return 'Giảm theo %'
      case 'FIXED_DISCOUNT':
        return 'Giảm tiền cố định'
      case 'FREE_SHIPPING':
        return 'Miễn phí vận chuyển'
      case 'BUY_X_GET_Y':
        return 'Mua X tặng Y'
      case 'BUNDLE':
        return 'Combo'
      default:
        return discountType || '-'
    }
  }

  const getPromotionStatusLabel = (status) => {
    const statusStr = (status || '').toUpperCase().trim()
    switch (statusStr) {
      case 'DRAFT':
        return 'Nháp'
      case 'SCHEDULED':
        return 'Lên lịch'
      case 'ACTIVE':
        return 'Đang hoạt động'
      case 'INACTIVE':
        return 'Tạm tắt'
      case 'EXPIRED':
        return 'Hết hạn'
      case 'DELETED':
        return 'Đã xóa'
      default:
        return statusStr || '-'
    }
  }

  const getCouponStatusLabel = (status) => {
    switch ((status || '').toUpperCase()) {
      case 'PENDING':
        return 'Lên lịch'
      case 'ACTIVE':
        return 'Đang hoạt động'
      case 'INACTIVE':
        return 'Tạm tắt'
      case 'DELETED':
        return 'Đã xóa'
      default:
        return status || '-'
    }
  }

  const getCouponPromotionName = (coupon, promotionsList) => {
    const directName = coupon?.promotion_name || coupon?.promotionName
    if (directName) return directName
    const promotionId = coupon?.promotion_id ?? coupon?.promotionId
    const matchedPromotion = (promotionsList || []).find((p) => Number(p?.id) === Number(promotionId))
    return matchedPromotion?.name || '-'
  }

  const getCouponDisplayStatus = (coupon, promotionsList, explicitPromotion = null) => {
    const baseStatus = (coupon?.status || (coupon?.active ? 'ACTIVE' : 'INACTIVE') || '').toUpperCase()
    if (baseStatus !== 'ACTIVE') return baseStatus || 'INACTIVE'

    const promotionId = coupon?.promotion_id ?? coupon?.promotionId
    const promotion = explicitPromotion || getPromotionById(promotionId, promotionsList)
    if (!promotion?.startDate) return baseStatus

    const startDate = new Date(promotion.startDate)
    if (Number.isNaN(startDate.getTime())) return baseStatus

    if (startDate.getTime() > Date.now()) return 'PENDING'
    return baseStatus
  }

  const formatVnd = (value) => {
    if (value == null || value === '') return '-'
    const n = Number(value)
    if (Number.isNaN(n)) return '-'
    return `${n.toLocaleString('vi-VN')} VND`
  }

  const formatDateDisplay = (value) => {
    if (!value) return '-'
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return '-'
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(d)
  }

  const formatDiscountValue = (discountType, discountValue) => {
    if (discountType === 'BUY_X_GET_Y') {
      return 'NaN'
    }

    if (discountValue == null || discountValue === '') return '-'
    const n = Number(discountValue)
    if (Number.isNaN(n)) return '-'

    if (discountType === 'PERCENTAGE_DISCOUNT') {
      return `${n}%`
    }

    if (discountType === 'FIXED_DISCOUNT' || discountType === 'FREE_SHIPPING') {
      return formatVnd(n)
    }

    return `${n}`
  }

  const getCouponDiscountType = (coupon, promotionsList) => {
    const directType = coupon?.discount_type || coupon?.discountType
    if (directType) return directType

    const promotionId = coupon?.promotion_id ?? coupon?.promotionId
    const matchedPromotion = (promotionsList || []).find((p) => Number(p?.id) === Number(promotionId))
    return matchedPromotion?.discountType || null
  }

  const getPromotionById = (promotionId, promotionsList) => {
    return (promotionsList || []).find((p) => Number(p?.id) === Number(promotionId)) || null
  }

  const formatDateTimeDisplay = (value) => {
    if (!value) return '-'
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return '-'
    return d.toLocaleString('vi-VN')
  }

  const fetchPromotions = useCallback(
    async (page = 0) => {
      setLoading(true)
      try {
        const [data, activePromotions] = await Promise.all([
          getPromotions({
            page,
            size: promotionQuery.size,
            status: promotionQuery.status || undefined,
            type: promotionQuery.type || undefined,
            sortBy: promotionQuery.sortBy,
            sortDir: promotionQuery.sortDir,
          }),
          getPromotions({
            page: 0,
            size: 1,
            status: 'ACTIVE',
          }),
        ])
        setPromotionsPage(data)
        setTotalActive(Number(activePromotions?.totalElements ?? 0))
      } catch (err) {
        setError(err, 'Không thể tải danh sách promotion.')
      } finally {
        setLoading(false)
      }
    },
    [promotionQuery],
  )

  const fetchSegments = useCallback(async (page = 0) => {
    try {
      const data = await getSegments({ page, size: 50 })
      setSegmentsPage(data)
    } catch (err) {
      setError(err, 'Không thể tải danh sách segment.')
    }
  }, [])

  const fetchCoupons = useCallback(
    async (page = 0) => {
      setLoadingCoupons(true)
      try {
        const data = await getAllCoupons({
          page,
          size: couponQuery.size,
          status: couponQuery.status || undefined,
          sortBy: couponQuery.sortBy,
          sortDir: couponQuery.sortDir,
        })
        setCouponsPage(data)
      } catch (err) {
        setError(err, 'Không thể tải danh sách coupon.')
      } finally {
        setLoadingCoupons(false)
      }
    },
    [couponQuery],
  )

  useEffect(() => {
    fetchPromotions(0)
  }, [fetchPromotions])

  useEffect(() => {
    fetchSegments(0)
  }, [fetchSegments])

  useEffect(() => {
    fetchCoupons(0)
  }, [fetchCoupons])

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
    setSelectedProductIds([])
    setSelectedCategoryIds([])
    setCreateError('')
    setShowCreate(true)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    const error = validatePromotionForm(createForm)
    if (error) {
      setCreateError(error)
      return
    }
    setCreateError('')
    setCreating(true)
    try {
      const payload = {
        name: createForm.name.trim(),
        discountType: createForm.discountType,
        discountValue: Number(createForm.discountValue) || 0,
        maxQuantity: createForm.maxQuantity ? Number(createForm.maxQuantity) : null,
        minOrderAmount: createForm.minOrderAmount ? Number(createForm.minOrderAmount) : null,
        minQuantity: createForm.minQuantity ? Number(createForm.minQuantity) : null,
        applicableCategoryIds: selectedCategoryIds.length ? selectedCategoryIds.join(',') : null,
        applicableProductIds: selectedProductIds.length ? selectedProductIds.join(',') : null,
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
    const parseIds = (value) =>
      String(value || '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)

    setEditForm({
      ...promo,
      startDate: toDateTimeLocalInput(promo?.startDate),
      endDate: toDateTimeLocalInput(promo?.endDate),
    })
    setSelectedProductIds(parseIds(promo?.applicableProductIds))
    setSelectedCategoryIds(parseIds(promo?.applicableCategoryIds))
    setEditError('')
    setShowEdit(true)
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (!editForm?.id) return
    const error = validatePromotionForm(editForm)
    if (error) {
      setEditError(error)
      return
    }
    setEditError('')
    setUpdating(true)
    try {
      const payload = {
        name: editForm.name,
        discountType: editForm.discountType,
        discountValue: Number(editForm.discountValue) || 0,
        maxQuantity: editForm.maxQuantity ? Number(editForm.maxQuantity) : null,
        minOrderAmount: editForm.minOrderAmount ? Number(editForm.minOrderAmount) : null,
        minQuantity: editForm.minQuantity ? Number(editForm.minQuantity) : null,
        applicableCategoryIds: selectedCategoryIds.length ? selectedCategoryIds.join(',') : null,
        applicableProductIds: selectedProductIds.length ? selectedProductIds.join(',') : null,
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

  const handleDeleteClick = (id) => {
    setDeletingPromotionId(id)
    setShowDeleteConfirm(true)
  }

  const handleDelete = async () => {
    if (!deletingPromotionId) return
    try {
      await deletePromotion(deletingPromotionId)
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
      await issueCouponsToSegment(applyPromotion.id, Number(applySegmentId))
      setShowApply(false)
      setMessage({ text: 'Đã phát coupon cho segment thành công.', type: 'success' })
      fetchPromotions(promotionsPage?.number || 0)
      fetchCoupons()
    } catch (err) {
      setError(err, 'Phát coupon cho segment thất bại.')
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

  const openTargetSegments = async (promo) => {
    try {
      const segments = await getTargetSegments(promo.id)
      setTargetSegments(segments || [])
      setTargetSegmentIds((segments || []).map((s) => s.id))
      setTargetMode(promo?.targetingMode || 'INCLUSIVE')
      setTargetPromo(promo)
      setShowSegmentsModal(true)
    } catch (err) {
      setError(err, 'Không thể tải segments')
    }
  }

  const handleAssignTargetSegments = async (e) => {
    e.preventDefault()
    if (!targetPromo?.id) return
    try {
      await assignTargetSegments(targetPromo.id, {
        segment_ids: targetSegmentIds.map(Number),
        mode: targetMode,
      })
      const refreshed = await getTargetSegments(targetPromo.id)
      setTargetSegments(refreshed || [])
      setMessage({ text: 'Cập nhật target segments thành công.', type: 'success' })
      fetchPromotions(promotionsPage?.number || 0)
    } catch (err) {
      setError(err, 'Không thể cập nhật target segments')
    }
  }

  const handleRemoveTargetSegment = async (segmentId) => {
    if (!targetPromo?.id) return
    try {
      await removeTargetSegment(targetPromo.id, segmentId)
      const refreshed = await getTargetSegments(targetPromo.id)
      setTargetSegments(refreshed || [])
      setTargetSegmentIds((refreshed || []).map((s) => s.id))
      setMessage({ text: 'Đã gỡ segment khỏi target.', type: 'success' })
      fetchPromotions(promotionsPage?.number || 0)
    } catch (err) {
      setError(err, 'Không thể gỡ target segment')
    }
  }

  const openPromoCoupons = async (promo) => {
    try {
      const data = await getAllCoupons({
        page: 0,
        size: 500,
        promotionId: promo.id,
        sortBy: 'created_at',
        sortDir: 'desc',
      })
      const rawCoupons = Array.isArray(data)
        ? data
        : Array.isArray(data?.content)
          ? data.content
          : []
      const promoCouponsOnly = rawCoupons.filter((c) => Number(c?.promotion_id ?? c?.promotionId) === Number(promo.id))
      setPromoCoupons(promoCouponsOnly)
      setSelectedPromoForCoupons(promo)
      setShowCouponsModal(true)
    } catch (err) {
      setError(err, 'Không thể tải coupon')
    }
  }

  const openAnalytics = async (promo, type) => {
    setLoadingAnalytics(true)
    try {
      let data
      if (type === 'main') {
        data = await getPromotionAnalytics(promo.id)
      } else if (type === 'usage') {
        data = await getPromotionUsageOverTime(promo.id, 'day')
      } else if (type === 'customers') {
        data = await getPromotionCustomerAnalytics(promo.id)
      }
      setAnalyticsType(type)
      setSelectedPromoForAnalytics(promo)
      setAnalyticsData(data)
      setShowAnalyticsModal(true)
    } catch (err) {
      setError(err, 'Không thể tải analytics')
    } finally {
      setLoadingAnalytics(false)
    }
  }

  const exportAnalytics = async () => {
    if (!selectedPromoForAnalytics) return
    try {
      await exportPromotionAnalytics({
        promotionId: selectedPromoForAnalytics.id,
        promotionName: selectedPromoForAnalytics.name,
        analyticsType,
        groupBy: 'day',
      })
      setMessage({ text: 'Đã tải file Excel thành công.', type: 'success' })
    } catch (err) {
      setError(err, 'Tải file thất bại')
    }
  }

  const openComparison = (promoIds = []) => {
    setSelectedPromosForComparison(promoIds)
    setShowComparisonModal(true)
  }

  const handleCompare = async () => {
    if (selectedPromosForComparison.length < 2) {
      setMessage({ text: 'Vui lòng chọn ít nhất 2 promotions để so sánh.', type: 'warning' })
      return
    }
    setLoadingComparison(true)
    try {
      const data = await comparePromotions(selectedPromosForComparison)
      setComparisonData(data)
    } catch (err) {
      setError(err, 'Không thể tải dữ liệu so sánh')
    } finally {
      setLoadingComparison(false)
    }
  }

  const promotions = promotionsPage?.content || []
  const segments = segmentsPage?.content || []
  const coupons = couponsPage?.content || []
  const PROMO_STATUSES = ['', 'DRAFT', 'SCHEDULED', 'ACTIVE', 'INACTIVE', 'EXPIRED', 'DELETED']
  const PROMO_STATUSES_MUTABLE = ['DRAFT', 'SCHEDULED', 'ACTIVE', 'INACTIVE', 'EXPIRED']
  const PROMO_TYPES = ['', 'PERCENTAGE_DISCOUNT', 'FIXED_DISCOUNT', 'BUY_X_GET_Y', 'FREE_SHIPPING', 'BUNDLE']
  const COUPON_STATUSES = ['', 'ACTIVE', 'INACTIVE', 'DELETED']

  const getPromoStatusBadgeStyle = (status) => {
    switch (status) {
      case 'ACTIVE':
        return { background: '#e6ffef', color: '#047857' }
      case 'SCHEDULED':
        return { background: '#eff6ff', color: '#1d4ed8' }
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

  const getCouponStatusBadgeStyle = (status) => {
    switch ((status || '').toUpperCase()) {
      case 'PENDING':
        return { background: '#eff6ff', color: '#1d4ed8' }
      case 'ACTIVE':
        return { background: '#e6ffef', color: '#047857' }
      case 'INACTIVE':
        return { background: '#f3f4f6', color: '#475569' }
      case 'DELETED':
        return { background: '#fff0f0', color: '#9b1c1c' }
      default:
        return { background: '#f5f5f5', color: '#6b7280' }
    }
  }

  const handleActivatePromotion = async (id) => {
    setActivatingPromotionId(id)
    try {
      await activatePromotion(id)
      setMessage({ text: 'Kích hoạt promotion thành công.', type: 'success' })
      fetchPromotions(promotionsPage?.number || 0)
    } catch (err) {
      setError(err, 'Không thể kích hoạt promotion.')
    } finally {
      setActivatingPromotionId(null)
    }
  }

  const handleDeactivatePromotion = async (id) => {
    setUpdatingPromotionId(id)
    try {
      await deactivatePromotion(id)
      setMessage({ text: 'Vô hiệu hóa promotion thành công.', type: 'success' })
      fetchPromotions(promotionsPage?.number || 0)
    } catch (err) {
      setError(err, 'Không thể vô hiệu hóa promotion.')
    } finally {
      setUpdatingPromotionId(null)
    }
  }

  const openGenerate = (promo) => {
    setGenerateForm((prev) => ({
      ...prev,
      promotionId: promo?.id || '',
      quantity: 1,
      code: '',
      prefix: '',
      maxUsesPerCode: 1,
      maxUses: 1,
    }))
    setGeneratedCoupons([])
    setShowGenerate(true)
  }

  const handleGenerate = async (e) => {
    e.preventDefault()
    const error = validateGenerateForm(generateForm)
    if (error) {
      setGenerateError(error)
      return
    }
    if (generateForm.code?.trim()) {
      const codeError = validateCouponCode(generateForm.code)
      if (codeError) {
        setGenerateError(codeError)
        return
      }
    }
    setGenerateError('')
    setGenerating(true)
    try {
      let created = []
      if (generateForm.code?.trim() && (Number(generateForm.quantity) || 1) === 1) {
        const single = await createCoupon({
          code: generateForm.code.trim(),
          promotion_id: Number(generateForm.promotionId),
          max_uses: generateForm.maxUses ? Number(generateForm.maxUses) : 1,
        })
        created = single ? [single] : []
      } else {
        created = await generateCoupons({
          promotion_id: Number(generateForm.promotionId),
          quantity: Number(generateForm.quantity) || 1,
          prefix: generateForm.prefix?.trim() || 'PROMO',
          max_uses_per_code: generateForm.maxUsesPerCode ? Number(generateForm.maxUsesPerCode) : 1,
        })
      }

      setGeneratedCoupons(created || [])
      setShowGenerate(false)
      setMessage({ text: `Tạo thành công ${created?.length || 0} coupon.`, type: 'success' })
      fetchPromotions(promotionsPage?.number || 0)
      fetchCoupons()
    } catch (err) {
      setError(err, 'Tạo coupon thất bại.')
    } finally {
      setGenerating(false)
    }
  }

  const runValidateCoupon = async ({ code, customerId, orderAmount = null }) => {
    setValidatingCoupon(true)
    setValidateCouponResult(null)
    try {
      const res = await validateCoupon({
        code: (code || '').trim(),
        customer_id: customerId ? Number(customerId) : null,
        order_amount: orderAmount != null && orderAmount !== '' ? Number(orderAmount) : null,
      })
      setValidateCouponResult(res)
      setMessage({ text: 'Coupon hợp lệ.', type: 'success' })
    } catch (err) {
      setValidateCouponResult({ message: err.response?.data?.message || 'Coupon không hợp lệ.' })
      setError(err, 'Coupon không hợp lệ.')
    } finally {
      setValidatingCoupon(false)
    }
  }

  const handleQuickValidateCoupon = async (coupon) => {
    setSelectedCouponForValidation(coupon)
    setShowValidateCoupon(true)

    const promotionId = coupon?.promotion_id ?? coupon?.promotionId
    const customerId = coupon?.user_id ?? coupon?.userId ?? null
    let targetingMode = 'INCLUSIVE'
    let hasTargetSegments = false

    if (promotionId) {
      try {
        const fromPage = promotions.find((p) => Number(p.id) === Number(promotionId))
        targetingMode = (fromPage?.targetingMode || 'INCLUSIVE').toUpperCase()
        const targeted = await getTargetSegments(promotionId)
        hasTargetSegments = Array.isArray(targeted) && targeted.length > 0
      } catch {
        // fallback: validate API will still return authoritative message
      }
    }

    if (hasTargetSegments && targetingMode === 'INCLUSIVE' && !customerId) {
      setValidateCouponResult({
        message: 'Coupon này thuộc chương trình khuyến mãi nhắm mục tiêu kiểu INCLUSIVE. Mã này chưa gắn với user/customer nên không thể tự động xác minh đủ điều kiện.',
      })
      return
    }

    await runValidateCoupon({
      code: coupon?.code,
      customerId,
      orderAmount: null,
    })
  }

  const handleDeactivateCoupon = async (couponId) => {
    if (!window.confirm('Bạn chắc chắn muốn ngừng kích hoạt coupon này?')) return
    setDeactivatingCouponId(couponId)
    try {
      await deactivateCoupon(couponId)
      setMessage({ text: 'Đã deactivate coupon.', type: 'success' })
      fetchCoupons()
    } catch (err) {
      setError(err, 'Không thể deactivate coupon.')
    } finally {
      setDeactivatingCouponId(null)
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
              <div style={{ fontWeight: 700 }}>Tổng khuyến mãi đang hoạt động</div>
              <span style={{ fontSize: '0.8rem', padding: '0.2rem 0.4rem', borderRadius: 8, background: '#f3f4f6' }}>Khuyến mãi</span>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800 }}>{totalActive}</div>
            <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Số khuyến mãi đang bật</div>
          </div>
        </div>
      </div>

      <div className="cf-card" style={{ marginBottom: '1rem', borderRadius: 18, overflow: 'visible' }}>
        <div className="cf-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h5>Danh sách Ưu Đãi</h5>
          <div>
            {canManage && (
              <>
                <button className="cf-btn primary" onClick={openCreate}>+ Tạo khuyến mãi</button>
              </>
            )}
          </div>
        </div>
        <div className="cf-card-body">
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.9rem' }}>
            <div className="cf-form-group" style={{ margin: 0, flex: '1 1 0', minWidth: 0 }}>
              <label className="cf-form-label">Lọc theo trạng thái</label>
              <select
                className="cf-select"
                style={{ width: '100%' }}
                value={promotionQuery.status}
                onChange={(e) => setPromotionQuery((q) => ({ ...q, status: e.target.value }))}
              >
                <option value="">Tất cả</option>
                {PROMO_STATUSES.filter(Boolean).map((s) => (
                  <option key={s} value={s}>{getPromotionStatusLabel(s)}</option>
                ))}
              </select>
            </div>
            <div className="cf-form-group" style={{ margin: 0, flex: '1 1 0', minWidth: 0 }}>
              <label className="cf-form-label">Lọc theo loại giảm giá</label>
              <select
                className="cf-select"
                style={{ width: '100%' }}
                value={promotionQuery.type}
                onChange={(e) => setPromotionQuery((q) => ({ ...q, type: e.target.value }))}
              >
                <option value="">Tất cả</option>
                {PROMO_TYPES.filter(Boolean).map((t) => (
                  <option key={t} value={t}>{getDiscountTypeLabel(t)}</option>
                ))}
              </select>
            </div>
            <div className="cf-form-group" style={{ margin: 0, flex: '1 1 0', minWidth: 0 }}>
              <label className="cf-form-label">Sắp xếp theo</label>
              <select
                className="cf-select"
                style={{ width: '100%' }}
                value={promotionQuery.sortBy}
                onChange={(e) => setPromotionQuery((q) => ({ ...q, sortBy: e.target.value }))}
              >
                <option value="created_at">Ngày tạo</option>
                <option value="start_date">Ngày bắt đầu</option>
                <option value="end_date">Ngày kết thúc</option>
              </select>
            </div>
            <div className="cf-form-group" style={{ margin: 0, flex: '1 1 0', minWidth: 0 }}>
              <label className="cf-form-label">Hướng sắp xếp</label>
              <select
                className="cf-select"
                style={{ width: '100%' }}
                value={promotionQuery.sortDir}
                onChange={(e) => setPromotionQuery((q) => ({ ...q, sortDir: e.target.value }))}
              >
                <option value="desc">Giảm dần</option>
                <option value="asc">Tăng dần</option>
              </select>
            </div>
            <div className="cf-form-group" style={{ margin: 0, flex: '1 1 0', minWidth: 0 }}>
              <label className="cf-form-label">Số dòng mỗi trang</label>
              <select
                className="cf-select"
                style={{ width: '100%' }}
                value={promotionQuery.size}
                onChange={(e) => setPromotionQuery((q) => ({ ...q, size: Number(e.target.value), page: 0 }))}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          {loading ? (
            <div>Đang tải...</div>
          ) : (
            <div>
            <table className="cf-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tên</th>
                  <th>Loại giảm</th>
                  <th>Giá trị giảm</th>
                  <th>Bắt đầu</th>
                  <th>Kết thúc</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {promotions.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.name}</td>
                    <td>{getDiscountTypeLabel(p.discountType)}</td>
                    <td>{formatDiscountValue(p.discountType, p.discountValue)}</td>
                    <td>{formatDateDisplay(p.startDate)}</td>
                    <td>{formatDateDisplay(p.endDate)}</td>
                    <td>
                      <span
                        style={{
                          ...getPromoStatusBadgeStyle(p.status),
                          borderRadius: 999,
                          padding: '0.25rem 0.55rem',
                          display: 'inline-block',
                          fontSize: '0.85rem',
                        }}
                      >
                        {getPromotionStatusLabel(p.status || 'DRAFT')}
                      </span>
                    </td>
                    <td style={{ position: 'relative', overflow: 'visible' }}>
                      {openMenuId === p.id && (
                        <div
                          style={{ position: 'fixed', inset: 0, zIndex: 4 }}
                          onClick={() => setOpenMenuId(null)}
                        />
                      )}
                      <div
                        style={{
                          position: 'relative',
                          display: 'inline-block',
                          overflow: 'visible',
                          zIndex: openMenuId === p.id ? 5 : 'auto',
                        }}
                      >
                        <button
                          title="Tùy chọn"
                          onClick={() => setOpenMenuId(openMenuId === p.id ? null : p.id)}
                          style={{ background: 'none', border: 'none', borderRadius: '4px', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cf-text-muted)', fontSize: '16px', padding: 0, lineHeight: 1 }}
                        >
                          <i className="bi bi-three-dots-vertical" />
                        </button>

                        {openMenuId === p.id && (
                          <div style={{ position: 'absolute', top: '36px', right: 0, background: '#fff', border: '1px solid #e8ddd4', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.12)', zIndex: 5, minWidth: '160px', overflow: 'hidden' }}>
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
                              <i className="bi bi-ticket-perforated" style={{ fontSize: '12px' }} /> Phát coupon cho Segment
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
                              onClick={() => { openTargetSegments(p); setOpenMenuId(null); }}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--cf-text)', textAlign: 'left' }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#fdf6f0'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                              <i className="bi bi-people" style={{ fontSize: '12px' }} /> Segment mục tiêu
                            </button>
                            <div style={{ height: '1px', background: '#f0e8e0' }} />
                            <button
                              onClick={() => { openPromoCoupons(p); setOpenMenuId(null); }}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--cf-text)', textAlign: 'left' }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#fdf6f0'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                              <i className="bi bi-list-stars" style={{ fontSize: '12px' }} /> Xem coupons đã cấp
                            </button>
                            <div style={{ height: '1px', background: '#f0e8e0' }} />
                            <button
                              onClick={() => { openGenerate(p); setOpenMenuId(null); }}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--cf-text)', textAlign: 'left' }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#fdf6f0'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                              <i className="bi bi-ticket" style={{ fontSize: '12px' }} /> Tạo coupon
                            </button>
                            <div style={{ height: '1px', background: '#f0e8e0' }} />
                            {(p.status || '').toUpperCase() === 'ACTIVE' ? (
                              <button
                                disabled={updatingPromotionId === p.id}
                                onClick={() => { handleDeactivatePromotion(p.id); setOpenMenuId(null); }}
                                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: updatingPromotionId === p.id ? 'not-allowed' : 'pointer', fontSize: '0.92rem', color: '#f39c12', textAlign: 'left', opacity: updatingPromotionId === p.id ? 0.6 : 1 }}
                                onMouseEnter={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.background = '#fef5e7' }}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                              >
                                <i className="bi bi-pause-circle" style={{ fontSize: '12px' }} /> {updatingPromotionId === p.id ? 'Vô hiệu hóa...' : 'Vô hiệu hóa'}
                              </button>
                            ) : (
                              <button
                                disabled={activatingPromotionId === p.id}
                                onClick={() => { handleActivatePromotion(p.id); setOpenMenuId(null); }}
                                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: activatingPromotionId === p.id ? 'not-allowed' : 'pointer', fontSize: '0.92rem', color: '#27ae60', textAlign: 'left', opacity: activatingPromotionId === p.id ? 0.6 : 1 }}
                                onMouseEnter={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.background = '#eafaf1' }}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                              >
                                <i className="bi bi-play-circle" style={{ fontSize: '12px' }} /> {activatingPromotionId === p.id ? 'Kích hoạt...' : 'Kích hoạt'}
                              </button>
                            )}
                            <div style={{ height: '1px', background: '#f0e8e0' }} />
                            <button
                              onClick={() => { handleDeleteClick(p.id); setOpenMenuId(null); }}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.92rem', color: '#c0392b', textAlign: 'left' }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#fff5f5'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                              <i className="bi bi-trash" style={{ fontSize: '12px' }} /> Xóa
                            </button>
                            <div style={{ height: '1px', background: '#f0e8e0' }} />
                            <button
                              onClick={() => { openAnalytics(p, 'main'); setOpenMenuId(null); }}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.92rem', color: '#1d4ed8', textAlign: 'left' }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#eff6ff'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                              <i className="bi bi-graph-up" style={{ fontSize: '12px' }} /> Xem Analytics
                            </button>
                            <div style={{ height: '1px', background: '#f0e8e0' }} />
                            <button
                              onClick={() => { openComparison([p.id]); setOpenMenuId(null); }}
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.92rem', color: '#7c3aed', textAlign: 'left' }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#f8f5ff'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                              <i className="bi bi-shuffle" style={{ fontSize: '12px' }} /> So sánh
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {promotions.length === 0 && (
                  <tr>
                    <td colSpan={8}>Không có khuyến mãi nào</td>
                  </tr>
                )}
              </tbody>
            </table>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.9rem' }}>
              <div>
                <span className="cf-badge">Trang {promotionsPage?.number != null ? promotionsPage.number + 1 : 0} / {promotionsPage?.totalPages || 0}</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  className="cf-btn"
                  disabled={loading || !promotionsPage || promotionsPage.number <= 0}
                  onClick={() => fetchPromotions(Math.max(0, (promotionsPage?.number || 0) - 1))}
                >
                  ← Trang trước
                </button>
                <button
                  className="cf-btn"
                  disabled={loading || !promotionsPage || promotionsPage.number + 1 >= promotionsPage.totalPages}
                  onClick={() => fetchPromotions((promotionsPage?.number || 0) + 1)}
                >
                  Trang sau →
                </button>
              </div>
            </div>
            </div>
          )}
        </div>
      </div>

      <div className="cf-card" style={{ marginBottom: '1rem', borderRadius: 18, overflow: 'visible' }}>
        <div className="cf-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h5>Danh Sách Mã Giảm Giá</h5>
          <div>
            <button className="cf-btn" onClick={() => fetchCoupons(couponQuery.page)}>Làm mới</button>
          </div>
        </div>
        <div className="cf-card-body">
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.9rem' }}>
            <div className="cf-form-group" style={{ margin: 0, flex: '1 1 0', minWidth: 0 }}>
              <label className="cf-form-label">Lọc theo trạng thái</label>
              <select
                className="cf-select"
                style={{ width: '100%' }}
                value={couponQuery.status}
                onChange={(e) => setCouponQuery((q) => ({ ...q, status: e.target.value, page: 0 }))}
              >
                <option value="">Tất cả</option>
                {COUPON_STATUSES.filter(Boolean).map((s) => (
                  <option key={s} value={s}>{getCouponStatusLabel(s)}</option>
                ))}
              </select>
            </div>
            <div className="cf-form-group" style={{ margin: 0, flex: '1 1 0', minWidth: 0 }}>
              <label className="cf-form-label">Sắp xếp theo</label>
              <select
                className="cf-select"
                style={{ width: '100%' }}
                value={couponQuery.sortBy}
                onChange={(e) => setCouponQuery((q) => ({ ...q, sortBy: e.target.value }))}
              >
                <option value="created_at">Ngày tạo</option>
                <option value="promotion_id">Khuyến mãi</option>
                <option value="status">Trạng thái</option>
              </select>
            </div>
            <div className="cf-form-group" style={{ margin: 0, flex: '1 1 0', minWidth: 0 }}>
              <label className="cf-form-label">Hướng sắp xếp</label>
              <select
                className="cf-select"
                style={{ width: '100%' }}
                value={couponQuery.sortDir}
                onChange={(e) => setCouponQuery((q) => ({ ...q, sortDir: e.target.value }))}
              >
                <option value="desc">Giảm dần</option>
                <option value="asc">Tăng dần</option>
              </select>
            </div>
            <div className="cf-form-group" style={{ margin: 0, flex: '1 1 0', minWidth: 0 }}>
              <label className="cf-form-label">Số dòng mỗi trang</label>
              <select
                className="cf-select"
                style={{ width: '100%' }}
                value={couponQuery.size}
                onChange={(e) => setCouponQuery((q) => ({ ...q, size: Number(e.target.value), page: 0 }))}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          {loadingCoupons ? (
            <div>Đang tải coupon...</div>
          ) : (
            <>
            <table className="cf-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Mã coupon</th>
                  <th>Khuyến mãi</th>
                  <th>Giá trị giảm</th>
                  <th>Đã dùng</th>
                  <th>Còn lại</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {coupons.length > 0 ? (
                  coupons.map((c) => {
                    const couponDisplayStatus = getCouponDisplayStatus(c, promotions)
                    return (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td>{c.code}</td>
                      <td>{getCouponPromotionName(c, promotions)}</td>
                      <td>{formatDiscountValue(getCouponDiscountType(c, promotions), c.value)}</td>
                      <td>{c.times_used ?? c.timesUsed ?? 0}</td>
                      <td>{c.remaining_uses ?? '-'}</td>
                      <td>
                        <span
                          style={{
                            ...getCouponStatusBadgeStyle(couponDisplayStatus),
                            borderRadius: 999,
                            padding: '0.25rem 0.55rem',
                            display: 'inline-block',
                            fontSize: '0.85rem',
                          }}
                        >
                          {getCouponStatusLabel(couponDisplayStatus)}
                        </span>
                      </td>
                      <td style={{ position: 'relative', overflow: 'visible' }}>
                        {openCouponMenuId === c.id && (
                          <div
                            style={{ position: 'fixed', inset: 0, zIndex: 4 }}
                            onClick={() => setOpenCouponMenuId(null)}
                          />
                        )}
                        <div
                          style={{
                            position: 'relative',
                            display: 'inline-block',
                            overflow: 'visible',
                            zIndex: openCouponMenuId === c.id ? 5 : 'auto',
                          }}
                        >
                          <button
                            title="Tùy chọn"
                            onClick={() => setOpenCouponMenuId(openCouponMenuId === c.id ? null : c.id)}
                            style={{ background: 'none', border: 'none', borderRadius: '4px', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cf-text-muted)', fontSize: '16px', padding: 0, lineHeight: 1 }}
                          >
                            <i className="bi bi-three-dots-vertical" />
                          </button>

                          {openCouponMenuId === c.id && (
                            <div style={{ position: 'absolute', top: '36px', right: 0, background: '#fff', border: '1px solid #e8ddd4', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.12)', zIndex: 5, minWidth: '165px', overflow: 'hidden' }}>
                              <button
                                onClick={() => { handleQuickValidateCoupon(c); setOpenCouponMenuId(null) }}
                                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--cf-text)', textAlign: 'left' }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#fdf6f0'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                              >
                                <i className="bi bi-patch-check" style={{ fontSize: '12px' }} /> Kiểm tra coupon
                              </button>
                              <div style={{ height: '1px', background: '#f0e8e0' }} />
                              <button
                                disabled={deactivatingCouponId === c.id || ['INACTIVE', 'DELETED'].includes((c.status || '').toUpperCase())}
                                onClick={() => { handleDeactivateCoupon(c.id); setOpenCouponMenuId(null) }}
                                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', background: 'none', border: 'none', cursor: deactivatingCouponId === c.id ? 'not-allowed' : 'pointer', fontSize: '0.92rem', color: '#c0392b', textAlign: 'left', opacity: (deactivatingCouponId === c.id || ['INACTIVE', 'DELETED'].includes((c.status || '').toUpperCase())) ? 0.6 : 1 }}
                                onMouseEnter={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.background = '#fff5f5' }}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                              >
                                <i className="bi bi-slash-circle" style={{ fontSize: '12px' }} /> {deactivatingCouponId === c.id ? 'Đang tắt...' : 'Tắt coupon'}
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={8}>Không có coupon nào</td>
                  </tr>
                )}
              </tbody>
            </table>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.9rem' }}>
              <div>
                <span className="cf-badge">Trang {couponsPage?.number != null ? couponsPage.number + 1 : 0} / {couponsPage?.totalPages || 0}</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  className="cf-btn"
                  disabled={loadingCoupons || !couponsPage || couponsPage.number <= 0}
                  onClick={() => fetchCoupons(Math.max(0, (couponsPage?.number || 0) - 1))}
                >
                  ← Trang trước
                </button>
                <button
                  className="cf-btn"
                  disabled={loadingCoupons || !couponsPage || couponsPage.number + 1 >= couponsPage.totalPages}
                  onClick={() => fetchCoupons((couponsPage?.number || 0) + 1)}
                >
                  Trang sau →
                </button>
              </div>
            </div>
            </>
          )}
        </div>
      </div>

      {showCreate && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal">
            <div className="cf-modal-header">
              <h4>Tạo khuyến mãi</h4>
              <button className="cf-modal-close" onClick={() => setShowCreate(false)}>×</button>
            </div>
            {createError && (
              <div style={{ background: '#fff5f5', color: '#c0392b', padding: '0.75rem', margin: '0.5rem', borderRadius: '4px', fontSize: '0.9rem', borderLeft: '4px solid #c0392b' }}>
                {createError}
              </div>
            )}
            <form onSubmit={handleCreate}>
              <div className="cf-modal-body">
                <div style={{border: '1px solid #f2cfb4', background: 'linear-gradient(135deg, #fff8f2 0%, #fff 100%)', borderRadius: '8px', padding: '0.7rem', marginBottom: '0.75rem', fontSize: '0.88rem', whiteSpace: 'pre-line' }}>
{`1. Chọn loại giảm giá
2. Nhập giá trị giảm
3. Chọn thời gian bắt đầu/kết thúc
4. Bấm Tạo.`}
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Tên khuyến mãi <span style={{ color: '#dc2626' }}>*</span></label>
                  <input className="cf-input" placeholder="Ví dụ: 10% cho đơn từ 200K" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} required />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Loại giảm giá <span style={{ color: '#dc2626' }}>*</span></label>
                  <select className="cf-select" value={createForm.discountType} onChange={(e) => setCreateForm((prev) => ({ ...prev, discountType: e.target.value }))}>
                    <option value="PERCENTAGE_DISCOUNT">Giảm theo %</option>
                    <option value="FIXED_DISCOUNT">Giảm tiền cố định</option>
                    <option value="FREE_SHIPPING">Miễn phí ship</option>
                    <option value="BUY_X_GET_Y">Mua X tặng Y</option>
                    <option value="BUNDLE">Combo</option>
                  </select>
                  <small style={{ color: 'var(--cf-text-muted)', whiteSpace: 'pre-line' }}>{discountTypeHelpText(createForm.discountType)}</small>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Giá trị giảm <span style={{ color: '#dc2626' }}>*</span></label>
                  <input className="cf-input" type="number" min={0} step="0.01" placeholder={String(defaultValueByType(createForm.discountType))} value={createForm.discountValue} onChange={(e) => setCreateForm({ ...createForm, discountValue: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Sản phẩm áp dụng</label>
                  <select
                    className="cf-select"
                    multiple
                    size={4}
                    value={selectedProductIds}
                    onChange={(e) => setSelectedProductIds(Array.from(e.target.selectedOptions, (opt) => opt.value))}
                    style={{ width: '100%', minHeight: '7rem', maxHeight: '10rem' }}
                  >
                    {productOptions.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name || `#${product.id}`}
                      </option>
                    ))}
                  </select>
                  <small style={{ color: 'var(--cf-text-muted)' }}>
                    Chọn một hoặc nhiều sản phẩm; để trống = áp dụng cho tất cả sản phẩm.
                  </small>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Danh mục áp dụng</label>
                  <select
                    className="cf-select"
                    multiple
                    size={4}
                    value={selectedCategoryIds}
                    onChange={(e) => setSelectedCategoryIds(Array.from(e.target.selectedOptions, (opt) => opt.value))}
                    style={{ width: '100%', minHeight: '7rem', maxHeight: '10rem' }}
                  >
                    {categoryOptions.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name || `#${category.id}`}
                      </option>
                    ))}
                  </select>
                  <small style={{ color: 'var(--cf-text-muted)' }}>
                    Chọn một hoặc nhiều danh mục; để trống = áp dụng cho tất cả danh mục.
                  </small>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Ngày bắt đầu <span style={{ color: '#dc2626' }}>*</span></label>
                  <input className="cf-input" type="datetime-local" value={createForm.startDate} onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })} required />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Ngày kết thúc <span style={{ color: '#dc2626' }}>*</span></label>
                  <input className="cf-input" type="datetime-local" value={createForm.endDate} onChange={(e) => setCreateForm({ ...createForm, endDate: e.target.value })} required />
                </div>
                  <details style={{ marginTop: '0.5rem', border: '1px solid #e8ddd4', borderRadius: '8px', padding: '0.55rem 0.7rem', background: '#fffaf6' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#7c2d12' }}>Tùy chọn nâng cao (Điều kiện & Giới hạn)</summary>
                    <div style={{ marginTop: '0.75rem' }}>
                      <div className="cf-form-group">
                        <label className="cf-form-label">Giá trị đơn tối thiểu</label>
                        <input className="cf-input" type="number" min={0} placeholder="Giá trị đơn tối thiểu, ví dụ: 200000" value={createForm.minOrderAmount ?? ''} onChange={(e) => setCreateForm({ ...createForm, minOrderAmount: e.target.value })} />
                      </div>
                      <div className="cf-form-group">
                        <label className="cf-form-label">Số lượng tối thiểu</label>
                        <input className="cf-input" type="number" min={0} placeholder="Số lượng tối thiểu, ví dụ: 2" value={createForm.minQuantity ?? ''} onChange={(e) => setCreateForm({ ...createForm, minQuantity: e.target.value })} />
                      </div>
                      <div className="cf-form-group">
                        <label className="cf-form-label">Số lượng tối đa</label>
                        <input className="cf-input" type="number" min={0} placeholder="Số lượng tối đa, ví dụ: 500" value={createForm.maxQuantity ?? ''} onChange={(e) => setCreateForm({ ...createForm, maxQuantity: e.target.value })} />
                      </div>
                      <div className="cf-form-group">
                        <label className="cf-form-label">Số lần dùng tối đa mỗi khách</label>
                        <input className="cf-input" type="number" min={0} placeholder="Số lần dùng mỗi khách, ví dụ: 1" value={createForm.maxUsesPerCustomer ?? ''} onChange={(e) => setCreateForm({ ...createForm, maxUsesPerCustomer: e.target.value })} />
                      </div>
                      <div className="cf-form-group" style={{ marginBottom: 0 }}>
                        <label className="cf-form-label">Mức giảm tối đa</label>
                        <input className="cf-input" type="number" min={0} placeholder="Tiền giảm tối đa, ví dụ: 50000" value={createForm.maxDiscountAmount ?? ''} onChange={(e) => setCreateForm({ ...createForm, maxDiscountAmount: e.target.value })} />
                      </div>
                    </div>
                  </details>
                  <div className="cf-form-group">
                    <label className="cf-form-label">Trạng thái</label>
                    <select className="cf-select" value={createForm.status} onChange={(e) => setCreateForm({ ...createForm, status: e.target.value })}>
                      <option value="DRAFT">Nháp</option>
                      <option value="SCHEDULED">Đang Chờ</option>
                      <option value="ACTIVE">Đang hoạt động</option>
                      <option value="INACTIVE">Tạm tắt</option>
                      <option value="EXPIRED">Hết hạn</option>
                    </select>
                  </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn" onClick={() => setShowCreate(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary" disabled={creating}>{creating ? 'Đang tạo...' : 'Tạo'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEdit && editForm && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal">
            <div className="cf-modal-header">
              <h4>Chỉnh sửa khuyến mãi</h4>
              <button className="cf-modal-close" onClick={() => setShowEdit(false)}>×</button>
            </div>
            {(editForm.status || '').toUpperCase() === 'ACTIVE' && (
              <div style={{ background: '#fffbea', color: '#92400e', padding: '0.75rem', margin: '0.5rem', borderRadius: '4px', fontSize: '0.9rem', borderLeft: '4px solid #f39c12' }}>
                ⚠️ Không thể sửa các trường của promotion đang ACTIVE (ngoại trừ end_date). Vui lòng Vô hiệu hóa trước.
              </div>
            )}
            {editError && (
              <div style={{ background: '#fff5f5', color: '#c0392b', padding: '0.75rem', margin: '0.5rem', borderRadius: '4px', fontSize: '0.9rem', borderLeft: '4px solid #c0392b' }}>
                {editError}
              </div>
            )}
            <form onSubmit={handleUpdate}>
              <div className="cf-modal-body">
                <div style={{ background: '#f7fbff', border: '1px solid #d9ecff', borderRadius: '8px', padding: '0.7rem', marginBottom: '0.75rem', fontSize: '0.88rem', color: '#1f4e79' }}>
                  Nếu khuyến mãi đang hoạt động, bạn chỉ nên chỉnh ngày kết thúc để gia hạn thời gian chạy.
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">ID</label>
                  <input className="cf-input" value={editForm.id || ''} readOnly />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Số lượng hiện tại</label>
                  <input className="cf-input" value={editForm.currentQuantity ?? 0} readOnly />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Tên khuyến mãi <span style={{ color: '#dc2626' }}>*</span></label>
                  <input className="cf-input" placeholder="Ví dụ: 10% cho đơn từ 200K" disabled={(editForm.status || '').toUpperCase() === 'ACTIVE'} value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Loại giảm giá <span style={{ color: '#dc2626' }}>*</span></label>
                  <select className="cf-select" disabled={(editForm.status || '').toUpperCase() === 'ACTIVE'} value={editForm.discountType || 'PERCENTAGE_DISCOUNT'} onChange={(e) => setEditForm({ ...editForm,discountType: e.target.value })}>
                    <option value="PERCENTAGE_DISCOUNT">Giảm theo %</option>
                    <option value="FIXED_DISCOUNT">Giảm tiền cố định</option>
                    <option value="FREE_SHIPPING">Miễn phí ship</option>
                    <option value="BUY_X_GET_Y">Mua X tặng Y</option>
                    <option value="BUNDLE">Combo</option>
                  </select>
                  <small style={{ color: 'var(--cf-text-muted)', whiteSpace: 'pre-line' }}>{discountTypeHelpText(editForm.discountType)}</small>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Giá trị giảm <span style={{ color: '#dc2626' }}>*</span></label>
                  <input className="cf-input" type="number" min={0} step="0.01" placeholder={String(defaultValueByType(editForm.discountType))} disabled={(editForm.status || '').toUpperCase() === 'ACTIVE'} value={editForm.discountValue ?? ''} onChange={(e) => setEditForm({ ...editForm, discountValue: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Sản phẩm áp dụng</label>
                  <select
                    className="cf-select"
                    multiple
                    size={4}
                    value={selectedProductIds}
                    onChange={(e) => setSelectedProductIds(Array.from(e.target.selectedOptions, (opt) => opt.value))}
                    disabled={(editForm.status || '').toUpperCase() === 'ACTIVE'}
                    style={{ width: '100%', minHeight: '7rem', maxHeight: '10rem' }}
                  >
                    {productOptions.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name || `#${product.id}`}
                      </option>
                    ))}
                  </select>
                  <small style={{ color: 'var(--cf-text-muted)' }}>
                    Chọn một hoặc nhiều sản phẩm; để trống = áp dụng cho tất cả sản phẩm.
                  </small>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Danh mục áp dụng</label>
                  <select
                    className="cf-select"
                    multiple
                    size={4}
                    value={selectedCategoryIds}
                    onChange={(e) => setSelectedCategoryIds(Array.from(e.target.selectedOptions, (opt) => opt.value))}
                    disabled={(editForm.status || '').toUpperCase() === 'ACTIVE'}
                    style={{ width: '100%', minHeight: '7rem', maxHeight: '10rem' }}
                  >
                    {categoryOptions.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name || `#${category.id}`}
                      </option>
                    ))}
                  </select>
                  <small style={{ color: 'var(--cf-text-muted)' }}>
                    Chọn một hoặc nhiều danh mục; để trống = áp dụng cho tất cả danh mục.
                  </small>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Ngày bắt đầu <span style={{ color: '#dc2626' }}>*</span></label>
                  <input className="cf-input" type="datetime-local" disabled={(editForm.status || '').toUpperCase() === 'ACTIVE'} value={editForm.startDate || ''} onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })} />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Ngày kết thúc <span style={{ color: '#dc2626' }}>*</span></label>
                  <input className="cf-input" type="datetime-local" value={editForm.endDate || ''} onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })} />
                </div>
                <details style={{ marginTop: '0.5rem', border: '1px solid #e8ddd4', borderRadius: '8px', padding: '0.55rem 0.7rem', background: '#fffaf6' }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#7c2d12' }}>Tùy chọn nâng cao (Điều kiện & Giới hạn)</summary>
                    <div style={{ marginTop: '0.75rem' }}>
                    <div className="cf-form-group">
                      <label className="cf-form-label">Giá trị đơn tối thiểu</label>
                      <input className="cf-input" type="number" min={0} placeholder="Giá trị đơn tối thiểu, ví dụ: 200000" disabled={(editForm.status || '').toUpperCase() === 'ACTIVE'} value={editForm.minOrderAmount ?? ''} onChange={(e) => setEditForm({ ...editForm, minOrderAmount: e.target.value })} />
                    </div>
                    <div className="cf-form-group">
                      <label className="cf-form-label">Số lượng tối thiểu</label>
                      <input className="cf-input" type="number" min={0} placeholder="Số lượng tối thiểu, ví dụ: 2" disabled={(editForm.status || '').toUpperCase() === 'ACTIVE'} value={editForm.minQuantity ?? ''} onChange={(e) => setEditForm({ ...editForm, minQuantity: e.target.value })} />
                    </div>
                    <div className="cf-form-group">
                      <label className="cf-form-label">Số lượng tối đa</label>
                      <input className="cf-input" type="number" min={0} placeholder="Số lượng tối đa, ví dụ: 500" disabled={(editForm.status || '').toUpperCase() === 'ACTIVE'} value={editForm.maxQuantity ?? ''} onChange={(e) => setEditForm({ ...editForm, maxQuantity: e.target.value })} />
                    </div>
                    <div className="cf-form-group">
                      <label className="cf-form-label">Số lần dùng tối đa mỗi khách</label>
                      <input className="cf-input" type="number" min={0} placeholder="Số lần dùng mỗi khách, ví dụ: 1" disabled={(editForm.status || '').toUpperCase() === 'ACTIVE'} value={editForm.maxUsesPerCustomer ?? ''} onChange={(e) => setEditForm({ ...editForm, maxUsesPerCustomer: e.target.value })} />
                    </div>
                    <div className="cf-form-group" style={{ marginBottom: 0 }}>
                      <label className="cf-form-label">Mức giảm tối đa</label>
                      <input className="cf-input" type="number" min={0} placeholder="Tiền giảm tối đa, ví dụ: 50000" disabled={(editForm.status || '').toUpperCase() === 'ACTIVE'} value={editForm.maxDiscountAmount ?? ''} onChange={(e) => setEditForm({ ...editForm, maxDiscountAmount: e.target.value })} />
                    </div>
                  </div>
                </details>
                <div className="cf-form-group">
                  <label className="cf-form-label">Trạng thái</label>
                  <select className="cf-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                    <option value="DRAFT">Nháp</option>
                    <option value="SCHEDULED">Đang Chờ</option>
                    <option value="ACTIVE">Đang hoạt động</option>
                    <option value="INACTIVE">Tạm tắt</option>
                    <option value="EXPIRED">Hết hạn</option>
                  </select>
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn" onClick={() => setShowEdit(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary" disabled={updating}>{updating ? 'Đang lưu...' : 'Lưu'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApply && applyPromotion && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal">
            <div className="cf-modal-header">
              <h4>Phát coupon cho Segment</h4>
              <button className="cf-modal-close" onClick={() => setShowApply(false)}>×</button>
            </div>
            <form onSubmit={handleApply}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">Khuyến mãi</label>
                  <input className="cf-input" value={applyPromotion.name} readOnly />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Chọn Segment</label>
                  <select className="cf-select" value={applySegmentId} onChange={(e) => setApplySegmentId(e.target.value)}>
                    <option value="">(Chọn segment)</option>
                    {segments.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.type})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn" onClick={() => setShowApply(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary">Phát coupon</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showGenerate && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal" style={{ width: '520px', maxWidth: '100%' }}>
            <div className="cf-modal-header">
              <h4>Tạo coupon</h4>
              <button className="cf-modal-close" onClick={() => setShowGenerate(false)}>×</button>
            </div>
            {generateError && (
              <div style={{ background: '#fff5f5', color: '#c0392b', padding: '0.75rem', margin: '0.5rem', borderRadius: '4px', fontSize: '0.9rem', borderLeft: '4px solid #c0392b' }}>
                {generateError}
              </div>
            )}
            <form onSubmit={handleGenerate}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">Khuyến mãi</label>
                  <select
                    className="cf-select"
                    value={generateForm.promotionId}
                    onChange={(e) => setGenerateForm({ ...generateForm, promotionId: e.target.value })}
                    required
                  >
                    <option value="">Chọn khuyến mãi</option>
                    {promotions.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} ({p.discountType})</option>
                    ))}
                  </select>
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Số lượng</label>
                  <input
                    className="cf-input"
                    type="number"
                    min={1}
                    placeholder="Ví dụ: 10"
                    value={generateForm.quantity}
                    onChange={(e) => setGenerateForm({ ...generateForm, quantity: e.target.value })}
                    required
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Mã coupon</label>
                  <input
                    className="cf-input"
                    placeholder="Ví dụ: WELCOME10"
                    value={generateForm.code}
                    onChange={(e) => setGenerateForm({ ...generateForm, code: e.target.value })}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Tiền tố mã</label>
                  <input
                    className="cf-input"
                    placeholder="Ví dụ: PROMO"
                    value={generateForm.prefix}
                    onChange={(e) => setGenerateForm({ ...generateForm, prefix: e.target.value })}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Số lần dùng tối đa mỗi mã</label>
                  <input
                    className="cf-input"
                    type="number"
                    min={1}
                    placeholder="Ví dụ: 1"
                    value={generateForm.maxUsesPerCode}
                    onChange={(e) => setGenerateForm({ ...generateForm, maxUsesPerCode: e.target.value })}
                  />
                </div>
                <div className="cf-form-group">
                  <label className="cf-form-label">Số lần dùng tối đa</label>
                  <input
                    className="cf-input"
                    type="number"
                    min={1}
                    placeholder="Ví dụ: 100"
                    value={generateForm.maxUses}
                    onChange={(e) => setGenerateForm({ ...generateForm, maxUses: e.target.value })}
                  />
                </div>

                {generatedCoupons.length > 0 && (
                  <div style={{ marginTop: '1rem' }}>
                    <h6>Các coupon đã tạo</h6>
                    <div style={{ maxHeight: '160px', overflowY: 'auto', border: '1px solid #e5e7eb', padding: '0.5rem', borderRadius: '6px' }}>
                      <ul style={{ margin: 0, padding: '0.25rem 0 0 1rem' }}>
                        {generatedCoupons.map((c) => (
                          <li key={c.id}>{c.code}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn" onClick={() => setShowGenerate(false)}>Hủy</button>
                <button type="submit" className="cf-btn primary" disabled={generating}>{generating ? 'Đang tạo...' : 'Tạo coupon'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStatsModal && selectedStats && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal">
            <div className="cf-modal-header">
              <h4>Hiệu quả khuyến mãi: {selectedStats.promo.name}</h4>
              <button className="cf-modal-close" onClick={() => setShowStatsModal(false)}>×</button>
            </div>
            <div className="cf-modal-body">
              <div className="cf-form-group"><label className="cf-form-label">Đã gửi</label><input className="cf-input" value={selectedStats.stats?.sent ?? 0} readOnly /></div>
              <div className="cf-form-group"><label className="cf-form-label">Lượt nhấp</label><input className="cf-input" value={selectedStats.stats?.clicks ?? 0} readOnly /></div>
              <div className="cf-form-group"><label className="cf-form-label">Lượt sử dụng</label><input className="cf-input" value={selectedStats.stats?.redemptions ?? 0} readOnly /></div>
              <div className="cf-form-group"><label className="cf-form-label">Doanh thu</label><input className="cf-input" value={selectedStats.stats?.revenue ?? 0} readOnly /></div>
            </div>
            <div className="cf-modal-footer"><button className="cf-btn" onClick={() => setShowStatsModal(false)}>Đóng</button></div>
          </div>
        </div>
      )}

      {showValidateCoupon && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal" style={{ width: '560px', maxWidth: '100%' }}>
            <div className="cf-modal-header">
              <h4>Kiểm tra coupon</h4>
              <button className="cf-modal-close" onClick={() => setShowValidateCoupon(false)}>×</button>
            </div>
            <div className="cf-modal-body">
              <div style={{ fontSize: '0.92rem', color: '#475569', marginBottom: '0.45rem' }}>
                <strong>Mã coupon:</strong> {selectedCouponForValidation?.code || '-'}
              </div>
              <div style={{ fontSize: '0.86rem', color: '#64748b', marginBottom: '0.75rem' }}>
                Hệ thống sẽ kiểm tra trực tiếp bằng mã coupon này. Nếu khuyến mãi INCLUSIVE không có user/customer gắn kèm, kết quả sẽ nêu rõ lý do.
              </div>

              {validatingCoupon && <div>Đang kiểm tra...</div>}

              {validateCouponResult && (
                <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.6rem', marginTop: '0.5rem' }}>
                  {validateCouponResult.valid === true ? (
                    (() => {
                      const promotionId = validateCouponResult.promotion_id ?? selectedCouponForValidation?.promotion_id ?? selectedCouponForValidation?.promotionId
                      const promotion = getPromotionById(promotionId, promotions)
                      return (
                        <div>
                          <div><strong>Đang hoạt động:</strong> {validateCouponResult.valid ? 'Có' : 'Không'}</div>
                          <div><strong>Khuyến mãi:</strong> {promotion?.name || getCouponPromotionName(selectedCouponForValidation, promotions)}</div>
                          <div><strong>Mức giảm:</strong> {getDiscountTypeLabel(validateCouponResult.discount_type) ?? '-'} / {validateCouponResult.discount_value ?? '-'}</div>
                          <div><strong>Thời gian kết thúc:</strong> {formatDateTimeDisplay(promotion?.endDate)}</div>
                          <div><strong>Lượt còn lại:</strong> {validateCouponResult.remaining_uses ?? '-'}</div>
                          <div><strong>Giá trị đơn tối thiểu:</strong> {promotion?.minOrderAmount ?? '-'}</div>
                        </div>
                      )
                    })()
                  ) : (
                    <div style={{ color: '#b42318', fontWeight: 600 }}>{validateCouponResult.message || 'Coupon không hợp lệ'}</div>
                  )}
                </div>
              )}
            </div>
            <div className="cf-modal-footer">
              <button type="button" className="cf-btn" onClick={() => setShowValidateCoupon(false)}>Đóng</button>
              <button
                type="button"
                className="cf-btn primary"
                disabled={validatingCoupon || !selectedCouponForValidation?.code}
                onClick={() => handleQuickValidateCoupon(selectedCouponForValidation)}
              >
                {validatingCoupon ? 'Đang kiểm tra...' : 'Kiểm tra lại'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showSegmentsModal && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal" style={{ width: '640px', maxWidth: '100%' }}>
            <div className="cf-modal-header">
              <h4>Quản lý Segment mục tiêu{targetPromo ? `: ${targetPromo.name}` : ''}</h4>
              <button className="cf-modal-close" onClick={() => setShowSegmentsModal(false)}>×</button>
            </div>
            <form onSubmit={handleAssignTargetSegments}>
              <div className="cf-modal-body">
                <div className="cf-form-group">
                  <label className="cf-form-label">Chế độ</label>
                  <select className="cf-select" value={targetMode} onChange={(e) => setTargetMode(e.target.value)}>
                    <option value="INCLUSIVE">INCLUSIVE (chỉ các Segment này)</option>
                    <option value="EXCLUSIVE">EXCLUSIVE (loại trừ các Segment này)</option>
                  </select>
                </div>

                <div className="cf-form-group">
                  <label className="cf-form-label">Chọn Segment</label>
                  <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.6rem', maxHeight: 220, overflowY: 'auto' }}>
                    {segments.length === 0 && <div style={{ color: '#6b7280' }}>Không có Segment nào.</div>}
                    {segments.map((s) => {
                      const checked = targetSegmentIds.includes(s.id)
                      return (
                        <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: 6 }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setTargetSegmentIds((prev) => {
                                if (e.target.checked) return [...prev, s.id]
                                return prev.filter((id) => id !== s.id)
                              })
                            }}
                          />
                          <span>{s.name} ({s.type})</span>
                        </label>
                      )
                    })}
                  </div>
                </div>

                <div className="cf-form-group">
                  <label className="cf-form-label">Segment đang áp dụng</label>
                  <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.6rem', maxHeight: 180, overflowY: 'auto' }}>
                    {targetSegments.length === 0 && <div style={{ color: '#6b7280' }}>Chưa có Segment mục tiêu.</div>}
                    {targetSegments.map((s) => (
                      <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span>{s.name} ({s.type})</span>
                        <button type="button" className="cf-btn" onClick={() => handleRemoveTargetSegment(s.id)}>Gỡ</button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="cf-modal-footer">
                <button type="button" className="cf-btn" onClick={() => setShowSegmentsModal(false)}>Đóng</button>
                <button type="submit" className="cf-btn primary">Lưu Segment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCouponsModal && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
            <div className="cf-modal-header">
              <h4>Coupon đã phát cho: {selectedPromoForCoupons?.name || 'Khuyến mãi'}</h4>
              <button className="cf-modal-close" onClick={() => setShowCouponsModal(false)}>×</button>
            </div>
            <div className="cf-modal-body">
              {promoCoupons.length > 0 ? (
                <div style={{ maxHeight: '50vh', overflowY: 'auto' }}>
                  <table className="cf-table" style={{ width: '100%' }}>
                    <thead>
                      <tr>
                        <th>Mã coupon</th>
                        <th>ID người dùng</th>
                        <th>Đã dùng</th>
                        <th>Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {promoCoupons.map((c) => {
                        const couponDisplayStatus = getCouponDisplayStatus(c, promotions, selectedPromoForCoupons)
                        return (
                        <tr key={c.id}>
                          <td>{c.code}</td>
                          <td>{c.user_id ?? c.userId ?? '-'}</td>
                          <td>{c.times_used ?? c.timesUsed ?? 0}/{c.max_uses ?? c.maxUses ?? '-'}</td>
                          <td>{getCouponStatusLabel(couponDisplayStatus)}</td>
                        </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div>Chưa phát coupon nào</div>
              )}
            </div>
            <div className="cf-modal-footer"><button className="cf-btn" onClick={() => setShowCouponsModal(false)}>Đóng</button></div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal" style={{ width: '400px', maxWidth: '100%' }}>
            <div className="cf-modal-header">
              <h4>Xác nhận xóa</h4>
              <button className="cf-modal-close" onClick={() => { setShowDeleteConfirm(false); setDeletingPromotionId(null); }}>×</button>
            </div>
            <div className="cf-modal-body">
              <p>Bạn chắc chắn muốn xóa khuyến mãi này? Hành động này không thể hoàn lại.</p>
            </div>
            <div className="cf-modal-footer">
              <button className="cf-btn" onClick={() => { setShowDeleteConfirm(false); setDeletingPromotionId(null); }}>Hủy</button>
              <button className="cf-btn danger" onClick={() => { handleDelete(); setShowDeleteConfirm(false); setDeletingPromotionId(null); }}>Xóa</button>
            </div>
          </div>
        </div>
      )}

      {/* Analytics Modal */}
      {showAnalyticsModal && selectedPromoForAnalytics && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal" style={{ width: '700px', maxWidth: '100%', maxHeight: '90vh', overflow: 'auto' }}>
            <div className="cf-modal-header">
              <h4>Phân tích - {selectedPromoForAnalytics.name}</h4>
              <button className="cf-modal-close" onClick={() => setShowAnalyticsModal(false)}>×</button>
            </div>
            {loadingAnalytics ? (
              <div className="cf-modal-body"><p>Đang tải...</p></div>
            ) : analyticsData ? (
              <div className="cf-modal-body">
                {analyticsType === 'main' && (
                  <div>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <tbody>
                        <tr style={{ borderBottom: '1px solid #e8ddd4' }}>
                          <td style={{ padding: '0.5rem', fontWeight: '600' }}>Tổng lượt dùng</td>
                          <td style={{ padding: '0.5rem' }}>{analyticsData.total_uses}</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #e8ddd4' }}>
                          <td style={{ padding: '0.5rem', fontWeight: '600' }}>Tổng tiền đã giảm</td>
                          <td style={{ padding: '0.5rem' }}>₫{(analyticsData.total_discount_given || 0).toLocaleString()}</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #e8ddd4' }}>
                          <td style={{ padding: '0.5rem', fontWeight: '600' }}>Tổng doanh thu tạo ra</td>
                          <td style={{ padding: '0.5rem' }}>₫{(analyticsData.total_revenue_generated || 0).toLocaleString()}</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #e8ddd4' }}>
                          <td style={{ padding: '0.5rem', fontWeight: '600' }}>Tỷ lệ chuyển đổi</td>
                          <td style={{ padding: '0.5rem' }}>{(analyticsData.conversion_rate || 0).toFixed(2)}%</td>
                        </tr>
                        <tr>
                          <td style={{ padding: '0.5rem', fontWeight: '600' }}>ROI</td>
                          <td style={{ padding: '0.5rem', color: analyticsData.roi >= 0 ? '#047857' : '#c0392b' }}>{(analyticsData.roi || 0).toFixed(2)}%</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
                {analyticsType === 'usage' && (
                  <div>
                    <h5>Lượt sử dụng theo thời gian</h5>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: '#f5f5f5', borderBottom: '1px solid #e8ddd4' }}>
                          <th style={{ padding: '0.5rem', textAlign: 'left', fontWeight: '600' }}>Ngày</th>
                          <th style={{ padding: '0.5rem', textAlign: 'left', fontWeight: '600' }}>Lượt dùng</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.isArray(analyticsData) && analyticsData.map((d, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #e8ddd4' }}>
                            <td style={{ padding: '0.5rem' }}>{d.time}</td>
                            <td style={{ padding: '0.5rem' }}>{d.uses}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {analyticsType === 'customers' && (
                  <div>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <tbody>
                        <tr style={{ borderBottom: '1px solid #e8ddd4' }}>
                          <td style={{ padding: '0.5rem', fontWeight: '600' }}>Khách hàng duy nhất</td>
                          <td style={{ padding: '0.5rem' }}>{analyticsData.unique_customers}</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #e8ddd4' }}>
                          <td style={{ padding: '0.5rem', fontWeight: '600' }}>Khách hàng mới</td>
                          <td style={{ padding: '0.5rem' }}>{analyticsData.new_customers}</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #e8ddd4' }}>
                          <td style={{ padding: '0.5rem', fontWeight: '600' }}>Khách hàng quay lại</td>
                          <td style={{ padding: '0.5rem' }}>{analyticsData.returning_customers}</td>
                        </tr>
                        <tr>
                          <td style={{ padding: '0.5rem', fontWeight: '600' }}>Giá trị đơn trung bình</td>
                          <td style={{ padding: '0.5rem' }}>₫{(analyticsData.avg_order_value || 0).toLocaleString()}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}
            <div className="cf-modal-footer">
              <button className="cf-btn" onClick={() => exportAnalytics()}>Tải Excel</button>
              <button className="cf-btn" onClick={() => setShowAnalyticsModal(false)}>Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* Comparison Modal */}
      {showComparisonModal && (
        <div className="cf-modal-backdrop">
          <div className="cf-modal" style={{ width: '800px', maxWidth: '100%', maxHeight: '90vh', overflow: 'auto' }}>
            <div className="cf-modal-header">
              <h4>So sánh khuyến mãi</h4>
              <button className="cf-modal-close" onClick={() => { setShowComparisonModal(false); setComparisonData(null); }}>×</button>
            </div>
            <div className="cf-modal-body">
              <div style={{ marginBottom: '1rem' }}>
                <label className="cf-form-label">Chọn khuyến mãi để so sánh (Ctrl+Click để chọn nhiều)</label>
                <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #e8ddd4', borderRadius: '4px', padding: '0.5rem' }}>
                  {promotions.map((p) => (
                    <label key={p.id} style={{ display: 'flex', alignItems: 'center', padding: '0.5rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={selectedPromosForComparison.includes(p.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPromosForComparison([...selectedPromosForComparison, p.id])
                          } else {
                            setSelectedPromosForComparison(selectedPromosForComparison.filter((id) => id !== p.id))
                          }
                        }}
                      />
                      <span style={{ marginLeft: '0.5rem' }}>{p.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              {loadingComparison && <p>Đang tải dữ liệu so sánh...</p>}
              {comparisonData && (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: '#f5f5f5', borderBottom: '1px solid #e8ddd4' }}>
                      <th style={{ padding: '0.5rem', textAlign: 'left', fontWeight: '600' }}>Chỉ số</th>
                      {Array.isArray(comparisonData) && comparisonData.map((d) => {
                        const promo = promotions.find((p) => p.id === d.promotion_id)
                        return <th key={d.promotion_id} style={{ padding: '0.5rem', textAlign: 'left', fontWeight: '600', maxWidth: '150px', wordBreak: 'break-word' }}>{promo?.name || d.promotion_id}</th>
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #e8ddd4' }}>
                      <td style={{ padding: '0.5rem', fontWeight: '600' }}>Tổng lượt dùng</td>
                      {Array.isArray(comparisonData) && comparisonData.map((d) => <td key={d.promotion_id} style={{ padding: '0.5rem' }}>{d.total_uses}</td>)}
                    </tr>
                    <tr style={{ borderBottom: '1px solid #e8ddd4' }}>
                      <td style={{ padding: '0.5rem', fontWeight: '600' }}>Tổng tiền đã giảm</td>
                      {Array.isArray(comparisonData) && comparisonData.map((d) => <td key={d.promotion_id} style={{ padding: '0.5rem' }}>₫{(d.total_discount_given || 0).toLocaleString()}</td>)}
                    </tr>
                    <tr style={{ borderBottom: '1px solid #e8ddd4' }}>
                      <td style={{ padding: '0.5rem', fontWeight: '600' }}>Tổng doanh thu tạo ra</td>
                      {Array.isArray(comparisonData) && comparisonData.map((d) => <td key={d.promotion_id} style={{ padding: '0.5rem' }}>₫{(d.total_revenue_generated || 0).toLocaleString()}</td>)}
                    </tr>
                    <tr>
                      <td style={{ padding: '0.5rem', fontWeight: '600' }}>ROI</td>
                      {Array.isArray(comparisonData) && comparisonData.map((d) => <td key={d.promotion_id} style={{ padding: '0.5rem', color: d.roi >=0 ? '#047857' : '#c0392b' }}>{(d.roi || 0).toFixed(2)}%</td>)}
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
            <div className="cf-modal-footer">
              <button className="cf-btn primary" disabled={loadingComparison || selectedPromosForComparison.length < 2} onClick={handleCompare}>So sánh</button>
              <button className="cf-btn" onClick={() => { setShowComparisonModal(false); setComparisonData(null); }}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PromotionManagement
