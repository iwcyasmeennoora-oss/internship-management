import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandMark } from '../common/BrandMark';

export const LoginView: React.FC = () => {
  const { login, requestPasswordReset, healthStatus, backendConfigured } =
    useAuth();

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMessage('Enter your VIRELEO email address and password.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const result = await login(cleanEmail, password);
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error ?? 'Sign in failed.');
      return;
    }

    setPassword('');
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage('Enter your account email address.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const result = await requestPasswordReset(cleanEmail);
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error ?? 'Could not send password reset link.');
      return;
    }

    setSuccessMessage(
      result.message ??
        'If an active VIRELEO account exists for that email, a password recovery link has been sent.'
    );
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-[#17233B] flex flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto my-auto space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="bg-[#101C36] px-4 py-2.5 rounded-xl border border-white/10 shadow-[0_8px_24px_-6px_rgba(16,28,54,0.22)]">
            <BrandMark tone="dark" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#17233B]">
              {mode === 'login'
                ? 'Sign in to VIRELEO'
                : 'Reset Portal Password'}
            </h1>
            <p className="font-support text-sm text-[#68738A] mt-1">
              {mode === 'login'
                ? 'Authorized access for VIRELEO Interns and Program Administrators.'
                : 'Enter your provisioned email to receive a secure recovery link.'}
            </p>
          </div>
        </div>

        <section className="bg-white rounded-2xl border border-[#E8E8E5] p-6 sm:p-8 shadow-[0_12px_32px_-12px_rgba(16,28,54,0.10)]">
          {healthStatus && !backendConfigured && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-[#C58A36]/30 bg-[#C58A36]/[0.07] px-3.5 py-2.5 text-xs text-[#7A5318] flex items-start gap-2.5"
            >
              <AlertCircle
                className="w-4 h-4 text-[#C58A36] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Server authentication and database environment variables are not
                yet configured. Sign-in requires active server credentials.
              </span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-[#C44F55]/30 bg-[#C44F55]/[0.07] px-3.5 py-2.5 text-xs text-[#9B373D] flex items-start gap-2.5"
            >
              <AlertCircle
                className="w-4 h-4 text-[#C44F55] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-[#168568]/30 bg-[#168568]/[0.07] px-3.5 py-2.5 text-xs text-[#11644E] flex items-start gap-2.5"
            >
              <CheckCircle2
                className="w-4 h-4 text-[#168568] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{successMessage}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-[#17233B] mb-1.5"
                >
                  Work or Cohort Email
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[#68738A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="name@vireleo.edu"
                    className="w-full h-10 pl-9 pr-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#8A94A6] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/15"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[#17233B]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className="text-xs font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-[#68738A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="Enter your password"
                    className="w-full h-10 pl-9 pr-10 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#8A94A6] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#68738A] hover:text-[#17233B] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg bg-[#101C36] hover:bg-[#19284C] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-xs font-semibold text-[#17233B] mb-1.5"
                >
                  Account Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[#68738A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="name@vireleo.edu"
                    className="w-full h-10 pl-9 pr-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#8A94A6] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting ? 'Sending recovery link...' : 'Send Recovery Link'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className="w-full h-9 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#17233B] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back to Sign In</span>
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-[#EFEFE9] flex items-center gap-2 text-[11px] text-[#68738A]">
            <ShieldCheck
              className="w-4 h-4 text-[#8B78D8] shrink-0"
              aria-hidden="true"
            />
            <span>
              Invite-only portal access. Contact a VIRELEO administrator if your
              account requires activation.
            </span>
          </div>
        </section>
      </div>

      <footer className="text-center text-xs text-[#68738A] pt-6">
        VIRELEO Internship Management Portal
      </footer>
    </div>
  );
};
