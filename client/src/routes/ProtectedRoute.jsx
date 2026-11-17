import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function ProtectedRoute() {
  const { isAuthenticated, isVerified, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container page-stack">
        <div className="card page-stack" aria-busy="true">
          <div className="skeleton-block skeleton-line-sm" />
          <div className="skeleton-block skeleton-panel" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !isVerified) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
