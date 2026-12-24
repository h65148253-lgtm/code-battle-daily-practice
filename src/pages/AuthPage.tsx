import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { UserRole } from '../types';
import {
  Code2,
  Lock,
  Mail,
  User as UserIcon,
  Eye,
  EyeOff,
  ArrowRight,
  Shield,
  Sparkles,
  CheckCircle2,
  AtSign,
  Sun,
  Moon,
} from 'lucide-react';

interface AuthPageProps {
  onSuccess: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onSuccess }) => {
  const { loginWithEmail, registerWithEmail } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Pre-fill from URL params (?invite=... or ?email=... or ?loginId=...)
  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const urlParam = searchParams?.get('invite') || searchParams?.get('email') || searchParams?.get('loginId') || '';
  const isEmailFormat = urlParam.includes('@');

  // Login form state (Accepts Login ID OR Email)
  const [loginIdentifier, setLoginIdentifier] = useState(urlParam);
  const [loginPass, setLoginPass] = useState('');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState(isEmailFormat ? urlParam : '');
  const [regLoginId, setRegLoginId] = useState(!isEmailFormat ? urlParam : '');
  const [regPass, setRegPass] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('friend');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!loginIdentifier.trim() || !loginPass.trim()) {
      setErrorMsg('Please enter your Login ID / Personal Email and password.');
      return;
    }
    setLoading(true);
    const result = await loginWithEmail(loginIdentifier.trim(), loginPass);
    setLoading(false);
    if (result.success) {
      onSuccess();
    } else {
      setErrorMsg(result.error || 'Login failed. Check your Login ID / Email and password.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!regName.trim() || !regEmail.trim() || !regPass.trim()) {
      setErrorMsg('Please fill in your Full Name, Personal Email, and Password.');
      return;
    }
    if (regPass.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    const result = await registerWithEmail({
      name: regName.trim(),
      email: regEmail.trim(),
      loginId: regLoginId.trim() || undefined,
      password: regPass,
      role: regRole,
    });
    setLoading(false);

    if (result.success && result.user) {
      // Account is permanently registered in the database!
      // DO NOT directly login - switch to Login tab so user logs in cleanly through Login tab
      setSuccessMsg(
        `✓ Account for ${result.user.name} registered successfully! Your Personal Login ID is "@${result.user.username}". Please enter your password below to sign in.`
      );
      setLoginIdentifier(result.user.username);
      setLoginPass('');
      setIsRegisterMode(false); // Switch to Sign In tab
      setRegPass('');
      setErrorMsg('');
    } else {
      setErrorMsg(result.error || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-[#09090b] text-slate-900 dark:text-slate-100 relative transition-colors duration-150">
      {/* Top Bar Theme Switcher */}
      <div className="absolute top-4 right-4 z-20">
        <button
          onClick={toggleTheme}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#18181b] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-sm transition-all"
          title={theme === 'dark' ? 'Switch to Clean White Theme' : 'Switch to Dark Theme'}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4 text-amber-400" />
              <span>White Theme</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-slate-700" />
              <span>Dark Theme</span>
            </>
          )}
        </button>
      </div>

      <div className="w-full max-w-md space-y-6 relative z-10 my-8">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 border border-slate-700 dark:border-slate-200 shadow-sm mb-2">
            <Code2 className="h-7 w-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Multi-Language Coding Workspace
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5 font-medium">
            Daily Practice Across 28 Languages • Auto-IDE Launch
          </p>
        </div>

        {/* Card Container */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
          {/* Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => {
                setIsRegisterMode(false);
                setErrorMsg('');
              }}
              className={`py-2.5 rounded-lg font-semibold transition-all ${
                !isRegisterMode
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegisterMode(true);
                setErrorMsg('');
              }}
              className={`py-2.5 rounded-lg font-semibold transition-all ${
                isRegisterMode
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Register Personal ID
            </button>
          </div>

          {/* Success Message Banner */}
          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Error Message Banner */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-start gap-2">
              <span className="mt-0.5">⚠️</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ── 1. LOGIN FORM (Access is strictly through this form) ── */}
          {!isRegisterMode ? (
            <form onSubmit={handleLogin} className="space-y-4 text-xs">
              {/* Login ID or Email */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <UserIcon className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" /> Personal Login ID or Email:
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={loginIdentifier}
                    onChange={e => setLoginIdentifier(e.target.value)}
                    placeholder="Enter your Login ID or personal email"
                    autoComplete="username"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400 transition-colors"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" /> Password:
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={loginPass}
                    onChange={e => setLoginPass(e.target.value)}
                    placeholder="Your password"
                    autoComplete="current-password"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold flex items-center justify-center gap-2 border border-slate-900 dark:border-white shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                ) : (
                  <>Sign In to Workspace <ArrowRight className="h-4 w-4" /></>
                )}
              </button>
            </form>
          ) : (
            /* ── 2. REGISTER FORM (Registers ID permanently, does NOT auto-login) ── */
            <form onSubmit={handleRegister} className="space-y-4 text-xs">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <UserIcon className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" /> Full Name:
                </label>
                <input
                  type="text"
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400 transition-colors"
                />
              </div>

              {/* Personal Email */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" /> Personal Email Address:
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400 transition-colors"
                />
              </div>

              {/* Personal Login ID (Username) */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <AtSign className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" /> Choose Your Personal Login ID:
                </label>
                <input
                  type="text"
                  value={regLoginId}
                  onChange={e => setRegLoginId(e.target.value)}
                  placeholder="e.g. harish, coder123"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400 transition-colors font-mono"
                />
                <p className="text-[11px] text-slate-600 dark:text-slate-400 pl-1">
                  You and your friend use this unique ID to log in and invite each other.
                </p>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" /> Password:
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={regPass}
                    onChange={e => setRegPass(e.target.value)}
                    placeholder="Min 6 characters"
                    autoComplete="new-password"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Role */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" /> Platform Role:
                </label>
                <select
                  value={regRole}
                  onChange={e => setRegRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-slate-900 dark:focus:border-slate-400 transition-colors"
                >
                  <option value="admin" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Task Creator (Admin)</option>
                  <option value="friend" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Task Participant (Friend)</option>
                </select>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 pl-1">
                  Task Creator can assign new challenges; Participant tackles tasks and duels.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold flex items-center justify-center gap-2 border border-slate-700 dark:border-white shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                ) : (
                  <>Register Account <ArrowRight className="h-4 w-4" /></>
                )}
              </button>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                ℹ️ After registration, your account is permanently registered. You will sign in using your Login ID and password on the Sign In page.
              </div>
            </form>
          )}
        </div>

        <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
          Personal ID & Email Platform • Sign in strictly via Login page
        </p>
      </div>
    </div>
  );
};
