import { Navigate } from 'react-router-dom'
import { getAuth } from '../services/authStorage'

function AdminRoute({ children }) {
  const auth = getAuth()

  if (!auth) {
    return <Navigate to="/login" replace />
  }

  const roles = auth.user?.roles || []
  const isAdmin = roles.includes('ROLE_ADMIN')

  if (!isAdmin) {
    return <Navigate to="/user-home" replace />
  }

  return children
}

export default AdminRoute
