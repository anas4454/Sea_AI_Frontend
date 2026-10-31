import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RoleBasedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="p-6 text-sm text-slate-500">Loading your workspace...</div>;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const landingPage = {
      admin: '/admin/overview',
      team_lead: '/tl/overview',
      developer: '/dashboard',
    }[user.role] || '/login';

    return <Navigate to={landingPage} replace />;
  }

  return children;
}