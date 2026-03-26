import React, { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import cartApi from '../services/cartApi'
import './UserHome.css'

function Cart() {
  const navigate = useNavigate()
  const items = cartApi.getLocalCart()

  const total = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0),
    [items],
  )

  return (
    <div className="customer-home" style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 760, marginTop: '0.5rem' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '0.4rem' }}>Giỏ hàng</h2>
        <p style={{ textAlign: 'center', color: '#7c6a58', marginBottom: '1rem' }}>
          Xem lại sản phẩm trước khi thanh toán.
        </p>

        <div
          style={{
            border: '1px solid #e6d5c6',
            borderRadius: 14,
            background: '#fffdfb',
            padding: '1rem',
            display: 'grid',
            gap: '0.75rem',
            boxShadow: '0 10px 24px rgba(70, 40, 18, 0.08)',
          }}
        >
        {items.length === 0 && (
          <div className="alert alert-info">Giỏ hàng đang trống. Hãy chọn sản phẩm ở trang chủ.</div>
        )}

        {items.map((item) => (
          <div
            key={item.id}
            style={{
              border: '1px solid #e6d5c6',
              borderRadius: 10,
              padding: '0.85rem 1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#fff',
            }}
          >
            <div>
              <strong>{item.name}</strong>
              <div style={{ color: '#7c6a58', marginTop: '0.25rem' }}>Số lượng: {item.quantity}</div>
            </div>
            <strong>{new Intl.NumberFormat('vi-VN').format(item.price * item.quantity)} VND</strong>
          </div>
        ))}

        <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>Tạm tính</strong>
          <strong>{new Intl.NumberFormat('vi-VN').format(total)} VND</strong>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.5rem', justifyContent: 'center' }}>
          <button
            className="btn btn-dark"
            onClick={() => navigate('/checkout', { state: { items } })}
            disabled={items.length === 0}
          >
            Thanh toán ngay
          </button>
          <button className="btn btn-outline-secondary" onClick={() => navigate('/user-home')}>
            Tiếp tục mua
          </button>
        </div>
        </div>
      </div>
    </div>
  )
}

export default Cart
