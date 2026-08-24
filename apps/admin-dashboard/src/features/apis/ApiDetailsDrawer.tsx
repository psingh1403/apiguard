import React, { useState, useEffect } from 'react';
import { ApiDefinitionDto, ApiVersionDto } from '@apiguard/shared-types';
import { apisApi } from '../../api/apis.api';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusIndicator } from '../../components/common/StatusIndicator';
import { formatRelativeTime } from '../../utils/format';
import {
  X,
  Globe,
  Shield,
  Play,
  ExternalLink,
  Key,
  FileCode,
  Layers,
  Copy,
  Check,
  Download,
  GitCompare,
  AlertTriangle,
  CheckCircle2,
  Search,
} from 'lucide-react';
import axios from 'axios';

interface ApiDetailsDrawerProps {
  api: ApiDefinitionDto | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ApiDetailsDrawer({ api, isOpen, onClose }: ApiDetailsDrawerProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'contract' | 'diff' | 'try-it-out' | 'versions'>('overview');
  const [versions, setVersions] = useState<ApiVersionDto[]>([]);

  // OpenAPI Contract State
  const [rawSchema, setRawSchema] = useState<any | null>(null);
  const [endpoints, setEndpoints] = useState<any[]>([]);
  const [endpointSearch, setEndpointSearch] = useState('');
  const [isLoadingContract, setIsLoadingContract] = useState(false);
  const [copiedSchema, setCopiedSchema] = useState(false);

  // Schema Diff State
  const [candidateSchemaInput, setCandidateSchemaInput] = useState('');
  const [isDiffing, setIsDiffing] = useState(false);
  const [diffResult, setDiffResult] = useState<any | null>(null);

  // Try-It-Out State
  const [httpMethod, setHttpMethod] = useState<'GET' | 'POST' | 'PATCH' | 'DELETE'>('GET');
  const [endpointPath, setEndpointPath] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [bearerTokenInput, setBearerTokenInput] = useState('');
  const [requestBodyInput, setRequestBodyInput] = useState('{\n  \n}');
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<{
    status: number;
    durationMs: number;
    headers: any;
    data: any;
  } | null>(null);

  useEffect(() => {
    if (api) {
      setEndpointPath(api.basePath);
      apisApi.getApiVersions(api.id).then(setVersions);
      setExecutionResult(null);
      setDiffResult(null);

      // Load live contract
      setIsLoadingContract(true);
      Promise.all([apisApi.getApiOpenApi(api.id), apisApi.getApiEndpoints(api.id)])
        .then(([schema, epList]) => {
          setRawSchema(schema);
          setEndpoints(epList || []);
          if (schema) {
            setCandidateSchemaInput(JSON.stringify(schema, null, 2));
          }
        })
        .finally(() => setIsLoadingContract(false));
    }
  }, [api]);

  if (!isOpen || !api) return null;

  const handleCopySchema = () => {
    if (!rawSchema) return;
    navigator.clipboard.writeText(JSON.stringify(rawSchema, null, 2));
    setCopiedSchema(true);
    setTimeout(() => setCopiedSchema(false), 2000);
  };

  const handleDownloadSchema = () => {
    if (!rawSchema) return;
    const blob = new Blob([JSON.stringify(rawSchema, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${api.slug || 'api'}-openapi.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunDiff = async () => {
    if (!candidateSchemaInput.trim()) return;
    setIsDiffing(true);
    try {
      const parsed = JSON.parse(candidateSchemaInput);
      const result = await apisApi.diffApiSchema(api.id, parsed);
      setDiffResult(result);
    } catch (err: any) {
      alert(`Invalid JSON or Diff Error: ${err.message}`);
    } finally {
      setIsDiffing(false);
    }
  };

  const handleLoadSimulatedBreakingChange = () => {
    if (!rawSchema) return;
    const modified = JSON.parse(JSON.stringify(rawSchema));
    const paths = Object.keys(modified.paths || {});
    if (paths.length > 0) {
      // Remove first path to simulate breaking removal
      const removedPath = paths[0];
      delete modified.paths[removedPath];

      // Add a required query parameter to remaining path
      const remainingPath = paths[1] || paths[0];
      if (modified.paths[remainingPath]?.get) {
        modified.paths[remainingPath].get.parameters = [
          ...(modified.paths[remainingPath].get.parameters || []),
          { name: 'mandatory_tenant_token', in: 'header', required: true },
        ];
      }
    }
    setCandidateSchemaInput(JSON.stringify(modified, null, 2));
  };

  const handleLoadSimulatedSafeChange = () => {
    if (!rawSchema) return;
    const modified = JSON.parse(JSON.stringify(rawSchema));
    if (!modified.paths) modified.paths = {};
    modified.paths[`${api.basePath}/advanced-search`] = {
      get: {
        summary: 'Non-breaking new endpoint for search exploration',
        parameters: [{ name: 'query', in: 'query', required: false }],
        responses: { '200': { description: 'Successful query' } },
      },
    };
    setCandidateSchemaInput(JSON.stringify(modified, null, 2));
  };

  const handleExecute = async () => {
    setIsExecuting(true);
    const start = Date.now();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    if (apiKeyInput.trim()) {
      headers['X-API-Key'] = apiKeyInput.trim();
    }
    if (bearerTokenInput.trim()) {
      headers['Authorization'] = `Bearer ${bearerTokenInput.trim()}`;
    }

    try {
      const url = `http://localhost:3000${endpointPath}`;
      let data: any = undefined;
      if (['POST', 'PATCH', 'PUT'].includes(httpMethod) && requestBodyInput.trim()) {
        try {
          data = JSON.parse(requestBodyInput);
        } catch {
          data = requestBodyInput;
        }
      }

      const res = await axios({
        method: httpMethod,
        url,
        headers,
        data,
        validateStatus: () => true,
      });

      const durationMs = Date.now() - start;
      setExecutionResult({
        status: res.status,
        durationMs,
        headers: res.headers,
        data: res.data,
      });
    } catch (err: any) {
      const durationMs = Date.now() - start;
      setExecutionResult({
        status: 500,
        durationMs,
        headers: {},
        data: { error: err.message || 'Execution failed' },
      });
    } finally {
      setIsExecuting(false);
    }
  };

  const filteredEndpoints = endpoints.filter(
    (ep) =>
      ep.path.toLowerCase().includes(endpointSearch.toLowerCase()) ||
      (ep.summary && ep.summary.toLowerCase().includes(endpointSearch.toLowerCase())) ||
      ep.method.toLowerCase().includes(endpointSearch.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-background/80 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-3xl bg-card border-l border-border shadow-2xl h-full flex flex-col justify-between overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-border flex items-start justify-between bg-muted/20">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-foreground">{api.name}</h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                {api.version || 'v1'}
              </span>
              <StatusIndicator status={api.status.toLowerCase() as any} size="sm" />
            </div>
            <p className="text-xs text-muted-foreground font-mono mt-1">{api.basePath}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-border px-6 bg-card overflow-x-auto">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Overview & Specs
          </button>
          <button
            onClick={() => setActiveTab('contract')}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'contract'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> OpenAPI Contract ({endpoints.length})
          </button>
          <button
            onClick={() => setActiveTab('diff')}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'diff'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" /> Schema Diff & Breaking Changes
          </button>
          <button
            onClick={() => setActiveTab('try-it-out')}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'try-it-out'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Play className="w-3.5 h-3.5" /> Try-It-Out Explorer
          </button>
          <button
            onClick={() => setActiveTab('versions')}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'versions'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Versions ({versions.length})
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground font-mono">
                  Description
                </h3>
                <p className="text-sm text-foreground">{api.description || 'No description provided.'}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-muted/30">
                  <CardContent className="p-4 space-y-1">
                    <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-primary" /> Backing Service
                    </span>
                    <p className="font-semibold text-sm text-foreground">{api.serviceName || 'Microservice'}</p>
                    <span className="text-xs font-mono text-muted-foreground truncate block">{api.upstreamUrl}</span>
                  </CardContent>
                </Card>

                <Card className="bg-muted/30">
                  <CardContent className="p-4 space-y-1">
                    <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-primary" /> Security & Policy
                    </span>
                    <p className="font-semibold text-sm text-foreground">
                      {api.authenticationRequired ? 'JWT / API Key Required' : 'Public Access'}
                    </p>
                    <span className="text-xs text-emerald-500 font-mono">
                      {api.rateLimitEnabled ? 'Distributed Redis Limit Active' : 'Unrestricted'}
                    </span>
                  </CardContent>
                </Card>
              </div>

              <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                    <FileCode className="w-4 h-4 text-primary" /> Gateway Unified Swagger UI
                  </span>
                  <p className="text-xs text-muted-foreground">
                    Aggregated interactive documentation across all APIGuard services
                  </p>
                </div>
                <a
                  href="http://localhost:3000/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity"
                >
                  Open /docs <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}

          {activeTab === 'contract' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={endpointSearch}
                    onChange={(e) => setEndpointSearch(e.target.value)}
                    placeholder="Search endpoints by path or method..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-muted border border-border text-xs text-foreground placeholder:text-muted-foreground"
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopySchema} leftIcon={copiedSchema ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}>
                    {copiedSchema ? 'Copied' : 'Copy JSON'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDownloadSchema} leftIcon={<Download className="w-3.5 h-3.5" />}>
                    Download
                  </Button>
                </div>
              </div>

              {isLoadingContract ? (
                <p className="text-xs text-muted-foreground py-8 text-center">Loading live OpenAPI contract...</p>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-2">
                    {filteredEndpoints.length > 0 ? (
                      filteredEndpoints.map((ep, idx) => {
                        const methodColors: Record<string, string> = {
                          GET: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
                          POST: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
                          PATCH: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
                          PUT: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
                          DELETE: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
                        };

                        return (
                          <div
                            key={idx}
                            className="p-3 rounded-lg border border-border bg-muted/30 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 overflow-hidden">
                              <span
                                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                                  methodColors[ep.method] || 'bg-muted text-foreground'
                                }`}
                              >
                                {ep.method}
                              </span>
                              <span className="font-mono text-xs text-foreground truncate">{ep.path}</span>
                            </div>
                            <span className="text-[11px] text-muted-foreground truncate text-right max-w-xs font-sans">
                              {ep.summary || ep.description || 'Endpoint operation'}
                            </span>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-xs text-muted-foreground py-4 text-center">No endpoints matching search filter.</p>
                    )}
                  </div>

                  {rawSchema && (
                    <details className="mt-4 border border-border rounded-lg bg-black/60 p-3 text-xs font-mono">
                      <summary className="cursor-pointer text-muted-foreground font-semibold hover:text-foreground">
                        Raw OpenAPI 3.0 Document JSON
                      </summary>
                      <pre className="mt-3 text-emerald-400 max-h-60 overflow-y-auto whitespace-pre-wrap text-[11px]">
                        {JSON.stringify(rawSchema, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'diff' && (
            <div className="space-y-4 text-xs font-sans">
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-1">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <GitCompare className="w-4 h-4 text-primary" /> OpenAPI Breaking Change Analyzer
                </span>
                <p className="text-muted-foreground text-[11px]">
                  Compare the live specification against a proposed schema to detect removed routes, added required parameters, or altered payload structures before publishing.
                </p>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleLoadSimulatedBreakingChange}>
                  Simulate Breaking Change
                </Button>
                <Button variant="outline" size="sm" onClick={handleLoadSimulatedSafeChange}>
                  Simulate Safe Addition
                </Button>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground block">
                  Candidate Target OpenAPI Schema (JSON)
                </label>
                <textarea
                  rows={6}
                  value={candidateSchemaInput}
                  onChange={(e) => setCandidateSchemaInput(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-muted border border-border font-mono text-[11px] text-foreground"
                />
              </div>

              <Button
                onClick={handleRunDiff}
                isLoading={isDiffing}
                className="w-full"
                leftIcon={<GitCompare className="w-3.5 h-3.5" />}
              >
                Analyze Schema Compatibility
              </Button>

              {diffResult && (
                <div className="space-y-3 pt-4 border-t border-border animate-fade-in">
                  <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/40">
                    <div className="flex items-center gap-2">
                      {diffResult.isCompatible ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-rose-500" />
                      )}
                      <div>
                        <span className="font-bold text-sm block">
                          {diffResult.isCompatible ? 'Fully Backward-Compatible' : 'Breaking Changes Detected'}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-mono">
                          {diffResult.breakingChangesCount} breaking · {diffResult.nonBreakingChangesCount} non-breaking
                        </span>
                      </div>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase ${
                        diffResult.isCompatible
                          ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                      }`}
                    >
                      {diffResult.isCompatible ? 'SAFE' : 'BREAKING'}
                    </span>
                  </div>

                  {diffResult.breakingChanges.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold text-rose-500 uppercase tracking-wide">
                        Breaking Issues (Requires Major Version Bump)
                      </span>
                      <div className="space-y-1">
                        {diffResult.breakingChanges.map((change: string, i: number) => (
                          <div
                            key={i}
                            className="p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 font-mono text-[11px] flex items-center gap-2"
                          >
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                            {change}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {diffResult.nonBreakingChanges.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold text-emerald-500 uppercase tracking-wide">
                        Non-Breaking Additions (Safe for Minor/Patch Release)
                      </span>
                      <div className="space-y-1">
                        {diffResult.nonBreakingChanges.map((change: string, i: number) => (
                          <div
                            key={i}
                            className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[11px] flex items-center gap-2"
                          >
                            <Check className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                            {change}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'try-it-out' && (
            <div className="space-y-4 font-mono text-xs">
              <div className="space-y-2">
                <label className="text-[11px] font-semibold text-muted-foreground block font-sans">Request Target</label>
                <div className="flex gap-2">
                  <select
                    value={httpMethod}
                    onChange={(e: any) => setHttpMethod(e.target.value)}
                    className="p-2 rounded-lg bg-muted border border-border font-bold text-xs"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PATCH">PATCH</option>
                    <option value="DELETE">DELETE</option>
                  </select>
                  <input
                    type="text"
                    value={endpointPath}
                    onChange={(e) => setEndpointPath(e.target.value)}
                    className="flex-1 p-2 rounded-lg bg-muted border border-border text-xs text-foreground"
                    placeholder="/api/v1/..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1 font-sans">
                    <Key className="w-3 h-3" /> X-API-Key Header
                  </label>
                  <input
                    type="text"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="ag_live_..."
                    className="w-full p-2 rounded-lg bg-muted border border-border text-xs text-foreground"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1 font-sans">
                    <Shield className="w-3 h-3" /> Bearer Token
                  </label>
                  <input
                    type="text"
                    value={bearerTokenInput}
                    onChange={(e) => setBearerTokenInput(e.target.value)}
                    placeholder="eyJhbGciOi..."
                    className="w-full p-2 rounded-lg bg-muted border border-border text-xs text-foreground"
                  />
                </div>
              </div>

              {['POST', 'PATCH', 'PUT'].includes(httpMethod) && (
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground block font-sans">
                    Request Body (JSON)
                  </label>
                  <textarea
                    rows={4}
                    value={requestBodyInput}
                    onChange={(e) => setRequestBodyInput(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-muted border border-border text-xs text-foreground font-mono"
                  />
                </div>
              )}

              <Button
                onClick={handleExecute}
                isLoading={isExecuting}
                className="w-full text-xs font-semibold py-2"
                leftIcon={<Play className="w-3.5 h-3.5" />}
              >
                Execute Request
              </Button>

              {executionResult && (
                <div className="space-y-2 mt-4 pt-4 border-t border-border">
                  <div className="flex items-center justify-between text-xs font-sans">
                    <span className="font-semibold text-foreground">Response Output</span>
                    <div className="flex items-center gap-2 font-mono">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          executionResult.status < 300
                            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                        }`}
                      >
                        HTTP {executionResult.status}
                      </span>
                      <span className="text-muted-foreground text-[10px]">{executionResult.durationMs}ms</span>
                    </div>
                  </div>
                  <pre className="p-3 rounded-lg bg-black/80 text-emerald-400 font-mono text-[11px] max-h-60 overflow-y-auto whitespace-pre-wrap">
                    {JSON.stringify(executionResult.data, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}

          {activeTab === 'versions' && (
            <div className="space-y-3 font-mono text-xs">
              {versions.map((ver) => (
                <div
                  key={ver.id}
                  className="p-3.5 rounded-lg border border-border bg-muted/30 flex items-center justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm">{ver.version}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded uppercase font-semibold ${
                          ver.status === 'ACTIVE'
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : ver.status === 'DEPRECATED'
                            ? 'bg-amber-500/10 text-amber-500'
                            : 'bg-rose-500/10 text-rose-500'
                        }`}
                      >
                        {ver.status}
                      </span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      Released: {formatRelativeTime(ver.releaseDate || ver.createdAt)}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground font-sans">
                    {ver.status === 'ACTIVE' ? 'Default Routing Version' : 'Deprecated'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-muted/20 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close Explorer
          </Button>
        </div>
      </div>
    </div>
  );
}
