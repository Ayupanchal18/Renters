import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isAuthenticated } from '../../utils/auth';
import { showWarningToast } from '../../utils/toastNotifications';

/**
 * Protected Route Component
 * Synchronously checks authentication and redirects unauthenticated users to login.
 */
const ProtectedRoute = ({ children }) => {
  const location = useLocation();
  const authed = isAuthenticated();

  useEffect(() => {
    if (!authed) {
      showWarningToast(
        'Please log in to access this page',
        'authentication',
        {
          title: 'Authentication Required',
          description: 'You need to be logged in to view this content'
        }
      );
    }
  }, [authed]);

  if (!authed) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

export const withProtectedRoute = (WrappedComponent) => {
  return function ProtectedComponent(props) {
    return (
      <ProtectedRoute>
        <WrappedComponent {...props} />
      </ProtectedRoute>
    );
  };
};

export default ProtectedRoute;
