import { Navigate, useLocation } from 'react-router-dom';
import { CheckSquare } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from './LoadingSpinner';

function AuthLoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
        <CheckSquare className="h-5 w-5" aria-hidden="true" />
      </div>
      <LoadingSpinner size="md" label="Verifying your session..." />
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default ProtectedRoute;
