import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { WebSocketProvider } from '@/context/WebSocketContext';
import { ProtectedRoute } from '@/components/layout/RouteGuards';
import { HomePage } from '@/pages/HomePage';
import { RegisterPage } from '@/pages/RegisterPage';
import { LoginPage } from '@/pages/LoginPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { ForceChangePasswordPage } from '@/pages/ForceChangePasswordPage';
import { CustomerDashboardPage } from '@/pages/customer/CustomerDashboardPage';
import { SubmitComplaintPage } from '@/pages/customer/SubmitComplaintPage';
import { CustomerComplaintsPage } from '@/pages/customer/CustomerComplaintsPage';
import { CustomerComplaintDetailPage } from '@/pages/customer/CustomerComplaintDetailPage';
import { CustomerProfilePage } from '@/pages/customer/CustomerProfilePage';
import { CustomerTrackPage } from '@/pages/customer/CustomerTrackPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminComplaintsPage } from '@/pages/admin/AdminComplaintsPage';
import { AdminComplaintDetailPage } from '@/pages/admin/AdminComplaintDetailPage';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminTechniciansPage } from '@/pages/admin/AdminTechniciansPage';
import { AdminCustomersPage } from '@/pages/admin/AdminCustomersPage';
import { AdminWarrantiesPage } from '@/pages/admin/AdminWarrantiesPage';
import { AdminAppointmentsPage } from '@/pages/admin/AdminAppointmentsPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { TechnicianDashboardPage } from '@/pages/technician/TechnicianDashboardPage';
import { TechnicianAssignmentDetailPage } from '@/pages/technician/TechnicianAssignmentDetailPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <WebSocketProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage portal="CUSTOMER" />} />
            <Route path="/admin/login" element={<LoginPage portal="ADMIN" />} />
            <Route path="/technician/login" element={<LoginPage portal="TECHNICIAN" />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/change-password" element={<ForceChangePasswordPage />} />

            {/* Customer Portal */}
            <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
              <Route path="/customer/dashboard" element={<CustomerDashboardPage />} />
              <Route path="/customer/complaints" element={<CustomerComplaintsPage />} />
              <Route path="/customer/complaints/new" element={<SubmitComplaintPage />} />
              <Route path="/customer/complaints/:id" element={<CustomerComplaintDetailPage />} />
              <Route path="/customer/track" element={<CustomerTrackPage />} />
              <Route path="/customer/profile" element={<CustomerProfilePage />} />
            </Route>

            {/* Admin Portal */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/complaints" element={<AdminComplaintsPage />} />
              <Route path="/admin/complaints/:id" element={<AdminComplaintDetailPage />} />
              <Route path="/admin/products" element={<AdminProductsPage />} />
              <Route path="/admin/technicians" element={<AdminTechniciansPage />} />
              <Route path="/admin/customers" element={<AdminCustomersPage />} />
              <Route path="/admin/warranties" element={<AdminWarrantiesPage />} />
              <Route path="/admin/appointments" element={<AdminAppointmentsPage />} />
              <Route path="/admin/reports" element={<AdminReportsPage />} />
              <Route path="/admin/settings" element={<AdminSettingsPage />} />
            </Route>

            {/* Technician Portal */}
            <Route element={<ProtectedRoute allowedRoles={['TECHNICIAN']} />}>
              <Route path="/technician" element={<TechnicianDashboardPage />} />
              <Route path="/technician/assignments/:id" element={<TechnicianAssignmentDetailPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </WebSocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
