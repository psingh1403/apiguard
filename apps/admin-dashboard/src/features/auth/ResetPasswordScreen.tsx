import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Lock, KeyRound, ArrowRight, Check, X, Eye, EyeOff, ShieldCheck } from 'lucide-react';

export function ResetPasswordScreen() {
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';
  const { resetPassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [token, setToken] = useState(tokenFromUrl);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (tokenFromUrl) {
      setToken(tokenFromUrl);
    }
  }, [tokenFromUrl]);

  // Password Complexity Validation
  const hasMinLength = newPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasLowercase = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
  const isMatch = newPassword === confirmPassword && newPassword.length > 0;
  const isPasswordValid = hasMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecial;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token || !newPassword) {
      showToast('error', 'Incomplete Form', 'Please provide recovery token and new password.');
      return;
    }

    if (!isPasswordValid) {
      showToast('error', 'Weak Password', 'Password does not meet the security complexity requirements.');
      return;
    }

    if (!isMatch) {
      showToast('error', 'Mismatch', 'Confirmation password does not match.');
      return;
    }

    setIsLoading(true);
    try {
      await resetPassword({
        token,
        newPassword,
        confirmPassword,
      });

      showToast('success', 'Password Updated', 'Your password has been successfully reset. Please sign in.');
      navigate('/login');
    } catch (err: any) {
      showToast('error', 'Reset Failed', err.response?.data?.error?.message || err.message || 'Failed to reset password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-center p-4 bg-background relative overflow-hidden select-none">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      <div className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold font-mono tracking-tight text-foreground">
              Set New Password
            </h1>
            <p className="text-xs text-muted-foreground">
              Enter your reset token and configure a new high-entropy password.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Recovery Token</label>
            <Input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste 64-character token"
              leftIcon={<KeyRound className="w-4 h-4 text-muted-foreground" />}
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">New Password</label>
            <Input
              type={showNewPassword ? 'text' : 'password'}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••••••"
              leftIcon={<Lock className="w-4 h-4 text-muted-foreground" />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="p-1 text-muted-foreground hover:text-foreground cursor-pointer focus:outline-hidden"
                  tabIndex={-1}
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Confirm New Password</label>
            <Input
              type={showConfirmPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••••••"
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

          {/* Checklist */}
          <div className="p-3 rounded-lg bg-muted/30 border border-border text-[11px] space-y-1">
            <span className="font-semibold text-muted-foreground block mb-1">Security Criteria:</span>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono">
              <span className={`flex items-center gap-1.5 ${hasMinLength ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}`}>
                {hasMinLength ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} 8+ Characters
              </span>
              <span className={`flex items-center gap-1.5 ${hasUppercase ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}`}>
                {hasUppercase ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Uppercase (A-Z)
              </span>
              <span className={`flex items-center gap-1.5 ${hasLowercase ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}`}>
                {hasLowercase ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Lowercase (a-z)
              </span>
              <span className={`flex items-center gap-1.5 ${hasNumber ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}`}>
                {hasNumber ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Number (0-9)
              </span>
              <span className={`flex items-center gap-1.5 ${hasSpecial ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}`}>
                {hasSpecial ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Symbol (!@#$)
              </span>
              <span className={`flex items-center gap-1.5 ${isMatch ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}`}>
                {isMatch ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-muted-foreground/40" />} Passwords Match
              </span>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            isLoading={isLoading}
            disabled={!isPasswordValid || !isMatch || !token}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            {isLoading ? 'Resetting Password...' : 'Confirm & Reset Password'}
          </Button>

          <div className="text-center pt-2 text-xs text-muted-foreground">
            Remembered your password?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">
              Sign In
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
