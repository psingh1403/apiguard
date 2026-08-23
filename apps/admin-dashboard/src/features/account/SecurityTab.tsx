import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Lock, KeyRound, Check, X, ShieldAlert, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useSecurityTab } from './hooks/useSecurityTab';

export function SecurityTab() {
  const {
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    showCurrentPassword,
    setShowCurrentPassword,
    showNewPassword,
    setShowNewPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    isLoading,
    hasMinLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecial,
    isMatch,
    isPasswordValid,
    handleChangePassword,
  } = useSecurityTab();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left 2 cols: Password Form */}
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-primary" /> Change Security Password
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Update your account password. All passwords are salted and hashed using standard bcrypt-10 rounds in user_db.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Current Password</label>
                <Input
                  type={showCurrentPassword ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••••••"
                  leftIcon={<Lock className="w-4 h-4 text-muted-foreground" />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus:outline-hidden"
                      tabIndex={-1}
                      title={showCurrentPassword ? 'Hide password' : 'Show password'}
                    >
                      {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                        className="p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus:outline-hidden"
                        tabIndex={-1}
                        title={showNewPassword ? 'Hide password' : 'Show password'}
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
                        className="p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus:outline-hidden"
                        tabIndex={-1}
                        title={showConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    }
                  />
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-border">
                <Button
                  type="submit"
                  isLoading={isLoading}
                  disabled={!isPasswordValid || !isMatch || !currentPassword}
                  leftIcon={<KeyRound className="w-4 h-4" />}
                >
                  {isLoading ? 'Updating Password...' : 'Update Password'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Right 1 col: Password Requirement Meter */}
      <div className="space-y-6">
        <Card className="bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" /> Security Requirements
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-2">
              <div
                className={`flex items-center gap-2 transition-colors ${
                  hasMinLength ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                }`}
              >
                {hasMinLength ? <Check className="w-4 h-4" /> : <X className="w-4 h-4 text-muted-foreground/50" />}
                <span>At least 8 characters long</span>
              </div>
              <div
                className={`flex items-center gap-2 transition-colors ${
                  hasUppercase ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                }`}
              >
                {hasUppercase ? <Check className="w-4 h-4" /> : <X className="w-4 h-4 text-muted-foreground/50" />}
                <span>At least one uppercase letter (A-Z)</span>
              </div>
              <div
                className={`flex items-center gap-2 transition-colors ${
                  hasLowercase ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                }`}
              >
                {hasLowercase ? <Check className="w-4 h-4" /> : <X className="w-4 h-4 text-muted-foreground/50" />}
                <span>At least one lowercase letter (a-z)</span>
              </div>
              <div
                className={`flex items-center gap-2 transition-colors ${
                  hasNumber ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                }`}
              >
                {hasNumber ? <Check className="w-4 h-4" /> : <X className="w-4 h-4 text-muted-foreground/50" />}
                <span>At least one number (0-9)</span>
              </div>
              <div
                className={`flex items-center gap-2 transition-colors ${
                  hasSpecial ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'
                }`}
              >
                {hasSpecial ? <Check className="w-4 h-4" /> : <X className="w-4 h-4 text-muted-foreground/50" />}
                <span>At least one special character (!@#$...)</span>
              </div>
              <div
                className={`flex items-center gap-2 transition-colors ${
                  confirmPassword.length > 0
                    ? isMatch
                      ? 'text-emerald-500 font-semibold'
                      : 'text-rose-500 font-semibold'
                    : 'text-muted-foreground'
                }`}
              >
                {confirmPassword.length > 0 ? (
                  isMatch ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <X className="w-4 h-4 text-rose-500" />
                  )
                ) : (
                  <X className="w-4 h-4 text-muted-foreground/50" />
                )}
                <span>
                  {confirmPassword.length > 0
                    ? isMatch
                      ? 'Passwords match'
                      : 'Passwords do not match'
                    : 'Passwords must match'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-border text-[11px] text-muted-foreground">
              <ShieldAlert className="w-3.5 h-3.5 inline mr-1 text-primary" />
              <span>
                Changing password will invalidate older refresh tokens on all devices to ensure full session security.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
