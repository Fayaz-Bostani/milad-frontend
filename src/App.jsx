import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import Layout from './components/layout/Layout';
import PortalLayout from './components/layout/PortalLayout';
import Notes from './pages/notes/Notes';
import WorkerProducts from './pages/worker/WorkerProducts';

import Login        from './pages/auth/Login';
import Register     from './pages/auth/Register';
import Home         from './pages/Home';
import Dashboard    from './pages/Dashboard';
import Workers      from './pages/workers/Workers';
import Customers    from './pages/customers/Customers';
import Orders       from './pages/orders/Orders';
import Products     from './pages/products/Products';
import Inventory    from './pages/inventory/Inventory';
import Invoices     from './pages/invoices/Invoices';
import Finance      from './pages/finance/Finance';
import Users        from './pages/users/Users';
import Catalog      from './pages/catalog/Catalog';
import MyAccount    from './pages/customer/MyAccount';
import WorkerHome   from './pages/worker/WorkerHome';
import SiteSettings from './pages/settings/SiteSettings';

const homeFor = (role) =>
  role === 'customer' ? '/my-account' :
  role === 'staff'    ? '/worker'     : '/dashboard';

const Private = ({ children, roles }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && user.role !== 'owner' && !roles.includes(user.role)) {
    return <Navigate to={homeFor(user.role)} replace />;
  }
  const Frame = (user.role === 'customer' || user.role === 'staff') ? PortalLayout : Layout;
  return <Frame>{children}</Frame>;
};

const Public = ({ children }) => {
  const { user } = useAuth();
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  return children;
};

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function ThemedToaster() {
  const { isDark } = useTheme();
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        style: {
          background: isDark ? '#1b2334' : '#ffffff',
          color: isDark ? '#f5f7fb' : '#181613',
          border: `1px solid ${isDark ? '#384662' : '#cdc4b6'}`,
          boxShadow: isDark ? '0 12px 30px rgba(0,0,0,0.45)' : '0 10px 28px rgba(28,25,23,0.12)',
          fontFamily: 'Vazirmatn, sans-serif',
          direction: 'rtl',
          borderRadius: '14px',
        },
        success: { iconTheme: { primary: '#10b981', secondary: isDark ? '#1b2334' : '#ffffff' } },
        error:   { iconTheme: { primary: '#ef4444', secondary: isDark ? '#1b2334' : '#ffffff' } },
      }}
    />
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/"              element={<Home />} />
      <Route path="/login"         element={<Public><Login /></Public>} />
      <Route path="/register"      element={<Public><Register /></Public>} />
      <Route path="/catalog"       element={<Catalog />} />

      <Route path="/worker"          element={<Private roles={['staff']}><WorkerHome /></Private>} />
      <Route path="/worker/products" element={<Private roles={['staff']}><WorkerProducts /></Private>} />
      <Route path="/notes"           element={<Private roles={['admin', 'staff']}><Notes /></Private>} />
      <Route path="/dashboard"       element={<Private roles={['admin']}><Dashboard /></Private>} />
      <Route path="/my-account"      element={<Private roles={['customer']}><MyAccount /></Private>} />
      <Route path="/workers"         element={<Private roles={['admin']}><Workers /></Private>} />
      <Route path="/customers"       element={<Private roles={['admin']}><Customers /></Private>} />
      <Route path="/orders"          element={<Private roles={['admin']}><Orders /></Private>} />
      <Route path="/products"        element={<Private roles={['admin']}><Products /></Private>} />
      <Route path="/inventory"       element={<Private roles={['admin']}><Inventory /></Private>} />
      <Route path="/invoices"        element={<Private roles={['admin']}><Invoices /></Private>} />
      <Route path="/finance"         element={<Private roles={['admin']}><Finance /></Private>} />
      <Route path="/users"           element={<Private roles={['admin']}><Users /></Private>} />
      <Route path="/site-settings"   element={<Private roles={['admin']}><SiteSettings /></Private>} />
      <Route path="*"                element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AppRoutes />
          <ThemedToaster />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
