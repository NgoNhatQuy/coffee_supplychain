import { useState, useEffect } from 'react'
import { getAuth } from '../services/authStorage'
import { getAllUsers } from '../services/userApi'
import { getAllRoles } from '../services/roleApi'
import { LuUsers, LuUserCheck, LuLock, LuShield, LuCoffee } from 'react-icons/lu'
import ProductShowcase from '../components/ProductShowcase'
import './Home.css'

function Home() {
  const auth = getAuth()
  const user = auth?.user || {}
  const isAdmin = (user.roles || []).includes('ROLE_ADMIN')

  const [stats, setStats] = useState({ users: 0, active: 0, locked: 0, roles: 0 })

  const handleAddToCart = (product) => {
    console.log('Added to cart:', product)
    alert(`Đã thêm "${product.name}" vào giỏ hàng!`)
  }

  useEffect(() => {
    if (isAdmin) {
      Promise.all([getAllUsers(), getAllRoles()])
        .then(([users, roles]) => {
          const list = users || []
          setStats({
            users: list.length,
            active: list.filter((u) => u.isActive).length,
            locked: list.filter((u) => !u.isActive).length,
            roles: (roles || []).length,
          })
        })
        .catch(() => {})
    }
  }, [isAdmin])

  // Admin Dashboard
  if (isAdmin) {
    return (
      <>
        {/* Welcome */}
        <div className="cf-card" style={{ marginBottom: '1.5rem' }}>
          <div className="cf-card-body" style={{ padding: '1.5rem' }}>
            <h3 style={{ margin: 0, fontWeight: 700, color: 'var(--cf-text)' }}>
              Xin chào, {user.fullName || user.email || 'bạn'}
            </h3>
            <p style={{ margin: '0.5rem 0 0', color: 'var(--cf-text-muted)' }}>
              Chào mừng bạn quay trở lại CoffeeFC Dashboard.
            </p>
          </div>
        </div>

        {/* Stats (admin only) */}
        {isAdmin && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="stat-card">
              <div className="stat-icon primary"><LuUsers size={22} /></div>
              <div className="stat-info">
                <h3>{stats.users}</h3>
                <p>Tổng thành viên</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon success"><LuUserCheck size={22} /></div>
              <div className="stat-info">
                <h3>{stats.active}</h3>
                <p>Đang hoạt động</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon danger"><LuLock size={22} /></div>
              <div className="stat-info">
                <h3>{stats.locked}</h3>
                <p>Đã bị khóa</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon info"><LuShield size={22} /></div>
              <div className="stat-info">
                <h3>{stats.roles}</h3>
                <p>Vai trò</p>
              </div>
            </div>
          </div>
        )}

        {/* Account Info */}
        <div className="cf-card">
          <div className="cf-card-header">
            <h5>Thông tin tài khoản</h5>
          </div>
          <div className="cf-card-body">
            <table className="cf-table">
              <tbody>
                <tr>
                  <td style={{ fontWeight: 600, width: '160px' }}>Email</td>
                  <td>{user.email || '—'}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600 }}>Họ tên</td>
                  <td>{user.fullName || '—'}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600 }}>Vai trò</td>
                  <td>
                    {(user.roles || []).map((r) => (
                      <span key={r} className="cf-badge role" style={{ marginRight: '0.5rem' }}>{r}</span>
                    ))}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </>
    )
  }

  // Customer Home Page
  return (
    <div className="customer-home">
      {/* Hero Banner */}
      <div className="hero-banner">
        <div className="hero-content">
          <LuCoffee size={48} className="hero-icon" />
          <h1>Chào mừng đến CoffeeFC</h1>
          <p>Khám phá bộ sưu tập cà phê tuyệt vời nhất của chúng tôi</p>
        </div>
      </div>

      {/* Products Section */}
      <ProductShowcase onAddToCart={handleAddToCart} />
    </div>
  )
}

export default Home
