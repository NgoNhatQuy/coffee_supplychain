import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getAuth, clearAuth, getRefreshToken } from "../services/authStorage";
import { logoutRequest } from "../services/authApi";
import {
  LuLayoutDashboard,
  LuUsers,
  LuShieldCheck,
  LuSettings,
  LuLogOut,
  LuBell,
  LuMenu,
  LuCoffee,
  LuClipboardList,
  LuMedal,
  LuStar,
  LuBox,
  LuChevronsLeft,
  LuChevronsRight,
  LuListOrdered,
  LuUserPlus,
} from "react-icons/lu";
import "bootstrap-icons/font/bootstrap-icons.css";

function AdminLayout({ children, title }) {
  const location = useLocation();
  const navigate = useNavigate();
  const auth = getAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSidebarCompact, setIsSidebarCompact] = useState(
    () => localStorage.getItem("cf-sidebar-compact") === "true",
  );

  const user = auth?.user || {};
  const roles = user.roles || [];

  const isAdmin = roles.includes("ROLE_ADMIN");
  const isAdminOrManager = roles.some((r) =>
    ["ROLE_ADMIN", "ROLE_MANAGER"].includes(r),
  );
  const isBackOffice = roles.some((r) =>
    ["ROLE_ADMIN", "ROLE_MANAGER", "ROLE_STAFF"].includes(r),
  );
  const isCustomer = roles.some((r) =>
    ["ROLE_CUSTOMER", "ROLE_USER"].includes(r),
  );
  const isUser = roles.includes("ROLE_USER");

  const initials = (user.fullName || user.email || "?").charAt(0).toUpperCase();

  const handleLogout = async () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      await logoutRequest(refreshToken);
    }
    clearAuth();
    navigate("/login");
  };

  const isActive = (path) => (location.pathname === path ? "active" : "");

  const closeSidebar = () => setSidebarOpen(false);

  const toggleSidebarCompact = () => {
    setIsSidebarCompact((prev) => {
      const next = !prev;
      localStorage.setItem("cf-sidebar-compact", String(next));
      return next;
    });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => setSidebarOpen(false), 0);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    if (window.innerWidth <= 991) {
      document.body.style.overflow =
        sidebarOpen && !isSidebarCompact ? "hidden" : "";
    } else {
      document.body.style.overflow = "";
    }
    return () => (document.body.style.overflow = "");
  }, [sidebarOpen, isSidebarCompact]);

  return (
    <div className="admin-layout">
      {/* overlay */}
      {sidebarOpen && !isSidebarCompact && (
        <div className="sidebar-overlay" onClick={closeSidebar} />
      )}

      {/* SIDEBAR */}
      <aside
        className={`admin-sidebar ${sidebarOpen ? "open" : ""} ${isSidebarCompact ? "compact" : ""}`}
      >
        <Link
          to={isBackOffice ? "/admin/home" : "/"}
          style={{ textDecoration: "none" }}
        >
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon">
              <LuCoffee size={18} />
            </div>
            <span className="sidebar-brand-text">CoffeeFC</span>
          </div>
        </Link>
        {/* profile */}
        <div className="sidebar-profile">
          <div className="sidebar-avatar">{initials}</div>
          <div className="sidebar-profile-info">
            <div className="sidebar-profile-name">
              {user.fullName || user.email}
            </div>
            <div className="sidebar-profile-role">
              {roles.length ? roles.join(", ") : "Member"}
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {/* DASHBOARD */}
          <div className="sidebar-section-title">Menu chính</div>
          <Link
            to="/admin/home"
            className={`sidebar-link ${isActive("/admin/home")}`}
          >
            <LuLayoutDashboard size={18} className="sidebar-link-icon" />
            <span className="sidebar-link-label">
              {isAdmin ? "Dashboard" : "Trang chủ"}
            </span>
          </Link>

          {/* CUSTOMER */}
          {isBackOffice && (
            <>
              <div className="sidebar-section-title">Khách hàng</div>
              {isAdmin && (
                <Link
                  to="/admin/customers"
                  className={`sidebar-link ${isActive("/admin/customers")}`}
                >
                  <LuUserPlus size={18} className="sidebar-link-icon" />{" "}
                  <span className="sidebar-link-label">Quản lý khách hàng</span>
                </Link>
              )}
              <Link
                to="/admin/customer-orders"
                className={`sidebar-link ${isActive("/admin/customer-orders")}`}
              >
                <LuListOrdered size={18} className="sidebar-link-icon" />{" "}
                <span className="sidebar-link-label">Quản lý đơn hàng</span>
              </Link>
              <Link
                to="/admin/customer-points-adjustment"
                className={`sidebar-link ${isActive("/admin/customer-points-adjustment")}`}
              >
                <LuStar size={18} className="sidebar-link-icon" />{" "}
                <span className="sidebar-link-label">Quản lý Loyalty</span>
              </Link>

              <div className="sidebar-section-title">
                Dịch Vụ Kết Nối Khách Hàng
              </div>
              <Link
                to="/admin/promotions"
                className={`sidebar-link ${isActive("/admin/promotions")}`}
                
                onClick={closeSidebar}
              >
                <LuBell size={18} className="sidebar-link-icon" />{" "}
                <span className="sidebar-link-label">Ưu Đãi & Quà Tặng</span>
                
              </Link>
            </>
          )}

          {/* PRODUCT */}
          {isBackOffice && (
            <>
              <div className="sidebar-section-title">Hàng hóa</div>
              <Link
                to="/admin/categories"
                className={`sidebar-link ${isActive("/admin/categories")}`}
              >
                <LuBox size={18} className="sidebar-link-icon" />{" "}
                <span className="sidebar-link-label">Quản lý danh mục</span>
              </Link>
              <Link
                to="/admin/products"
                className={`sidebar-link ${isActive("/admin/products")}`}
              >
                <LuCoffee size={18} className="sidebar-link-icon" />{" "}
                <span className="sidebar-link-label">Quản lý sản phẩm</span>
              </Link>
            </>
          )}

          {/* ADMIN */}
          {isAdminOrManager && (
            <>
              <div className="sidebar-section-title">Quản trị</div>

              {isAdmin && (
                <Link
                  to="/admin/users"
                  className={`sidebar-link ${isActive("/admin/users")}`}
                >
                  <LuUsers size={18} className="sidebar-link-icon" />{" "}
                  <span className="sidebar-link-label">Quản lý User</span>
                </Link>
              )}

              {isAdmin && (
                <Link
                  to="/admin/roles"
                  className={`sidebar-link ${isActive("/admin/roles")}`}
                >
                  <LuShieldCheck size={18} className="sidebar-link-icon" />{" "}
                  <span className="sidebar-link-label">
                    Vai trò & Phân quyền
                  </span>
                </Link>
              )}
            </>
          )}

          {/* ACCOUNT */}
          <div className="sidebar-section-title">Tài khoản</div>
          <Link
            to="/profile"
            className={`sidebar-link ${isActive("/profile")}`}
          >
            <LuSettings size={18} className="sidebar-link-icon" />{" "}
            <span className="sidebar-link-label">Cài đặt tài khoản</span>
          </Link>

          {isUser && (
            <Link
              to="/my-orders"
              className={`sidebar-link ${isActive("/my-orders")}`}
            >
              <LuClipboardList size={18} className="sidebar-link-icon" />{" "}
              <span className="sidebar-link-label">Lịch sử đơn hàng</span>
            </Link>
          )}

          {isCustomer && (
            <Link
              to="/my-loyalty"
              className={`sidebar-link ${isActive("/my-loyalty")}`}
            >
              <LuMedal size={18} className="sidebar-link-icon" />{" "}
              <span className="sidebar-link-label">Điểm loyalty</span>
            </Link>
          )}
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-logout-btn" onClick={handleLogout}>
            <LuLogOut size={16} /> <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <div
        className={`admin-main ${isSidebarCompact ? "sidebar-compact" : ""}`}
      >
        <header className="admin-topbar">
          <div className="topbar-actions">
            <button className="topbar-btn" onClick={toggleSidebarCompact}>
              {isSidebarCompact ? <LuChevronsRight /> : <LuChevronsLeft />}
            </button>

            <h1 className="topbar-title">{title || "Dashboard"}</h1>
          </div>

          <button className="topbar-btn" type="button" aria-label="Thông báo">
            <LuBell size={18} />
          </button>
        </header>

        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}

export default AdminLayout;
