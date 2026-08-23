import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { CustomSelect } from '../../components/ui/CustomSelect';
import {
  Shield,
  Lock,
  Mail,
  User,
  Phone,
  ArrowRight,
  Check,
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
} from 'lucide-react';

export function RegisterScreen() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [requestedRole, setRequestedRole] = useState('');
  const [reason, setReason] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [verificationToken, setVerificationToken] = useState<string | null>(null);

  // Field validation errors state
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Validation functions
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

  const validateRequestedRole = (value: string): string => {
    if (!value || value === '' || value === 'select') {
      return 'Please select an access tier';
    }
    return '';
  };

  const validatePassword = (value: string): string => {
    if (!value) {
      return 'Password is required';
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

  const validateConfirmPassword = (value: string, originalPassword: string): string => {
    if (!value) {
      return 'Please confirm your password';
    }
    if (value !== originalPassword) {
      return 'Passwords do not match';
    }
    return '';
  };

  // Password Complexity Checklist Evaluation
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const isMatch = password.length > 0 && password === confirmPassword;
  const isPasswordValid = hasMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecial;

  // Complete Form Validity Check
  const isFormValid =
    Boolean(firstName) &&
    Boolean(lastName) &&
    Boolean(email) &&
    Boolean(phone) &&
    Boolean(requestedRole) &&
    Boolean(password) &&
    Boolean(confirmPassword) &&
    !validateFirstName(firstName) &&
    !validateLastName(lastName) &&
    !validateEmail(email) &&
    !validatePhone(phone) &&
    !validateRequestedRole(requestedRole) &&
    !validatePassword(password) &&
    !validateConfirmPassword(confirmPassword, password);

  // Handle Field Blur
  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    let errorMsg = '';
    switch (field) {
      case 'firstName':
        errorMsg = validateFirstName(firstName);
        break;
      case 'lastName':
        errorMsg = validateLastName(lastName);
        break;
      case 'email':
        errorMsg = validateEmail(email);
        break;
      case 'phone':
        errorMsg = validatePhone(phone);
        break;
      case 'requestedRole':
        errorMsg = validateRequestedRole(requestedRole);
        break;
      case 'password':
        errorMsg = validatePassword(password);
        break;
      case 'confirmPassword':
        errorMsg = validateConfirmPassword(confirmPassword, password);
        break;
      default:
        break;
    }
    setErrors((prev) => ({ ...prev, [field]: errorMsg }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Mark all as touched
    const allTouched = {
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      requestedRole: true,
      password: true,
      confirmPassword: true,
    };
    setTouched(allTouched);

    const fnErr = validateFirstName(firstName);
    const lnErr = validateLastName(lastName);
    const emErr = validateEmail(email);
    const phErr = validatePhone(phone);
    const roleErr = validateRequestedRole(requestedRole);
    const pwdErr = validatePassword(password);
    const cpwdErr = validateConfirmPassword(confirmPassword, password);

    const newErrors = {
      firstName: fnErr,
      lastName: lnErr,
      email: emErr,
      phone: phErr,
      requestedRole: roleErr,
      password: pwdErr,
      confirmPassword: cpwdErr,
    };

    setErrors(newErrors);

    const hasAnyError = Object.values(newErrors).some((err) => Boolean(err));
    if (hasAnyError) {
      return;
    }

    setIsLoading(true);
    try {
      const res = await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        confirmPassword,
        requestedRole,
        reason: reason.trim() || undefined,
      });

      setIsSuccess(true);
      if (res.emailVerificationToken) {
        setVerificationToken(res.emailVerificationToken);
      }
      showToast(
        'success',
        'Access Request Submitted',
        'Your registration request has been queued for administrator approval.'
      );
    } catch (err: any) {
      const msg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Failed to submit registration request.';
      showToast('error', 'Registration Failed', msg);
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen w-screen flex flex-col items-center justify-center p-4 bg-background relative overflow-hidden select-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        <div className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-8 z-10 text-center space-y-5 animate-in fade-in zoom-in-95 duration-200">
          <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto shadow-lg">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-foreground">Access Request Submitted</h2>
            <p className="text-xs text-muted-foreground">
              Thank you, <strong>{firstName}</strong>. Your account has been registered in <strong>PENDING</strong> status.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-muted/40 border border-border text-left text-xs space-y-2.5">
            <div className="flex items-center gap-2 text-foreground font-semibold">
              <Clock className="w-4 h-4 text-amber-500" />
              <span>Next Steps Required:</span>
            </div>
            <ul className="space-y-1.5 text-muted-foreground list-disc list-inside text-[11px]">
              <li>
                Your request for <strong>{requestedRole.toUpperCase()}</strong> role is under administrator review.
              </li>
              <li>An administrator will review your justification and activate your account.</li>
              <li>You will receive approval notification and can log in once approved.</li>
            </ul>
          </div>

          {verificationToken && (
            <div className="p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-left text-xs space-y-1">
              <span className="text-[10px] font-mono text-indigo-400 uppercase font-bold">
                Email Verification Token (Dev Preview):
              </span>
              <p className="font-mono text-[11px] text-foreground break-all">{verificationToken}</p>
              <div className="pt-1">
                <Link
                  to={`/verify-email?token=${verificationToken}`}
                  className="text-[11px] text-primary hover:underline font-medium"
                >
                  Click here to verify email address now &rarr;
                </Link>
              </div>
            </div>
          )}

          <div className="pt-2">
            <Button onClick={() => navigate('/login')} className="w-full">
              Return to Login Screen
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-center p-4 bg-background relative overflow-y-auto select-none py-12">
      {/* Background aesthetic */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
      <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

      {/* Card */}
      <div className="relative w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl p-6 sm:p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
            <Shield className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold font-mono tracking-tight text-foreground flex items-center justify-center gap-2">
              APIGuard{' '}
              <span className="text-xs font-normal px-1.5 py-0.5 rounded bg-primary/15 text-primary border border-primary/20">
                REGISTRATION
              </span>
            </h1>
            <p className="text-xs text-muted-foreground">Request Platform Access & Enterprise Identity</p>
          </div>
        </div>

        {/* Form with noValidate to disable default browser tooltip bubbles */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* First Name & Last Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">First Name *</label>
              <Input
                type="text"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  if (touched.firstName) {
                    setErrors((prev) => ({ ...prev, firstName: validateFirstName(e.target.value) }));
                  }
                }}
                onBlur={() => handleBlur('firstName')}
                placeholder="Jane"
                error={touched.firstName ? errors.firstName : undefined}
                leftIcon={<User className="w-4 h-4 text-muted-foreground" />}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Last Name *</label>
              <Input
                type="text"
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  if (touched.lastName) {
                    setErrors((prev) => ({ ...prev, lastName: validateLastName(e.target.value) }));
                  }
                }}
                onBlur={() => handleBlur('lastName')}
                placeholder="Doe"
                error={touched.lastName ? errors.lastName : undefined}
                leftIcon={<User className="w-4 h-4 text-muted-foreground" />}
              />
            </div>
          </div>

          {/* Work Email Address */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Work Email Address *</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (touched.email) {
                  setErrors((prev) => ({ ...prev, email: validateEmail(e.target.value) }));
                }
              }}
              onBlur={() => handleBlur('email')}
              placeholder="jane.doe@enterprise.com"
              error={touched.email ? errors.email : undefined}
              leftIcon={<Mail className="w-4 h-4 text-muted-foreground" />}
            />
          </div>

          {/* Phone Number */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Phone Number *</label>
            <Input
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (touched.phone) {
                  setErrors((prev) => ({ ...prev, phone: validatePhone(e.target.value) }));
                }
              }}
              onBlur={() => handleBlur('phone')}
              placeholder="+1-555-0199"
              error={touched.phone ? errors.phone : undefined}
              leftIcon={<Phone className="w-4 h-4 text-muted-foreground" />}
            />
          </div>

          {/* Requested Access Tier */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground flex items-center justify-between">
              <span>Requested Access Tier *</span>
              <span className="text-[10px] text-muted-foreground">Subject to Administrator Approval</span>
            </label>
            <CustomSelect
              value={requestedRole}
              onChange={(val) => {
                setRequestedRole(val);
                setTouched((prev) => ({ ...prev, requestedRole: true }));
                setErrors((prev) => ({ ...prev, requestedRole: validateRequestedRole(val) }));
              }}
              placeholder="Select Tier"
              error={touched.requestedRole ? errors.requestedRole : undefined}
              options={[
                { value: 'operator', label: 'DevOps Operator', description: 'Manage routes, inspect traffic, rotate keys' },
                { value: 'auditor', label: 'Compliance Auditor', description: 'Read-only audit logs & metrics' },
                { value: 'user', label: 'Standard Consumer', description: 'Self-service APIs & orders' },
              ]}
            />
          </div>

          {/* Business Justification */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Business Justification / Reason</label>
            <Input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Gateway integration for Analytics team"
              leftIcon={<FileText className="w-4 h-4 text-muted-foreground" />}
            />
          </div>

          {/* Passwords */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Password *</label>
              <Input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (touched.password) {
                    setErrors((prev) => ({
                      ...prev,
                      password: validatePassword(e.target.value),
                      confirmPassword: confirmPassword
                        ? validateConfirmPassword(confirmPassword, e.target.value)
                        : prev.confirmPassword,
                    }));
                  }
                }}
                onBlur={() => handleBlur('password')}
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
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Confirm Password *</label>
              <Input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (touched.confirmPassword) {
                    setErrors((prev) => ({
                      ...prev,
                      confirmPassword: validateConfirmPassword(e.target.value, password),
                    }));
                  }
                }}
                onBlur={() => handleBlur('confirmPassword')}
                placeholder="••••••••••••"
                error={touched.confirmPassword ? errors.confirmPassword : undefined}
                leftIcon={<Lock className="w-4 h-4 text-muted-foreground" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="p-1 text-muted-foreground hover:text-foreground cursor-pointer focus:outline-hidden"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
            </div>
          </div>

          {/* Password complexity checklist */}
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
                className={`flex items-center gap-1.5 ${hasSpecial ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                  }`}
              >
                {hasSpecial ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Symbol
                (!@#$)
              </span>
              <span
                className={`flex items-center gap-1.5 ${isMatch ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                  }`}
              >
                {isMatch ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Passwords
                Match
              </span>
            </div>
          </div>

          {/* Submit Button with Loader */}
          <Button
            type="submit"
            className="w-full flex items-center justify-center gap-2"
            isLoading={isLoading}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Submitting Access Request...</span>
              </>
            ) : (
              <>
                <span>Submit Access Request</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>

          <div className="text-center pt-2 text-xs text-muted-foreground">
            Already have an active account?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">
              Sign in to Control Plane
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
