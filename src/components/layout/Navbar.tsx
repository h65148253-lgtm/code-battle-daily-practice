import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useTheme } from '../../context/ThemeContext';
import { LANGUAGE_LIST } from '../../data/languages';
import {
  Flame,
  Bell,
  Check,
  ChevronDown,
  UserCheck,
  Code2,
  Mail,
  Send,
  Copy,
  Radio,
  PlusCircle,
  Zap,
  LogOut,
  Sparkles,
  UserPlus,
  AtSign,
  CheckCircle2,
  Users,
  Sun,
  Moon,
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab }) => {
  const { currentUser, friendUser, allUsers, logout, onlineUserIds, setPartnerByLoginIdOrEmail } = useAuth();
  const { notifications, markAsRead, markAllRead, isRealtimeConnected } = useData();
  const { theme, toggleTheme } = useTheme();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [inviteIdentifier, setInviteIdentifier] = useState(friendUser?.username || friendUser?.email || '');
  const [inviteStatus, setInviteStatus] = useState<string | null>(null);

  const userNotifs = notifications.filter(n => n.userId === currentUser?.id);
  const unreadCount = userNotifs.filter(n => !n.read).length;

  const isFriendOnline = friendUser ? onlineUserIds.includes(friendUser.id) : false;

  const webAccessUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const personalizedInviteUrl = `${webAccessUrl}/?invite=${encodeURIComponent(inviteIdentifier.trim() || 'friend')}`;

  // Find friend among registered users by Login ID or Email
  const matchedUser = allUsers.find(
    u =>
      inviteIdentifier.trim() &&
      (u.username.toLowerCase() === inviteIdentifier.trim().toLowerCase() ||
        u.email.toLowerCase() === inviteIdentifier.trim().toLowerCase()) &&
      u.id !== currentUser?.id
  );

  const handleCopyLink = () => {
    navigator.clipboard.writeText(personalizedInviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSendEmailInvite = () => {
    const target = inviteIdentifier.trim();
    if (!target) {
      alert('Please enter your friend\'s Login ID or Email.');
      return;
    }
    const isEmail = target.includes('@');
    const recipientEmail = isEmail ? target : (matchedUser?.email || '');
    const subject = encodeURIComponent('Practice C programming together on Code Battle');
    const body = encodeURIComponent(
      `Hi,\n\nI've invited you to practice C programming with me on Code Battle!\n\n1. Open the platform:\n${personalizedInviteUrl}\n\n2. If you haven't registered your personal ID yet, click "Register Personal ID" to create your account.\n\n3. Once registered, log in through the Sign In form using your Login ID (${target}) or Email and password.\n\nSee you in the Arena!`
    );
    if (recipientEmail) {
      window.open(`mailto:${recipientEmail}?subject=${subject}&body=${body}`, '_blank');
    } else {
      window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
    }
    setInviteStatus(`Email invite prepared for ${target}!`);
    setTimeout(() => setInviteStatus(null), 4000);
  };

  const todayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#121214]/95 backdrop-blur-md px-4 lg:px-8 py-3 transition-colors duration-150">
      <div className="flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 group text-left"
          >
            <div className="h-10 w-10 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 border border-slate-700 dark:border-slate-200 flex items-center justify-center shadow-sm group-hover:scale-105 transition-all">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 dark:text-white text-lg tracking-tight">
                  Code Practice
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  {LANGUAGE_LIST.length} Languages
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
                Daily Practice • All Programming Languages
              </p>
            </div>
          </button>
        </div>

        {/* Real-time Status & Friend Presence Indicator */}
        <div className="hidden md:flex items-center gap-3">
          {/* Live Sync Status */}
          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${isRealtimeConnected
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              }`}
            title={isRealtimeConnected ? 'Connected to live real-time WebSocket' : 'Running in local mode'}
          >
            <span
              className={`h-2 w-2 rounded-full ${isRealtimeConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
            />
            <span>{isRealtimeConnected ? 'Real-Time Sync Active' : 'Connecting...'}</span>
          </div>

          {/* Friend Presence */}
          {friendUser && (
            <div
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${isFriendOnline
                  ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${isFriendOnline ? 'bg-cyan-400 animate-ping' : 'bg-slate-600'
                  }`}
              />
              <span>
                {friendUser.name.split(' ')[0]}: {isFriendOnline ? 'Online' : 'Offline'}
              </span>
            </div>
          )}
        </div>

        {/* Right Stats & Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Theme Toggle Button (White / Dark) */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all shadow-sm"
            title={theme === 'dark' ? 'Switch to Clean White Theme' : 'Switch to Dark Theme'}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden md:inline">White</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-slate-700" />
                <span className="hidden md:inline">Dark</span>
              </>
            )}
          </button>

          {/* Invite Friend by Login ID or Email Button */}
          <button
            onClick={() => setShowShareModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold shadow-sm transition-all"
            title="Invite friend through Login ID or Email"
          >
            <UserPlus className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
            <span className="hidden sm:inline">Invite</span>
          </button>

          {/* Assign Question Button */}
          <button
            onClick={() => setActiveTab('add-question')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 text-xs font-bold border border-slate-700 dark:border-white shadow-sm transition-all"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Assign Question</span>
          </button>

          {/* Streak Counter */}
          <div
            title="Daily Practice Streak"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs font-bold"
          >
            <Flame className="h-4 w-4 text-orange-500 dark:text-orange-400" />
            <span>{currentUser?.streak ?? 0}d</span>
          </div>

          {/* Logout Button */}
          <button
            onClick={() => logout()}
            title="Sign out of your account"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-100 dark:bg-slate-800/80 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-700/60 text-xs text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 transition-all"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline font-semibold">Logout</span>
          </button>

          {/* Notification Bell Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowNotifs(!showNotifs)}
              className="relative p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-2xl p-4 z-50 text-slate-900 dark:text-slate-100">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                    <span className="font-semibold text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1"
                    >
                      <Check className="h-3 w-3" /> Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 mt-2 space-y-1">
                  {userNotifs.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      No notifications yet
                    </div>
                  ) : (
                    userNotifs.map(n => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markAsRead(n.id);
                          if (n.link) {
                            if (n.link.startsWith('editor')) setActiveTab('editor');
                            else if (n.link === 'friend-tasks') setActiveTab('friend-tasks');
                            else if (n.link === 'daily-practice') setActiveTab('daily-practice');
                            setShowNotifs(false);
                          }
                        }}
                        className={`p-2.5 rounded-xl cursor-pointer transition-colors ${n.read
                            ? 'hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-500 dark:text-slate-400'
                            : 'bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-200 border-l-2 border-slate-900 dark:border-white'
                          }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900 dark:text-slate-200">{n.title}</span>
                          <span className="text-[10px] text-slate-500">
                            {new Date(n.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Avatar */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-1 pl-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
            >
              <img
                src={currentUser?.avatar}
                alt={currentUser?.name}
                className="h-8 w-8 rounded-lg object-cover ring-2 ring-slate-300 dark:ring-slate-700"
              />
              <ChevronDown className="h-3 w-3 text-slate-500 dark:text-slate-400" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-2xl p-2 z-50 text-slate-900 dark:text-slate-100">
                <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 mb-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">{currentUser?.name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">@{currentUser?.username}</p>
                </div>

                <button
                  onClick={() => {
                    setActiveTab('profile');
                    setShowUserMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-lg flex items-center gap-2"
                >
                  <UserCheck className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" /> My Profile
                </button>

                <button
                  onClick={() => {
                    setActiveTab('settings');
                    setShowUserMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-lg flex items-center gap-2"
                >
                  <Zap className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" /> Settings & Cloud
                </button>

                <div className="mt-1 pt-1 border-t border-slate-200 dark:border-slate-800">
                  <button
                    onClick={() => { setShowUserMenu(false); logout(); }}
                    className="w-full text-left px-3 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg flex items-center gap-2"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Invite Friend via Login ID or Personal Email Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-slate-700 dark:text-slate-300" />
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Invite & Connect with Friend</h3>
              </div>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5">
              <Sparkles className="h-4 w-4 text-slate-600 dark:text-slate-400 mt-0.5 shrink-0" />
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <span className="font-bold text-slate-900 dark:text-white">Login ID & Email Pairing:</span> Invite your friend using their <span className="font-bold text-slate-900 dark:text-white">Login ID (username)</span> or <span className="font-bold text-slate-900 dark:text-white">Personal Email</span>. Both you and your friend register your personal IDs, and then sign in strictly through the Login form!
              </p>
            </div>

            {/* Friend Identifier Input */}
            <div className="space-y-1.5 text-xs">
              <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <AtSign className="h-3.5 w-3.5 text-slate-500" /> Friend's Login ID or Personal Email:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={inviteIdentifier}
                  onChange={e => setInviteIdentifier(e.target.value)}
                  placeholder="e.g. friend_login_id or friend@example.com"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 dark:focus:border-slate-600 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={handleSendEmailInvite}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                >
                  <Send className="h-3.5 w-3.5" /> Send Invite
                </button>
              </div>
              {inviteStatus && (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">{inviteStatus}</p>
              )}
            </div>

            {/* Friend Registered Status or Direct Connect */}
            {matchedUser ? (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-emerald-500/40 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <img
                    src={matchedUser.avatar}
                    alt={matchedUser.name}
                    className="h-10 w-10 rounded-xl object-cover ring-2 ring-emerald-500/30"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 dark:text-white">{matchedUser.name}</span>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded font-mono font-semibold">Registered</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 font-mono">@{matchedUser.username} • {matchedUser.email}</p>
                  </div>
                </div>

                {friendUser?.id === matchedUser.id ? (
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    ✓ Connected Partner
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      const res = setPartnerByLoginIdOrEmail(matchedUser.username);
                      if (res.success) {
                        setInviteStatus(`Connected with ${matchedUser.name} as study partner!`);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold text-xs shadow-md transition-colors"
                  >
                    Set as Partner
                  </button>
                )}
              </div>
            ) : inviteIdentifier.trim() ? (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-1.5">
                <p className="text-amber-800 dark:text-amber-300 font-semibold flex items-center gap-1">
                  <span>ℹ️</span> Friend not yet registered with "{inviteIdentifier.trim()}".
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  Share the link below with your friend. They will click "Register Personal ID" to create their personal ID, and then log in through the Sign In form.
                </p>
              </div>
            ) : null}

            {/* Direct Invitation & Registration URL */}
            <div className="space-y-1.5 text-xs">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">Shareable Friend Invite Link:</span>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-slate-200">
                <input
                  type="text"
                  readOnly
                  value={personalizedInviteUrl}
                  className="bg-transparent flex-1 outline-none truncate"
                />
                <button
                  onClick={handleCopyLink}
                  className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-sans text-xs font-bold flex items-center gap-1 transition-colors shrink-0 shadow-sm"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedLink ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-slate-300">💡 How it works:</p>
              <p>1. Both you and your friend register your personal accounts with your personal email and chosen Login ID.</p>
              <p>2. Registration stores your account permanently, then takes you to the Sign In screen.</p>
              <p>3. Every time you access the workspace, sign in with your Login ID and password.</p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowShareModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
