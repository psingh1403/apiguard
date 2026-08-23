import React from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ShieldAlert, ArrowLeft, LayoutDashboard } from 'lucide-react';
import { Button } from '../components/ui/Button';

interface RoleRouteProps {
  roles?: string[];
  children?: React.ReactNode;
}

export function RoleRoute({ roles, children }: RoleRouteProps) {
  const { isAuthenticated, user, hasRole } = useAuth();
  const navigate = useNavigate();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && roles.length > 0 && !hasRole(roles)) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center p-6 text-center space-y-4 select-none">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center shadow-lg">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <div className="space-y-1.5 max-w-md">
          <h2 className="text-xl font-bold font-mono text-foreground">Access Restricted</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Your current assigned role (<strong className="font-mono text-foreground">{user?.role || 'user'}</strong>) does not have permission to access this module. Requires authorization for: [
            <strong className="font-mono text-foreground">{roles.join(', ')}</strong>].
          </p>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => window.history.back()} leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
            Go Back
          </Button>
          <Button size="sm" onClick={() => navigate('/dashboard')} leftIcon={<LayoutDashboard className="w-3.5 h-3.5" />}>
            Overview Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
}
