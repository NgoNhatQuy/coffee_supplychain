import { Route, Routes } from 'react-router-dom'
import Login from '../pages/Login'
import Home from '../pages/Home'
import UserHome from '../pages/UserHome'
import Profile from '../pages/Profile'
import UserManagement from '../pages/admin/UserManagement'
import RoleManagement from '../pages/admin/RoleManagement'
import ResetPassword from '../pages/ResetPassword'
import VerifyEmail from '../pages/VerifyEmail'
import ProtectedRoute from '../components/ProtectedRoute'
import AdminRoute from '../components/AdminRoute'
import AdminLayout from '../components/AdminLayout'
import UserLayout from '../components/UserLayout'

function AppRouter() {
  return (
    <Routes>
      <Route
        path="/admin/home"
        element={
          <AdminRoute>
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