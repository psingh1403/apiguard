import React, { useState, useEffect } from 'react'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { CreateConsumerFormData, ConsumerTier, ApiKey } from '../../types/consumer.types'
import { RateLimitPolicy } from '../../types/rateLimit.types'
import { consumersApi } from '../../api/consumers.api'
import { rateLimitsApi } from '../../api/rateLimits.api'
import { useToast } from '../../hooks/useToast'
import { Key, Copy, Check, AlertTriangle, Plus } from 'lucide-react'

export interface CreateConsumerModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreateConsumerModal({ isOpen, onClose, onSuccess }: CreateConsumerModalProps) {
  const { showToast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [generatedKey, setGeneratedKey] = useState<ApiKey | null>(null)
  const [copied, setCopied] = useState(false)
  const [policies, setPolicies] = useState<RateLimitPolicy[]>([])

  const [formData, setFormData] = useState<CreateConsumerFormData>({
    name: '',
    tier: 'ENTERPRISE',
    email: '',
    description: '',
    rateLimitPolicyId: '',
    keyName: 'Primary API Key',
  })

  useEffect(() => {
    if (isOpen) {
      rateLimitsApi.getPolicies().then((pList) => {
        setPolicies(pList || [])
        if (pList && pList.length > 0 && !formData.rateLimitPolicyId) {
          setFormData((prev) => ({ ...prev, rateLimitPolicyId: pList[0].id }))
        }
      })
    }
  }, [isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      showToast('error', 'Validation Error', 'Consumer application name is required')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await consumersApi.createConsumer(formData)
      setGeneratedKey(res.generatedKey)
      showToast('success', 'Consumer Registered', 'API Key has been generated.')
      onSuccess()
    } catch (err) {
      showToast('error', 'Registration Failed', 'Could not create consumer.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCopyKey = () => {
    if (generatedKey?.rawKey) {
      navigator.clipboard.writeText(generatedKey.rawKey)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      showToast('info', 'Copied', 'API Key copied to clipboard.')
    }
  }

  const handleClose = () => {
    setGeneratedKey(null)
    setFormData({
      name: '',
      tier: 'ENTERPRISE',
      email: '',
      description: '',
      rateLimitPolicyId: 'pol-partner-apikey',
      keyName: 'Primary API Key',
    })
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={generatedKey ? 'API Key Generated' : 'Register New API Consumer'}
      description={
        generatedKey
          ? 'Make sure to copy your API key now. You will not be able to view it again.'
          : 'Create a registered consumer application and provision client API keys.'
      }
      maxWidth="md"
    >
      {generatedKey ? (
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-600 dark:text-amber-400 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="w-4 h-4" />
              <span>Single-View Secret Token</span>
            </div>
            <p>For security reasons, APIGuard will never display this secret key in plaintext again.</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Generated Live Secret Key</label>
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={generatedKey.rawKey}
                className="font-mono text-xs bg-muted/60"
              />
              <Button size="sm" onClick={handleCopyKey} leftIcon={copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}>
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-border">
            <Button size="sm" onClick={handleClose}>
              Done & Close
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Consumer / Application Name</label>
            <Input
              placeholder="e.g. Partner Checkout Micro-Frontend"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Consumer Tier</label>
              <Select
                value={formData.tier}
                onChange={(e) => setFormData({ ...formData, tier: e.target.value as ConsumerTier })}
              >
                <option value="ENTERPRISE">Enterprise (High SLA)</option>
                <option value="PRO">Pro Tier</option>
                <option value="STARTER">Starter Tier</option>
                <option value="INTERNAL">Internal Service</option>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Contact / Owner Email</label>
              <Input
                type="email"
                placeholder="developer@partner.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Description</label>
            <Input
              placeholder="e.g. Dedicated third-party logistics integration"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Rate Limit Policy</label>
            <Select
              value={formData.rateLimitPolicyId}
              onChange={(e) => setFormData({ ...formData, rateLimitPolicyId: e.target.value })}
            >
              {policies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.limit} req/{p.window.toLowerCase()})
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Initial API Key Label</label>
            <Input
              placeholder="Primary API Key"
              value={formData.keyName}
              onChange={(e) => setFormData({ ...formData, keyName: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <Button variant="outline" size="sm" onClick={handleClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button size="sm" type="submit" isLoading={isSubmitting} leftIcon={<Plus className="w-4 h-4" />}>
              Create Consumer
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
