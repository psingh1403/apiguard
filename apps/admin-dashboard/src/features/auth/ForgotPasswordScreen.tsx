import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Shield, Mail, KeyRound, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';

export function ForgotPasswordScreen() {
  const { forgotPassword } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    try {
      const res = await forgotPassword(email);
      setIsSuccess(true);
      if (res?.resetToken) {
        setResetToken(res.resetToken);
      }
      showToast('success', 'Recovery Dispatched', 'Password recovery instructions have been prepared.');
    } catch (err: any) {
      showToast('error', 'Request Failed', err.response?.data?.error?.message || err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-center p-4 bg-background relative overflow-hidden select-none">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
      <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 shadow-lg">
            <KeyRound className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold font-mono tracking-tight text-foreground">
              Recover Password
            </h1>
            <p className="text-xs text-muted-foreground">
              Enter your verified email to receive a secure recovery token.
            </p>
          </div>
        </div>

        {isSuccess ? (
          <div className="space-y-4 text-center">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs space-y-1 text-left">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4" /> Recovery Link Generated
              </div>
              <p className="text-muted-foreground text-[11px]">
                If an active account exists for <strong>{email}</strong>, a cryptographic recovery token has been issued with a 1-hour expiration window.
              </p>
            </div>

            {resetToken && (
              <div className="p-3 rounded-lg bg-muted/40 border border-border text-left text-xs space-y-1">
                <span className="text-[10px] font-mono text-primary uppercase font-bold">Recovery Token (Dev Environment):</span>
                <p className="font-mono text-[11px] text-foreground break-all">{resetToken}</p>
                <div className="pt-1.5">
                  <Link
                    to={`/reset-password?token=${resetToken}`}
                    className="text-[11px] text-primary hover:underline font-semibold flex items-center gap-1"
                  >
                    Proceed to Reset Password screen &rarr;
                  </Link>
                </div>
              </div>
            )}

            <div className="pt-2">
              <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Registered Email Address</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@apiguard.dev"
                leftIcon={<Mail className="w-4 h-4 text-muted-foreground" />}
              />
            </div>

            <Button type="submit" className="w-full" isLoading={isLoading} rightIcon={<ArrowRight className="w-4 h-4" />}>
              {isLoading ? 'Generating Recovery Token...' : 'Send Recovery Token'}
            </Button>

            <div className="text-center pt-2">
              <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
