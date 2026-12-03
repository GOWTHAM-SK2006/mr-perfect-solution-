import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { RoleName } from '@/types/api';
import { LoadingBlock } from '@/components/ui/Feedback';
import { PortalLayout } from '@/components/layout/PortalLayout';

export const ProtectedRoute: React.FC<{ allowedRoles: RoleName[] }> = ({ allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingBlock label="Verifying secure session..." />
      </div>
    );
  }

  if (!user) {
    if (allowedRoles.includes('ADMIN') && allowedRoles.length === 1) return <Navigate to="/admin/login" replace />;
    if (allowedRoles.includes('TECHNICIAN') && allowedRoles.length === 1) return <Navigate to="/technician/login" replace />;
    return <Navigate to="/login" replace />;
  }

  if (user.mustChangePassword) {
    return <Navigate to="/change-password" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const home =
      user.role === 'ADMIN' ? '/admin' : user.role === 'TECHNICIAN' ? '/technician' : '/customer/dashboard';
    return <Navigate to={home} replace />;
  }

  return (
    <PortalLayout>
      <Outlet />
    </PortalLayout>
  );
};
