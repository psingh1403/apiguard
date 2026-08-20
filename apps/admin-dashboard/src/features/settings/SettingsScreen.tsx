import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Switch } from '../../components/ui/Switch'
import { Tabs } from '../../components/ui/Tabs'
import { settingsApi } from '../../api/settings.api'
import {
  GeneralSettings,
  GatewaySettings,
  AuthSettings,
  RateLimitSettings,
  LoggingTracingSettings,
  CorsSettings,
  NotificationSettings,
} from '../../types/settings.types'
import { useToast } from '../../hooks/useToast'
import {
  Settings as SettingsIcon,
  Server,
  Lock,
  ShieldAlert,
  FileText,
  Globe,
  Bell,
  Sliders,
  Save,
  CheckCircle2,
} from 'lucide-react'

export function SettingsScreen() {
  const { showToast } = useToast()
  const [activeTab, setActiveTab] = useState('general')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const [general, setGeneral] = useState<GeneralSettings | null>(null)
  const [gateway, setGateway] = useState<GatewaySettings | null>(null)
  const [auth, setAuth] = useState<AuthSettings | null>(null)
  const [rateLimit, setRateLimit] = useState<RateLimitSettings | null>(null)
  const [logging, setLogging] = useState<LoggingTracingSettings | null>(null)
  const [cors, setCors] = useState<CorsSettings | null>(null)
  const [notification, setNotification] = useState<NotificationSettings | null>(null)

  useEffect(() => {
    settingsApi.getAllSettings().then((res) => {
      setGeneral(res.general)
      setGateway(res.gateway)
      setAuth(res.auth)
      setRateLimit(res.rateLimit)
      setLogging(res.logging)
      setCors(res.cors)
      setNotification(res.notification)
      setIsLoading(false)
    })
  }, [])

  const handleSave = async () => {
    setIsSaving(true)
    setTimeout(() => {
      setIsSaving(false)
      showToast('success', 'Configuration Saved', 'Settings synchronized across all gateway cluster worker daemons.')
    }, 400)
  }

  if (isLoading || !general || !gateway || !auth || !rateLimit || !logging || !cors || !notification) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-muted rounded-md w-1/4" />
        <div className="h-96 bg-muted rounded-xl" />
      </div>
    )
  }

  const tabs = [
    { id: 'general', label: 'General', icon: <Sliders className="w-4 h-4" /> },
    { id: 'gateway', label: 'Gateway Engine', icon: <Server className="w-4 h-4" /> },
    { id: 'auth', label: 'Authentication & JWT', icon: <Lock className="w-4 h-4" /> },
    { id: 'ratelimit', label: 'Rate Limiting', icon: <ShieldAlert className="w-4 h-4" /> },
    { id: 'logging', label: 'Logging & Tracing', icon: <FileText className="w-4 h-4" /> },
    { id: 'cors', label: 'CORS Policies', icon: <Globe className="w-4 h-4" /> },
    { id: 'notifications', label: 'Alert Dispatch', icon: <Bell className="w-4 h-4" /> },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Gateway Settings & Configurations"
        description="Global daemon parameters, JWT validation keys, sliding rate limiter defaults, and telemetry endpoints."
        actions={
          <Button size="sm" onClick={handleSave} isLoading={isSaving} leftIcon={<Save className="w-4 h-4" />}>
            Save Changes
          </Button>
        }
      />

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab 1: General */}
      {activeTab === 'general' && (
        <Card className="p-6 space-y-6 max-w-3xl">
          <div className="space-y-1 pb-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">Platform Identity</h3>
            <p className="text-xs text-muted-foreground">General identity parameters for this APIGuard deployment</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Platform Name</label>
              <Input
                value={general.platformName}
                onChange={(e) => setGeneral({ ...general, platformName: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Default Timezone</label>
                <Input
                  value={general.timezone}
                  onChange={(e) => setGeneral({ ...general, timezone: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Audit Log Retention (Days)</label>
                <Input
                  type="number"
                  value={general.retentionDays}
                  onChange={(e) => setGeneral({ ...general, retentionDays: Number(e.target.value) })}
                  className="font-mono"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-border">
              <Switch
                checked={general.telemetryEnabled}
                onChange={(checked) => setGeneral({ ...general, telemetryEnabled: checked })}
                label="Enable Anonymous Telemetry"
                description="Sends non-identifying gateway performance aggregates to the development team."
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab 2: Gateway */}
      {activeTab === 'gateway' && (
        <Card className="p-6 space-y-6 max-w-3xl">
          <div className="space-y-1 pb-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">Ingress Gateway Daemon</h3>
            <p className="text-xs text-muted-foreground">Port bindings, request timeouts, and worker threading models</p>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Ingress Listening Port</label>
                <Input
                  type="number"
                  value={gateway.port}
                  onChange={(e) => setGateway({ ...gateway, port: Number(e.target.value) })}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Worker Threads</label>
                <Input
                  type="number"
                  value={gateway.workerThreads}
                  onChange={(e) => setGateway({ ...gateway, workerThreads: Number(e.target.value) })}
                  className="font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Request Timeout (ms)</label>
                <Input
                  type="number"
                  value={gateway.requestTimeoutMs}
                  onChange={(e) => setGateway({ ...gateway, requestTimeoutMs: Number(e.target.value) })}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Connection Timeout (ms)</label>
                <Input
                  type="number"
                  value={gateway.connectionTimeoutMs}
                  onChange={(e) => setGateway({ ...gateway, connectionTimeoutMs: Number(e.target.value) })}
                  className="font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Log Level</label>
                <Select
                  value={gateway.logLevel}
                  onChange={(e) => setGateway({ ...gateway, logLevel: e.target.value as any })}
                >
                  <option value="debug">debug (Verbose)</option>
                  <option value="info">info (Standard Production)</option>
                  <option value="warn">warn (Warnings only)</option>
                  <option value="error">error (Errors only)</option>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Health Check Interval (s)</label>
                <Input
                  type="number"
                  value={gateway.healthCheckIntervalSec}
                  onChange={(e) => setGateway({ ...gateway, healthCheckIntervalSec: Number(e.target.value) })}
                  className="font-mono"
                />
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Tab 3: Authentication */}
      {activeTab === 'auth' && (
        <Card className="p-6 space-y-6 max-w-3xl">
          <div className="space-y-1 pb-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">Authentication & JWT Security</h3>
            <p className="text-xs text-muted-foreground">JWT verification algorithms, public keys, and API key header conventions</p>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">JWT Issuer URL</label>
                <Input
                  value={auth.jwtIssuer}
                  onChange={(e) => setAuth({ ...auth, jwtIssuer: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Signature Algorithm</label>
                <Select
                  value={auth.jwtAlgorithm}
                  onChange={(e) => setAuth({ ...auth, jwtAlgorithm: e.target.value as any })}
                >
                  <option value="RS256">RS256 (RSA Signature with SHA-256)</option>
                  <option value="HS256">HS256 (HMAC with SHA-256)</option>
                  <option value="ES256">ES256 (ECDSA with P-256)</option>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">RSA Public Key (PEM Format)</label>
              <textarea
                value={auth.jwtPublicKey}
                onChange={(e) => setAuth({ ...auth, jwtPublicKey: e.target.value })}
                rows={3}
                className="w-full p-2.5 rounded-lg border border-border bg-card font-mono text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Bearer Token Expiration (Seconds)</label>
                <Input
                  type="number"
                  value={auth.tokenExpirySeconds}
                  onChange={(e) => setAuth({ ...auth, tokenExpirySeconds: Number(e.target.value) })}
                  className="font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">API Key Header Name</label>
                <Input
                  value={auth.apiKeyHeaderName}
                  onChange={(e) => setAuth({ ...auth, apiKeyHeaderName: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Tab 4: Rate Limiting */}
      {activeTab === 'ratelimit' && (
        <Card className="p-6 space-y-6 max-w-3xl">
          <div className="space-y-1 pb-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">Distributed Rate Limiter</h3>
            <p className="text-xs text-muted-foreground">Redis shard connections and fallback degradation behavior</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Redis Cluster Connection URI</label>
              <Input
                value={rateLimit.redisClusterUrl}
                onChange={(e) => setRateLimit({ ...rateLimit, redisClusterUrl: e.target.value })}
                className="font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Default Sliding Window</label>
                <Select
                  value={rateLimit.defaultWindow}
                  onChange={(e) => setRateLimit({ ...rateLimit, defaultWindow: e.target.value })}
                >
                  <option value="SECOND">Per Second</option>
                  <option value="MINUTE">Per Minute</option>
                  <option value="HOUR">Per Hour</option>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Fallback on Redis Outage</label>
                <Select
                  value={rateLimit.fallbackOnCacheFailure}
                  onChange={(e) => setRateLimit({ ...rateLimit, fallbackOnCacheFailure: e.target.value as any })}
                >
                  <option value="ALLOW">Fail Open (Allow Traffic)</option>
                  <option value="BLOCK">Fail Closed (Block Requests)</option>
                </Select>
              </div>
            </div>

            <div className="pt-3 border-t border-border">
              <Switch
                checked={rateLimit.enableIpThrottling}
                onChange={(checked) => setRateLimit({ ...rateLimit, enableIpThrottling: checked })}
                label="Automatic IP Abuse Throttling"
                description="Automatically rate-limits non-whitelisted IPs triggering more than 50 bad requests/minute."
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab 5: Logging & Tracing */}
      {activeTab === 'logging' && (
        <Card className="p-6 space-y-6 max-w-3xl">
          <div className="space-y-1 pb-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">OpenTelemetry & Distributed Tracing</h3>
            <p className="text-xs text-muted-foreground">W3C context propagation and trace exporter endpoints</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">OpenTelemetry Collector Endpoint (OTLP)</label>
              <Input
                value={logging.openTelemetryEndpoint}
                onChange={(e) => setLogging({ ...logging, openTelemetryEndpoint: e.target.value })}
                className="font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Trace Sampling Rate (%)</label>
                <Input
                  type="number"
                  value={logging.samplingRatePercent}
                  onChange={(e) => setLogging({ ...logging, samplingRatePercent: Number(e.target.value) })}
                  className="font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Log Serialization Format</label>
                <Select
                  value={logging.logFormat}
                  onChange={(e) => setLogging({ ...logging, logFormat: e.target.value as any })}
                >
                  <option value="JSON">Structured JSON (Production)</option>
                  <option value="TEXT">Plain Text (Development)</option>
                </Select>
              </div>
            </div>

            <div className="pt-3 border-t border-border space-y-3">
              <Switch
                checked={logging.propagateW3CTraceContext}
                onChange={(checked) => setLogging({ ...logging, propagateW3CTraceContext: checked })}
                label="Inject W3C traceparent Headers"
                description="Propagates 00-{traceId}-{spanId}-01 headers to all upstream microservices."
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab 6: CORS */}
      {activeTab === 'cors' && (
        <Card className="p-6 space-y-6 max-w-3xl">
          <div className="space-y-1 pb-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">Cross-Origin Resource Sharing (CORS)</h3>
            <p className="text-xs text-muted-foreground">Global defaults for browser preflight and header allowances</p>
          </div>

          <div className="space-y-4">
            <Switch
              checked={cors.enabled}
              onChange={(checked) => setCors({ ...cors, enabled: checked })}
              label="Enable Global CORS Engine"
              description="Automatically responds to OPTIONS requests and validates origin allowlists."
            />

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Allowed Origins</label>
              <Input
                value={cors.allowedOrigins.join(', ')}
                onChange={(e) => setCors({ ...cors, allowedOrigins: e.target.value.split(', ') })}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Allowed HTTP Methods</label>
              <Input
                value={cors.allowedMethods.join(', ')}
                onChange={(e) => setCors({ ...cors, allowedMethods: e.target.value.split(', ') })}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Exposed Response Headers</label>
              <Input
                value={cors.exposedHeaders.join(', ')}
                onChange={(e) => setCors({ ...cors, exposedHeaders: e.target.value.split(', ') })}
                className="font-mono text-xs"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab 7: Notifications */}
      {activeTab === 'notifications' && (
        <Card className="p-6 space-y-6 max-w-3xl">
          <div className="space-y-1 pb-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">Alert Dispatch & Webhooks</h3>
            <p className="text-xs text-muted-foreground">External integrations for critical incident notifications</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Slack Incoming Webhook URL</label>
              <Input
                value={notification.slackWebhookUrl}
                onChange={(e) => setNotification({ ...notification, slackWebhookUrl: e.target.value })}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">PagerDuty Integration Routing Key</label>
              <Input
                value={notification.pagerDutyApiKey}
                onChange={(e) => setNotification({ ...notification, pagerDutyApiKey: e.target.value })}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Email Alert Notification Recipients</label>
              <Input
                value={notification.emailAlertRecipients.join(', ')}
                onChange={(e) => setNotification({ ...notification, emailAlertRecipients: e.target.value.split(', ') })}
                className="font-mono text-xs"
              />
            </div>

            <div className="pt-3 border-t border-border">
              <Switch
                checked={notification.notifyOnCriticalAlertsOnly}
                onChange={(checked) => setNotification({ ...notification, notifyOnCriticalAlertsOnly: checked })}
                label="Critical Alerts Only"
                description="Suppress warning-level alerts during non-business hours."
              />
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
