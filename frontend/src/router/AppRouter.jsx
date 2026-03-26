import { Route, Routes } from 'react-router-dom'

import Login from '../pages/Login'
import Home from '../pages/Home'
import UserHome from '../pages/UserHome'
import Profile from '../pages/Profile'
import ResetPassword from '../pages/ResetPassword'
import VerifyEmail from '../pages/VerifyEmail'

import UserManagement from '../pages/admin/UserManagement'
import RoleManagement from '../pages/admin/RoleManagement'
import CustomerServiceManagement from '../pages/admin/CustomerServiceManagement'
import CustomerPointsAdjustment from '../pages/admin/CustomerPointsAdjustment'
import PromotionManagement from '../pages/admin/PromotionManagement'

import CustomerOrderHistory from '../pages/CustomerOrderHistory'
import MyLoyalty from '../pages/MyLoyalty'

import CategoryList from '../pages/CategoryList'
import ProductList from '../pages/ProductList'
import ProductForm from '../pages/ProductForm'
import ProductDetail from '../pages/ProductDetail'

import ProtectedRoute from '../components/ProtectedRoute'
import AdminRoute from '../components/AdminRoute'
import AdminLayout from '../components/AdminLayout'
import UserLayout from '../components/UserLayout'

function AppRouter() {
    return (
        <Routes>

            {/* ================= ADMIN ================= */}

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

            {/* USER MANAGEMENT */}
            <Route
                path="/admin/users"
                element={
                    <AdminRoute allowedRoles={['ROLE_ADMIN']}>
                        <AdminLayout title="Quản lý thành viên">
                            <UserManagement />
                        </AdminLayout>
                    </AdminRoute>
                }
            />

            <Route
                path="/admin/roles"
                element={
                    <AdminRoute allowedRoles={['ROLE_ADMIN']}>
                        <AdminLayout title="Vai trò & Phân quyền">
                            <RoleManagement />
                        </AdminLayout>
                    </AdminRoute>
                }
            />

            {/* CUSTOMER */}
            <Route
                path="/admin/customers"
                element={
                    <AdminRoute allowedRoles={['ROLE_ADMIN']}>
                        <AdminLayout title="Quản lý khách hàng">
                            <CustomerServiceManagement />
                        </AdminLayout>
                    </AdminRoute>
                }
            />
            <Route
                                path="/admin/promotions"
                                element={
                                        <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF']}>
                                                <AdminLayout title="Dịch Vụ Kết Nối Khách Hàng">
                                                        <PromotionManagement />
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

            {/* PRODUCT */}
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
                    <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminLayout title="Tạo sản phẩm mới">
                            <ProductForm />
                        </AdminLayout>
                    </AdminRoute>
                }
            />

            <Route
                path="/admin/products/:id/edit"
                element={
                    <AdminRoute allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminLayout title="Sửa sản phẩm">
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

            {/* ================= USER ================= */}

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
                        allowedRoles={['ROLE_USER']}
                        fallbackPath="/admin/home"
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
                        fallbackPath="/admin/home"
                    >
                        <AdminLayout title="Điểm tích lũy & hạng thành viên">
                            <MyLoyalty />
                        </AdminLayout>
                    </AdminRoute>
                }
                
            />
            

            {/* ================= PUBLIC ================= */}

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