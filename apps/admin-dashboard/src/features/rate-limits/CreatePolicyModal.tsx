import React, { useState } from 'react'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Switch } from '../../components/ui/Switch'
import { RateLimitFormData, RateLimitScope, RateLimitWindow, RateLimitAction } from '../../types/rateLimit.types'
import { rateLimitsApi } from '../../api/rateLimits.api'
import { useToast } from '../../hooks/useToast'
import { ShieldAlert, Plus } from 'lucide-react'

export interface CreatePolicyModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreatePolicyModal({ isOpen, onClose, onSuccess }: CreatePolicyModalProps) {
  const { showToast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [formData, setFormData] = useState<RateLimitFormData>({
    name: '',
    description: '',
    scope: 'IP',
    limit: 100,
    window: 'MINUTE',
    burstLimit: 150,
    action: 'REJECT',
    statusCode: 429,
    errorMessage: 'Too many requests. Please try again later.',
    enabled: true,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      showToast('error', 'Validation Error', 'Policy name is required')
      return
    }

    setIsSubmitting(true)
    try {
      await rateLimitsApi.createPolicy(formData)
      showToast('success', 'Policy Created', `Rate limit policy "${formData.name}" deployed to Redis cluster.`)
      onSuccess()
      onClose()
    } catch (err) {
      showToast('error', 'Creation Failed', 'Could not create rate limit policy.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Distributed Rate Limit Policy"
      description="Deploy a sliding-window rate limit policy backed by Redis cluster sliding logs."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Policy Name</label>
          <Input
            placeholder="e.g. Mobile Client Tier"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Description</label>
          <Input
            placeholder="e.g. Prevents abuse on unauthenticated mobile endpoints"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Rate Limit Scope</label>
            <Select
              value={formData.scope}
              onChange={(e) => setFormData({ ...formData, scope: e.target.value as RateLimitScope })}
            >
              <option value="IP">Client IP Address</option>
              <option value="USER">Authenticated User ID (JWT)</option>
              <option value="API_KEY">API Key Token</option>
              <option value="ROUTE">Specific Route Path</option>
              <option value="GLOBAL">Global Gateway Fleet</option>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Time Window</label>
            <Select
              value={formData.window}
              onChange={(e) => setFormData({ ...formData, window: e.target.value as RateLimitWindow })}
            >
              <option value="SECOND">Per Second</option>
              <option value="MINUTE">Per Minute</option>
              <option value="HOUR">Per Hour</option>
              <option value="DAY">Per Day</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Request Limit</label>
            <Input
              type="number"
              value={formData.limit}
              onChange={(e) => setFormData({ ...formData, limit: Number(e.target.value) })}
              className="font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Burst Allowance</label>
            <Input
              type="number"
              value={formData.burstLimit}
              onChange={(e) => setFormData({ ...formData, burstLimit: Number(e.target.value) })}
              className="font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Throttling Action</label>
            <Select
              value={formData.action}
              onChange={(e) => setFormData({ ...formData, action: e.target.value as RateLimitAction })}
            >
              <option value="REJECT">Reject Immediately (429)</option>
              <option value="QUEUE">Queue and Delay (Leaky Bucket)</option>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">HTTP Status Code</label>
            <Input
              type="number"
              value={formData.statusCode}
              onChange={(e) => setFormData({ ...formData, statusCode: Number(e.target.value) })}
              className="font-mono"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Error Message Response (JSON)</label>
          <Input
            value={formData.errorMessage}
            onChange={(e) => setFormData({ ...formData, errorMessage: e.target.value })}
          />
        </div>

        <div className="pt-2 border-t border-border">
          <Switch
            checked={formData.enabled}
            onChange={(checked) => setFormData({ ...formData, enabled: checked })}
            label="Enable Policy Immediately"
            description="Syncs policy state across Redis rate limiting nodes immediately."
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button size="sm" type="submit" isLoading={isSubmitting} leftIcon={<Plus className="w-4 h-4" />}>
            Deploy Policy
          </Button>
        </div>
      </form>
    </Modal>
  )
}
