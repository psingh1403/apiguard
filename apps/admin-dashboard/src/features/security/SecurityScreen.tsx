import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { KpiCard } from '../../components/ui/Card';
import { DataTable, Column } from '../../components/tables/DataTable';
import { FilterBar } from '../../components/tables/FilterBar';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { SecurityEventDrawer } from './SecurityEventDrawer';
import { ApiKeysTab } from './ApiKeysTab';
import { RbacTab } from './RbacTab';
import { SecurityEvent, SecurityKPIs } from '../../types/security.types';
import { securityApi } from '../../api/security.api';
import { formatCompactNumber, formatPercent } from '../../utils/format';
import { ShieldCheck, ShieldAlert, Key, Lock, Eye, AlertOctagon, RefreshCw, Users } from 'lucide-react';

export function SecurityScreen() {
  const [activeTab, setActiveTab] = useState<'keys' | 'rbac' | 'events'>('keys');
  const [kpis, setKpis] = useState<SecurityKPIs | null>(null);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');

  const [selectedEvent, setSelectedEvent] = useState<SecurityEvent | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await securityApi.getSecurityData();
      setKpis(res.kpis);
      setEvents(res.events);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredEvents = events.filter((e) => {
    const matchesSearch =
      e.eventName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.sourceIp.includes(searchQuery) ||
      e.targetRoute.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSeverity = severityFilter === 'ALL' || e.severity === severityFilter;
    return matchesSearch && matchesSeverity;
  });

  const columns: Column<SecurityEvent>[] = [
    {
      key: 'eventName',
      header: 'Security Incident',
      sortable: true,
      render: (e) => (
        <div>
          <span className="font-semibold text-foreground">{e.eventName}</span>
          <p className="text-[11px] font-mono text-muted-foreground">{e.method} {e.targetRoute}</p>
        </div>
      ),
    },
    {
      key: 'severity',
      header: 'Severity',
      sortable: true,
      render: (e) => {
        const colors = {
          CRITICAL: 'bg-rose-500/20 text-rose-500 border-rose-500/30',
          HIGH: 'bg-amber-500/20 text-amber-500 border-amber-500/30',
          MEDIUM: 'bg-blue-500/20 text-blue-500 border-blue-500/30',
          LOW: 'bg-muted text-muted-foreground border-border',
        };
        return (
          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${colors[e.severity]}`}>
            {e.severity}
          </span>
        );
      },
    },
    {
      key: 'sourceIp',
      header: 'Source IP',
      sortable: true,
      render: (e) => (
        <div className="font-mono text-xs">
          <span className="font-semibold text-foreground">{e.sourceIp}</span>
          <span className="text-[10px] text-muted-foreground block">{e.geoCountry || 'Unknown'}</span>
        </div>
      ),
    },
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (e) => <span className="text-xs text-muted-foreground font-mono">{e.timestamp}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (e) => (
        <span
          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
            e.status === 'BLOCKED'
              ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
              : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
          }`}
        >
          {e.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Inspect',
      width: '70px',
      render: (e) => (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={() => {
            setSelectedEvent(e);
            setIsDetailsOpen(true);
          }}
        >
          <Eye className="w-4 h-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Security & Access Control Center"
        description="Manage API keys, inspect RBAC permission enforcement, and monitor authentication threats and audit events."
        badge={
          <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            SHA-256 Key Guard Active
          </span>
        }
        actions={
          <Button variant="outline" size="sm" onClick={loadData} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh Center
          </Button>
        }
      />

      {/* Tabs Navigation */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab('keys')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 cursor-pointer transition-colors flex items-center gap-2 ${
            activeTab === 'keys'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Key className="w-4 h-4" /> API Keys & Credentials
        </button>
        <button
          onClick={() => setActiveTab('rbac')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 cursor-pointer transition-colors flex items-center gap-2 ${
            activeTab === 'rbac'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Users className="w-4 h-4" /> RBAC & Permissions
        </button>
        <button
          onClick={() => setActiveTab('events')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 cursor-pointer transition-colors flex items-center gap-2 ${
            activeTab === 'events'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <ShieldAlert className="w-4 h-4" /> Threat & Audit Log
        </button>
      </div>

      {/* Tab 1: API Keys */}
      {activeTab === 'keys' && <ApiKeysTab />}

      {/* Tab 2: RBAC Matrix */}
      {activeTab === 'rbac' && <RbacTab />}

      {/* Tab 3: Threats & Audit */}
      {activeTab === 'events' && (
        <div className="space-y-6">
          {kpis && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono">
              <KpiCard
                title="Total Auth Reqs"
                value={formatCompactNumber(kpis.totalAuthRequests24h)}
                comparisonLabel="JWT & API Key tokens"
                icon={<Lock className="w-4 h-4 text-primary" />}
              />
              <KpiCard
                title="Failed Auth"
                value={formatPercent(kpis.failedAuthPercent)}
                comparisonLabel={`${kpis.failedAuthRequests24h} failures`}
                icon={<AlertOctagon className="w-4 h-4 text-rose-400" />}
              />
              <KpiCard
                title="Invalid JWTs"
                value={kpis.invalidJwtCount}
                comparisonLabel="Signature mismatches"
                icon={<ShieldAlert className="w-4 h-4 text-amber-400" />}
              />
              <KpiCard
                title="Expired Tokens"
                value={kpis.expiredTokenCount}
                comparisonLabel="Clock expiration drops"
                icon={<Key className="w-4 h-4 text-cyan-400" />}
              />
              <KpiCard
                title="Invalid Keys"
                value={kpis.invalidApiKeyCount}
                comparisonLabel="Unknown or revoked"
                icon={<ShieldAlert className="w-4 h-4 text-purple-400" />}
              />
              <KpiCard
                title="Blocked Threats"
                value={kpis.blockedThreatsCount}
                comparisonLabel="WAF & Brute Force"
                icon={<ShieldCheck className="w-4 h-4 text-emerald-500" />}
              />
            </div>
          )}

          <FilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search event, source IP, or route..."
            onReset={() => {
              setSearchQuery('');
              setSeverityFilter('ALL');
            }}
            onRefresh={loadData}
            isRefreshing={isLoading}
          >
            <div className="w-36">
              <Select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
                <option value="ALL">All Severities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </Select>
            </div>
          </FilterBar>

          <DataTable
            columns={columns}
            data={filteredEvents}
            isLoading={isLoading}
            emptyMessage="No security events detected."
            onRowClick={(e) => {
              setSelectedEvent(e);
              setIsDetailsOpen(true);
            }}
          />

          <SecurityEventDrawer
            event={selectedEvent}
            isOpen={isDetailsOpen}
            onClose={() => setIsDetailsOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
