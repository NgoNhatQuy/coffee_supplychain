import { Fragment, useEffect, useState } from 'react'
import { cancelMyOrder, getCustomerOrderDetail, getMyOrderHistory } from '../../services/customerApi'

const ORDER_STATUSES = ['', 'PENDING', 'CONFIRMED', 'PROCESSING', 'COMPLETED', 'CANCELLED']
const QUICK_DATE_RANGES = [
  { value: '', label: 'Mọi thời gian' },
  { value: 'TODAY', label: 'Hôm nay' },
  { value: 'LAST_7_DAYS', label: '7 ngày gần đây' },
  { value: 'LAST_30_DAYS', label: '30 ngày gần đây' },
  { value: 'THIS_MONTH', label: 'Tháng này' },
]

const normalizeStatusLabel = (status) => {
  switch (status) {
    case 'PENDING':
      return 'Chờ xác nhận'
    case 'CONFIRMED':
      return 'Đã xác nhận'
    case 'PROCESSING':
      return 'Đang xử lý'
    case 'COMPLETED':
      return 'Hoàn thành'
    case 'CANCELLED':
      return 'Đã hủy'
    default:
      return status || 'Không xác định'
  }
}

const getStatusBadgeStyle = (status) => {
  switch (status) {
    case 'COMPLETED':
      return { background: '#d8f7e8', color: '#0f8f53' }
    case 'PROCESSING':
      return { background: '#e6efff', color: '#2962cc' }
    case 'CONFIRMED':
      return { background: '#fff3dc', color: '#9c6b00' }
    case 'PENDING':
      return { background: '#eceff3', color: '#4f5b6a' }
    case 'CANCELLED':
      return { background: '#ffe4e4', color: '#b33333' }
    default:
      return { background: '#f0ebe6', color: '#7d4d27' }
  }
}

const formatDateTime = (value) => {
  if (!value) return '—'
  return new Date(value).toLocaleString('vi-VN')
}

const formatCurrency = (value) => {
  const amount = Number(value || 0)
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount)
}

const isOrderInQuickRange = (createdAt, quickRange) => {
  if (!quickRange) return true
  if (!createdAt) return false

  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return false

  const now = new Date()
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  switch (quickRange) {
    case 'TODAY': {
      return date >= startToday
    }
    case 'LAST_7_DAYS': {
      const start = new Date(startToday)
      start.setDate(start.getDate() - 6)
      return date >= start
    }
    case 'LAST_30_DAYS': {
      const start = new Date(startToday)
      start.setDate(start.getDate() - 29)
      return date >= start
    }
    case 'THIS_MONTH': {
      return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
    }
    default:
      return true
  }
}

function CustomerOrderHistory() {
  const [page, setPage] = useState(0)
  const [statusFilter, setStatusFilter] = useState('')
  const [quickDateRange, setQuickDateRange] = useState('')
  const [size, setSize] = useState(10)
  const [reloadKey, setReloadKey] = useState(0)
  const [expandedOrderId, setExpandedOrderId] = useState(null)
  const [pageData, setPageData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState({ text: '', type: '' })
  const [detailDrawer, setDetailDrawer] = useState({ open: false, loading: false, order: null })
  const [cancellingOrderId, setCancellingOrderId] = useState(null)

  const totalPages = pageData?.totalPages || 0
  const totalElements = pageData?.totalElements || 0
  const orders = pageData?.content || []
  const filteredOrders = orders.filter((order) => isOrderInQuickRange(order.createdAt, quickDateRange))

  useEffect(() => {
    let active = true

    const fetchOrders = async () => {
      setLoading(true)
      setMessage({ text: '', type: '' })

      try {
        const result = await getMyOrderHistory({
          status: statusFilter || undefined,
          page,
          size,
        })

        if (!active) return
        setPageData(result)

        if (typeof result?.number === 'number' && result.number !== page) {
          setPage(result.number)
        }
      } catch (err) {
        if (!active) return
        setMessage({ text: err.response?.data?.message || 'Không thể tải lịch sử đơn hàng.', type: 'danger' })
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchOrders()

    return () => {
      active = false
    }
  }, [page, size, statusFilter, reloadKey])

  useEffect(() => {
    if (!message.text) return
    const timer = setTimeout(() => setMessage({ text: '', type: '' }), 4000)
    return () => clearTimeout(timer)
  }, [message.text])

  const handleCancelOrder = async (order) => {
    const canCancel = order.status === 'PENDING'
    if (!canCancel) {
      setMessage({ text: 'Chỉ có thể hủy đơn ở trạng thái Chờ xác nhận.', type: 'warning' })
      return
    }

    const confirmed = window.confirm(`Bạn có chắc muốn hủy đơn ${order.orderCode || `#${order.id}`}?`)
    if (!confirmed) return

    setCancellingOrderId(order.id)
    try {
      const updatedOrder = await cancelMyOrder(order.id)
      setPageData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          content: (prev.content || []).map((item) => (item.id === order.id ? updatedOrder : item)),
        }
      })
      setMessage({ text: 'Hủy đơn hàng thành công.', type: 'success' })
    } catch (err) {
      setMessage({ text: err.response?.data?.message || 'Không thể hủy đơn hàng.', type: 'danger' })
    } finally {
      setCancellingOrderId(null)
    }
  }

  const totalSpent = filteredOrders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0)

  const handleStatusChange = (value) => {
    setStatusFilter(value)
    setPage(0)
  }

  const handlePageSizeChange = (value) => {
    setSize(Number(value))
    setPage(0)
  }

  const openOrderDetailByRecord = async (order) => {
    setDetailDrawer({ open: true, loading: true, order: null })
    try {
      if (!order.customerId) {
        setDetailDrawer({ open: true, loading: false, order })
        return
      }
      const detail = await getCustomerOrderDetail(order.customerId, order.id)
      setDetailDrawer({
        open: true,
        loading: false,
        order: {
          ...order,
          ...detail,
        },
      })
    } catch {
      // Fallback to row data if detail endpoint is unavailable for current role.
      setDetailDrawer({ open: true, loading: false, order })
    }
  }

  const currentDrawerIndex = detailDrawer.order
    ? filteredOrders.findIndex((order) => order.id === detailDrawer.order.id)
    : -1
  const hasPrevDrawerOrder = currentDrawerIndex > 0
  const hasNextDrawerOrder = currentDrawerIndex >= 0 && currentDrawerIndex < filteredOrders.length - 1

  const handleNavigateDrawerOrder = async (direction) => {
    if (detailDrawer.loading) return
    const targetIndex = currentDrawerIndex + direction
    if (targetIndex < 0 || targetIndex >= filteredOrders.length) return
    await openOrderDetailByRecord(filteredOrders[targetIndex])
  }

  const handleCloseOrderDetail = () => {
    setDetailDrawer({ open: false, loading: false, order: null })
  }

  return (
    <div style={{ maxWidth: 980, display: 'grid', gap: '1rem' }}>
      <div className="cf-card" style={{ marginBottom: '1rem' }}>
        <div className="cf-card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h4 style={{ margin: 0, color: 'var(--cf-text)' }}>Lịch sử đơn hàng của tôi</h4>
            <p style={{ margin: '0.35rem 0 0', color: 'var(--cf-text-muted)' }}>Theo dõi trạng thái và chi tiết những đơn hàng đã đặt.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="cf-badge role">Tổng đơn: {totalElements}</span>
            <span className="cf-badge role">Tổng tiền trang này: {formatCurrency(totalSpent)}</span>
          </div>
        </div>
      </div>

      {message.text && (
        <div className={`cf-alert ${message.type}`}>
          <span>{message.text}</span>
          <button className="cf-alert-close" onClick={() => setMessage({ text: '', type: '' })}>x</button>
        </div>
      )}

      <div className="cf-card">
        <div className="cf-search-bar">
          <select
            className="cf-select"
            value={statusFilter}
            onChange={(e) => handleStatusChange(e.target.value)}
            style={{ minWidth: 210 }}
          >
            <option value="">Tất cả trạng thái</option>
            {ORDER_STATUSES.filter(Boolean).map((status) => (
              <option key={status} value={status}>{normalizeStatusLabel(status)}</option>
            ))}
          </select>

          <select
            className="cf-select"
            value={size}
            onChange={(e) => handlePageSizeChange(e.target.value)}
          >
            <option value={5}>5 / trang</option>
            <option value={10}>10 / trang</option>
            <option value={20}>20 / trang</option>
          </select>

          <select
            className="cf-select"
            value={quickDateRange}
            onChange={(e) => setQuickDateRange(e.target.value)}
            style={{ minWidth: 190 }}
          >
            {QUICK_DATE_RANGES.map((range) => (
              <option key={range.value || 'ALL'} value={range.value}>{range.label}</option>
            ))}
          </select>

          <button
            className="cf-btn primary"
            onClick={() => setReloadKey((prev) => prev + 1)}
            disabled={loading}
          >
            {loading ? 'Đang tải...' : 'Làm mới'}
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="cf-table">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Trạng thái</th>
                <th>Tổng tiền</th>
                <th>Ghi chú</th>
                <th>Ngày tạo</th>
                <th>Sản phẩm</th>
                <th>Thao tác</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--cf-text-muted)' }}>
                    Đang tải dữ liệu đơn hàng...
                  </td>
                </tr>
              )}

              {!loading && filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--cf-text-muted)' }}>
                    Chưa có đơn hàng nào.
                  </td>
                </tr>
              )}

              {filteredOrders.map((order) => {
                const isExpanded = expandedOrderId === order.id
                return (
                  <Fragment key={order.id}>
                    <tr>
                      <td style={{ fontWeight: 600 }}>{order.orderCode || `#${order.id}`}</td>
                      <td>
                        <span className="cf-badge role" style={getStatusBadgeStyle(order.status)}>
                          {normalizeStatusLabel(order.status)}
                        </span>
                      </td>
                      <td>{formatCurrency(order.totalAmount)}</td>
                      <td>{order.note || '—'}</td>
                      <td>{formatDateTime(order.createdAt)}</td>
                      <td>{order.items?.length || 0}</td>
                      <td>
                        <button
                          className="cf-btn danger sm"
                          onClick={() => handleCancelOrder(order)}
                          disabled={cancellingOrderId === order.id || order.status !== 'PENDING'}
                          style={{ marginRight: '0.4rem' }}
                        >
                          {cancellingOrderId === order.id ? 'Đang hủy...' : 'Hủy đơn'}
                        </button>
                      </td>
                      <td>
                        <button
                          className="cf-btn outline sm"
                          onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                        >
                          {isExpanded ? 'Ẩn' : 'Xem'}
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr>
                        <td colSpan={7} style={{ background: '#fcf8f4' }}>
                          <div style={{ padding: '0.75rem 0.25rem' }}>
                            <table className="cf-table" style={{ background: '#fff', border: '1px solid var(--cf-border)', borderRadius: 8 }}>
                              <thead>
                                <tr>
                                  <th>Tên sản phẩm</th>
                                  <th>Số lượng</th>
                                  <th>Đơn giá</th>
                                  <th>Thành tiền</th>
                                </tr>
                              </thead>
                              <tbody>
                                {(order.items || []).map((item, idx) => (
                                  <tr key={`${order.id}-${item.productName || 'item'}-${idx}`}>
                                    <td>{item.productName || '—'}</td>
                                    <td>{item.quantity || 0}</td>
                                    <td>{formatCurrency(item.unitPrice)}</td>
                                    <td>{formatCurrency(item.subTotal)}</td>
                                  </tr>
                                ))}
                                {(order.items || []).length === 0 && (
                                  <tr>
                                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--cf-text-muted)' }}>Không có chi tiết sản phẩm.</td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
           </tbody>
          </table>
        </div>

        <div className="cf-card-body" style={{ borderTop: '1px solid var(--cf-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.9rem' }}>
            Trang {totalPages === 0 ? 0 : page + 1} / {totalPages}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="cf-btn outline sm" onClick={() => setPage((prev) => Math.max(prev - 1, 0))} disabled={loading || page <= 0}>Trang trước</button>
            <button className="cf-btn outline sm" onClick={() => setPage((prev) => prev + 1)} disabled={loading || page + 1 >= totalPages}>Trang sau</button>
          </div>
        </div>
      </div>

      {detailDrawer.open && (
        <div className="cf-modal-backdrop" onClick={handleCloseOrderDetail}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              width: 'min(560px, 100vw)',
              height: '100vh',
              background: '#fff',
              borderLeft: '1px solid var(--cf-border)',
              boxShadow: '-10px 0 28px rgba(0, 0, 0, 0.12)',
              zIndex: 1060,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ padding: '1rem 1.1rem', borderBottom: '1px solid var(--cf-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h5 style={{ margin: 0 }}>Chi tiết đơn hàng</h5>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button className="cf-btn outline sm" onClick={() => handleNavigateDrawerOrder(-1)} disabled={detailDrawer.loading || !hasPrevDrawerOrder}>Đơn trước</button>
                <button className="cf-btn outline sm" onClick={() => handleNavigateDrawerOrder(1)} disabled={detailDrawer.loading || !hasNextDrawerOrder}>Đơn sau</button>
                <button className="cf-btn outline sm" onClick={handleCloseOrderDetail}>Đóng</button>
              </div>
            </div>

            <div style={{ padding: '1rem 1.1rem', overflowY: 'auto', flex: 1 }}>
              {detailDrawer.loading && <div style={{ color: 'var(--cf-text-muted)' }}>Đang tải chi tiết đơn hàng...</div>}

              {!detailDrawer.loading && !detailDrawer.order && (
                <div style={{ color: 'var(--cf-text-muted)' }}>Không có dữ liệu chi tiết đơn hàng.</div>
              )}

              {!detailDrawer.loading && detailDrawer.order && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.7rem', marginBottom: '0.9rem' }}>
                    <div style={{ border: '1px solid var(--cf-border)', borderRadius: 10, padding: '0.65rem 0.75rem' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)' }}>Mã đơn</div>
                      <div style={{ fontWeight: 700 }}>{detailDrawer.order.orderCode || `#${detailDrawer.order.id}`}</div>
                    </div>
                    <div style={{ border: '1px solid var(--cf-border)', borderRadius: 10, padding: '0.65rem 0.75rem' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)' }}>Trạng thái</div>
                      <div style={{ fontWeight: 700 }}>{normalizeStatusLabel(detailDrawer.order.status)}</div>
                    </div>
                    <div style={{ border: '1px solid var(--cf-border)', borderRadius: 10, padding: '0.65rem 0.75rem' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)' }}>Tổng tiền</div>
                      <div style={{ fontWeight: 700 }}>{formatCurrency(detailDrawer.order.totalAmount)}</div>
                    </div>
                    {detailDrawer.order.customerAddress && (
                      <div style={{ border: '1px solid var(--cf-border)', borderRadius: 10, padding: '0.65rem 0.75rem', gridColumn: '1 / -1' }}>
                        <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)' }}>Địa chỉ giao hàng</div>
                        <div style={{ fontWeight: 600 }}>{detailDrawer.order.customerAddress}</div>
                      </div>
                    )}
                    {detailDrawer.order.note && (
                      <div style={{ border: '1px solid var(--cf-border)', borderRadius: 10, padding: '0.65rem 0.75rem', gridColumn: '1 / -1' }}>
                        <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)' }}>Ghi chú</div>
                        <div style={{ fontWeight: 600 }}>{detailDrawer.order.note}</div>
                      </div>
                    )}
                  </div>

                  <div style={{ marginBottom: '0.7rem', color: 'var(--cf-text-muted)', fontSize: '0.82rem' }}>
                    Ngày tạo: {formatDateTime(detailDrawer.order.createdAt)}
                  </div>

                  <div style={{ overflowX: 'auto', border: '1px solid var(--cf-border)', borderRadius: 10 }}>
                    <table className="cf-table" style={{ margin: 0 }}>
                      <thead>
                        <tr>
                          <th>Tên sản phẩm</th>
                          <th>Số lượng</th>
                          <th>Đơn giá</th>
                          <th>Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(detailDrawer.order.items || []).map((item, idx) => (
                          <tr key={`${detailDrawer.order.id}-${item.productName || 'item'}-${idx}`}>
                            <td>{item.productName || '—'}</td>
                            <td>{item.quantity || 0}</td>
                            <td>{formatCurrency(item.unitPrice)}</td>
                            <td>{formatCurrency(item.subTotal)}</td>
                          </tr>
                        ))}
                        {(detailDrawer.order.items || []).length === 0 && (
                          <tr>
                            <td colSpan={4} style={{ textAlign: 'center', color: 'var(--cf-text-muted)' }}>
                              Không có chi tiết sản phẩm.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CustomerOrderHistory
