import React, { useState, useEffect, useCallback } from 'react';
import { UserDto, UserStatus, UserStatsDto } from '@apiguard/shared-types';
import { usersApi } from '../../api/users.api';
import { useToast } from '../../hooks/useToast';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Pagination } from '../../components/ui/Pagination';
import { StatusIndicator } from '../../components/common/StatusIndicator';
import {
  UserDetailDrawer,
} from './UserDetailDrawer';
import {
  CreateUserModal,
  ChangeStatusModal,
  ChangeRoleModal,
  ApproveUserModal,
  RejectUserModal,
  ResetPasswordModal,
  UnlockAccountModal,
} from './UserModals';
import {
  Users,
  UserCheck,
  Clock,
  ShieldAlert,
  Search,
  Plus,
  RefreshCw,
  MoreVertical,
  CheckCircle2,
  AlertCircle,
  Lock,
  KeyRound,
  Shield,
  Filter,
  ArrowUpDown,
  Check,
  X,
  ExternalLink,
} from 'lucide-react';

export function UsersScreen() {
  const [users, setUsers] = useState<UserDto[]>([]);
  const [pendingUsers, setPendingUsers] = useState<UserDto[]>([]);
  const [stats, setStats] = useState<UserStatsDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'roles'>('all');

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'createdAt' | 'email' | 'firstName' | 'status'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalUsers, setTotalUsers] = useState(0);

  // Modals & Drawer State
  const [selectedUser, setSelectedUser] = useState<UserDto | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [isRoleOpen, setIsRoleOpen] = useState(false);
  const [isApproveOpen, setIsApproveOpen] = useState(false);
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [isResetPassOpen, setIsResetPassOpen] = useState(false);
  const [isUnlockOpen, setIsUnlockOpen] = useState(false);
  const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);

  const { showToast } = useToast();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const offset = (page - 1) * pageSize;
      const [usersRes, statsRes, pendingRes] = await Promise.all([
        usersApi.getUsers({
          search: search.trim() || undefined,
          status: statusFilter !== 'all' ? (statusFilter as UserStatus) : undefined,
          role: roleFilter !== 'all' ? roleFilter : undefined,
          sortBy,
          sortOrder,
          limit: pageSize,
          offset,
        }),
        usersApi.getUserStats(),
        usersApi.getUsers({ status: 'pending', limit: 100 }),
      ]);

      if (usersRes) {
        setUsers(usersRes.items || []);
        setTotalUsers(usersRes.total || 0);
      }

      if (statsRes) {
        setStats(statsRes);
      }

      if (pendingRes) {
        setPendingUsers(pendingRes.items || []);
      }
    } catch (err: any) {
      showToast('error', 'Failed to load users', err.response?.data?.error?.message || err.message);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, search, statusFilter, roleFilter, sortBy, sortOrder, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Click outside listener for action dropdown menus
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.user-action-menu-container')) {
        setActiveActionMenuId(null);
      }
    };

    if (activeActionMenuId) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [activeActionMenuId]);

  const handleOpenDetail = (user: UserDto) => {
    setSelectedUser(user);
    setIsDetailOpen(true);
    setActiveActionMenuId(null);
  };

  const handleOpenStatus = (user: UserDto) => {
    setSelectedUser(user);
    setIsStatusOpen(true);
    setActiveActionMenuId(null);
  };

  const handleOpenRole = (user: UserDto) => {
    setSelectedUser(user);
    setIsRoleOpen(true);
    setActiveActionMenuId(null);
  };

  const handleOpenApprove = (user: UserDto) => {
    setSelectedUser(user);
    setIsApproveOpen(true);
    setActiveActionMenuId(null);
  };

  const handleOpenReject = (user: UserDto) => {
    setSelectedUser(user);
    setIsRejectOpen(true);
    setActiveActionMenuId(null);
  };

  const handleOpenResetPass = (user: UserDto) => {
    setSelectedUser(user);
    setIsResetPassOpen(true);
    setActiveActionMenuId(null);
  };

  const handleOpenUnlock = (user: UserDto) => {
    setSelectedUser(user);
    setIsUnlockOpen(true);
    setActiveActionMenuId(null);
  };

  const roleColors: Record<string, string> = {
    admin: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
    operator: 'bg-primary/10 text-primary border-primary/20',
    auditor: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    user: 'bg-muted text-muted-foreground border-border',
  };

  return (
    <div className="space-y-6 select-none animate-in fade-in-50 duration-200">
      {/* Top Header */}
      <PageHeader
        title="Admin User Management"
        description="Enterprise access governance, RBAC role assignment, account lifecycle transitions, and registration approvals."
        badge={
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              RBAC Control Plane
            </span>
          </div>
        }
      />

      {/* Metrics Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">Total Registered</span>
              <Users className="w-4 h-4 text-primary" />
            </div>
            <CardTitle className="text-2xl font-bold font-mono text-foreground mt-1">
              {stats?.totalUsers ?? '...'}
            </CardTitle>
            <p className="text-[11px] text-muted-foreground mt-0.5">Identities across all states</p>
          </CardHeader>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">Active Users</span>
              <UserCheck className="w-4 h-4 text-emerald-500" />
            </div>
            <CardTitle className="text-2xl font-bold font-mono text-emerald-500 mt-1">
              {stats?.activeUsers ?? '...'}
            </CardTitle>
            <p className="text-[11px] text-muted-foreground mt-0.5">Authorized for authentication</p>
          </CardHeader>
        </Card>

        <Card
          className={`bg-card cursor-pointer hover:border-amber-500/40 transition-colors ${
            pendingUsers.length > 0 ? 'border-amber-500/30' : ''
          }`}
          onClick={() => setActiveTab('pending')}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">Pending Approvals</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <CardTitle className="text-2xl font-bold font-mono text-amber-500 mt-1 flex items-center gap-2">
              {stats?.pendingUsers ?? pendingUsers.length}
              {pendingUsers.length > 0 && (
                <span className="text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 border border-amber-500/30">
                  Action Needed
                </span>
              )}
            </CardTitle>
            <p className="text-[11px] text-muted-foreground mt-0.5">Queued access requests</p>
          </CardHeader>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">Locked / Suspended</span>
              <ShieldAlert className="w-4 h-4 text-rose-500" />
            </div>
            <CardTitle className="text-2xl font-bold font-mono text-rose-500 mt-1">
              {(stats?.lockedUsers || 0) + (stats?.suspendedUsers || 0)}
            </CardTitle>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {stats?.lockedUsers || 0} locked • {stats?.suspendedUsers || 0} suspended
            </p>
          </CardHeader>
        </Card>
      </div>

      {/* Tabs Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-3">
        <div className="flex rounded-lg border border-border p-1 bg-muted/40">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'all'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            All Accounts ({totalUsers})
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'pending'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Pending Approvals
            {pendingUsers.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-500">
                {pendingUsers.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('roles')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'roles'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Role Hierarchy & RBAC
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Create User Account
          </Button>
        </div>
      </div>

      {activeTab === 'all' ? (
        <div className="space-y-4">
          {/* Search and Filters Bar */}
          <div className="p-3.5 rounded-xl border border-border bg-card/60 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex-1 relative">
              <Input
                type="text"
                placeholder="Search by name, email or phone..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                leftIcon={<Search className="w-4 h-4 text-muted-foreground" />}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Filter className="w-3.5 h-3.5 text-primary" />
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-border bg-muted/40 text-foreground text-xs font-mono"
                >
                  <option value="all">All States</option>
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="locked">Locked</option>
                  <option value="suspended">Suspended</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span>Role:</span>
                <select
                  value={roleFilter}
                  onChange={(e) => {
                    setRoleFilter(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-border bg-muted/40 text-foreground text-xs font-mono"
                >
                  <option value="all">All Roles</option>
                  <option value="admin">admin</option>
                  <option value="operator">operator</option>
                  <option value="auditor">auditor</option>
                  <option value="user">user</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ArrowUpDown className="w-3.5 h-3.5 text-primary" />
                <span>Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded-lg border border-border bg-muted/40 text-foreground text-xs font-mono"
                >
                  <option value="createdAt">Created Date</option>
                  <option value="email">Email</option>
                  <option value="firstName">Name</option>
                  <option value="status">Status</option>
                </select>
                <button
                  type="button"
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="px-2 py-1.5 rounded-lg border border-border bg-muted/40 text-foreground text-xs font-mono uppercase"
                  title="Toggle Ascending / Descending"
                >
                  {sortOrder}
                </button>
              </div>
            </div>
          </div>

          {/* Users Table */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground font-mono uppercase text-[10px] border-b border-border">
                  <tr>
                    <th className="px-4 py-3">User & Identity</th>
                    <th className="px-4 py-3">Assigned Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Email Verified</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-sans">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-xs font-mono text-muted-foreground">
                        {isLoading ? 'Loading users...' : 'No users match the specified filters.'}
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const primaryRole = u.roles?.[0] || 'user';
                      const roleStyle = roleColors[primaryRole] || roleColors.user;

                      return (
                        <tr key={u.id} className="hover:bg-muted/20 transition-colors">
                          {/* User Column */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-primary/20 text-primary flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden border border-border">
                                {u.avatarUrl ? (
                                  <img src={u.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                                ) : u.firstName && u.lastName ? (
                                  `${u.firstName[0]}${u.lastName[0]}`
                                ) : (
                                  'AG'
                                )}
                              </div>
                              <div className="min-w-0">
                                <p
                                  onClick={() => handleOpenDetail(u)}
                                  className="font-bold text-foreground hover:text-primary cursor-pointer truncate"
                                >
                                  {u.firstName} {u.lastName}
                                </p>
                                <p className="text-[11px] font-mono text-muted-foreground truncate">{u.email}</p>
                              </div>
                            </div>
                          </td>

                          {/* Role Column */}
                          <td className="px-4 py-3 font-mono">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${roleStyle}`}>
                              {primaryRole}
                            </span>
                          </td>

                          {/* Status Column */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <StatusIndicator
                                status={
                                  u.status === 'active'
                                    ? 'active'
                                    : u.status === 'locked' || u.status === 'suspended'
                                    ? 'critical'
                                    : 'warning'
                                }
                                showText={false}
                              />
                              <span className="capitalize font-semibold text-foreground font-mono text-[11px]">{u.status}</span>
                            </div>
                            {u.lockedUntil && (
                              <span className="text-[10px] text-rose-500 font-mono block">Locked until expiry</span>
                            )}
                          </td>

                          {/* Email Verified */}
                          <td className="px-4 py-3">
                            {u.emailVerified ? (
                              <span className="inline-flex items-center gap-1 text-emerald-500 font-medium text-[11px]">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-500 font-medium text-[11px]">
                                <AlertCircle className="w-3.5 h-3.5" /> Unverified
                              </span>
                            )}
                          </td>

                          {/* Created */}
                          <td className="px-4 py-3 font-mono text-muted-foreground text-[11px]">
                            {new Date(u.createdAt).toLocaleDateString()}
                          </td>

                          {/* Actions Dropdown */}
                          <td className="px-4 py-3 text-right relative">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenDetail(u)}
                                className="h-7 text-xs"
                              >
                                Details
                              </Button>

                              <div className="relative user-action-menu-container">
                                <button
                                  type="button"
                                  onClick={() => setActiveActionMenuId(activeActionMenuId === u.id ? null : u.id)}
                                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                  title="Actions"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>

                                {activeActionMenuId === u.id && (
                                  <div className="absolute right-0 mt-1 w-48 rounded-xl border border-border bg-card shadow-2xl p-1 z-40 text-left animate-in fade-in zoom-in-95 duration-100 text-xs">
                                    {u.status === 'pending' ? (
                                      <>
                                        <button
                                          onClick={() => handleOpenRole(u)}
                                          className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-md hover:bg-muted text-foreground transition-colors cursor-pointer"
                                        >
                                          <Shield className="w-3.5 h-3.5 text-primary" /> Modify Roles
                                        </button>
                                        <button
                                          onClick={() => handleOpenApprove(u)}
                                          className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-md hover:bg-emerald-500/10 text-emerald-500 transition-colors cursor-pointer"
                                        >
                                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve Request
                                        </button>
                                        <button
                                          onClick={() => handleOpenReject(u)}
                                          className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-md hover:bg-rose-500/10 text-rose-500 transition-colors cursor-pointer"
                                        >
                                          <X className="w-3.5 h-3.5" /> Reject Request
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        <button
                                          onClick={() => handleOpenStatus(u)}
                                          className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-md hover:bg-muted text-foreground transition-colors cursor-pointer"
                                        >
                                          <StatusIndicator status="active" showText={false} /> Change Status
                                        </button>

                                        <button
                                          onClick={() => handleOpenRole(u)}
                                          className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-md hover:bg-muted text-foreground transition-colors cursor-pointer"
                                        >
                                          <Shield className="w-3.5 h-3.5 text-primary" /> Modify Roles
                                        </button>

                                        {u.status === 'locked' || u.lockedUntil ? (
                                          <button
                                            onClick={() => handleOpenUnlock(u)}
                                            className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-md hover:bg-emerald-500/10 text-emerald-500 transition-colors cursor-pointer"
                                          >
                                            <Lock className="w-3.5 h-3.5" /> Unlock Account
                                          </button>
                                        ) : null}

                                        <button
                                          onClick={() => handleOpenResetPass(u)}
                                          className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-md hover:bg-muted text-foreground transition-colors cursor-pointer"
                                        >
                                          <KeyRound className="w-3.5 h-3.5 text-amber-500" /> Reset Password
                                        </button>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Component */}
            <Pagination
              currentPage={page}
              totalItems={totalUsers}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setPage(1);
              }}
              itemLabel="users"
            />
          </div>
        </div>
      ) : activeTab === 'pending' ? (
        /* Pending Access Requests Queue */
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/10 text-xs text-amber-500 flex items-start gap-3">
            <Clock className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-foreground">Access Approvals Queue</p>
              <p className="text-muted-foreground mt-0.5">
                New user self-registrations require administrator review before accounts are granted active authentication privileges.
              </p>
            </div>
          </div>

          {pendingUsers.length === 0 ? (
            <div className="p-12 text-center rounded-xl border border-dashed border-border bg-card text-xs text-muted-foreground font-mono">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
              All access requests have been reviewed and approved. No pending requests.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingUsers.map((pUser) => (
                <Card key={pUser.id} className="border-amber-500/30 bg-card hover:border-amber-500/60 transition-colors">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center font-bold text-sm">
                          {pUser.firstName[0]}{pUser.lastName[0]}
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-foreground">{pUser.firstName} {pUser.lastName}</h3>
                          <p className="text-xs font-mono text-muted-foreground">{pUser.email}</p>
                        </div>
                      </div>

                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 border border-amber-500/30">
                        Requested: {pUser.requestedRole || 'operator'}
                      </span>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-0">
                    <div className="p-3 rounded-lg bg-muted/30 border border-border text-xs space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Contact Phone:</span>
                        <span className="font-mono text-foreground">{pUser.phone || 'None provided'}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Registration Timestamp:</span>
                        <span className="font-mono text-foreground">{new Date(pUser.createdAt).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Email Verification:</span>
                        <span className="font-mono text-amber-500">Pending Review</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenReject(pUser)}
                        className="text-rose-500 border-rose-500/30 hover:bg-rose-500/10 text-xs"
                      >
                        Reject Request
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleOpenApprove(pUser)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-xs"
                        leftIcon={<Check className="w-3.5 h-3.5" />}
                      >
                        Approve & Activate
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Role Distribution & Hierarchy Tab */
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-card">
              <CardHeader className="pb-3">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 w-fit">
                  admin
                </span>
                <CardTitle className="text-sm font-bold mt-2">Platform Super Admin</CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Full root authority over microservices, routes, API keys, and user management.
                </p>
                <p className="text-xs font-mono font-bold text-foreground mt-3">
                  {stats?.roleDistribution?.admin || 0} Account(s)
                </p>
              </CardHeader>
            </Card>

            <Card className="bg-card">
              <CardHeader className="pb-3">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 w-fit">
                  operator
                </span>
                <CardTitle className="text-sm font-bold mt-2">DevOps Operator</CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Deploy services, manage dynamic routes, configure rate limits, and inspect traffic.
                </p>
                <p className="text-xs font-mono font-bold text-foreground mt-3">
                  {stats?.roleDistribution?.operator || 0} Account(s)
                </p>
              </CardHeader>
            </Card>

            <Card className="bg-card">
              <CardHeader className="pb-3">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 w-fit">
                  auditor
                </span>
                <CardTitle className="text-sm font-bold mt-2">Compliance Auditor</CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Read-only audit inspection of logs, metrics, security events, and RBAC matrix.
                </p>
                <p className="text-xs font-mono font-bold text-foreground mt-3">
                  {stats?.roleDistribution?.auditor || 0} Account(s)
                </p>
              </CardHeader>
            </Card>

            <Card className="bg-card">
              <CardHeader className="pb-3">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border w-fit">
                  user
                </span>
                <CardTitle className="text-sm font-bold mt-2">Standard Consumer</CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Self-service access to profile settings, own sessions, and consumer endpoints.
                </p>
                <p className="text-xs font-mono font-bold text-foreground mt-3">
                  {stats?.roleDistribution?.user || 0} Account(s)
                </p>
              </CardHeader>
            </Card>
          </div>
        </div>
      )}

      {/* Modals & Slide-out Drawers */}
      <CreateUserModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={loadData}
      />

      <ChangeStatusModal
        user={selectedUser}
        isOpen={isStatusOpen}
        onClose={() => setIsStatusOpen(false)}
        onSuccess={loadData}
      />

      <ChangeRoleModal
        user={selectedUser}
        isOpen={isRoleOpen}
        onClose={() => setIsRoleOpen(false)}
        onSuccess={loadData}
      />

      <ApproveUserModal
        user={selectedUser}
        isOpen={isApproveOpen}
        onClose={() => setIsApproveOpen(false)}
        onSuccess={loadData}
      />

      <RejectUserModal
        user={selectedUser}
        isOpen={isRejectOpen}
        onClose={() => setIsRejectOpen(false)}
        onSuccess={loadData}
      />

      <ResetPasswordModal
        user={selectedUser}
        isOpen={isResetPassOpen}
        onClose={() => setIsResetPassOpen(false)}
        onSuccess={loadData}
      />

      <UnlockAccountModal
        user={selectedUser}
        isOpen={isUnlockOpen}
        onClose={() => setIsUnlockOpen(false)}
        onSuccess={loadData}
      />

      <UserDetailDrawer
        userId={selectedUser?.id || null}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        onRefreshList={loadData}
      />
    </div>
  );
}
