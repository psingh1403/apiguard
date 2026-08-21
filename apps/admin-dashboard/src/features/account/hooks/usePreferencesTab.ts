import React, { useState, useEffect } from 'react';
import { useToast } from '../../../hooks/useToast';
import { useTheme } from '../../../hooks/useTheme';
import { accountApi } from '../../../api/account.api';
import { UserPreferencesDto } from '@apiguard/shared-types';

export function usePreferencesTab() {
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [prefs, setPrefs] = useState<UserPreferencesDto | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<'light' | 'dark' | 'system'>('system');
  const [language, setLanguage] = useState('en');
  const [timezone, setTimezone] = useState('UTC');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    accountApi
      .getPreferences()
      .then((data) => {
        setPrefs(data);
        setSelectedTheme(data.theme || 'system');
        setLanguage(data.language || 'en');
        setTimezone(data.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
      })
      .catch(() => {
        const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        setTimezone(localTz);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const updated = await accountApi.updatePreferences({
        theme: selectedTheme,
        language,
        timezone,
      });

      setPrefs(updated);
      if (selectedTheme === 'dark' || selectedTheme === 'light') {
        setTheme(selectedTheme);
      }
      showToast('success', 'Preferences Saved', 'Your account and interface preferences have been updated.');
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Failed to update preferences.';
      showToast('error', 'Update Failed', errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  return {
    prefs,
    selectedTheme,
    setSelectedTheme,
    language,
    setLanguage,
    timezone,
    setTimezone,
    isLoading,
    isSaving,
    handleSave,
  };
}
