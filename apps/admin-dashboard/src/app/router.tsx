import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { LoginScreen } from '../features/auth/LoginScreen';
import { DashboardScreen } from '../features/dashboard/DashboardScreen';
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
        path: 'apis',
        element: <ApisScreen />,
      },
      {
        path: 'api-catalog',
        element: <ApisScreen />,
      },
      {
        path: 'routes',
        element: <RoutesScreen />,
      },
      {
        path: 'services',
        element: <ServicesScreen />,
      },
      {
        path: 'analytics',
        element: <AnalyticsScreen />,
      },
      {
        path: 'logs',
        element: <LogsScreen />,
      },
      {
        path: 'rate-limits',
        element: <RateLimitsScreen />,
      },
      {
        path: 'consumers',
        element: <ConsumersScreen />,
      },
      {
        path: 'security',
        element: <SecurityScreen />,
      },
      {
        path: 'observability',
        element: <ObservabilityScreen />,
      },
      {
        path: 'alerts',
        element: <AlertsScreen />,
      },
      {
        path: 'settings',
        element: <SettingsScreen />,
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
