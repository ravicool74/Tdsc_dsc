import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import Layout from './components/Layout.jsx';
import TdscHeader from './components/TdscHeader.jsx';

import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import EmployeeDashboard from './pages/EmployeeDashboard.jsx';
import CustomersPage from './pages/CustomersPage.jsx';
import ProductSelectorPage from './pages/ProductSelectorPage.jsx';
import PanApplicationPage from './pages/PanApplicationPage.jsx';
import AadhaarApplicationPage from './pages/AadhaarApplicationPage.jsx';
import ApplicationsPage from './pages/ApplicationsPage.jsx';
import ApplicationDetailPage from './pages/ApplicationDetailPage.jsx';
import DocumentsPage from './pages/DocumentsPage.jsx';
import PaymentsPage from './pages/PaymentsPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import ProviderPage from './pages/ProviderPage.jsx';
import UsersSettingsPage from './pages/UsersSettingsPage.jsx';
import {
  CustomerDashboardPage,
  CustomerProfilePage,
  CustomerWizardPage,
} from './pages/CustomerPortalPages.jsx';

function ProtectedRoute({ children, roles = null }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-blue-700 font-semibold">
        Loading TRIVENI DSC Portal...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    if (user.role === 'customer') return <Navigate to="/customer" replace />;
    if (user.role === 'employee') return <Navigate to="/employee" replace />;
    return <Navigate to="/admin" replace />;
  }
  return <Layout>{children}</Layout>;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (['super_admin', 'admin', 'manager'].includes(user.role)) return <Navigate to="/admin" replace />;
  if (user.role === 'employee') return <Navigate to="/employee" replace />;
  return <Navigate to="/customer" replace />;
}

function PublicOrProtectedProducts() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) {
    return (
      <Layout>
        <ProductSelectorPage />
      </Layout>
    );
  }
  return (
    <div className="min-h-screen tdsc-mint-bg">
      <TdscHeader showBackHome />
      <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        <ProductSelectorPage />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Public / Authenticated Product Configurator */}
            <Route path="/products" element={<PublicOrProtectedProducts />} />

            {/* Admin Portal (/admin) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['super_admin', 'admin', 'manager']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Employee Workspace */}
            <Route
              path="/employee"
              element={
                <ProtectedRoute roles={['super_admin', 'admin', 'manager', 'employee']}>
                  <EmployeeDashboard />
                </ProtectedRoute>
              }
            />

            {/* Staff Operational Modules */}
            <Route
              path="/customers"
              element={
                <ProtectedRoute roles={['super_admin', 'admin', 'manager', 'employee']}>
                  <CustomersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/apply/pan"
              element={
                <ProtectedRoute>
                  <PanApplicationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/apply/aadhaar"
              element={
                <ProtectedRoute>
                  <AadhaarApplicationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/applications"
              element={
                <ProtectedRoute>
                  <ApplicationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/applications/:id"
              element={
                <ProtectedRoute>
                  <ApplicationDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/documents"
              element={
                <ProtectedRoute>
                  <DocumentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payments"
              element={
                <ProtectedRoute>
                  <PaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedRoute roles={['super_admin', 'admin', 'manager']}>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/provider"
              element={
                <ProtectedRoute roles={['super_admin', 'admin', 'manager', 'employee']}>
                  <ProviderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute roles={['super_admin', 'admin']}>
                  <UsersSettingsPage defaultTab="users" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute roles={['super_admin', 'admin']}>
                  <UsersSettingsPage defaultTab="settings" />
                </ProtectedRoute>
              }
            />

            {/* Customer Portal (/customer) */}
            <Route
              path="/customer"
              element={
                <ProtectedRoute roles={['customer']}>
                  <CustomerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/apply"
              element={
                <ProtectedRoute roles={['customer']}>
                  <CustomerWizardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/profile"
              element={
                <ProtectedRoute roles={['customer']}>
                  <CustomerProfilePage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
