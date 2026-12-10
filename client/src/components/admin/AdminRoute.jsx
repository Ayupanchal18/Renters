import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isAuthenticated, getToken, getTokenPayload } from '../../utils/auth';
import { showErrorToast, showWarningToast } from '../../utils/toastNotifications';

/**
 * Admin Route Protection Component
 * Synchronously verifies authentication and admin role.
 */
const AdminRoute = ({ children }) => {
  const location = useLocation();
  const authed = isAuthenticated();
  const payload = authed ? getTokenPayload(getToken()) : null;
  const isAdmin = Boolean(payload && payload.role === 'admin');

  useEffect(() => {
    if (!authed) {
      showWarningToast(
        'Please log in to access the admin panel',
        'authentication',
        {
          title: 'Authentication Required',
          description: 'Admin access requires authentication'
        }
      );
    } else if (!isAdmin) {
      showErrorToast(
        'Access denied. Admin privileges required.',
        'authorization',
        {
          title: 'Access Denied',
          description: 'You do not have permission to access the admin panel'
        }
      );
    }
  }, [authed, isAdmin]);

  if (!authed) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export const withAdminRoute = (WrappedComponent) => {
  return function AdminProtectedComponent(props) {
    return (
      <AdminRoute>
        <WrappedComponent {...props} />
      </AdminRoute>
    );
  };
};

export default AdminRoute;
