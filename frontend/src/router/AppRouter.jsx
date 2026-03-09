import { Route, Routes } from 'react-router-dom'
import Login from '../pages/Login'
import Home from '../pages/Home'
import UserManagement from '../pages/UserManagement'
import PermissionManagement from '../pages/PermissionManagement'

function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin/users" element={<UserManagement />} />
      <Route path="/admin/permissions" element={<PermissionManagement />} />
    </Routes>
  )
}

export default AppRouter