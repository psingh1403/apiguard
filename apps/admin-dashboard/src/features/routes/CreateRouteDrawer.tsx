import React, { useState } from 'react'
import { Drawer } from '../../components/ui/Drawer'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Switch } from '../../components/ui/Switch'
import { RouteFormData } from '../../types/route.types'
import { HttpMethod, AuthType } from '../../types/common.types'
import { mockBackendServices } from '../../mocks/services.mock'
import { mockRateLimitPolicies } from '../../mocks/rateLimits.mock'
import { routesApi } from '../../api/routes.api'
import { useToast } from '../../hooks/useToast'
import { Route as RouteIcon, Plus } from 'lucide-react'

export interface CreateRouteDrawerProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreateRouteDrawer({ isOpen, onClose, onSuccess }: CreateRouteDrawerProps) {
  const { showToast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [formData, setFormData] = useState<RouteFormData>({
    name: '',
    path: '/api/v1/',
    method: 'GET',
    serviceId: 'srv-user',
    targetUrl: 'http://user-service:3001/',
    authType: 'JWT',
    rateLimitPolicyId: 'pol-auth-user',
    timeoutMs: 5000,
    retryCount: 2,
    corsEnabled: true,
    enabled: true,
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleServiceChange = (serviceId: string) => {
    const srv = mockBackendServices.find((s) => s.id === serviceId)
    setFormData((prev) => ({
      ...prev,
      serviceId,
      targetUrl: srv ? `${srv.baseUrl}/` : prev.targetUrl,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) newErrors.name = 'Route name is required'
    if (!formData.path.startsWith('/')) newErrors.path = 'Path must begin with a forward slash (e.g. /api/v1/users)'
    if (!formData.targetUrl.startsWith('http')) newErrors.targetUrl = 'Target URL must start with http:// or https://'

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setErrors({})
    setIsSubmitting(true)

    try {
      await routesApi.createRoute(formData)
      showToast('success', 'Route Created', `Gateway route ${formData.path} is now active.`)
      onSuccess()
      onClose()
    } catch (err) {
      showToast('error', 'Creation Failed', 'Could not create route.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Create Ingress API Route"
      subtitle="Expose a new endpoint on the APIGuard Gateway and map it to an upstream microservice."
      size="lg"
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSubmit}
            isLoading={isSubmitting}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Deploy Route
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Route Name & Method */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-medium text-foreground">Route Name</label>
            <Input
              placeholder="e.g. List User Transactions"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              error={errors.name}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">HTTP Method</label>
            <Select
              value={formData.method}
              onChange={(e) => setFormData({ ...formData, method: e.target.value as HttpMethod })}
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="PATCH">PATCH</option>
              <option value="DELETE">DELETE</option>
              <option value="OPTIONS">OPTIONS</option>
            </Select>
          </div>
        </div>

        {/* Path on Gateway */}
        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Ingress Path (Gateway URL)</label>
          <Input
            placeholder="/api/v1/users/:id/transactions"
            value={formData.path}
            onChange={(e) => setFormData({ ...formData, path: e.target.value })}
            className="font-mono"
            error={errors.path}
          />
          <p className="text-[11px] text-muted-foreground">Wildcards (<code>*</code>) and route parameters (<code>:id</code>) supported.</p>
        </div>

        {/* Upstream Backend Service */}
        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Upstream Backend Service</label>
          <Select
            value={formData.serviceId}
            onChange={(e) => handleServiceChange(e.target.value)}
          >
            {mockBackendServices.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.baseUrl})
              </option>
            ))}
          </Select>
        </div>

        {/* Target URL */}
        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Target Upstream URL</label>
          <Input
            placeholder="http://user-service:3001/transactions"
            value={formData.targetUrl}
            onChange={(e) => setFormData({ ...formData, targetUrl: e.target.value })}
            className="font-mono"
            error={errors.targetUrl}
          />
        </div>

        {/* Authentication & Rate Limiting Policies */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Authentication Policy</label>
            <Select
              value={formData.authType}
              onChange={(e) => setFormData({ ...formData, authType: e.target.value as AuthType })}
            >
              <option value="JWT">JWT Bearer Verification (RS256)</option>
              <option value="API_KEY">API Key Header (X-API-Key)</option>
              <option value="NONE">Public / Anonymous (None)</option>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Rate Limit Policy</label>
            <Select
              value={formData.rateLimitPolicyId || ''}
              onChange={(e) => setFormData({ ...formData, rateLimitPolicyId: e.target.value })}
            >
              {mockRateLimitPolicies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.limit} req/{p.window.toLowerCase()})
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Timeout & Retries */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Request Timeout (ms)</label>
            <Input
              type="number"
              value={formData.timeoutMs}
              onChange={(e) => setFormData({ ...formData, timeoutMs: Number(e.target.value) })}
              className="font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Max Retries on 503/504</label>
            <Input
              type="number"
              value={formData.retryCount}
              onChange={(e) => setFormData({ ...formData, retryCount: Number(e.target.value) })}
              className="font-mono"
            />
          </div>
        </div>

        {/* Switches */}
        <div className="space-y-3 pt-3 border-t border-border">
          <Switch
            checked={formData.corsEnabled}
            onChange={(checked) => setFormData({ ...formData, corsEnabled: checked })}
            label="Enable CORS Headers"
            description="Attach Access-Control-Allow-Origin headers to incoming OPTIONS preflight requests."
          />
          <Switch
            checked={formData.enabled}
            onChange={(checked) => setFormData({ ...formData, enabled: checked })}
            label="Enable Route Immediately"
            description="Route will immediately begin accepting live gateway traffic."
          />
        </div>
      </form>
    </Drawer>
  )
}
