import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { MailCheck, CheckCircle2, AlertTriangle, ArrowRight, KeyRound } from 'lucide-react';

export function VerifyEmailScreen() {
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';
  const { verifyEmail } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [token, setToken] = useState(tokenFromUrl);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (tokenFromUrl) {
      handleAutoVerify(tokenFromUrl);
    }
  }, [tokenFromUrl]);

  const handleAutoVerify = async (tok: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await verifyEmail(tok);
      setIsSuccess(true);
      showToast('success', 'Email Verified', 'Your email address has been verified successfully.');
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error?.message || err.message || 'Verification token is invalid or expired.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    handleAutoVerify(token);
  };

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-center p-4 bg-background relative overflow-hidden select-none">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      <div className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-8 z-10 animate-in fade-in zoom-in-95 duration-200 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mx-auto shadow-lg">
          <MailCheck className="w-7 h-7" />
        </div>

        <div className="space-y-1">
          <h1 className="text-xl font-bold font-mono tracking-tight text-foreground">
            Email Verification
          </h1>
          <p className="text-xs text-muted-foreground">
            Confirm your registered email identity in APIGuard.
          </p>
        </div>

        {isSuccess ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs space-y-1.5 text-left">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4" /> Identity Verified!
              </div>
              <p className="text-muted-foreground text-[11px]">
                Your email has been marked as verified in the database. You may now access all platform alerts, password recovery, and security features.
              </p>
            </div>

            <Button onClick={() => navigate('/dashboard')} className="w-full" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Proceed to Dashboard
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs flex items-start gap-2.5 text-left">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Verification Failed</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{errorMessage}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleManualSubmit} className="space-y-3 text-left">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Verification Token</label>
                <Input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste verification token"
                  leftIcon={<KeyRound className="w-4 h-4 text-muted-foreground" />}
                  className="font-mono text-xs"
                />
              </div>

              <Button type="submit" className="w-full" isLoading={isLoading} rightIcon={<ArrowRight className="w-4 h-4" />}>
                {isLoading ? 'Verifying Token...' : 'Verify Email Address'}
              </Button>
            </form>

            <div className="pt-2 text-xs text-muted-foreground">
              Return to{' '}
              <Link to="/login" className="text-primary hover:underline font-medium">
                Sign In
              </Link>{' '}
              or{' '}
              <Link to="/account/profile" className="text-primary hover:underline font-medium">
                My Profile
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
