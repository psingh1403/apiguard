import React, { useState } from 'react';
import { Drawer } from '../../components/ui/Drawer';
import { Button } from '../../components/ui/Button';
import { MethodBadge, StatusCodeBadge } from '../../components/ui/Badge';
import { Route } from '../../types/route.types';
import { formatCompactNumber, formatLatency } from '../../utils/format';
import { Check, Copy, Play, Shield, Cpu, Trash2, Power } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import axios from 'axios';

export interface RouteDetailsDrawerProps {
  route: Route | null;
  isOpen: boolean;
  onClose: () => void;
  onToggle: (id: string, enabled: boolean) => void;
  onDelete: (id: string) => void;
}

export function RouteDetailsDrawer({
  route,
  isOpen,
  onClose,
  onToggle,
  onDelete,
}: RouteDetailsDrawerProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [testResponse, setTestResponse] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);

  if (!route) return null;

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showToast('info', 'Copied to Clipboard', text);
  };

  const handleTestEndpoint = async () => {
    setIsTesting(true);
    const start = Date.now();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    // Attach credentials based on authType
    const token = localStorage.getItem('apiguard_auth_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    // Pre-seeded master developer key for seamless sandbox probing
    headers['X-API-Key'] = 'ag_live_dev_master_key_1234567890abcdef';

    const method = route.method === 'ALL' ? 'GET' : route.method;
    const url = `http://localhost:3000${route.path}`;

    try {
      const response = await axios({
        method: method as any,
        url,
        headers,
        timeout: Math.max(route.timeoutMs || 5000, 4000),
        validateStatus: () => true, // capture all HTTP codes
      });

      const latency = Date.now() - start;
      setTestResponse({
        status: response.status,
        statusText: response.statusText || (response.status < 400 ? 'OK' : 'Error'),
        latency,
        headers: response.headers,
        data: response.data,
      });

      if (response.status < 400) {
        showToast('success', 'Live Probe Succeeded', `${response.status} OK received from ${route.serviceName} in ${latency}ms`);
      } else {
        showToast('warning', 'Downstream Response', `HTTP ${response.status} returned by downstream in ${latency}ms`);
      }
    } catch (error: any) {
      const latency = Date.now() - start;
      setTestResponse({
        status: 503,
        statusText: 'Service Unavailable',
        latency,
        headers: {},
        data: {
          success: false,
          error: {
            code: 'GATEWAY_ERROR',
            message: error.message || 'Could not reach API Gateway at http://localhost:3000',
            targetUrl: route.targetUrl,
          },
        },
      });
      showToast('error', 'Gateway Error', error.message || 'Connection refused to API Gateway');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 font-mono">
          <MethodBadge method={route.method} />
          <span className="text-foreground">{route.path}</span>
        </div>
      }
      subtitle={route.name}
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              onDelete(route.id);
              onClose();
            }}
            leftIcon={<Trash2 className="w-3.5 h-3.5" />}
          >
            Delete Route
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onToggle(route.id, !route.enabled)}
              leftIcon={<Power className="w-3.5 h-3.5" />}
            >
              {route.enabled ? 'Disable Route' : 'Enable Route'}
            </Button>
            <Button size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Top Operational Metrics */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-lg bg-muted/30 border border-border">
            <span className="text-[10px] uppercase font-mono text-muted-foreground">Requests (24h)</span>
            <p className="text-lg font-bold font-mono text-foreground mt-0.5">
              {formatCompactNumber(route.requestsCount24h)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-muted/30 border border-border">
            <span className="text-[10px] uppercase font-mono text-muted-foreground">Avg Latency</span>
            <p className="text-lg font-bold font-mono text-foreground mt-0.5">
              {formatLatency(route.avgLatencyMs)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-muted/30 border border-border">
            <span className="text-[10px] uppercase font-mono text-muted-foreground">Error Rate</span>
            <p className="text-lg font-bold font-mono text-emerald-500 mt-0.5">
              {route.errorRatePercent}%
            </p>
          </div>
        </div>

        {/* Configuration Details Table */}
        <div className="rounded-lg border border-border overflow-hidden text-xs">
          <div className="px-4 py-2.5 bg-muted/40 font-semibold text-foreground border-b border-border">
            Gateway Configuration
          </div>
          <div className="divide-y divide-border font-mono">
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">Target Service</span>
              <span className="text-foreground font-semibold">{route.serviceName}</span>
            </div>
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">Upstream Target URL</span>
              <div className="flex items-center gap-1.5">
                <span className="text-foreground">{route.targetUrl}</span>
                <button
                  onClick={() => handleCopy(route.targetUrl)}
                  className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">Authentication Policy</span>
              <span className="text-foreground font-bold">{route.authType}</span>
            </div>
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">Rate Limiting</span>
              <span className="text-foreground">{route.rateLimitFormatted || 'Inherited Global'}</span>
            </div>
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">Timeout / Max Retries</span>
              <span className="text-foreground">
                {route.timeoutMs}ms / {route.retryCount} retries
              </span>
            </div>
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">CORS Policy</span>
              <span className="text-foreground">{route.corsEnabled ? 'Enabled (*)' : 'Disabled'}</span>
            </div>
          </div>
        </div>

        {/* Installed Gateway Plugins */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-foreground">Active Gateway Plugins</span>
          <div className="space-y-1.5">
            {route.plugins?.map((plugin) => (
              <div
                key={plugin.id}
                className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-card text-xs"
              >
                <div className="flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-primary" />
                  <span className="font-medium text-foreground">{plugin.name}</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold">
                  ACTIVE
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Live Route Probe & Test Sandbox */}
        <div className="space-y-3 p-4 rounded-xl border border-border bg-muted/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-primary" /> Live Gateway Ingress Probe
            </span>
            <Button
              size="sm"
              onClick={handleTestEndpoint}
              isLoading={isTesting}
              leftIcon={<Play className="w-3 h-3" />}
            >
              Send Live Request
            </Button>
          </div>
          <div className="font-mono text-xs p-2 rounded bg-card border border-border text-foreground flex items-center justify-between">
            <span>
              {route.method} http://localhost:3000{route.path}
            </span>
            <span className="text-muted-foreground text-[10px]">Auth: {route.authType}</span>
          </div>

          {testResponse && (
            <div className="space-y-2 mt-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <StatusCodeBadge code={testResponse.status} />
                  <span className="text-xs font-mono font-medium text-foreground">
                    {testResponse.statusText}
                  </span>
                </div>
                <span className="text-xs font-mono text-muted-foreground">{testResponse.latency}ms</span>
              </div>
              <pre className="p-3 rounded-lg bg-black/80 text-emerald-400 font-mono text-[11px] max-h-60 overflow-y-auto whitespace-pre-wrap">
                {JSON.stringify(testResponse.data, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
}
