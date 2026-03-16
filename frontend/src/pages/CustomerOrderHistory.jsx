import { Fragment, useEffect, useState } from 'react'
import { getMyOrderHistory } from '../services/customerApi'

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

function CustomerOrderHistory() {
  const [statusFilter, setStatusFilter] = useState('')
  const [size, setSize] = useState(10)
  const [pageData, setPageData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState({ text: '', type: '' })
  const [expandedOrderId, setExpandedOrderId] = useState(null)

  const page = pageData?.number || 0
  const totalPages = pageData?.totalPages || 0
  const totalElements = pageData?.totalElements || 0
  const orders = pageData?.content || []

  const fetchOrders = async (targetPage = 0, targetSize = size, targetStatus = statusFilter) => {
    setLoading(true)
    setMessage({ text: '', type: '' })

    try {
      const result = await getMyOrderHistory({
        status: targetStatus || undefined,
        page: targetPage,
        size: targetSize,
      })
      setPageData(result)
      setExpandedOrderId(null)
    } catch (err) {
      setMessage({ text: err.response?.data?.message || 'Không thể tải lịch sử đơn hàng.', type: 'danger' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders(0, size, statusFilter)
  }, [])

  const totalSpent = orders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0)

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', paddingTop: '6rem', paddingBottom: '1rem' }}>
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
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ minWidth: 210 }}
          >
            <option value="">Tất cả trạng thái</option>
            {ORDER_STATUSES.filter(Boolean).map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>

          <select
            className="cf-select"
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          >
            <option value={5}>5 / trang</option>
            <option value={10}>10 / trang</option>
            <option value={20}>20 / trang</option>
          </select>

          <button
            className="cf-btn primary"
            onClick={() => fetchOrders(0, size, statusFilter)}
            disabled={loading}
          >
            {loading ? 'Đang tải...' : 'Lọc đơn hàng'}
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
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {!loading && orders.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--cf-text-muted)' }}>
                    Chưa có đơn hàng nào.
                  </td>
                </tr>
              )}

              {orders.map((order) => {
                const isExpanded = expandedOrderId === order.id
                return (
                  <Fragment key={order.id}>
                    <tr>
                      <td style={{ fontWeight: 600 }}>{order.orderCode || `#${order.id}`}</td>
                      <td><span className="cf-badge role">{order.status || '—'}</span></td>
                      <td>{formatCurrency(order.totalAmount)}</td>
                      <td>{order.note || '—'}</td>
                      <td>{formatDateTime(order.createdAt)}</td>
                      <td>{order.items?.length || 0}</td>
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
            <button className="cf-btn outline sm" onClick={() => fetchOrders(page - 1, size, statusFilter)} disabled={loading || page <= 0}>Trang trước</button>
            <button className="cf-btn outline sm" onClick={() => fetchOrders(page + 1, size, statusFilter)} disabled={loading || page + 1 >= totalPages}>Trang sau</button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CustomerOrderHistory
