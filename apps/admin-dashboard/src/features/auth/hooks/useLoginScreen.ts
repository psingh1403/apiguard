import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { useToast } from '../../../hooks/useToast';

export function useLoginScreen() {
  const [email, setEmail] = useState('admin@apiguard.dev');
  const [password, setPassword] = useState('Password123!');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('error', 'Authentication Failed', 'Please provide valid email and password.');
      return;
    }

    setIsLoading(true);
    try {
      await login(email, password);
      showToast('success', 'Authentication Successful', `Welcome to APIGuard Control Plane.`);
      navigate('/dashboard');
    } catch (err: any) {
      const errMsg =
        err.response?.data?.message ||
        err.response?.data?.error?.message ||
        err.message ||
        'Invalid email or password. Please try again.';
      showToast('error', 'Authentication Failed', errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const fillDemo = (demoEmail = 'admin@apiguard.dev') => {
    setEmail(demoEmail);
    setPassword('Password123!');
    showToast('info', 'Demo Credentials Loaded', `Loaded credentials for ${demoEmail}`);
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    rememberMe,
    setRememberMe,
    isLoading,
    handleSubmit,
    fillDemo,
  };
}
