import React, { useState, useEffect } from 'react';
import { UserDto, UserStatus } from '@apiguard/shared-types';
import { usersApi } from '../../api/users.api';
import { useToast } from '../../hooks/useToast';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { CustomSelect, SelectOption } from '../../components/ui/CustomSelect';
import { StatusIndicator } from '../../components/common/StatusIndicator';
import {
  User,
  Mail,
  Lock,
  Phone,
  Shield,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Check,
  KeyRound,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';

// -------------------------------------------------------------
// 1. Create User Modal
// -------------------------------------------------------------
interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateUserModal({ isOpen, onClose, onSuccess }: CreateUserModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('');
  const [status, setStatus] = useState<UserStatus | ''>('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isOpen) {
      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setShowPassword(false);
      setRole('');
      setStatus('');
      setEmailVerified(false);
      setErrors({});
      setTouched({});
    }
  }, [isOpen]);

  const validateFirstName = (value: string): string => {
    if (!value || value.trim().length === 0) {
      return 'First name is required';
    }
    if (value.startsWith(' ') || value.endsWith(' ')) {
      return 'First name cannot start or end with spaces';
    }
    if (!/^[a-zA-Z]+( [a-zA-Z]+)*$/.test(value)) {
      return 'Only alphabetic letters (A-Z, a-z) and a single space between words are allowed';
    }
    if (value.length < 3) {
      return 'First name must be at least 3 characters';
    }
    if (value.length > 100) {
      return 'First name cannot exceed 100 characters';
    }
    return '';
  };

  const validateLastName = (value: string): string => {
    if (!value || value.trim().length === 0) {
      return 'Last name is required';
    }
    if (value.startsWith(' ') || value.endsWith(' ')) {
      return 'Last name cannot start or end with spaces';
    }
    if (!/^[a-zA-Z]+( [a-zA-Z]+)*$/.test(value)) {
      return 'Only alphabetic letters (A-Z, a-z) and a single space between words are allowed';
    }
    if (value.length < 3) {
      return 'Last name must be at least 3 characters';
    }
    if (value.length > 100) {
      return 'Last name cannot exceed 100 characters';
    }
    return '';
  };

  const validateEmail = (value: string): string => {
    if (!value || value.trim().length === 0) {
      return 'Work email address is required';
    }
    if (value.startsWith(' ') || value.endsWith(' ')) {
      return 'Email address cannot start or end with spaces';
    }
    if (value.length > 200) {
      return 'Email address cannot exceed 200 characters';
    }
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(value)) {
      return 'Please enter a valid email address (e.g., name@company.com)';
    }
    return '';
  };

  const validatePhone = (value: string): string => {
    if (!value || value.trim().length === 0) {
      return 'Phone number is required';
    }
    if (/\s/.test(value)) {
      return 'Spaces are not allowed in phone number';
    }
    if (!/^\+?[0-9\-]+$/.test(value)) {
      return 'Only numbers (0-9), "+" and "-" are allowed';
    }
    if (value.length < 7 || value.length > 20) {
      return 'Phone number must be between 7 and 20 characters';
    }
    return '';
  };

  const validatePassword = (value: string): string => {
    if (!value) {
      return 'Password is required';
    }
    if (value.startsWith(' ') || value.endsWith(' ')) {
      return 'Password cannot start or end with spaces';
    }
    if (value.length < 8) {
      return 'Password must be at least 8 characters long';
    }
    if (value.length > 128) {
      return 'Password cannot exceed 128 characters';
    }
    const hasMinLength = value.length >= 8;
    const hasUppercase = /[A-Z]/.test(value);
    const hasLowercase = /[a-z]/.test(value);
    const hasNumber = /[0-9]/.test(value);
    const hasSpecial = /[^A-Za-z0-9]/.test(value);

    if (!hasMinLength || !hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
      return 'Password does not meet all complexity requirements below';
    }
    return '';
  };

  const validateRole = (value: string): string => {
    if (!value || value.trim().length === 0) {
      return 'Assigned role is required';
    }
    return '';
  };

  const validateStatus = (value: UserStatus | ''): string => {
    if (!value) {
      return 'Account status is required';
    }
    return '';
  };

  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const allTouched = {
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      password: true,
      role: true,
      status: true,
    };
    setTouched(allTouched);

    const fnErr = validateFirstName(firstName);
    const lnErr = validateLastName(lastName);
    const emErr = validateEmail(email);
    const phErr = validatePhone(phone);
    const pwdErr = validatePassword(password);
    const roleErr = validateRole(role);
    const statusErr = validateStatus(status);

    const newErrors = {
      firstName: fnErr,
      lastName: lnErr,
      email: emErr,
      phone: phErr,
      password: pwdErr,
      role: roleErr,
      status: statusErr,
    };
    setErrors(newErrors);

    if (fnErr || lnErr || emErr || phErr || pwdErr || roleErr || statusErr) {
      return;
    }

    setIsLoading(true);
    try {
      await usersApi.createUser({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password,
        roles: [role],
        status: status as UserStatus,
        emailVerified,
      });

      showToast('success', 'User Created', `User account for ${email} created successfully.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      showToast('error', 'Creation Failed', err.response?.data?.error?.message || err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isLoading && onClose()}
      title="Create New User Account"
      description="Create a verified user account with pre-assigned roles and status directly."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">First Name *</label>
            <Input
              type="text"
              name="firstName"
              autoComplete="off"
              value={firstName}
              onChange={(e) => {
                const val = e.target.value;
                setFirstName(val);
                if (touched.firstName) {
                  setErrors((prev) => ({ ...prev, firstName: validateFirstName(val) }));
                }
              }}
              onBlur={() => {
                setTouched((prev) => ({ ...prev, firstName: true }));
                setErrors((prev) => ({ ...prev, firstName: validateFirstName(firstName) }));
              }}
              placeholder="Jane"
              error={touched.firstName ? errors.firstName : undefined}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Last Name *</label>
            <Input
              type="text"
              name="lastName"
              autoComplete="off"
              value={lastName}
              onChange={(e) => {
                const val = e.target.value;
                setLastName(val);
                if (touched.lastName) {
                  setErrors((prev) => ({ ...prev, lastName: validateLastName(val) }));
                }
              }}
              onBlur={() => {
                setTouched((prev) => ({ ...prev, lastName: true }));
                setErrors((prev) => ({ ...prev, lastName: validateLastName(lastName) }));
              }}
              placeholder="Doe"
              error={touched.lastName ? errors.lastName : undefined}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Email Address *</label>
          <Input
            type="email"
            name="email"
            autoComplete="off"
            value={email}
            onChange={(e) => {
              const val = e.target.value;
              setEmail(val);
              if (touched.email) {
                setErrors((prev) => ({ ...prev, email: validateEmail(val) }));
              }
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, email: true }));
              setErrors((prev) => ({ ...prev, email: validateEmail(email) }));
            }}
            placeholder="jane.doe@example.com"
            error={touched.email ? errors.email : undefined}
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Phone Number *</label>
          <Input
            type="tel"
            name="phone"
            autoComplete="off"
            value={phone}
            onChange={(e) => {
              const val = e.target.value;
              setPhone(val);
              if (touched.phone) {
                setErrors((prev) => ({ ...prev, phone: validatePhone(val) }));
              }
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, phone: true }));
              setErrors((prev) => ({ ...prev, phone: validatePhone(phone) }));
            }}
            placeholder="+1-555-0199"
            error={touched.phone ? errors.phone : undefined}
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Initial Password *</label>
          <Input
            type={showPassword ? 'text' : 'password'}
            name="newPassword"
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              const val = e.target.value;
              setPassword(val);
              if (touched.password) {
                setErrors((prev) => ({ ...prev, password: validatePassword(val) }));
              }
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, password: true }));
              setErrors((prev) => ({ ...prev, password: validatePassword(password) }));
            }}
            placeholder="••••••••••••"
            error={touched.password ? errors.password : undefined}
            leftIcon={<Lock className="w-4 h-4 text-muted-foreground" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1 text-muted-foreground hover:text-foreground cursor-pointer focus:outline-hidden"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
          />
        </div>

        {/* Password Requirements Checklist */}
        <div className="p-3 rounded-lg bg-muted/30 border border-border text-[11px] space-y-1">
          <span className="font-semibold text-muted-foreground block mb-1">Password Requirements:</span>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono">
            <span
              className={`flex items-center gap-1.5 ${hasMinLength ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}`}
            >
              {hasMinLength ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} 8+ Characters
            </span>
            <span
              className={`flex items-center gap-1.5 ${hasUppercase ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}`}
            >
              {hasUppercase ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Upper (A-Z)
            </span>
            <span
              className={`flex items-center gap-1.5 ${hasLowercase ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}`}
            >
              {hasLowercase ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Lower (a-z)
            </span>
            <span
              className={`flex items-center gap-1.5 ${hasNumber ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}`}
            >
              {hasNumber ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Number (0-9)
            </span>
            <span
              className={`flex items-center gap-1.5 col-span-2 ${hasSpecial ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}`}
            >
              {hasSpecial ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Symbol (!@#$)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Assigned Role *</label>
            <CustomSelect
              value={role}
              onChange={(val) => {
                setRole(val);
                if (touched.role) {
                  setErrors((prev) => ({ ...prev, role: validateRole(val) }));
                }
              }}
              placeholder="Select role..."
              error={touched.role ? errors.role : undefined}
              options={[
                { value: 'user', label: 'user', description: 'Standard Consumer' },
                { value: 'operator', label: 'operator', description: 'DevOps Operator' },
                { value: 'auditor', label: 'auditor', description: 'Compliance Auditor' },
                { value: 'admin', label: 'admin', description: 'Platform Super Admin' },
              ]}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Account Status *</label>
            <CustomSelect<UserStatus | ''>
              value={status}
              onChange={(val) => {
                setStatus(val);
                if (touched.status) {
                  setErrors((prev) => ({ ...prev, status: validateStatus(val) }));
                }
              }}
              placeholder="Select status..."
              error={touched.status ? errors.status : undefined}
              options={[
                { value: 'active', label: 'ACTIVE', description: 'Can log in immediately', icon: <StatusIndicator status="active" showText={false} /> },
                { value: 'pending', label: 'PENDING', description: 'Requires approval', icon: <StatusIndicator status="warning" showText={false} /> },
                { value: 'inactive', label: 'INACTIVE', description: 'Deactivated account', icon: <StatusIndicator status="critical" showText={false} /> },
              ]}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="emailVerified"
            checked={emailVerified}
            onChange={(e) => setEmailVerified(e.target.checked)}
            className="rounded border-border text-primary focus:ring-primary h-3.5 w-3.5"
          />
          <label htmlFor="emailVerified" className="text-xs text-muted-foreground cursor-pointer">
            Mark email address as verified immediately
          </label>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" size="sm" isLoading={isLoading} disabled={isLoading}>
            {isLoading ? 'Creating User...' : 'Create Account'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// -------------------------------------------------------------
// 2. Change Status Modal
// -------------------------------------------------------------
interface ChangeStatusModalProps {
  user: UserDto | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ChangeStatusModal({ user, isOpen, onClose, onSuccess }: ChangeStatusModalProps) {
  const [status, setStatus] = useState<UserStatus>(user?.status || 'active');
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (user) {
      setStatus(user.status);
      setReason('');
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsLoading(true);
    try {
      await usersApi.updateStatus(user.id, status, reason);
      showToast('success', 'Status Updated', `User status changed to ${status.toUpperCase()}.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      showToast('error', 'Update Failed', err.response?.data?.error?.message || err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isLoading && onClose()}
      title="Change User Account Status"
      description={`Update account status for ${user?.firstName} ${user?.lastName} (${user?.email}).`}
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">New Lifecycle Status</label>
          <CustomSelect<UserStatus>
            value={status}
            onChange={setStatus}
            options={[
              {
                value: 'active',
                label: 'ACTIVE',
                description: 'Full login and API access',
                icon: <StatusIndicator status="active" showText={false} />,
              },
              {
                value: 'suspended',
                label: 'SUSPENDED',
                description: 'Blocked from authentication',
                icon: <StatusIndicator status="critical" showText={false} />,
              },
              {
                value: 'inactive',
                label: 'INACTIVE',
                description: 'Deactivated account',
                icon: <StatusIndicator status="critical" showText={false} />,
              },
              {
                value: 'locked',
                label: 'LOCKED',
                description: 'Temporary security lockout',
                icon: <StatusIndicator status="warning" showText={false} />,
              },
              {
                value: 'pending',
                label: 'PENDING',
                description: 'Waiting for approval',
                icon: <StatusIndicator status="warning" showText={false} />,
              },
            ]}
          />
        </div>

        {status === 'suspended' || status === 'inactive' ? (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Changing status to {status} will automatically terminate and revoke all active user device sessions.</span>
          </div>
        ) : null}

        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Administrative Reason / Audit Note</label>
          <Input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Employee offboarding or security review"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" size="sm" isLoading={isLoading}>
            {isLoading ? 'Updating...' : 'Save Status'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// -------------------------------------------------------------
// 3. Change Role Modal
// -------------------------------------------------------------
interface ChangeRoleModalProps {
  user: UserDto | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ChangeRoleModal({ user, isOpen, onClose, onSuccess }: ChangeRoleModalProps) {
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (user) {
      setSelectedRoles(user.roles || ['user']);
      setReason('');
    }
  }, [user]);

  const toggleRole = (r: string) => {
    if (selectedRoles.includes(r)) {
      if (selectedRoles.length === 1) {
        showToast('error', 'Validation', 'User must have at least one role assigned.');
        return;
      }
      setSelectedRoles(selectedRoles.filter((item) => item !== r));
    } else {
      setSelectedRoles([...selectedRoles, r]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsLoading(true);
    try {
      await usersApi.updateRoles(user.id, selectedRoles, reason);
      showToast('success', 'Roles Updated', `Assigned roles updated to [${selectedRoles.join(', ')}].`);
      onSuccess();
      onClose();
    } catch (err: any) {
      showToast('error', 'Update Failed', err.response?.data?.error?.message || err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const availableRoles = [
    { id: 'admin', label: 'admin — Full Root Platform Administrator', badgeColor: 'text-rose-500' },
    { id: 'operator', label: 'operator — DevOps & Gateway Operations', badgeColor: 'text-primary' },
    { id: 'auditor', label: 'auditor — Compliance & Audit Read-Only', badgeColor: 'text-amber-500' },
    { id: 'user', label: 'user — Standard Consumer', badgeColor: 'text-muted-foreground' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isLoading && onClose()}
      title="Modify User Roles & Privileges"
      description={`Update assigned RBAC roles for ${user?.firstName} ${user?.lastName}.`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="text-xs font-semibold text-muted-foreground uppercase font-mono">Assigned Roles</label>
          <div className="space-y-2">
            {availableRoles.map((r) => (
              <label
                key={r.id}
                className={`flex items-center gap-3 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${selectedRoles.includes(r.id)
                  ? 'border-primary/40 bg-primary/5'
                  : 'border-border hover:bg-muted/30'
                  }`}
              >
                <input
                  type="checkbox"
                  checked={selectedRoles.includes(r.id)}
                  onChange={() => toggleRole(r.id)}
                  className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                />
                <span className="font-semibold text-foreground font-mono">{r.label}</span>
              </label>
            ))}
          </div>
        </div>

        {selectedRoles.includes('admin') && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Assigning the <strong>admin</strong> role confers unrestricted root authority across all platform microservices and key management.</span>
          </div>
        )}

        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Justification / Audit Note</label>
          <Input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Role change approved in JIRA-4231"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" size="sm" isLoading={isLoading}>
            {isLoading ? 'Saving Roles...' : 'Save Role Assignment'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// -------------------------------------------------------------
// 4. Approve Access Request Modal
// -------------------------------------------------------------
interface ApproveUserModalProps {
  user: UserDto | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ApproveUserModal({ user, isOpen, onClose, onSuccess }: ApproveUserModalProps) {
  const [assignedRole, setAssignedRole] = useState(user?.requestedRole || 'operator');
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (user) {
      setAssignedRole(user.requestedRole || 'operator');
      setReason('');
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsLoading(true);
    try {
      await usersApi.approveUser(user.id, assignedRole, reason);
      showToast('success', 'User Approved', `Access request approved for ${user.email}. Account is now ACTIVE.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      showToast('error', 'Approval Failed', err.response?.data?.error?.message || err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isLoading && onClose()}
      title="Approve User Access Request"
      description="Approve this registration request and activate the user's login access."
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-muted/40 border border-border text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-muted-foreground">User:</span>
            <span className="font-bold text-foreground">{user?.firstName} {user?.lastName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Email:</span>
            <span className="font-mono text-foreground">{user?.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Requested Role:</span>
            <span className="font-mono font-bold text-amber-500 uppercase">{user?.requestedRole || 'user'}</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">Approved Role Assignment</label>
          <CustomSelect
            value={assignedRole}
            onChange={setAssignedRole}
            options={[
              { value: 'operator', label: 'operator', description: 'DevOps Operator' },
              { value: 'auditor', label: 'auditor', description: 'Compliance Auditor' },
              { value: 'user', label: 'user', description: 'Standard Consumer' },
              { value: 'admin', label: 'admin', description: 'Super Administrator' },
            ]}
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Approval Note (Optional)</label>
          <Input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Identity verified via enterprise LDAP"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" size="sm" isLoading={isLoading} className="bg-emerald-600 hover:bg-emerald-700">
            {isLoading ? 'Approving...' : 'Approve & Activate Account'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// -------------------------------------------------------------
// 5. Reject Access Request Modal
// -------------------------------------------------------------
interface RejectUserModalProps {
  user: UserDto | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function RejectUserModal({ user, isOpen, onClose, onSuccess }: RejectUserModalProps) {
  const [reason, setReason] = useState('Access request does not meet verification requirements');
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsLoading(true);
    try {
      await usersApi.rejectUser(user.id, reason);
      showToast('info', 'Request Rejected', `Access request for ${user.email} was rejected.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      showToast('error', 'Rejection Failed', err.response?.data?.error?.message || err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isLoading && onClose()}
      title="Reject Access Request"
      description={`Decline registration request for ${user?.firstName} ${user?.lastName} (${user?.email}).`}
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">Rejection Reason *</label>
          <Input
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Unverified contractor domain"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="destructive" size="sm" isLoading={isLoading}>
            {isLoading ? 'Rejecting...' : 'Reject Request'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// -------------------------------------------------------------
// 6. Reset Password Modal (Admin)
// -------------------------------------------------------------
interface ResetPasswordModalProps {
  user: UserDto | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ResetPasswordModal({ user, isOpen, onClose, onSuccess }: ResetPasswordModalProps) {
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (isOpen) {
      setNewPassword('');
      setError('');
      setTouched(false);
      setShowPassword(false);
    }
  }, [isOpen]);

  const validatePassword = (value: string): string => {
    if (!value || value.trim().length === 0) {
      return 'Password is required';
    }
    if (value.startsWith(' ') || value.endsWith(' ')) {
      return 'Password cannot start or end with spaces';
    }
    if (value.length < 8) {
      return 'Password must be at least 8 characters long';
    }
    if (value.length > 128) {
      return 'Password cannot exceed 128 characters';
    }
    const hasMinLength = value.length >= 8;
    const hasUppercase = /[A-Z]/.test(value);
    const hasLowercase = /[a-z]/.test(value);
    const hasNumber = /[0-9]/.test(value);
    const hasSpecial = /[^A-Za-z0-9]/.test(value);

    if (!hasMinLength || !hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
      return 'Password does not meet all complexity requirements below';
    }
    return '';
  };

  const hasMinLength = newPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasLowercase = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
  const isPasswordValid = hasMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecial;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);

    const err = validatePassword(newPassword);
    setError(err);
    if (err || !user) {
      return;
    }

    setIsLoading(true);
    try {
      await usersApi.resetPassword(user.id, newPassword);
      showToast('success', 'Password Reset', `Password updated and sessions revoked for ${user.email}.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      showToast('error', 'Reset Failed', err.response?.data?.error?.message || err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isLoading && onClose()}
      title="Admin Password Reset"
      description={`Set a new password for ${user?.firstName} ${user?.lastName} (${user?.email}).`}
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">New Temporary Password *</label>
          <Input
            type={showPassword ? 'text' : 'password'}
            name="newPassword"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (touched) {
                setError(validatePassword(e.target.value));
              }
            }}
            onBlur={() => {
              setTouched(true);
              setError(validatePassword(newPassword));
            }}
            placeholder="••••••••••••"
            error={touched && error ? error : undefined}
            leftIcon={<Lock className="w-4 h-4 text-muted-foreground" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1 text-muted-foreground hover:text-foreground cursor-pointer focus:outline-hidden"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
          />
        </div>

        {/* Password Requirements Checklist matching RegisterScreen */}
        <div className="p-3 rounded-lg bg-muted/30 border border-border text-[11px] space-y-1">
          <span className="font-semibold text-muted-foreground block mb-1">Password Requirements:</span>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono">
            <span
              className={`flex items-center gap-1.5 ${hasMinLength ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                }`}
            >
              {hasMinLength ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} 8+
              Characters
            </span>
            <span
              className={`flex items-center gap-1.5 ${hasUppercase ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                }`}
            >
              {hasUppercase ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Upper
              (A-Z)
            </span>
            <span
              className={`flex items-center gap-1.5 ${hasLowercase ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                }`}
            >
              {hasLowercase ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Lower
              (a-z)
            </span>
            <span
              className={`flex items-center gap-1.5 ${hasNumber ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                }`}
            >
              {hasNumber ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Number
              (0-9)
            </span>
            <span
              className={`flex items-center gap-1.5 col-span-2 ${hasSpecial ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                }`}
            >
              {hasSpecial ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Symbol
              (!@#$)
            </span>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs flex items-start gap-2">
          <KeyRound className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Resetting this password will immediately invalidate all active device sessions for this user.</span>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            isLoading={isLoading}
            disabled={isLoading || (touched && !isPasswordValid)}
          >
            {isLoading ? 'Resetting...' : 'Update Password'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// -------------------------------------------------------------
// 7. Unlock Account Modal
// -------------------------------------------------------------
interface UnlockAccountModalProps {
  user: UserDto | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function UnlockAccountModal({ user, isOpen, onClose, onSuccess }: UnlockAccountModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  const handleUnlock = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      await usersApi.unlockUser(user.id);
      showToast('success', 'Account Unlocked', `Lockout cleared for ${user.email}. User can now sign in.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      showToast('error', 'Unlock Failed', err.response?.data?.error?.message || err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isLoading && onClose()}
      title="Unlock User Account"
      description={`Clear brute-force lockout for ${user?.firstName} ${user?.lastName} (${user?.email}).`}
      maxWidth="sm"
    >
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>This will reset the failed login attempt counter and immediately allow the user to authenticate.</span>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="button" size="sm" isLoading={isLoading} onClick={handleUnlock} className="bg-emerald-600 hover:bg-emerald-700">
            {isLoading ? 'Unlocking...' : 'Unlock Account Now'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
