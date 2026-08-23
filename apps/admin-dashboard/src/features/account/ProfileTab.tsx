import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { StatusIndicator } from '../../components/common/StatusIndicator';
import {
  User,
  Mail,
  Phone,
  Shield,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Send,
  Save,
  Camera,
  Trash2,
  Upload,
} from 'lucide-react';
import { useProfileTab } from './hooks/useProfileTab';

export function ProfileTab() {
  const {
    user,
    profile,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    phone,
    setPhone,
    errors,
    setErrors,
    touched,
    setTouched,
    isLoading,
    isSaving,
    isUploadingAvatar,
    isRemovingAvatar,
    isRemoveModalOpen,
    setIsRemoveModalOpen,
    isResendingEmail,
    emailCooldown,
    fileInputRef,
    roleName,
    isVerified,
    currentAvatar,
    validateFirstName,
    validateLastName,
    validatePhone,
    handleSaveProfile,
    handleAvatarFileSelect,
    handleConfirmRemoveAvatar,
    handleResendVerification,
  } = useProfileTab();

  if (isLoading) {
    return <div className="p-12 text-center text-xs text-muted-foreground font-mono">Loading profile data...</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left 2 Cols: Avatar Upload & Personal Info Form */}
      <div className="lg:col-span-2 space-y-6">
        {/* Email Verification Banner if Unverified */}
        {!isVerified && (
          <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/10 flex items-start justify-between gap-3 text-amber-500 text-xs">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">Email Address Not Verified</p>
                <p className="text-muted-foreground mt-0.5">
                  Verify your email to receive critical security incident alerts and session recovery tokens.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleResendVerification}
              isLoading={isResendingEmail}
              disabled={emailCooldown > 0}
              leftIcon={<Send className="w-3.5 h-3.5" />}
              className="shrink-0 text-amber-500 border-amber-500/30 hover:bg-amber-500/10 text-xs"
            >
              {isResendingEmail
                ? 'Sending...'
                : emailCooldown > 0
                  ? `Resend in ${emailCooldown}s`
                  : 'Resend Verification'}
            </Button>
          </div>
        )}

        {/* Profile Avatar Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Camera className="w-4 h-4 text-primary" /> Profile Photo & Avatar
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Upload a profile image to represent your identity across APIGuard audit logs and collaborator feeds.
            </p>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Avatar Preview */}
              <div className="relative group">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-primary to-indigo-600 text-primary-foreground flex items-center justify-center font-bold text-2xl shadow-xl shadow-primary/20 overflow-hidden border-2 border-border">
                  {currentAvatar ? (
                    <img src={currentAvatar} alt="Profile" className="w-full h-full object-cover" />
                  ) : firstName && lastName ? (
                    `${firstName[0]}${lastName[0]}`
                  ) : (
                    'AG'
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 rounded-2xl bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                  title="Change avatar photo"
                >
                  <Camera className="w-5 h-5" />
                </button>
              </div>

              {/* Upload Controls */}
              <div className="flex-1 space-y-2 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarFileSelect}
                    accept="image/png, image/jpeg, image/webp, image/gif"
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    isLoading={isUploadingAvatar}
                    leftIcon={<Upload className="w-3.5 h-3.5" />}
                  >
                    {isUploadingAvatar ? 'Uploading Photo...' : 'Upload New Image'}
                  </Button>

                  {currentAvatar && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsRemoveModalOpen(true)}
                      className="text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 text-xs"
                      leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                    >
                      Remove Photo
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Supports JPG, PNG, WebP, or GIF format up to 2MB. An avatar is immediately visible across the UI header and dashboard.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Personal Details Form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <User className="w-4 h-4 text-primary" /> Personal Information
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Update your display name and contact phone number. Identity email is strictly bound to account security.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="text"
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
                    error={errors.firstName}
                    placeholder="Jane"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">
                    Last Name <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="text"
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
                    error={errors.lastName}
                    placeholder="Doe"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground flex items-center justify-between">
                  <span>Identity Email</span>
                  <span className="text-[10px] text-muted-foreground font-mono">Immutable Security ID</span>
                </label>
                <div className="relative">
                  <Input
                    type="email"
                    disabled
                    value={profile?.email || user?.email || ''}
                    leftIcon={<Mail className="w-4 h-4 text-muted-foreground" />}
                    className="bg-muted/40 cursor-not-allowed opacity-80"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Contact Phone Number</label>
                <Input
                  type="text"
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
                  error={errors.phone}
                  placeholder="9876543210"
                  leftIcon={<Phone className="w-4 h-4 text-muted-foreground" />}
                />
              </div>

              <div className="flex justify-end pt-3 border-t border-border">
                <Button type="submit" isLoading={isSaving} leftIcon={<Save className="w-4 h-4" />}>
                  {isSaving ? 'Saving Personal Details...' : 'Save Personal Details'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Right 1 Col: Role Badges & Enterprise Credentials */}
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" /> Enterprise Credentials
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 rounded-lg bg-muted/40 flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] text-muted-foreground uppercase font-sans">Platform Role</span>
                <p className="font-bold text-foreground capitalize text-xs">{roleName}</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                {roleName === 'admin' ? 'Super Admin' : 'Read-Only Policy'}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-muted/40 flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] text-muted-foreground uppercase font-sans">Account Status</span>
                <div className="flex items-center gap-1.5 pt-0.5">
                  <StatusIndicator status="active" />
                  <span className="text-xs font-semibold text-foreground capitalize">
                    {profile?.status || user?.status || 'Active'}
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">Active in Cluster</span>
            </div>

            <div className="p-3 rounded-lg bg-muted/40 flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] text-muted-foreground uppercase font-sans">Email Verification</span>
                <div className="flex items-center gap-1.5 pt-0.5">
                  {isVerified ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-xs font-semibold text-emerald-500">Verified</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                      <span className="text-xs font-semibold text-amber-500">Unverified</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-muted/40 space-y-1">
              <span className="text-[10px] text-muted-foreground uppercase font-sans flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Member Since
              </span>
              <p className="font-medium text-muted-foreground text-[11px]">
                {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : 'August 2026'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Remove Avatar Confirmation Modal */}
      <Modal
        isOpen={isRemoveModalOpen}
        onClose={() => !isRemovingAvatar && setIsRemoveModalOpen(false)}
        title="Remove Profile Photo"
        description="Please confirm if you want to delete your current custom profile picture."
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3.5 p-3.5 rounded-xl border border-destructive/20 bg-destructive/10 text-xs">
            <div className="w-12 h-12 rounded-xl border border-border bg-card overflow-hidden shrink-0 flex items-center justify-center">
              {currentAvatar ? (
                <img src={currentAvatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5 text-muted-foreground" />
              )}
            </div>
            <div>
              <p className="font-semibold text-foreground">Reset to default initials</p>
              <p className="text-muted-foreground mt-0.5 text-[11px]">
                Your avatar will be removed immediately across your account and dashboard header.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isRemovingAvatar}
              onClick={() => setIsRemoveModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              isLoading={isRemovingAvatar}
              onClick={handleConfirmRemoveAvatar}
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            >
              {isRemovingAvatar ? 'Removing Photo...' : 'Submit'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
