import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';
import { useIde } from '../context/IdeContext';
import { IDE_LIST } from '../data/ideCatalog';
import { LANGUAGE_LIST, getIdeForLanguage } from '../data/languages';
import {
  getSupabaseCredentials,
  saveSupabaseCredentials,
  testSupabaseConnection,
  SUPABASE_SQL_SCHEMA,
} from '../services/supabase';
import {
  Settings,
  Database,
  CheckCircle2,
  Copy,
  RotateCcw,
  Bell,
  Download,
  Share2,
  Mail,
  Send,
  Radio,
  Check,
  Sun,
  Moon,
  Monitor,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { resetApp, questions, submissions, challenges, networkInfo, isRealtimeConnected } = useData();
  const { theme, setTheme } = useTheme();
  const { ideCatalog, backendReachable, refreshCatalog, autoOpenEnabled, setAutoOpenEnabled } = useIde();

  const creds = getSupabaseCredentials();
  const [supabaseUrl, setSupabaseUrl] = useState(creds.url);
  const [supabaseKey, setSupabaseKey] = useState(creds.anonKey);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [showSqlSchema, setShowSqlSchema] = useState(false);
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Notification toggles state
  const [notifyNewTask, setNotifyNewTask] = useState(true);
  const [notifyDeadline, setNotifyDeadline] = useState(true);
  const [notifyFriendComplete, setNotifyFriendComplete] = useState(true);
  const [notifyStreak, setNotifyStreak] = useState(true);

  // Reset confirmation
  const [resetSuccess, setResetSuccess] = useState(false);

  const shareUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/?invite=${encodeURIComponent(currentUser?.username || 'friend')}`
    : 'http://localhost:5173';

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSaveSupabase = async () => {
    saveSupabaseCredentials(supabaseUrl.trim(), supabaseKey.trim());
    setIsTesting(true);
    const res = await testSupabaseConnection(supabaseUrl.trim(), supabaseKey.trim());
    setTestResult(res);
    setIsTesting(false);
  };

  const handleCopySchema = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSchema(true);
    setTimeout(() => setCopiedSchema(false), 2000);
  };

  const handleResetData = async () => {
    if (confirm('Reset all challenges and user tasks back to default demo state?')) {
      await resetApp();
      setResetSuccess(true);
      setTimeout(() => setResetSuccess(false), 3000);
    }
  };

  const handleExportData = () => {
    const backup = {
      users: JSON.parse(localStorage.getItem('codebattle_users') || '[]'),
      questions,
      submissions,
      challenges,
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `c_practice_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
          <Settings className="h-8 w-8 text-slate-800 dark:text-cyan-400" />
          Settings & Real-Time Sync
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Configure real-time peer connection, email-only platform access, and optional Supabase PostgreSQL sync.
        </p>
      </div>

      {resetSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> All tasks and questions successfully reset!
        </div>
      )}

      {/* Theme Appearance Setting: White / Dark */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white">
              {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5 text-amber-500" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Workspace Theme Appearance</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose between Clean White Theme and True Dark Theme (Zero blue tint, neutral dark).
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            Active: {theme === 'dark' ? 'True Dark' : 'Clean White'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Option 1: Clean White */}
          <button
            onClick={() => setTheme('light')}
            className={`p-4 rounded-2xl text-left border transition-all flex items-start gap-3.5 ${
              theme === 'light'
                ? 'bg-slate-50 border-slate-900 dark:border-white ring-2 ring-slate-900/10 dark:ring-white/10'
                : 'bg-white hover:bg-slate-50 border-slate-200'
            }`}
          >
            <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 mt-0.5">
              <Sun className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-900">Clean White Theme</span>
                {theme === 'light' && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">Selected</span>
                )}
              </div>
              <p className="text-xs text-slate-600">
                Crisp pure white background, high-contrast dark typography, clean subtle borders.
              </p>
            </div>
          </button>

          {/* Option 2: True Dark */}
          <button
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-2xl text-left border transition-all flex items-start gap-3.5 ${
              theme === 'dark'
                ? 'bg-slate-900/90 border-slate-900 dark:border-white ring-2 ring-white/10 text-white'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
            }`}
          >
            <div className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 mt-0.5">
              <Moon className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-white">True Dark Theme</span>
                {theme === 'dark' && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-emerald-900 text-emerald-300 rounded">Selected</span>
                )}
              </div>
              <p className="text-xs text-slate-300">
                True neutral black/graphite background. 0% blue tint, clean high contrast, distraction-free.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Desktop IDEs & Auto-Launch Manager */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-slate-900 dark:text-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Monitor className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Specified Desktop IDEs ({LANGUAGE_LIST.length} Languages)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically launches the right IDE for each language — or redirects to its official download page if missing.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setAutoOpenEnabled(!autoOpenEnabled)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                autoOpenEnabled
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              Auto-Open: {autoOpenEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={refreshCatalog}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Rescan PC
            </button>
          </div>
        </div>

        {!backendReachable && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs">
            Companion server (<code className="font-mono font-bold">server.cjs</code>) is not connected. Start with <code className="font-mono font-bold">npm run dev</code> to enable local IDE detection and launching. You can still use the direct official download links below.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {IDE_LIST.map(ide => {
            const st = ideCatalog[ide.id];
            const langsForIde = LANGUAGE_LIST.filter(l => getIdeForLanguage(l.id).id === ide.id).map(l => l.name);
            return (
              <div
                key={ide.id}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white truncate">{ide.name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                        st?.installed
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {st?.installed ? 'Installed' : 'Not Found'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate" title={langsForIde.join(', ')}>
                    {langsForIde.join(', ')}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">{ide.license}</span>
                  {st?.installed ? (
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Auto-opens ready
                    </span>
                  ) : (
                    <a
                      href={ide.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
                    >
                      <Download className="h-3 w-3" />
                      Download
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 1. Real-Time Sync & Email Access Box */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-cyan-500/30 shadow-sm space-y-4 text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-cyan-500/10 text-slate-700 dark:text-cyan-400">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Direct Personal ID Access & Real-Time Sync</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Access from anywhere via Personal Login ID or Email. No Wi-Fi hotspot or local network required.
              </p>
            </div>
          </div>
          <span
            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
              isRealtimeConnected
                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30'
            }`}
          >
            {isRealtimeConnected ? '🟢 Live Connected' : 'Connecting...'}
          </span>
        </div>

        <div className="space-y-2 text-xs">
          <label className="font-semibold text-slate-700 dark:text-slate-300">Friend's Direct Invite & Access Link:</label>
          <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-slate-900 dark:text-cyan-300">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="bg-transparent flex-1 outline-none truncate"
            />
            <button
              onClick={handleCopyLink}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-sans font-bold flex items-center gap-1.5 transition-colors border border-slate-900 dark:border-white shadow-sm"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedLink ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Anyone with this link can register their personal ID and then sign in strictly through the Login page with their Login ID or email to access the synchronized C programming workspace in real time.
          </p>
        </div>
      </div>

      {/* 2. Optional Supabase PostgreSQL Sync */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-indigo-500/10 text-slate-700 dark:text-indigo-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Supabase Cloud Database (Optional)</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Optionally connect a Supabase project if you plan to deploy this on cloud hosting.
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-indigo-500/20 text-slate-700 dark:text-indigo-300">
            Cloud Backup
          </span>
        </div>

        <div className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Supabase Project URL</label>
            <input
              type="text"
              placeholder="https://xyzcompany.supabase.co"
              value={supabaseUrl}
              onChange={e => setSupabaseUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-slate-900 dark:focus:border-slate-400 text-slate-900 dark:text-white placeholder-slate-400 outline-none font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Supabase Anon Public API Key</label>
            <input
              type="password"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              value={supabaseKey}
              onChange={e => setSupabaseKey(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-slate-900 dark:focus:border-slate-400 text-slate-900 dark:text-white placeholder-slate-400 outline-none font-mono"
            />
          </div>

          {testResult && (
            <div
              className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                testResult.success
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
              }`}
            >
              {testResult.message}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={handleSaveSupabase}
              disabled={isTesting}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold border border-slate-900 dark:border-white shadow-sm flex items-center gap-1.5 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isTesting ? 'Testing Connection...' : 'Save & Test Supabase'}
            </button>

            <button
              onClick={() => setShowSqlSchema(!showSqlSchema)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold border border-slate-200 dark:border-slate-700"
            >
              {showSqlSchema ? 'Hide Database Schema' : 'View Supabase SQL Schema'}
            </button>
          </div>

          {showSqlSchema && (
            <div className="mt-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400 font-semibold">
                  Copy and run this in your Supabase SQL Editor:
                </span>
                <button
                  onClick={handleCopySchema}
                  className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-semibold flex items-center gap-1"
                >
                  <Copy className="h-3.5 w-3.5" /> {copiedSchema ? 'Copied!' : 'Copy SQL'}
                </button>
              </div>
              <pre className="font-mono text-[11px] text-slate-900 dark:text-cyan-300 max-h-64 overflow-y-auto p-3 rounded-xl bg-white dark:bg-[#18181b] border border-slate-200 dark:border-slate-800 leading-relaxed whitespace-pre-wrap">
                {SUPABASE_SQL_SCHEMA}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* 3. Notification Preferences */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-slate-900 dark:text-slate-100">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Notifications & Alerts</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Customize real-time in-app alerts and task assignment notifications.
            </p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">Question Assigned Notifications</p>
              <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                Notify when your friend assigns a new C programming question
              </p>
            </div>
            <input
              type="checkbox"
              checked={notifyNewTask}
              onChange={e => setNotifyNewTask(e.target.checked)}
              className="h-4 w-4 rounded accent-slate-900 dark:accent-white"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">Friend Completion & Review Alerts</p>
              <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                Alert immediately when your friend solves a challenge or leaves a code comment
              </p>
            </div>
            <input
              type="checkbox"
              checked={notifyFriendComplete}
              onChange={e => setNotifyFriendComplete(e.target.checked)}
              className="h-4 w-4 rounded accent-slate-900 dark:accent-white"
            />
          </label>
        </div>
      </div>

      {/* 4. Data Backup & Reset */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-slate-900 dark:text-slate-100">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            <RotateCcw className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Data Management</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Export test data as JSON or reset questions and tasks.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
          <button
            onClick={handleExportData}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold flex items-center gap-2 transition-colors border border-slate-200 dark:border-slate-700"
          >
            <Download className="h-4 w-4 text-slate-700 dark:text-cyan-400" /> Export All Tasks (JSON)
          </button>

          <button
            onClick={handleResetData}
            className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-600/20 dark:hover:bg-rose-600/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 font-semibold flex items-center gap-2 transition-colors"
          >
            <RotateCcw className="h-4 w-4 text-rose-500 dark:text-rose-400" /> Reset Workspace Tasks
          </button>
        </div>
      </div>
    </div>
  );
};
