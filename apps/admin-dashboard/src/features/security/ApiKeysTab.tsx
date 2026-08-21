import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ApiKeyDto, ApiKeyWithSecretDto } from '@apiguard/shared-types';
import { apiKeysApi } from '../../api/api-keys.api';
import { formatRelativeTime } from '../../utils/format';
import { Key, Plus, RefreshCw, Trash2, ShieldAlert, Check, Copy, AlertTriangle } from 'lucide-react';

export function ApiKeysTab() {
  const [keys, setKeys] = useState<ApiKeyDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Creation Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyScopes, setNewKeyScopes] = useState('users:read,products:read,orders:read');
  const [expiresInDays, setExpiresInDays] = useState(30);

  // Secret Revealed Once Modal
  const [createdSecretData, setCreatedSecretData] = useState<ApiKeyWithSecretDto | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  const loadKeys = async () => {
    setIsLoading(true);
    try {
      const data = await apiKeysApi.getApiKeys();
      setKeys(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadKeys();
  }, []);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;

    const scopes = newKeyScopes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const created = await apiKeysApi.createApiKey({
        name: newKeyName,
        scopes,
        expiresInDays,
      });

      setIsCreateOpen(false);
      setNewKeyName('');
      setCreatedSecretData(created);
      loadKeys();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to create API key');
    }
  };

  const handleRevokeKey = async (id: string) => {
    if (!window.confirm('Are you sure you want to revoke this API key? Traffic using this key will immediately be rejected.')) {
      return;
    }
    await apiKeysApi.revokeApiKey(id);
    loadKeys();
  };

  const handleRotateKey = async (id: string) => {
    if (!window.confirm('Rotating this key will generate a new secret and immediately invalidate the old secret. Continue?')) {
      return;
    }
    const rotated = await apiKeysApi.rotateApiKey(id, 30);
    setCreatedSecretData(rotated);
    loadKeys();
  };

  const handleCopySecret = () => {
    if (createdSecretData?.rawKey) {
      navigator.clipboard.writeText(createdSecretData.rawKey);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), 2500);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-foreground">API Keys & Machine Credentials</h3>
          <p className="text-xs text-muted-foreground">
            Generate and manage cryptographically hashed SHA-256 API keys for service-to-service and consumer authentication.
          </p>
        </div>
        <Button
          onClick={() => setIsCreateOpen(true)}
          size="sm"
          className="text-xs font-semibold"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Generate New API Key
        </Button>
      </div>

      {/* Keys List */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground uppercase font-mono border-b border-border">
            <tr>
              <th className="px-4 py-3">Key Name</th>
              <th className="px-4 py-3">Prefix</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Scopes</th>
              <th className="px-4 py-3">Last Used</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono text-xs">
            {keys.map((k) => (
              <tr key={k.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3.5 font-bold text-foreground font-sans flex items-center gap-2">
                  <Key className="w-3.5 h-3.5 text-primary" /> {k.name}
                </td>
                <td className="px-4 py-3.5 text-muted-foreground">{k.prefix}</td>
                <td className="px-4 py-3.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      k.status === 'ACTIVE'
                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                    }`}
                  >
                    {k.status}
                  </span>
                </td>
                <td className="px-4 py-3.5 max-w-xs truncate text-[11px]">
                  {k.scopes.join(', ')}
                </td>
                <td className="px-4 py-3.5 text-muted-foreground">
                  {k.lastUsedAt ? formatRelativeTime(k.lastUsedAt) : 'Never'}
                </td>
                <td className="px-4 py-3.5 text-muted-foreground">
                  {formatRelativeTime(k.createdAt)}
                </td>
                <td className="px-4 py-3.5 text-right space-x-2">
                  {k.status === 'ACTIVE' && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRotateKey(k.id)}
                        className="h-7 text-xs text-primary"
                        title="Rotate Secret"
                      >
                        <RefreshCw className="w-3 h-3" /> Rotate
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRevokeKey(k.id)}
                        className="h-7 text-xs text-rose-500"
                        title="Revoke Key"
                      >
                        <ShieldAlert className="w-3 h-3" /> Revoke
                      </Button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: Create API Key */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-foreground">Generate New API Key</h3>
            <p className="text-xs text-muted-foreground">
              A secure 256-bit random key will be generated. The secret will be hashed before storage.
            </p>

            <form onSubmit={handleCreateKey} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Key Name / Identifier</label>
                <input
                  type="text"
                  required
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g. Analytics Backend Service"
                  className="w-full p-2 rounded-lg bg-muted border border-border text-xs text-foreground"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Assigned Scopes (Comma-separated)</label>
                <input
                  type="text"
                  value={newKeyScopes}
                  onChange={(e) => setNewKeyScopes(e.target.value)}
                  placeholder="users:read,products:read,orders:read"
                  className="w-full p-2 rounded-lg bg-muted border border-border text-xs text-foreground font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Expiration (Days)</label>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(parseInt(e.target.value, 10))}
                  className="w-full p-2 rounded-lg bg-muted border border-border text-xs text-foreground"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <Button variant="outline" size="sm" onClick={() => setIsCreateOpen(false)} type="button">
                  Cancel
                </Button>
                <Button size="sm" type="submit">
                  Generate Key
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Secret Revealed ONCE */}
      {createdSecretData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-lg bg-card border-2 border-emerald-500/40 rounded-xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-emerald-500 font-bold text-base">
              <Key className="w-5 h-5" /> API Key Created Successfully
            </div>

            <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Save this key secret now!</strong> For your security, this key secret will never be displayed again. If you lose it, you will need to rotate or generate a new key.
              </span>
            </div>

            <div className="space-y-1.5 font-mono">
              <span className="text-[11px] text-muted-foreground font-sans">Full API Key Secret:</span>
              <div className="p-3 rounded-lg bg-black/80 border border-border text-emerald-400 text-xs font-mono break-all flex items-center justify-between gap-2">
                <span>{createdSecretData.rawKey}</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopySecret}
                  className="shrink-0 h-7 text-xs bg-muted text-foreground"
                  leftIcon={hasCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                >
                  {hasCopied ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button size="sm" onClick={() => setCreatedSecretData(null)}>
                I Have Saved the Secret Key
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
