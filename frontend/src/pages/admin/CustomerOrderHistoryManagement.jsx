import { useEffect, useMemo, useState } from 'react'
import { getCustomerOrderDetail, getCustomerOrderHistory, searchCustomersForOrders, updateOrderStatus } from '../../services/customerApi'

const ORDER_STATUSES = ['', 'PENDING', 'CONFIRMED', 'PROCESSING', 'COMPLETED', 'CANCELLED']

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

const getShipmentLabel = (status) => {
  if (status === 'COMPLETED') return 'Đã giao hàng'
  if (status === 'CANCELLED') return 'Đã hủy giao'
  return 'Đang xử lý'
}

function CustomerOrderHistoryManagement() {
  // State bộ lọc và phân trang phía client.
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [size, setSize] = useState(10)
  const [page, setPage] = useState(0)

  // Dữ liệu tổng được gom từ nhiều khách hàng, sau đó mới cắt trang để hiển thị.
  const [ordersMaster, setOrdersMaster] = useState([])
  const [filteredCustomerCount, setFilteredCustomerCount] = useState(0)
  const [detailDrawer, setDetailDrawer] = useState({ open: false, loading: false, order: null })
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [message, setMessage] = useState({ text: '', type: '' })
  const [updatingOrderId, setUpdatingOrderId] = useState(null)

  const totalElements = ordersMaster.length
  const totalPages = Math.ceil(totalElements / size)
  const currentPage = totalPages === 0 ? 0 : Math.min(page, totalPages - 1)

  // Chỉ lấy phần tử của trang hiện tại từ mảng tổng.
  const orders = useMemo(() => {
    const start = currentPage * size
    return ordersMaster.slice(start, start + size)
  }, [ordersMaster, currentPage, size])

  const completedOrders = ordersMaster.filter((order) => order.status === 'COMPLETED').length
  const cancelledOrders = ordersMaster.filter((order) => order.status === 'CANCELLED').length
  const totalAmountAllOrders = ordersMaster
    .filter((order) => order.status === 'COMPLETED')
    .reduce((sum, order) => sum + Number(order.totalAmount || 0), 0)

  const fetchAllCustomers = async (keywordValue = '') => {
    // Duyệt tất cả trang khách hàng theo từ khóa để lấy đủ dữ liệu.
    const customers = []
    let customersPage = 0
    const customersPageSize = 50
    let totalCustomerPages = 1

    while (customersPage < totalCustomerPages) {
      const result = await searchCustomersForOrders({
        keyword: keywordValue,
        page: customersPage,
        size: customersPageSize,
      })

      customers.push(...(result?.content || []))
      totalCustomerPages = result?.totalPages || 0
      customersPage += 1
    }

    return customers
  }

  const fetchAllOrdersByCustomer = async (customer, status) => {
    // Mỗi khách hàng có thể có nhiều trang đơn hàng, cần gom hết.
    const rows = []
    let orderPage = 0
    const orderPageSize = 50
    let totalOrderPages = 1

    while (orderPage < totalOrderPages) {
      const result = await getCustomerOrderHistory(customer.id, {
        status: status || undefined,
        page: orderPage,
        size: orderPageSize,
      })

      const content = result?.content || []
      content.forEach((order) => {
        rows.push({
          ...order,
          customerId: customer.id,
          customerName: customer.fullName || '',
          customerEmail: customer.email || '',
          customerPhone: customer.phone || '',
        })
      })

      totalOrderPages = result?.totalPages || 0
      orderPage += 1
    }

    return rows
  }

  const loadOrders = async ({ keywordValue = '', statusValue = '' } = {}) => {
    // Luồng tải dữ liệu chính: khách hàng -> đơn hàng -> gộp và sắp xếp.
    setLoadingOrders(true)
    setMessage({ text: '', type: '' })

    try {
      const customers = await fetchAllCustomers(keywordValue)
      setFilteredCustomerCount(customers.length)

      if (customers.length === 0) {
        setOrdersMaster([])
        setPage(0)
        setMessage({ text: 'Không tìm thấy khách hàng phù hợp.', type: 'warning' })
        return
      }

      const allRows = []
      for (const customer of customers) {
        const customerOrders = await fetchAllOrdersByCustomer(customer, statusValue)
        allRows.push(...customerOrders)
      }

      allRows.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))

      setOrdersMaster(allRows)
      setPage(0)
    } catch (err) {
      setMessage({ text: err.response?.data?.message || 'Không thể tải danh sách đơn hàng.', type: 'danger' })
    } finally {
      setLoadingOrders(false)
    }
  }

  useEffect(() => {
    loadOrders({ keywordValue: '', statusValue: '' })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!message.text) return
    const timer = setTimeout(() => setMessage({ text: '', type: '' }), 4000)
    return () => clearTimeout(timer)
  }, [message.text])

  const handleFilterOrders = () => {
    loadOrders({ keywordValue: keyword.trim(), statusValue: statusFilter })
  }

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingOrderId(orderId)
    // Cập nhật lạc quan: đổi trạng thái trên UI trước, lỗi thì rollback.
    const snapshot = ordersMaster
    setOrdersMaster((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    )
    try {
      await updateOrderStatus(orderId, newStatus)
      setMessage({ text: 'Cập nhật trạng thái thành công.', type: 'success' })
    } catch (err) {
      setOrdersMaster(snapshot)
      setMessage({ text: err.response?.data?.message || 'Cập nhật thất bại.', type: 'danger' })
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const openOrderDetailByRecord = async (order) => {
    setDetailDrawer({ open: true, loading: true, order: null })
    try {
      const detail = await getCustomerOrderDetail(order.customerId, order.id)
      setDetailDrawer({
        open: true,
        loading: false,
        order: {
          ...order,
          ...detail,
          customerName: detail.customerName || order.customerName,
          customerEmail: detail.customerEmail || order.customerEmail,
          customerPhone: detail.customerPhone || order.customerPhone,
        },
      })
    } catch (err) {
      setDetailDrawer({ open: true, loading: false, order: null })
      setMessage({ text: err.response?.data?.message || 'Không thể tải chi tiết đơn hàng.', type: 'danger' })
    }
  }

  const handleOpenOrderDetail = async (order) => {
    await openOrderDetailByRecord(order)
  }

  const currentDrawerIndex = detailDrawer.order
    ? orders.findIndex((order) => order.id === detailDrawer.order.id && order.customerId === detailDrawer.order.customerId)
    : -1

  // Điều hướng đơn trước/sau ngay trong danh sách của trang hiện tại.
  const hasPrevDrawerOrder = currentDrawerIndex > 0
  const hasNextDrawerOrder = currentDrawerIndex >= 0 && currentDrawerIndex < orders.length - 1

  const handleNavigateDrawerOrder = async (direction) => {
    if (detailDrawer.loading) return
    const targetIndex = currentDrawerIndex + direction
    if (targetIndex < 0 || targetIndex >= orders.length) return
    await openOrderDetailByRecord(orders[targetIndex])
  }

  const handleCloseOrderDetail = () => {
    setDetailDrawer({ open: false, loading: false, order: null })
  }

  const totalAmountCurrentPage = orders
    .filter((order) => order.status === 'COMPLETED')
    .reduce((sum, order) => sum + Number(order.totalAmount || 0), 0)

  return (
    <>
      {message.text && (
        <div className={`cf-alert ${message.type}`}>
          <span>{message.text}</span>
          <button className="cf-alert-close" onClick={() => setMessage({ text: '', type: '' })}>x</button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
        <div className="cf-card" style={{ borderRadius: 8 }}>
          <div className="cf-card-body">
            <div style={{ color: '#5d6b7a', fontWeight: 600, marginBottom: '0.45rem' }}>Khách hàng theo bộ lọc</div>
            <div style={{ fontSize: '1.9rem', fontWeight: 700, color: '#2f3c4d', lineHeight: 1.1 }}>{filteredCustomerCount}</div>
            <div style={{ fontSize: '0.8rem', color: '#8a97a6', marginTop: '0.35rem' }}>Nếu để trống thì lấy tất cả khách</div>
          </div>
        </div>

        <div className="cf-card" style={{ borderRadius: 8 }}>
          <div className="cf-card-body">
            <div style={{ color: '#5d6b7a', fontWeight: 600, marginBottom: '0.45rem' }}>Tổng số đơn</div>
            <div style={{ fontSize: '1.9rem', fontWeight: 700, color: '#2f3c4d', lineHeight: 1.1 }}>{totalElements}</div>
            <div style={{ fontSize: '0.8rem', color: '#8a97a6', marginTop: '0.35rem' }}>Đơn phù hợp bộ lọc hiện tại</div>
          </div>
        </div>

        <div className="cf-card" style={{ borderRadius: 8 }}>
          <div className="cf-card-body">
            <div style={{ color: '#5d6b7a', fontWeight: 600, marginBottom: '0.45rem' }}>Đơn hoàn thành</div>
            <div style={{ fontSize: '1.9rem', fontWeight: 700, color: '#2f3c4d', lineHeight: 1.1 }}>{completedOrders}</div>
            <div style={{ fontSize: '0.8rem', color: '#8a97a6', marginTop: '0.35rem' }}>Đơn đã giao thành công</div>
          </div>
        </div>

        <div className="cf-card" style={{ borderRadius: 8 }}>
          <div className="cf-card-body">
            <div style={{ color: '#5d6b7a', fontWeight: 600, marginBottom: '0.45rem' }}>Tổng doanh thu</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#2f3c4d', lineHeight: 1.2 }}>{formatCurrency(totalAmountAllOrders)}</div>
            <div style={{ fontSize: '0.8rem', color: '#8a97a6', marginTop: '0.35rem' }}>Đơn hủy: {cancelledOrders}</div>
          </div>
        </div>
      </div>

      <div className="cf-card" style={{ marginBottom: '1rem' }}>
        <div className="cf-card-header">
          <h5>Bộ lọc lịch sử đơn hàng</h5>
        </div>
        <div className="cf-card-body">
          <div style={{ border: '1px solid var(--cf-border)', borderRadius: 8, padding: '0.85rem', marginBottom: '0.9rem', background: '#faf8f6' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 2fr) minmax(150px, 1fr) minmax(150px, 1fr) auto', gap: '0.6rem', alignItems: 'center' }}>
              <input
                className="cf-input"
                placeholder="Nhập tên, email hoặc số điện thoại khách hàng"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleFilterOrders()
                  }
                }}
              />

              <select className="cf-select" value={statusFilter} onChange={(e) => { const v = e.target.value; setStatusFilter(v); loadOrders({ keywordValue: keyword.trim(), statusValue: v }) }}>
                <option value="">Tất cả trạng thái</option>
                {ORDER_STATUSES.filter(Boolean).map((status) => (
                  <option key={status} value={status}>{normalizeStatusLabel(status)}</option>
                ))}
              </select>

              <select className="cf-select" value={size} onChange={(e) => setSize(Number(e.target.value))}>
                <option value={5}>5 / trang</option>
                <option value={10}>10 / trang</option>
                <option value={20}>20 / trang</option>
              </select>

              <button className="cf-btn primary" onClick={handleFilterOrders} disabled={loadingOrders}>
                {loadingOrders ? 'Đang lọc...' : 'Lọc'}
              </button>
            </div>
            <div style={{ marginTop: '0.6rem', color: '#7f8a97', fontSize: '0.82rem' }}>
              Để trống ô khách hàng để xem toàn bộ đơn. Nhập khách hàng để chỉ xem đơn của khách phù hợp.
            </div>
          </div>
        </div>
      </div>

      <div className="cf-card">
        <div className="cf-card-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h5 style={{ margin: 0 }}>Danh sách đơn hàng</h5>
            <p style={{ margin: '0.35rem 0 0', color: 'var(--cf-text-muted)' }}>
              {keyword.trim()
                ? `Đang lọc theo khách hàng: ${keyword.trim()}`
                : 'Đang hiển thị toàn bộ đơn hàng'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="cf-badge role">Số đơn: {totalElements}</span>
            <span className="cf-badge role">Tổng tiền trang này: {formatCurrency(totalAmountCurrentPage)}</span>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="cf-table">
            <thead>
              <tr>
                <th>Đơn hàng</th>
                <th>Khách hàng</th>
                <th>Thanh toán</th>
                <th>Giao hàng</th>
                <th>Trạng thái</th>
                <th>Tổng</th>
                <th>Ngày đặt</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {loadingOrders && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--cf-text-muted)' }}>
                    Đang tải dữ liệu đơn hàng...
                  </td>
                </tr>
              )}

              {!loadingOrders && orders.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--cf-text-muted)' }}>
                    Không có đơn hàng phù hợp.
                  </td>
                </tr>
              )}

              {orders.map((order) => {
                const isReadOnlyStatus = order.status === 'COMPLETED' || order.status === 'CANCELLED'
                return (
                  <tr key={`${order.customerId}-${order.id}`}>
                    <td style={{ fontWeight: 600, color: '#1b7ed6' }}>#{order.orderCode || order.id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{order.customerName || '—'}</div>
                      <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.8rem' }}>{order.customerEmail || '—'}</div>
                    </td>
                    <td>{order.status === 'CANCELLED' ? 'Hoàn lại toàn phần' : 'Đã thanh toán'}</td>
                    <td>{getShipmentLabel(order.status)}</td>
                    <td>
                      {isReadOnlyStatus ? (
                        <span
                          style={{
                            ...getStatusBadgeStyle(order.status),
                            display: 'inline-flex',
                            alignItems: 'center',
                            borderRadius: 999,
                            padding: '0.15rem 0.55rem',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                          }}
                        >
                          {normalizeStatusLabel(order.status)}
                        </span>
                      ) : (
                        <select
                          value={order.status}
                          disabled={updatingOrderId === order.id}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          style={{
                            ...getStatusBadgeStyle(order.status),
                            border: 'none',
                            borderRadius: 999,
                            padding: '0.15rem 0.55rem',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: updatingOrderId === order.id ? 'not-allowed' : 'pointer',
                            outline: 'none',
                            appearance: 'auto',
                          }}
                        >
                          {ORDER_STATUSES.filter(Boolean).map((s) => (
                            <option key={s} value={s}>{normalizeStatusLabel(s)}</option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td>{formatCurrency(order.totalAmount)}</td>
                    <td>{formatDateTime(order.createdAt)}</td>
                    <td>
                      <button className="cf-btn outline sm" onClick={() => handleOpenOrderDetail(order)}>
                        Xem
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="cf-card-body" style={{ borderTop: '1px solid var(--cf-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.9rem' }}>
            Trang {totalPages === 0 ? 0 : currentPage + 1} / {totalPages}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className="cf-btn outline sm"
              onClick={() => setPage((prev) => Math.max(prev - 1, 0))}
              disabled={loadingOrders || currentPage <= 0}
            >
              Trang trước
            </button>
            <button
              className="cf-btn outline sm"
              onClick={() => setPage((prev) => Math.min(prev + 1, Math.max(totalPages - 1, 0)))}
              disabled={loadingOrders || currentPage + 1 >= totalPages}
            >
              Trang sau
            </button>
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
            <div style={{ padding: '1rem 1.1rem', borderBottom: '1px solid var(--cf-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <h5 style={{ margin: 0 }}>Chi tiết đơn hàng</h5>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button
                  className="cf-btn outline sm"
                  onClick={() => handleNavigateDrawerOrder(-1)}
                  disabled={detailDrawer.loading || !hasPrevDrawerOrder}
                >
                  Đơn trước
                </button>
                <button
                  className="cf-btn outline sm"
                  onClick={() => handleNavigateDrawerOrder(1)}
                  disabled={detailDrawer.loading || !hasNextDrawerOrder}
                >
                  Đơn sau
                </button>
                <button className="cf-btn outline sm" onClick={handleCloseOrderDetail}>Đóng</button>
              </div>
            </div>

            <div style={{ padding: '1rem 1.1rem', overflowY: 'auto', flex: 1 }}>
              {detailDrawer.loading && (
                <div style={{ color: 'var(--cf-text-muted)' }}>Đang tải chi tiết đơn hàng...</div>
              )}

              {!detailDrawer.loading && !detailDrawer.order && (
                <div style={{ color: 'var(--cf-text-muted)' }}>Không có dữ liệu chi tiết đơn hàng.</div>
              )}

              {!detailDrawer.loading && detailDrawer.order && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem', marginBottom: '0.9rem' }}>
                    <div style={{ border: '1px solid var(--cf-border)', borderRadius: 10, padding: '0.65rem 0.75rem' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)' }}>Mã đơn</div>
                      <div style={{ fontWeight: 700 }}>{detailDrawer.order.orderCode || `#${detailDrawer.order.id}`}</div>
                    </div>
                    <div style={{ border: '1px solid var(--cf-border)', borderRadius: 10, padding: '0.65rem 0.75rem' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)' }}>Trạng thái</div>
                      <div style={{ fontWeight: 700 }}>{normalizeStatusLabel(detailDrawer.order.status)}</div>
                    </div>
                    <div style={{ border: '1px solid var(--cf-border)', borderRadius: 10, padding: '0.65rem 0.75rem' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)' }}>Khách hàng</div>
                      <div style={{ fontWeight: 700 }}>{detailDrawer.order.customerName || '—'}</div>
                      <div style={{ color: 'var(--cf-text-muted)', fontSize: '0.8rem' }}>{detailDrawer.order.customerEmail || '—'}</div>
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
    </>
  )
}

export default CustomerOrderHistoryManagement
