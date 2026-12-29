import { Navigate } from 'react-router-dom';
import { CheckSquare } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from './LoadingSpinner';

function PublicRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
          <CheckSquare className="h-5 w-5" aria-hidden="true" />
        </div>
        <LoadingSpinner size="md" label="Loading TaskFlow..." />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default PublicRoute;
