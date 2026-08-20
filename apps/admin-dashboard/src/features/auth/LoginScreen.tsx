import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { Shield, Lock, Mail, ArrowRight, CheckCircle2, Server, Key } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'

export function LoginScreen() {
  const [email, setEmail] = useState('admin@apiguard.dev')
  const [password, setPassword] = useState('••••••••••••')
  const [rememberMe, setRememberMe] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      showToast('error', 'Authentication Failed', 'Please provide valid credentials.')
      return
    }

    setIsLoading(true)
    setTimeout(() => {
      login(email)
      setIsLoading(false)
      showToast('success', 'Authentication Successful', `Welcome back to APIGuard Core.`)
      navigate('/dashboard')
    }, 600)
  }

  const fillDemo = () => {
    setEmail('admin@apiguard.dev')
    setPassword('apiguard_super_secret_admin_pass')
    showToast('info', 'Demo Credentials Loaded', 'Auto-populated enterprise admin credentials.')
  }

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-center p-4 bg-background relative overflow-hidden select-none">
      {/* High-tech background grid aesthetic */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
      <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

      {/* Main Authentication Card */}
      <div className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Logo & Header */}
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
            <Shield className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold font-mono tracking-tight text-foreground flex items-center justify-center gap-2">
              APIGuard <span className="text-xs font-normal px-1.5 py-0.5 rounded bg-primary/15 text-primary border border-primary/20">ENTERPRISE</span>
            </h1>
            <p className="text-xs text-muted-foreground">API Gateway & Observability Control Plane</p>
          </div>
        </div>

        {/* Status banner */}
        <div className="flex items-center justify-between p-2.5 mb-6 rounded-lg bg-secondary/70 border border-border text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-muted-foreground font-mono text-[11px]">Gateway Cluster</span>
          </div>
          <span className="font-mono text-[11px] text-emerald-500 font-semibold">99.99% Operational</span>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Operator Email</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@apiguard.dev"
              leftIcon={<Mail className="w-4 h-4" />}
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground">Password / Token</label>
              <a href="#forgot" onClick={(e) => { e.preventDefault(); showToast('info', 'Password Reset', 'In production, contact your LDAP / Okta administrator.'); }} className="text-[11px] text-primary hover:underline">
                Forgot token?
              </a>
            </div>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              leftIcon={<Lock className="w-4 h-4" />}
              required
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary h-3.5 w-3.5"
              />
              <span>Remember gateway session</span>
            </label>
          </div>

          <Button type="submit" className="w-full" isLoading={isLoading} rightIcon={<ArrowRight className="w-4 h-4" />}>
            Sign In to Control Plane
          </Button>

          {/* Quick Demo Credentials helper */}
          <div className="pt-2">
            <button
              type="button"
              onClick={fillDemo}
              className="w-full py-2 px-3 rounded-lg border border-dashed border-border hover:border-primary/50 bg-muted/20 text-xs text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Key className="w-3.5 h-3.5 text-primary" /> Auto-Fill Demo Credentials
            </button>
          </div>
        </form>

        {/* Footer info */}
        <div className="mt-6 pt-4 border-t border-border/70 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>APIGuard v1.0.0</span>
          <span>Secured with mTLS & JWT</span>
        </div>
      </div>
    </div>
  )
}
