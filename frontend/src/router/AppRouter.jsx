import { Route, Routes } from 'react-router-dom'
import Login from '../pages/Login'
import Home from '../pages/Home'
import UserHome from '../pages/UserHome'
import Profile from '../pages/Profile'
import UserManagement from '../pages/admin/UserManagement'
import RoleManagement from '../pages/admin/RoleManagement'
import ResetPassword from '../pages/ResetPassword'
import VerifyEmail from '../pages/VerifyEmail'
import CustomerOrderHistory from '../pages/CustomerOrderHistory'
import MyLoyalty from '../pages/MyLoyalty'
import ProtectedRoute from '../components/ProtectedRoute'
import AdminRoute from '../components/AdminRoute'
import AdminLayout from '../components/AdminLayout'
import UserLayout from '../components/UserLayout'
import CustomerOrderHistoryManagement from '../pages/admin/CustomerOrderHistoryManagement'
import CustomerServiceManagement from '../pages/admin/CustomerServiceManagement'
import CustomerPointsAdjustment from '../pages/admin/CustomerPointsAdjustment'

function AppRouter() {
  return (
    <Routes>
      <Route
        path="/admin/home"
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
            <AdminLayout title="Dashboard">
              <Home />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <AdminLayout title="Cài đặt tài khoản">
              <Profile />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-orders"
        element={
          <AdminRoute
            allowedRoles={['ROLE_CUSTOMER', 'ROLE_USER']}
            fallbackPath="/admin/customer-orders"
          >
            <AdminLayout title="Lịch sử đơn hàng">
              <CustomerOrderHistory />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/my-loyalty"
        element={
          <AdminRoute
            allowedRoles={['ROLE_CUSTOMER', 'ROLE_USER']}
            fallbackPath="/admin/customer-orders"
          >
            <AdminLayout title="Điểm tích lũy & hạng thành viên">
              <MyLoyalty />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <AdminRoute>
            <AdminLayout title="Quản lý thành viên">
              <UserManagement />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/roles"
        element={
          <AdminRoute>
            <AdminLayout title="Vai trò & Phân quyền">
              <RoleManagement />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/customer-orders"
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
            <AdminLayout title="Lịch sử đơn hàng khách hàng">
              <CustomerOrderHistoryManagement />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/customers"
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
            <AdminLayout title="Quản lý khách hàng">
              <CustomerServiceManagement />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/customer-points-adjustment"
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
            <AdminLayout title="Điều chỉnh điểm khách hàng">
              <CustomerPointsAdjustment />
            </AdminLayout>
          </AdminRoute>
        }
      />

      <Route element={<UserLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/" element={<UserHome />} />
        <Route path="/user-home" element={<UserHome />} />
      </Route>

    </Routes>
  )
}

export default AppRouter