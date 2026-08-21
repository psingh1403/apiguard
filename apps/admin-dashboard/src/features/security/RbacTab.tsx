import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Shield, Check, X, Lock, Users } from 'lucide-react';

export function RbacTab() {
  const roles = [
    {
      name: 'admin',
      label: 'Platform Administrator',
      badge: 'Full Root Access',
      badgeColor: 'bg-rose-500/10 text-rose-500 border border-rose-500/20',
      description: 'Unrestricted control across all microservices, API definitions, keys, and policy settings.',
      usersCount: 2,
    },
    {
      name: 'operator',
      label: 'DevOps Operator',
      badge: 'Operational Control',
      badgeColor: 'bg-primary/10 text-primary border border-primary/20',
      description: 'Manage routes, deploy services, rotate API keys, inspect traffic, and configure rate limit policies.',
      usersCount: 5,
    },
    {
      name: 'auditor',
      label: 'Security & Compliance Auditor',
      badge: 'Read-Only Audit',
      badgeColor: 'bg-amber-500/10 text-amber-500 border border-amber-500/20',
      description: 'Inspect logs, read analytics, view security events, and audit RBAC configuration.',
      usersCount: 3,
    },
    {
      name: 'user',
      label: 'Standard Consumer',
      badge: 'Self Service',
      badgeColor: 'bg-muted text-muted-foreground border border-border',
      description: 'Standard end-user access to profile data and self-placed orders.',
      usersCount: 1420,
    },
  ];

  const permissions = [
    { key: 'api:read', name: 'Read API Catalog & Docs', admin: true, operator: true, auditor: true, user: false },
    { key: 'api:create', name: 'Register New APIs', admin: true, operator: false, auditor: false, user: false },
    { key: 'api:update', name: 'Update API Configuration', admin: true, operator: true, auditor: false, user: false },
    { key: 'api:delete', name: 'Delete API Definitions', admin: true, operator: false, auditor: false, user: false },
    { key: 'service:read', name: 'Inspect Microservices', admin: true, operator: true, auditor: true, user: false },
    { key: 'service:create', name: 'Register Microservices', admin: true, operator: false, auditor: false, user: false },
    { key: 'service:update', name: 'Modify Service Settings', admin: true, operator: true, auditor: false, user: false },
    { key: 'api-key:read', name: 'List API Keys (Masked)', admin: true, operator: true, auditor: true, user: false },
    { key: 'api-key:create', name: 'Generate New API Keys', admin: true, operator: true, auditor: false, user: false },
    { key: 'api-key:rotate', name: 'Rotate API Key Secret', admin: true, operator: true, auditor: false, user: false },
    { key: 'api-key:revoke', name: 'Revoke Machine Credentials', admin: true, operator: true, auditor: false, user: false },
    { key: 'audit:read', name: 'Read Security & Audit Logs', admin: true, operator: true, auditor: true, user: false },
    { key: 'analytics:read', name: 'View Traffic Analytics', admin: true, operator: true, auditor: true, user: false },
    { key: 'user:read', name: 'View User Profiles', admin: true, operator: true, auditor: true, user: true },
    { key: 'user:update', name: 'Modify Own User Profile', admin: true, operator: false, auditor: false, user: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-bold text-foreground">Role-Based Access Control (RBAC)</h3>
        <p className="text-xs text-muted-foreground">
          Platform role hierarchy, policy definitions, and granular permission enforcement matrix.
        </p>
      </div>

      {/* Role Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {roles.map((role) => (
          <Card key={role.name} className="bg-card flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${role.badgeColor}`}>
                  {role.name}
                </span>
                <span className="text-xs text-muted-foreground flex items-center gap-1 font-mono">
                  <Users className="w-3 h-3" /> {role.usersCount}
                </span>
              </div>
              <CardTitle className="text-sm font-bold mt-2">{role.label}</CardTitle>
              <p className="text-xs text-muted-foreground mt-1">{role.description}</p>
            </CardHeader>
          </Card>
        ))}
      </div>

      {/* Permissions Matrix */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground uppercase font-mono border-b border-border">
            <tr>
              <th className="px-4 py-3">Permission Key</th>
              <th className="px-4 py-3">Capability</th>
              <th className="px-4 py-3 text-center">admin</th>
              <th className="px-4 py-3 text-center">operator</th>
              <th className="px-4 py-3 text-center">auditor</th>
              <th className="px-4 py-3 text-center">user</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono text-xs">
            {permissions.map((p) => (
              <tr key={p.key} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3 font-semibold text-primary">{p.key}</td>
                <td className="px-4 py-3 font-sans text-foreground">{p.name}</td>
                <td className="px-4 py-3 text-center">
                  {p.admin ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-muted-foreground/40 mx-auto" />}
                </td>
                <td className="px-4 py-3 text-center">
                  {p.operator ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-muted-foreground/40 mx-auto" />}
                </td>
                <td className="px-4 py-3 text-center">
                  {p.auditor ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-muted-foreground/40 mx-auto" />}
                </td>
                <td className="px-4 py-3 text-center">
                  {p.user ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-muted-foreground/40 mx-auto" />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
