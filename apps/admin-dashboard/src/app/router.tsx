import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { LoginScreen } from '../features/auth/LoginScreen';
import { RegisterScreen } from '../features/auth/RegisterScreen';
import { ForgotPasswordScreen } from '../features/auth/ForgotPasswordScreen';
import { ResetPasswordScreen } from '../features/auth/ResetPasswordScreen';
import { VerifyEmailScreen } from '../features/auth/VerifyEmailScreen';
import { DashboardScreen } from '../features/dashboard/DashboardScreen';
import { UsersScreen } from '../features/users/UsersScreen';
import { RoutesScreen } from '../features/routes/RoutesScreen';
import { ServicesScreen } from '../features/services/ServicesScreen';
import { ApisScreen } from '../features/apis/ApisScreen';
import { AnalyticsScreen } from '../features/analytics/AnalyticsScreen';
import { LogsScreen } from '../features/logs/LogsScreen';
import { RateLimitsScreen } from '../features/rate-limits/RateLimitsScreen';
import { ConsumersScreen } from '../features/consumers/ConsumersScreen';
import { SecurityScreen } from '../features/security/SecurityScreen';
import { ObservabilityScreen } from '../features/observability/ObservabilityScreen';
import { AlertsScreen } from '../features/alerts/AlertsScreen';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { AccountLayout } from '../features/account/AccountLayout';
import { ProfileTab } from '../features/account/ProfileTab';
import { SecurityTab } from '../features/account/SecurityTab';
import { SessionsTab } from '../features/account/SessionsTab';
import { ActivityTab } from '../features/account/ActivityTab';
import { NotificationsTab } from '../features/account/NotificationsTab';
import { PreferencesTab } from '../features/account/PreferencesTab';
import { RoleRoute } from './RoleRoute';
import { useAuth } from '../hooks/useAuth';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginScreen />,
  },
  {
    path: '/register',
    element: <RegisterScreen />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPasswordScreen />,
  },
  {
    path: '/reset-password',
    element: <ResetPasswordScreen />,
  },
  {
    path: '/verify-email',
    element: <VerifyEmailScreen />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: <DashboardScreen />,
      },
      {
        path: 'users',
        element: (
          <RoleRoute roles={['admin', 'operator']}>
            <UsersScreen />
          </RoleRoute>
        ),
      },
      {
        path: 'admin/users',
        element: <Navigate to="/users" replace />,
      },
      {
        path: 'apis',
        element: <ApisScreen />,
      },
      {
        path: 'api-catalog',
        element: <ApisScreen />,
      },
      {
        path: 'routes',
        element: (
          <RoleRoute roles={['admin', 'operator']}>
            <RoutesScreen />
          </RoleRoute>
        ),
      },
      {
        path: 'services',
        element: (
          <RoleRoute roles={['admin', 'operator']}>
            <ServicesScreen />
          </RoleRoute>
        ),
      },
      {
        path: 'analytics',
        element: (
          <RoleRoute roles={['admin', 'operator', 'auditor']}>
            <AnalyticsScreen />
          </RoleRoute>
        ),
      },
      {
        path: 'logs',
        element: (
          <RoleRoute roles={['admin', 'operator', 'auditor']}>
            <LogsScreen />
          </RoleRoute>
        ),
      },
      {
        path: 'rate-limits',
        element: (
          <RoleRoute roles={['admin', 'operator']}>
            <RateLimitsScreen />
          </RoleRoute>
        ),
      },
      {
        path: 'consumers',
        element: (
          <RoleRoute roles={['admin', 'operator']}>
            <ConsumersScreen />
          </RoleRoute>
        ),
      },
      {
        path: 'security',
        element: (
          <RoleRoute roles={['admin', 'operator', 'auditor']}>
            <SecurityScreen />
          </RoleRoute>
        ),
      },
      {
        path: 'observability',
        element: (
          <RoleRoute roles={['admin', 'operator', 'auditor']}>
            <ObservabilityScreen />
          </RoleRoute>
        ),
      },
      {
        path: 'alerts',
        element: (
          <RoleRoute roles={['admin', 'operator', 'auditor']}>
            <AlertsScreen />
          </RoleRoute>
        ),
      },
      {
        path: 'settings',
        element: (
          <RoleRoute roles={['admin']}>
            <SettingsScreen />
          </RoleRoute>
        ),
      },
      {
        path: 'account',
        element: <AccountLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/account/profile" replace />,
          },
          {
            path: 'profile',
            element: <ProfileTab />,
          },
          {
            path: 'security',
            element: <SecurityTab />,
          },
          {
            path: 'sessions',
            element: <SessionsTab />,
          },
          {
            path: 'activity',
            element: <ActivityTab />,
          },
          {
            path: 'notifications',
            element: <NotificationsTab />,
          },
          {
            path: 'preferences',
            element: <PreferencesTab />,
          },
        ],
      },
      {
        path: '*',
        element: <Navigate to="/dashboard" replace />,
      },
    ],
  },
]);
