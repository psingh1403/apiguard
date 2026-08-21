import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Bell, Shield, Radio, Save } from 'lucide-react';
import { useNotificationsTab } from './hooks/useNotificationsTab';

export function NotificationsTab() {
  const { prefs, isLoading, isSaving, handleToggle, handleSave } = useNotificationsTab();

  if (isLoading || !prefs) {
    return <div className="p-12 text-center text-xs text-muted-foreground font-mono">Loading notification settings...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Bell className="w-4 h-4 text-primary" /> Notification Dispatch Settings
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure automated email and gateway event notifications for critical account and platform events.
          </p>
        </div>
        <Button onClick={handleSave} isLoading={isSaving} leftIcon={<Save className="w-4 h-4" />}>
          Save Changes
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Security Notifications Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" /> Security & Account Alerts
            </CardTitle>
            <p className="text-xs text-muted-foreground">High-priority alerts dispatched immediately upon security triggers.</p>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-border">
              <div>
                <p className="font-semibold text-foreground">New Device Login</p>
                <p className="text-muted-foreground text-[11px]">Notify when account is signed in from a new IP or User-Agent.</p>
              </div>
              <input
                type="checkbox"
                checked={prefs.securityNewLogin}
                onChange={() => handleToggle('securityNewLogin')}
                className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between py-2 border-b border-border">
              <div>
                <p className="font-semibold text-foreground">Failed Authentication Attempts</p>
                <p className="text-muted-foreground text-[11px]">Notify after multiple unsuccessful password login attempts.</p>
              </div>
              <input
                type="checkbox"
                checked={prefs.securityFailedLogin}
                onChange={() => handleToggle('securityFailedLogin')}
                className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between py-2 border-b border-border">
              <div>
                <p className="font-semibold text-foreground">Password & Credential Changes</p>
                <p className="text-muted-foreground text-[11px]">Notify when password or API key secrets are modified.</p>
              </div>
              <input
                type="checkbox"
                checked={prefs.securityPasswordChanged}
                onChange={() => handleToggle('securityPasswordChanged')}
                className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between py-2 border-b border-border">
              <div>
                <p className="font-semibold text-foreground">New Active Session</p>
                <p className="text-muted-foreground text-[11px]">Notify whenever a new JWT refresh token is issued.</p>
              </div>
              <input
                type="checkbox"
                checked={prefs.securityNewSession}
                onChange={() => handleToggle('securityNewSession')}
                className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-semibold text-foreground">Account Status Changes</p>
                <p className="text-muted-foreground text-[11px]">Notify immediately if account is suspended or role updated.</p>
              </div>
              <input
                type="checkbox"
                checked={prefs.securityAccountSuspended}
                onChange={() => handleToggle('securityAccountSuspended')}
                className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>
          </CardContent>
        </Card>

        {/* Platform Notifications Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Radio className="w-4 h-4 text-primary" /> Platform & Infrastructure Alerts
            </CardTitle>
            <p className="text-xs text-muted-foreground">Status updates regarding API Gateway uptime and microservices.</p>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-border">
              <div>
                <p className="font-semibold text-foreground">Service Incidents & Degradations</p>
                <p className="text-muted-foreground text-[11px]">Receive alerts when downstream services breach SLA error rates.</p>
              </div>
              <input
                type="checkbox"
                checked={prefs.platformServiceIncidents}
                onChange={() => handleToggle('platformServiceIncidents')}
                className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between py-2 border-b border-border">
              <div>
                <p className="font-semibold text-foreground">Scheduled Maintenance Windows</p>
                <p className="text-muted-foreground text-[11px]">Advance notifications for planned cluster or database maintenance.</p>
              </div>
              <input
                type="checkbox"
                checked={prefs.platformMaintenance}
                onChange={() => handleToggle('platformMaintenance')}
                className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-semibold text-foreground">Platform Product Updates</p>
                <p className="text-muted-foreground text-[11px]">Changelogs and new feature release announcements.</p>
              </div>
              <input
                type="checkbox"
                checked={prefs.platformProductUpdates}
                onChange={() => handleToggle('platformProductUpdates')}
                className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
