import React, { useState, useEffect } from 'react';
import { useToast } from '../../../hooks/useToast';
import { accountApi } from '../../../api/account.api';
import { NotificationPreferencesDto } from '@apiguard/shared-types';

export function useNotificationsTab() {
  const { showToast } = useToast();
  const [prefs, setPrefs] = useState<NotificationPreferencesDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    accountApi
      .getNotificationPreferences()
      .then((data) => setPrefs(data))
      .catch(() => {
        setPrefs({
          userId: 'usr_admin',
          securityNewLogin: true,
          securityFailedLogin: true,
          securityPasswordChanged: true,
          securityNewSession: true,
          securityAccountSuspended: true,
          platformServiceIncidents: true,
          platformMaintenance: true,
          platformProductUpdates: false,
          updatedAt: new Date().toISOString(),
        });
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleToggle = (key: keyof NotificationPreferencesDto) => {
    if (!prefs) return;
    setPrefs({ ...prefs, [key]: !prefs[key] });
  };

  const handleSave = async () => {
    if (!prefs) return;
    setIsSaving(true);
    try {
      const updated = await accountApi.updateNotificationPreferences({
        securityNewLogin: prefs.securityNewLogin,
        securityFailedLogin: prefs.securityFailedLogin,
        securityPasswordChanged: prefs.securityPasswordChanged,
        securityNewSession: prefs.securityNewSession,
        securityAccountSuspended: prefs.securityAccountSuspended,
        platformServiceIncidents: prefs.platformServiceIncidents,
        platformMaintenance: prefs.platformMaintenance,
        platformProductUpdates: prefs.platformProductUpdates,
      });
      setPrefs(updated);
      showToast('success', 'Preferences Saved', 'Your notification alert settings have been updated.');
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Failed to update preferences.';
      showToast('error', 'Update Failed', errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  return {
    prefs,
    isLoading,
    isSaving,
    handleToggle,
    handleSave,
  };
}
