import React, { useCallback, useEffect, useState } from 'react';
import {
  Stethoscope,
  Lock,
  Eye,
  EyeOff,
  ExternalLink,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import {
  createMemorySessionToken,
  getStaticCredentialEmail,
  hasStaticCredential,
  setupStaticCredential,
  verifyStaticCredential,
} from './staticAuth';

export type AuthMode = 'server' | 'static';

interface LoginScreenProps {
  doctorName: string;
  clinicName: string;
  onAuthenticated: (token: string, staffEmail: string, authMode: AuthMode) => void;
}

interface AuthStatusResponse {
  configured?: boolean;
  needsSetup?: boolean;
  source?: string;
}

const DEFAULT_STAFF_EMAIL = 'info.sayantathakur@gmail.com';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  doctorName,
  clinicName,
  onAuthenticated,
}) => {
  const [email, setEmail] = useState(DEFAULT_STAFF_EMAIL);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [checkingStatus, setCheckingStatus] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>('server');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const activateStaticMode = useCallback(() => {
    setAuthMode('static');
    const configured = hasStaticCredential();
    setNeedsSetup(!configured);
    const savedEmail = getStaticCredentialEmail();
    if (savedEmail) {
      setEmail(savedEmail);
    }
  }, []);

  const checkStatus = useCallback(async () => {
    setCheckingStatus(true);
    setError('');
    try {
      const res = await fetch('/api/auth/status', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        activateStaticMode();
        return;
      }
      const data = (await res.json()) as AuthStatusResponse;
      if (typeof data.needsSetup !== 'boolean') {
        activateStaticMode();
        return;
      }
      setAuthMode('server');
      setNeedsSetup(data.needsSetup);
    } catch {
      activateStaticMode();
    } finally {
      setCheckingStatus(false);
    }
  }, [activateStaticMode]);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checkingStatus || submitting) return;

    const trimmedEmail = email.trim() || DEFAULT_STAFF_EMAIL;
    if (!password) {
      setError('Please enter your staff password.');
      return;
    }

    if (needsSetup) {
      if (password.length < 6) {
        setError('Staff password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter carefully.');
        return;
      }
    }

    setError('');
    setSubmitting(true);

    try {
      if (authMode === 'static') {
        if (needsSetup) {
          await setupStaticCredential(trimmedEmail, password);
          onAuthenticated(createMemorySessionToken(), trimmedEmail, 'static');
          return;
        }
        const check = await verifyStaticCredential(trimmedEmail, password);
        if (!check.ok) {
          setError(check.error || 'Incorrect password. Please try again.');
          return;
        }
        onAuthenticated(createMemorySessionToken(), trimmedEmail, 'static');
        return;
      }

      const endpoint = needsSetup ? '/api/auth/setup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        activateStaticMode();
        setError('Switched to standalone workspace mode. Please submit again.');
        return;
      }

      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        if (res.status === 409 && needsSetup) {
          setNeedsSetup(false);
        }
        setError(data.error || 'Authentication failed. Please try again.');
        return;
      }

      onAuthenticated(data.token, trimmedEmail, 'server');
    } catch {
      setError('Unable to complete sign-in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf7f4] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#ece3d9] shadow-[0_14px_40px_rgba(59,20,25,0.10)] overflow-hidden">
        <div className="bg-[#3b1419] px-7 py-6 text-white flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#572027] border border-[#fed7aa]/20 flex items-center justify-center shrink-0">
            <Stethoscope className="w-5 h-5 text-[#fed7aa]" />
          </div>
          <div>
            <div className="font-display font-bold text-[17px] leading-tight">{doctorName}</div>
            <div className="text-[11px] font-semibold tracking-[0.08em] text-[#fdba74] uppercase mt-0.5">
              STAFF PORTAL ACCESS
            </div>
          </div>
        </div>

        <div className="p-7 space-y-5">
          <div>
            <h1 className="font-display text-[20px] font-bold text-[#0f172a]">
              {needsSetup ? 'Set Staff Portal Password' : 'Clinical Workspace Sign In'}
            </h1>
            <p className="text-[13px] text-[#64748b] mt-1">{clinicName}</p>
          </div>

          {needsSetup && !checkingStatus && (
            <div className="p-3.5 rounded-xl bg-[#fff7ed] border border-[#fed7aa] text-[12.5px] text-[#7c2d12] flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#9a3412] shrink-0 mt-0.5" />
              <span>
                {authMode === 'server'
                  ? 'First-time setup: choose your clinic Staff Portal password below. It will be hashed and stored securely on your clinic server.'
                  : 'First-time setup: create a Staff Portal password below to lock and access your clinical dashboard on this website.'}
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#fff1f2] border border-rose-200 text-[12.5px] font-medium text-[#be123c]"
            >
              {error}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div>
              <label
                htmlFor="staff-email"
                className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5"
              >
                Staff Email
              </label>
              <input
                id="staff-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="info.sayantathakur@gmail.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] text-[#0f172a] focus:outline-none focus:border-[#9a3412] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="staff-password"
                className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5"
              >
                {needsSetup ? 'Create Staff Password' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#94a3b8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="staff-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={needsSetup ? 'Minimum 6 characters' : 'Enter clinic staff password'}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] text-[#0f172a] focus:outline-none focus:border-[#9a3412] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0f172a] p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {needsSetup && (
              <div>
                <label
                  htmlFor="staff-confirm-password"
                  className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5"
                >
                  Confirm Staff Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94a3b8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="staff-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter staff password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] text-[#0f172a] focus:outline-none focus:border-[#9a3412] transition-colors"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={checkingStatus || submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#9a3412] to-[#c2410c] text-white text-[14px] font-display font-semibold hover:from-[#7f1d1d] hover:to-[#9a3412] shadow-[0_6px_20px_rgba(154,52,18,0.28)] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span>
                {checkingStatus
                  ? 'Loading Portal...'
                  : submitting
                  ? needsSetup
                    ? 'Saving Password...'
                    : 'Signing in...'
                  : needsSetup
                  ? 'Save Password & Open Dashboard'
                  : 'Open Clinical Dashboard'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-1 text-center">
            <a
              href="/index.html"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#64748b] hover:text-[#9a3412] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Return to Public Website</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
