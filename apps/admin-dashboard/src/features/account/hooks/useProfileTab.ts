import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useToast } from '../../../hooks/useToast';
import { accountApi } from '../../../api/account.api';
import { UserDto } from '@apiguard/shared-types';

export function useProfileTab() {
  const { user, updateUserProfile } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<UserDto | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [errors, setErrors] = useState<{
    firstName?: string;
    lastName?: string;
    phone?: string;
  }>({});
  const [touched, setTouched] = useState<{
    firstName?: boolean;
    lastName?: boolean;
    phone?: boolean;
  }>({});

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isRemovingAvatar, setIsRemovingAvatar] = useState(false);
  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
  const [isResendingEmail, setIsResendingEmail] = useState(false);
  const [emailCooldown, setEmailCooldown] = useState(0);

  useEffect(() => {
    accountApi
      .getProfile()
      .then((data) => {
        setProfile(data);
        setFirstName(data.firstName || '');
        setLastName(data.lastName || '');
        setPhone(data.phone || '');
        setAvatarUrl(data.avatarUrl || null);
      })
      .catch(() => {
        if (user) {
          setFirstName(user.firstName || '');
          setLastName(user.lastName || '');
          setPhone(user.phone || '');
          setAvatarUrl(user.avatarUrl || null);
        }
      })
      .finally(() => setIsLoading(false));
  }, [user]);

  useEffect(() => {
    if (emailCooldown > 0) {
      const timer = setTimeout(() => setEmailCooldown(emailCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [emailCooldown]);

  // Validation functions
  const validateFirstName = (val: string): string | undefined => {
    if (!val || val.length === 0) {
      return 'First name is required';
    }
    if (val.startsWith(' ') || val.endsWith(' ')) {
      return 'First name cannot start or end with spaces';
    }
    if (/[0-9]/.test(val)) {
      return 'Numbers are not allowed in first name';
    }
    if (/[^a-zA-Z\s]/.test(val)) {
      return 'Special characters are not allowed in first name';
    }
    if (val.length < 3) {
      return 'First name must be at least 3 characters';
    }
    if (val.length > 100) {
      return 'First name cannot exceed 100 characters';
    }
    return undefined;
  };

  const validateLastName = (val: string): string | undefined => {
    if (!val || val.length === 0) {
      return 'Last name is required';
    }
    if (val.startsWith(' ') || val.endsWith(' ')) {
      return 'Last name cannot start or end with spaces';
    }
    if (/[0-9]/.test(val)) {
      return 'Numbers are not allowed in last name';
    }
    if (/[^a-zA-Z\s]/.test(val)) {
      return 'Special characters are not allowed in last name';
    }
    if (val.length < 3) {
      return 'Last name must be at least 3 characters';
    }
    if (val.length > 100) {
      return 'Last name cannot exceed 100 characters';
    }
    return undefined;
  };

  const validatePhone = (val: string): string | undefined => {
    if (!val || val.trim() === '') {
      return undefined;
    }
    if (val.startsWith(' ') || val.endsWith(' ')) {
      return 'Phone number cannot start or end with spaces';
    }
    if (/\D/.test(val)) {
      return 'Phone number can only contain numbers (0-9)';
    }
    if (val.length < 10) {
      return 'Phone number must be at least 10 digits';
    }
    if (val.length > 15) {
      return 'Phone number cannot exceed 15 digits';
    }
    return undefined;
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    const fnErr = validateFirstName(firstName);
    const lnErr = validateLastName(lastName);
    const phErr = validatePhone(phone);

    setTouched({ firstName: true, lastName: true, phone: true });
    setErrors({ firstName: fnErr, lastName: lnErr, phone: phErr });

    if (fnErr || lnErr || phErr) {
      return;
    }

    setIsSaving(true);
    try {
      const updated = await accountApi.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim() || null,
        avatarUrl: avatarUrl || null,
      });

      setProfile(updated);
      updateUserProfile({
        firstName: updated.firstName,
        lastName: updated.lastName,
        phone: updated.phone,
        avatarUrl: updated.avatarUrl || undefined,
      });
      setErrors({});
      showToast('success', 'Profile Updated', 'Your personal details have been saved successfully.');
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Failed to update profile.';
      showToast('error', 'Update Failed', errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      showToast('error', 'Invalid Format', 'Please select a valid image file (JPG, PNG, WebP, GIF).');
      return;
    }

    if (file.size > 2.5 * 1024 * 1024) {
      showToast('error', 'File Too Large', 'Avatar image must be smaller than 2.5MB.');
      return;
    }

    setIsUploadingAvatar(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = reader.result as string;
      try {
        const updated = await accountApi.uploadAvatar(base64Data);
        setProfile(updated);
        setAvatarUrl(updated.avatarUrl || null);
        updateUserProfile({ avatarUrl: updated.avatarUrl || undefined });
        showToast('success', 'Photo Uploaded', 'Your profile picture has been updated.');
      } catch (err: any) {
        const errMsg = err.response?.data?.message || 'Failed to upload avatar image.';
        showToast('error', 'Upload Failed', errMsg);
      } finally {
        setIsUploadingAvatar(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.onerror = () => {
      setIsUploadingAvatar(false);
      showToast('error', 'Upload Error', 'Could not read image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmRemoveAvatar = async () => {
    setIsRemovingAvatar(true);
    try {
      const updated = await accountApi.removeAvatar();
      setProfile(updated);
      setAvatarUrl(null);
      updateUserProfile({ avatarUrl: undefined });
      setIsRemoveModalOpen(false);
      showToast('info', 'Photo Removed', 'Your custom profile photo was removed.');
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Failed to remove avatar.';
      showToast('error', 'Removal Failed', errMsg);
    } finally {
      setIsRemovingAvatar(false);
    }
  };

  const handleResendVerification = async () => {
    if (emailCooldown > 0) return;

    setIsResendingEmail(true);
    try {
      const res = await accountApi.resendVerificationEmail();
      showToast('success', 'Verification Sent', res.message || 'Verification link sent to your email.');
      setEmailCooldown(60);
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Failed to send verification email.';
      showToast('error', 'Error', errMsg);
    } finally {
      setIsResendingEmail(false);
    }
  };

  const roleName = profile?.roles?.[0] || user?.role || 'user';
  const isVerified = profile?.emailVerified ?? user?.emailVerified ?? false;
  const currentAvatar = avatarUrl || user?.avatarUrl;

  return {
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
  };
}
