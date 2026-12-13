import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAnalysisContext } from './AnalysisContext';
import { useAuth } from './useAuth';

interface RouteGuardProps {
  requiresFile?: boolean;
  requiresAnalysis?: boolean;
  children: React.ReactNode;
}

export const RouteGuard: React.FC<RouteGuardProps> = ({
  requiresFile = false,
  requiresAnalysis = false,
  children,
}) => {
  const { file, activeAnalysisId } = useAnalysisContext();
  const location = useLocation();
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-on-surface-variant">
        جاري التحميل...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (requiresFile && !file) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  if (requiresAnalysis && !activeAnalysisId) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  if (requiresAnalysis && location.pathname.startsWith('/results/')) {
    const routeAnalysisId = location.pathname.split('/')[2];
    if (routeAnalysisId && routeAnalysisId !== activeAnalysisId) {
      return <Navigate to="/" replace state={{ from: location.pathname }} />;
    }
  }

  return <>{children}</>;
};
