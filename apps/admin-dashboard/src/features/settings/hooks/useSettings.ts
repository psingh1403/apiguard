import { useState, useEffect } from 'react';
import { settingsApi } from '../../../api/settings.api';
import {
  GeneralSettings,
  GatewaySettings,
  AuthSettings,
  RateLimitSettings,
  LoggingTracingSettings,
  CorsSettings,
  NotificationSettings,
} from '../../../types/settings.types';
import { useToast } from '../../../hooks/useToast';

export function useSettings() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('general');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [general, setGeneral] = useState<GeneralSettings | null>(null);
  const [gateway, setGateway] = useState<GatewaySettings | null>(null);
  const [auth, setAuth] = useState<AuthSettings | null>(null);
  const [rateLimit, setRateLimit] = useState<RateLimitSettings | null>(null);
  const [logging, setLogging] = useState<LoggingTracingSettings | null>(null);
  const [cors, setCors] = useState<CorsSettings | null>(null);
  const [notification, setNotification] = useState<NotificationSettings | null>(null);

  useEffect(() => {
    settingsApi.getAllSettings().then((res) => {
      if (res) {
        setGeneral(res.general);
        setGateway(res.gateway);
        setAuth(res.auth);
        setRateLimit(res.rateLimit);
        setLogging(res.logging);
        setCors(res.cors);
        setNotification(res.notification);
      }
      setIsLoading(false);
    });
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (activeTab === 'general' && general) {
        await settingsApi.updateGeneral(general);
      } else if (activeTab === 'gateway' && gateway) {
        await settingsApi.updateGateway(gateway);
      } else if (activeTab === 'auth' && auth) {
        await settingsApi.updateAuth(auth);
      } else if (activeTab === 'ratelimit' && rateLimit) {
        await settingsApi.updateRateLimit(rateLimit);
      } else if (activeTab === 'logging' && logging) {
        await settingsApi.updateLogging(logging);
      } else if (activeTab === 'cors' && cors) {
        await settingsApi.updateCors(cors);
      } else if (activeTab === 'notifications' && notification) {
        await settingsApi.updateNotification(notification);
      }
      showToast('success', 'Configuration Saved', 'Settings synchronized across all gateway cluster worker daemons.');
    } catch (err) {
      showToast('error', 'Save Failed', 'Could not persist settings to control plane.');
    } finally {
      setIsSaving(false);
    }
  };

  return {
    activeTab,
    setActiveTab,
    isLoading,
    isSaving,
    general,
    setGeneral,
    gateway,
    setGateway,
    auth,
    setAuth,
    rateLimit,
    setRateLimit,
    logging,
    setLogging,
    cors,
    setCors,
    notification,
    setNotification,
    handleSave,
  };
}
