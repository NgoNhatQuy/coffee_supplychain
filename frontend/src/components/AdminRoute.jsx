import { Navigate } from 'react-router-dom'
import { getAuth, hasPermission } from '../services/authStorage'


// allowedPermissions: mảng permission yêu cầu, nếu có ít nhất 1 thì pass
function AdminRoute({ children, allowedRoles = [], allowedPermissions = [], fallbackPath = '/user-home' }) {
  const auth = getAuth();
  if (!auth) {
    return <Navigate to="/login" replace />;
  }

  // Ưu tiên kiểm tra permission nếu có truyền allowedPermissions
  if (allowedPermissions && allowedPermissions.length > 0) {
    if (!hasPermission(allowedPermissions)) {
      return <Navigate to={fallbackPath} replace />;
    }
    return children;
  }

  // Nếu không truyền permission thì fallback về kiểm tra role như cũ
  const roles = auth.user?.roles || [];
  const isAllowed = allowedRoles.length === 0 || roles.some((role) => allowedRoles.includes(role));
  if (!isAllowed) {
    return <Navigate to={fallbackPath} replace />;
  }
  return children;
}

export default AdminRoute
