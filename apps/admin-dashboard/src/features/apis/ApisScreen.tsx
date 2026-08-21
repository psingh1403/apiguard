import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { FilterBar } from '../../components/tables/FilterBar';
import { StatusIndicator } from '../../components/common/StatusIndicator';
import { ApiDetailsDrawer } from './ApiDetailsDrawer';
import { ApiDefinitionDto } from '@apiguard/shared-types';
import { apisApi } from '../../api/apis.api';
import { BookOpen, Shield, Globe, Play, ExternalLink, LayoutGrid, List, Key } from 'lucide-react';

export function ApisScreen() {
  const [apis, setApis] = useState<ApiDefinitionDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedApi, setSelectedApi] = useState<ApiDefinitionDto | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const loadApis = async () => {
    setIsLoading(true);
    try {
      const data = await apisApi.getApis();
      setApis(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApis();
  }, []);

  const filteredApis = apis.filter((api) => {
    const q = searchQuery.toLowerCase();
    return (
      api.name.toLowerCase().includes(q) ||
      api.basePath.toLowerCase().includes(q) ||
      (api.serviceName && api.serviceName.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Unified API Catalog & Registry"
        description="Explore published APIs, OpenAPI contracts, rate-limiting policies, and live Try-It-Out execution."
        badge={
          <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
            {apis.length} Managed APIs
          </span>
        }
        actions={
          <div className="flex items-center gap-3">
            <a
              href="http://localhost:3000/docs"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg bg-muted border border-border text-xs font-medium flex items-center gap-1.5 hover:bg-muted/80 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-primary" /> Full Swagger UI <ExternalLink className="w-3 h-3 text-muted-foreground" />
            </a>
            <div className="flex items-center p-1 rounded-lg bg-muted/60 border border-border">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded cursor-pointer ${
                  viewMode === 'grid' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded cursor-pointer ${
                  viewMode === 'table' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        }
      />

      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Filter APIs by name, path (/api/v1/...), or service..."
        onReset={() => setSearchQuery('')}
        onRefresh={loadApis}
        isRefreshing={isLoading}
      />

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredApis.map((api) => (
            <Card
              key={api.id}
              hoverEffect
              onClick={() => {
                setSelectedApi(api);
                setIsDrawerOpen(true);
              }}
              className="cursor-pointer flex flex-col justify-between"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm font-bold">{api.name}</CardTitle>
                      <span className="text-[11px] font-mono text-muted-foreground">{api.basePath}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                      {api.version || 'v1'}
                    </span>
                    <StatusIndicator status={api.status.toLowerCase() as any} size="sm" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-2">{api.description}</p>
              </CardHeader>

              <CardContent className="pt-0 space-y-4">
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-muted/40 text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-muted-foreground block font-sans">Service</span>
                    <span className="font-semibold text-foreground truncate block">{api.serviceName || 'Microservice'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block font-sans">Security</span>
                    <span className="font-semibold text-emerald-500 flex items-center gap-1">
                      <Shield className="w-3 h-3" /> {api.authenticationRequired ? 'Auth Protected' : 'Public'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/60">
                  <span className="text-[11px] text-muted-foreground font-mono flex items-center gap-1">
                    <Key className="w-3 h-3 text-primary" /> {api.rateLimitEnabled ? '200 req/min limit' : 'Unlimited'}
                  </span>
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" rightIcon={<Play className="w-3 h-3" />}>
                    Try It Out
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground uppercase font-mono border-b border-border">
              <tr>
                <th className="px-4 py-3">API Name</th>
                <th className="px-4 py-3">Base Path</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Authentication</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono text-xs">
              {filteredApis.map((api) => (
                <tr
                  key={api.id}
                  onClick={() => {
                    setSelectedApi(api);
                    setIsDrawerOpen(true);
                  }}
                  className="hover:bg-muted/30 transition-colors cursor-pointer"
                >
                  <td className="px-4 py-3.5 font-bold text-foreground font-sans">{api.name}</td>
                  <td className="px-4 py-3.5 text-primary">{api.basePath}</td>
                  <td className="px-4 py-3.5">{api.version || 'v1'}</td>
                  <td className="px-4 py-3.5 text-muted-foreground font-sans">{api.serviceName}</td>
                  <td className="px-4 py-3.5">
                    <StatusIndicator status={api.status.toLowerCase() as any} size="sm" />
                  </td>
                  <td className="px-4 py-3.5">
                    {api.authenticationRequired ? (
                      <span className="text-emerald-500 font-sans font-semibold">JWT / API Key</span>
                    ) : (
                      <span className="text-muted-foreground font-sans">Public</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" rightIcon={<Play className="w-3 h-3" />}>
                      Explore
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ApiDetailsDrawer
        api={selectedApi}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      />
    </div>
  );
}
