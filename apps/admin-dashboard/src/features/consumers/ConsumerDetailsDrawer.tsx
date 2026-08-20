import React, { useState } from 'react'
import { Drawer } from '../../components/ui/Drawer'
import { Button } from '../../components/ui/Button'
import { Consumer } from '../../types/consumer.types'
import { consumersApi } from '../../api/consumers.api'
import { formatCompactNumber, formatPercent } from '../../utils/format'
import { Key, RotateCw, Ban, ShieldCheck, Copy, Check, Users, ShieldAlert } from 'lucide-react'
import { useToast } from '../../hooks/useToast'

export interface ConsumerDetailsDrawerProps {
  consumer: Consumer | null
  isOpen: boolean
  onClose: () => void
  onRefresh: () => void
}

export function ConsumerDetailsDrawer({
  consumer,
  isOpen,
  onClose,
  onRefresh,
}: ConsumerDetailsDrawerProps) {
  const { showToast } = useToast()
  const [isRotating, setIsRotating] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  if (!consumer) return null

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
    showToast('info', 'Copied', text)
  }

  const handleRotate = async (keyId: string) => {
    setIsRotating(true)
    try {
      const newKey = await consumersApi.rotateApiKey(consumer.id, keyId)
      showToast('success', 'Key Rotated', `New secret key ${newKey.maskedKey} has been provisioned.`)
      onRefresh()
    } catch (err) {
      showToast('error', 'Rotation Failed', 'Could not rotate API key.')
    } finally {
      setIsRotating(false)
    }
  }

  const handleRevoke = async (keyId: string) => {
    try {
      await consumersApi.revokeApiKey(consumer.id, keyId)
      showToast('warning', 'Key Revoked', 'API key has been permanently invalidated.')
      onRefresh()
    } catch (err) {
      showToast('error', 'Revocation Failed', 'Could not revoke API key.')
    }
  }

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          <span>{consumer.name}</span>
        </div>
      }
      subtitle={`Tier: ${consumer.tier} • Email: ${consumer.email}`}
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <span className="text-xs font-mono text-muted-foreground">{consumer.slug}</span>
          <Button size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-lg bg-muted/30 border border-border">
            <span className="text-[10px] uppercase font-mono text-muted-foreground">24h Requests</span>
            <p className="text-lg font-bold font-mono text-foreground mt-0.5">
              {formatCompactNumber(consumer.requestsCount24h)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-muted/30 border border-border">
            <span className="text-[10px] uppercase font-mono text-muted-foreground">Error Rate</span>
            <p className="text-lg font-bold font-mono text-emerald-500 mt-0.5">
              {formatPercent(consumer.errorRatePercent)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-muted/30 border border-border">
            <span className="text-[10px] uppercase font-mono text-muted-foreground">Rate Limit</span>
            <p className="text-xs font-bold font-mono text-foreground mt-1 truncate">
              {consumer.rateLimitPolicyName}
            </p>
          </div>
        </div>

        {/* API Keys Management */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Key className="w-4 h-4 text-primary" /> Provisioned API Keys
            </span>
          </div>

          <div className="space-y-2">
            {consumer.apiKeys.map((key) => (
              <div
                key={key.id}
                className="p-3.5 rounded-lg border border-border bg-card space-y-2.5 text-xs font-mono"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground font-sans">{key.name}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                        key.status === 'ACTIVE'
                          ? 'bg-emerald-500/20 text-emerald-500 font-bold'
                          : 'bg-rose-500/20 text-rose-500 font-bold'
                      }`}
                    >
                      {key.status}
                    </span>
                  </div>
                  <span className="text-[10px] text-muted-foreground font-sans">
                    Created {new Date(key.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-muted/40 border border-border/80">
                  <span className="text-foreground">{key.maskedKey}</span>
                  <button
                    onClick={() => handleCopy(key.id, key.maskedKey)}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {copiedId === key.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {key.status === 'ACTIVE' && (
                  <div className="flex items-center justify-end gap-2 pt-1 font-sans">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRotate(key.id)}
                      isLoading={isRotating}
                      leftIcon={<RotateCw className="w-3 h-3" />}
                    >
                      Rotate Key
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleRevoke(key.id)}
                      leftIcon={<Ban className="w-3 h-3" />}
                    >
                      Revoke
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Network & IP Allowlist */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-2 text-xs">
          <span className="font-semibold text-foreground flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-primary" /> Allowed IP Ranges (CIDR)
          </span>
          <div className="p-2 rounded bg-muted/30 font-mono text-muted-foreground text-[11px]">
            {consumer.allowedIps?.join(', ') || '0.0.0.0/0 (All public IPs allowed)'}
          </div>
        </div>
      </div>
    </Drawer>
  )
}
