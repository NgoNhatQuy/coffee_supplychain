import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getAuth, clearAuth, getRefreshToken } from '../services/authStorage'
import { logoutRequest } from '../services/authApi'
import { LuLayoutDashboard, LuUsers, LuShieldCheck, LuSettings, LuLogOut, LuBell, LuMenu, LuCoffee, LuClipboardList, LuMedal, LuBox } from 'react-icons/lu'

function AdminLayout({ children, title }) {
  const location = useLocation()
  const navigate = useNavigate()
  const auth = getAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const user = auth?.user || {}
  const roles = user.roles || []
  const isAdmin = roles.includes('ROLE_ADMIN')
  const isAdminOrManager = roles.some((role) => ['ROLE_ADMIN', 'ROLE_MANAGER'].includes(role))
  const isBackOffice = roles.some((role) => ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF'].includes(role))
  const isCustomer = roles.some((role) => ['ROLE_CUSTOMER', 'ROLE_USER'].includes(role))
  const initials = (user.fullName || user.email || '?').charAt(0).toUpperCase()

  const handleLogout = async () => {
    const refreshToken = getRefreshToken()
    if (refreshToken) {
      await logoutRequest(refreshToken)
    }
    clearAuth()
    navigate('/login')
  }

  const isActive = (path) => location.pathname === path ? 'active' : ''

  const closeSidebar = () => setSidebarOpen(false)

  return (
    <div className="admin-layout">
      {/* Mobile overlay */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}

      {/* ── Sidebar ── */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
         {isBackOffice && (
        <a href='/login' style={{ textDecoration: 'none' }}>
        <div className="sidebar-brand">

          <div className="sidebar-brand-icon"><LuCoffee size={18} /></div>
          <span className="sidebar-brand-text">CoffeeFC</span>
         
        </div>
        </a>
         )} 
         {!isBackOffice && (
        <a href='/' style={{ textDecoration: 'none' }}>
        <div className="sidebar-brand">

          <div className="sidebar-brand-icon"><LuCoffee size={18} /></div>
          <span className="sidebar-brand-text">CoffeeFC</span>
         
        </div>
        </a>
         )} 
        <div className="sidebar-profile">
          <div className="sidebar-avatar">{initials}</div>
          <div className="sidebar-profile-info">
            <div className="sidebar-profile-name">{user.fullName || user.email}</div>
            <div className="sidebar-profile-role">
              {roles.length > 0 ? roles.join(', ') : 'Member'}
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-title">Menu chính</div>
          
          <Link to="/admin/home" className={`sidebar-link ${isActive('/admin/home')}`} onClick={closeSidebar}>
            <span className="sidebar-link-icon"><LuLayoutDashboard size={18} /></span>
            {isAdmin ? 'Dashboard' : 'Trang chủ'}
          </Link>
         
          {isBackOffice && (
            <>
              <div className="sidebar-section-title">Khách hàng</div>
              <Link
                to="/admin/customer-orders"
                className={`sidebar-link ${isActive('/admin/customer-orders')}`}
                onClick={closeSidebar}
              >
                <span className="sidebar-link-icon"><LuClipboardList size={18} /></span>
                Lịch sử đơn hàng
              </Link>
              <Link
                to="/admin/customers"
                className={`sidebar-link ${isActive('/admin/customers')}`}
                onClick={closeSidebar}
              >
                <span className="sidebar-link-icon"><LuUsers size={18} /></span>
                Quản lý khách hàng
              </Link>
            </>
          )}

          {isBackOffice && (
            <>
              <div className="sidebar-section-title">Hàng hóa</div>
              <Link
                to="/admin/categories"
                className={`sidebar-link ${isActive('/admin/categories')}`}
                onClick={closeSidebar}
              >
                <span className="sidebar-link-icon"><LuBox size={18} /></span>
                Quản lý danh mục
              </Link>
              <Link
                to="/admin/products"
                className={`sidebar-link ${isActive('/admin/products')}`}
                onClick={closeSidebar}
              >
                <span className="sidebar-link-icon"><LuBox size={18} /></span>
                Quản lý sản phẩm
              </Link>
            </>
          )}

          {isAdminOrManager && (
            <>
              <div className="sidebar-section-title">Quản trị</div>
              <Link to="/admin/users" className={`sidebar-link ${isActive('/admin/users')}`} onClick={closeSidebar}>
                <span className="sidebar-link-icon"><LuUsers size={18} /></span>
                Quản lý User
              </Link>
              {isAdmin && (
                <Link to="/admin/roles" className={`sidebar-link ${isActive('/admin/roles')}`} onClick={closeSidebar}>
                  <span className="sidebar-link-icon"><LuShieldCheck size={18} /></span>
                  Vai trò & Phân quyền
                </Link>
              )}
            </>
          )}

          <div className="sidebar-section-title">Tài khoản</div>
          <Link to="/profile" className={`sidebar-link ${isActive('/profile')}`} onClick={closeSidebar}>
            <span className="sidebar-link-icon"><LuSettings size={18} /></span>
            Cài đặt tài khoản
          </Link>
          {isCustomer && (
            <>
              <Link to="/my-orders" className={`sidebar-link ${isActive('/my-orders')}`} onClick={closeSidebar}>
                <span className="sidebar-link-icon"><LuClipboardList size={18} /></span>
                Lịch sử đơn hàng
              </Link>
              <Link to="/my-loyalty" className={`sidebar-link ${isActive('/my-loyalty')}`} onClick={closeSidebar}>
                <span className="sidebar-link-icon"><LuMedal size={18} /></span>
                Điểm loyalty của tôi
              </Link>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-logout-btn" onClick={handleLogout}>
            <LuLogOut size={16} /> Đăng xuất
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="admin-main">
        <header className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <LuMenu size={22} />
            </button>
            <h1 className="topbar-title">{title || 'Dashboard'}</h1>
          </div>
          <div className="topbar-actions">
            <button className="topbar-btn" title="Thông báo"><LuBell size={18} /></button>
          </div>
        </header>

        <div className="admin-content">
          {children}
        </div>
      </div>
    </div>
  )
}

export default AdminLayout
