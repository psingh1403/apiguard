import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Sliders, Sun, Moon, Monitor, Globe, Clock, Save } from 'lucide-react';
import { usePreferencesTab } from './hooks/usePreferencesTab';

export function PreferencesTab() {
  const {
    selectedTheme,
    setSelectedTheme,
    language,
    setLanguage,
    timezone,
    setTimezone,
    isLoading,
    isSaving,
    handleSave,
  } = usePreferencesTab();

  if (isLoading) {
    return <div className="p-12 text-center text-xs text-muted-foreground font-mono">Loading user preferences...</div>;
  }

  const themeOptions = [
    { value: 'light', label: 'Light', icon: Sun, desc: 'Crisp high-contrast light mode' },
    { value: 'dark', label: 'Dark', icon: Moon, desc: 'Sleek dark control plane' },
    { value: 'system', label: 'System', icon: Monitor, desc: 'Sync with operating system' },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Sliders className="w-4 h-4 text-primary" /> Application & Regional Preferences
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Configure visual presentation theme, localization language, and audit timestamp timezone.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-6">
            {/* Visual Theme Selection */}
            <div className="space-y-3">
              <label className="text-xs font-medium text-foreground">Visual Theme</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {themeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = selectedTheme === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedTheme(opt.value as any)}
                      className={`p-4 rounded-xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-primary bg-primary/10 shadow-xs'
                          : 'border-border bg-card hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Icon className={`w-5 h-5 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                        {isSelected && <span className="w-2 h-2 rounded-full bg-primary" />}
                      </div>
                      <div>
                        <p className={`text-xs font-bold ${isSelected ? 'text-foreground' : 'text-foreground'}`}>
                          {opt.label}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Language Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-primary" /> Interface Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-card text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary cursor-pointer"
                >
                  <option value="en">English (US)</option>
                  <option value="es">Español (Spanish)</option>
                  <option value="de">Deutsch (German)</option>
                  <option value="fr">Français (French)</option>
                  <option value="ja">日本語 (Japanese)</option>
                </select>
              </div>

              {/* Timezone Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary" /> Display Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-card text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary cursor-pointer font-mono"
                >
                  <option value="UTC">UTC (Universal Coordinated Time)</option>
                  <option value="America/New_York">America/New_York (EST / EDT)</option>
                  <option value="America/Chicago">America/Chicago (CST / CDT)</option>
                  <option value="America/Los_Angeles">America/Los_Angeles (PST / PDT)</option>
                  <option value="Europe/London">Europe/London (GMT / BST)</option>
                  <option value="Europe/Frankfurt">Europe/Frankfurt (CET / CEST)</option>
                  <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="Australia/Sydney">Australia/Sydney (AEST / AEDT)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-border">
              <Button type="submit" isLoading={isSaving} leftIcon={<Save className="w-4 h-4" />}>
                {isSaving ? 'Saving Preferences...' : 'Save Preferences'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
