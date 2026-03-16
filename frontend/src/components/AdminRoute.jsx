import { Navigate } from 'react-router-dom'
import { getAuth } from '../services/authStorage'

function AdminRoute({ children, allowedRoles = ['ROLE_ADMIN'], fallbackPath = '/user-home' }) {
  const auth = getAuth()

  if (!auth) {
    return <Navigate to="/login" replace />
  }

  const roles = auth.user?.roles || []
  const isAllowed = roles.some((role) => allowedRoles.includes(role))

  if (!isAllowed) {
    return <Navigate to={fallbackPath} replace />
  }

  return children
}

export default AdminRoute
