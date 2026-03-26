import { Navigate, Route, Routes } from 'react-router-dom'
import Login from '../pages/Login'
import Home from '../pages/Home'
import UserHome from '../pages/UserHome'
import Cart from '../pages/Cart'
import Checkout from '../pages/Checkout'
import Profile from '../pages/Profile'
import MyLoyalty from '../pages/MyLoyalty'
import CategoryList from '../pages/CategoryList'
import ProductList from '../pages/ProductList'
import ProductDetail from '../pages/ProductDetail'
import ProductForm from '../pages/ProductForm'
import UserManagement from '../pages/admin/UserManagement'
import RoleManagement from '../pages/admin/RoleManagement'
import ResetPassword from '../pages/ResetPassword'
import VerifyEmail from '../pages/VerifyEmail'
import CustomerOrderHistory from '../pages/CustomerOrderHistory'
import CustomerPointsAdjustment from '../pages/admin/CustomerPointsAdjustment'
import ProtectedRoute from '../components/ProtectedRoute'
import AdminRoute from '../components/AdminRoute'
import AdminLayout from '../components/AdminLayout'
import UserLayout from '../components/UserLayout'
import CustomerOrderHistoryManagement from '../pages/admin/CustomerOrderHistoryManagement'
import CustomerServiceManagement from '../pages/admin/CustomerServiceManagement'
import PromotionManagement from '../pages/admin/PromotionManagement'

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
            fallbackPath="/admin/customer-points-adjustment"
          >
            <AdminLayout title="Điểm loyalty">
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
        path="/admin/promotions"    
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
            <AdminLayout title="Quản lý khuyến mãi">
              <PromotionManagement />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/customer-points-adjustment"
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
            <AdminLayout title="Quản lý Loyalty">
              <CustomerPointsAdjustment />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/categories"
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
            <AdminLayout title="Quản lý danh mục">
              <CategoryList />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/products"
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
            <AdminLayout title="Quản lý sản phẩm">
              <ProductList />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/products/create"
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
            <AdminLayout title="Tạo sản phẩm">
              <ProductForm />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/products/:id"
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
            <AdminLayout title="Chi tiết sản phẩm">
              <ProductDetail />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/products/:id/edit"
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
            <AdminLayout title="Chỉnh sửa sản phẩm">
              <ProductForm />
            </AdminLayout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/customers"
        element={
          <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
            <AdminLayout title="Customer Service">
              <CustomerServiceManagement />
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
        <Route
          path="/cart"
          element={
            <ProtectedRoute>
              <Cart />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />

    </Routes>
  )
}

export default AppRouter