import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useClientAuth } from '../contexts/ClientContext';
import PageLoader from './PageLoader';

interface ClientProtectedRouteProps {
  children: ReactNode;
}

const ClientProtectedRoute = ({ children }: ClientProtectedRouteProps) => {
  const { user, loading } = useClientAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (!user) {
    return <Navigate to="/clients" replace />;
  }

  return <>{children}</>;
};

export default ClientProtectedRoute;
