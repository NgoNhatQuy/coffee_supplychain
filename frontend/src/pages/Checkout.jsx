import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { validateCoupon } from '../services/engagementApi'
import { getAuth } from '../services/authStorage'
import { getMyLoyalty } from '../services/customerApi'

const formatMoney = (value) => new Intl.NumberFormat('vi-VN').format(Number(value || 0))

const getDiscountAmount = (coupon, subtotal, shippingFee) => {
  if (!coupon?.valid) return 0

  const type = String(coupon.discount_type || '').toUpperCase()
  const value = Number(coupon.discount_value || 0)

  if (type === 'PERCENTAGE_DISCOUNT') {
    return Math.min(subtotal, Math.max(0, (subtotal * value) / 100))
  }

  if (type === 'FIXED_AMOUNT' || type === 'FIXED_DISCOUNT') {
    return Math.min(subtotal, Math.max(0, value))
  }

  if (type === 'FREE_SHIPPING') {
    return Math.min(shippingFee, Math.max(0, shippingFee))
  }

  return 0
}

function Checkout() {
  const navigate = useNavigate()
  const location = useLocation()

  const items = useMemo(() => {
    const fromState = location.state?.items
    if (Array.isArray(fromState) && fromState.length > 0) {
      return fromState
    }
    return []
  }, [location.state])

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    address: '',
    note: '',
    paymentMethod: 'COD',
  })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')
  const [couponCode, setCouponCode] = useState('')
  const [couponChecking, setCouponChecking] = useState(false)
  const [couponError, setCouponError] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [loyaltyPercent, setLoyaltyPercent] = useState(0)

  const subtotal = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0)
  const shippingFee = subtotal > 0 ? 15000 : 0
  const loyaltyDiscount = Math.min(subtotal, Math.max(0, (subtotal * Number(loyaltyPercent || 0)) / 100))
  const couponDiscount = getDiscountAmount(appliedCoupon, subtotal, shippingFee)
  const total = Math.max(0, subtotal + shippingFee - loyaltyDiscount - couponDiscount)

  useEffect(() => {
    let active = true

    const loadLoyalty = async () => {
      try {
        const data = await getMyLoyalty()
        if (!active) return
        setLoyaltyPercent(Number(data?.discountPercent || 0))
      } catch {
        if (active) {
          setLoyaltyPercent(0)
        }
      }
    }

    loadLoyalty()
    return () => {
      active = false
    }
  }, [])

  const onChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!items.length) return

    if (!form.fullName || !form.phone || !form.address) {
      return
    }

    try {
      setSubmitting(true)

      // Placeholder submit for checkout UI flow.
      await new Promise((resolve) => setTimeout(resolve, 500))

      setSuccess('Đặt hàng thành công. Chúng tôi sẽ liên hệ xác nhận sớm nhất.')
      setTimeout(() => navigate('/my-orders'), 900)
    } finally {
      setSubmitting(false)
    }
  }

  const onApplyCoupon = async () => {
    const code = couponCode.trim()
    if (!code) return

    const auth = getAuth()
    const rawCustomerId = auth?.user?.customerId ?? auth?.user?.id
    const parsedCustomerId = Number(rawCustomerId)
    const customerId = Number.isFinite(parsedCustomerId) ? parsedCustomerId : null

    try {
      setCouponChecking(true)
      setCouponError('')

      const result = await validateCoupon({
        code,
        customer_id: customerId,
        order_amount: subtotal,
      })

      setAppliedCoupon(result)
    } catch (err) {
      setAppliedCoupon(null)
      setCouponError(err?.response?.data?.message || 'Coupon không hợp lệ hoặc chưa đủ điều kiện áp dụng.')
    } finally {
      setCouponChecking(false)
    }
  }

  const onRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponCode('')
    setCouponError('')
  }

  if (!items.length) {
    return (
      <div className="container py-4">
        <h2>Checkout</h2>
        <p>Chưa có sản phẩm để thanh toán.</p>
        <button className="btn btn-dark" onClick={() => navigate('/cart')}>
          Quay lại giỏ hàng
        </button>
      </div>
    )
  }

  return (
    <div className="container py-4" style={{ maxWidth: 980 }}>
      <h2 className="mb-3">Checkout sản phẩm</h2>

      {success && <div className="alert alert-success">{success}</div>}

      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <div className="card shadow-sm">
            <div className="card-body">
              <h5 className="card-title">Thông tin nhận hàng</h5>
              <form onSubmit={onSubmit}>
                <div className="mb-3">
                  <label className="form-label">Họ và tên</label>
                  <input className="form-control" name="fullName" value={form.fullName} onChange={onChange} required />
                </div>

                <div className="mb-3">
                  <label className="form-label">Số điện thoại</label>
                  <input className="form-control" name="phone" value={form.phone} onChange={onChange} required />
                </div>

                <div className="mb-3">
                  <label className="form-label">Địa chỉ giao hàng</label>
                  <textarea className="form-control" name="address" rows="3" value={form.address} onChange={onChange} required />
                </div>

                <div className="mb-3">
                  <label className="form-label">Ghi chú</label>
                  <textarea className="form-control" name="note" rows="2" value={form.note} onChange={onChange} />
                </div>

                <div className="mb-3">
                  <label className="form-label">Phương thức thanh toán</label>
                  <select className="form-select" name="paymentMethod" value={form.paymentMethod} onChange={onChange}>
                    <option value="COD">Thanh toán khi nhận hàng (COD)</option>
                    <option value="BANK">Chuyển khoản ngân hàng</option>
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label">Mã coupon</label>
                  <div className="d-flex gap-2">
                    <input
                      className="form-control"
                      placeholder="Nhập mã giảm giá"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-dark"
                      onClick={onApplyCoupon}
                      disabled={couponChecking || !couponCode.trim()}
                    >
                      {couponChecking ? 'Đang kiểm tra...' : 'Áp dụng'}
                    </button>
                  </div>
                  {couponError && <div className="text-danger mt-2" style={{ fontSize: '0.9rem' }}>{couponError}</div>}
                  {appliedCoupon?.valid && (
                    <div className="alert alert-success mt-2 mb-0 py-2 d-flex justify-content-between align-items-center">
                      <span>
                        Coupon hợp lệ: <strong>{appliedCoupon.code}</strong>
                      </span>
                      <button type="button" className="btn btn-sm btn-outline-success" onClick={onRemoveCoupon}>
                        Bỏ mã
                      </button>
                    </div>
                  )}
                </div>

                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-dark" disabled={submitting}>
                    {submitting ? 'Đang xử lý...' : 'Xác nhận đặt hàng'}
                  </button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => navigate('/cart')}>
                    Quay lại giỏ hàng
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="card shadow-sm">
            <div className="card-body">
              <h5 className="card-title">Tóm tắt đơn hàng</h5>

              <div style={{ display: 'grid', gap: '0.65rem' }}>
                {items.map((item) => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{item.name}</div>
                      <div style={{ color: '#6c757d', fontSize: '0.9rem' }}>SL: {item.quantity || 1}</div>
                    </div>
                    <strong>{formatMoney(Number(item.price || 0) * Number(item.quantity || 1))} VND</strong>
                  </div>
                ))}
              </div>

              <hr />

              <div className="d-flex justify-content-between mb-2">
                <span>Tạm tính</span>
                <strong>{formatMoney(subtotal)} VND</strong>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span>Phí vận chuyển</span>
                <strong>{formatMoney(shippingFee)} VND</strong>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span>Ưu đãi loyalty ({Number(loyaltyPercent || 0)}%)</span>
                <strong className={loyaltyDiscount > 0 ? 'text-success' : ''}>- {formatMoney(loyaltyDiscount)} VND</strong>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span>Giảm giá coupon</span>
                <strong className={couponDiscount > 0 ? 'text-success' : ''}>- {formatMoney(couponDiscount)} VND</strong>
              </div>
              <div className="d-flex justify-content-between fs-5">
                <span>Tổng cộng</span>
                <strong>{formatMoney(total)} VND</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Checkout
