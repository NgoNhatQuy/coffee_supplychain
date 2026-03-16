import { Navigate } from 'react-router-dom'
import { getAuth } from '../services/authStorage'

function ProtectedRoute({ children }) {
  const auth = getAuth()

  if (!auth) {
    return <Navigate to="/login" replace />
  }

  return children
}

export default ProtectedRoute
