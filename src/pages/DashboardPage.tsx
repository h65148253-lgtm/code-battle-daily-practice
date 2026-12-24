import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useIde } from '../context/IdeContext';
import { DifficultyBadge, CategoryBadge, TargetBadge, LanguageBadge } from '../components/common/Badge';
import { ProgrammingLanguage } from '../types';
import { LANGUAGE_LIST, normalizeLanguage, getIdeForLanguage } from '../data/languages';
import { getTodaysFeaturedDailyQuestions } from '../data/dailyPracticeBank';
import {
  Flame,
  CheckCircle2,
  CalendarCheck,
  Clock,
  TrendingUp,
  Swords,
  ChevronRight,
  Code2,
  Calendar,
  AlertCircle,
  PlusCircle,
  Share2,
  Mail,
  Send,
  Copy,
  Radio,
  Eye,
  Check,
  UserPlus,
  Users,
  Monitor,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

interface DashboardPageProps {
  setActiveTab: (tab: string) => void;
  setSelectedQuestionId: (id: string) => void;
  setSelectedLanguage?: (lang: ProgrammingLanguage) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  setActiveTab,
  setSelectedQuestionId,
  setSelectedLanguage,
}) => {
  const { currentUser, friendUser, allUsers, onlineUserIds, setPartnerByLoginIdOrEmail } = useAuth();
  const { questions, submissions, userStats, isQuestionSolvedByUser, networkInfo, isRealtimeConnected } = useData();
  const { openForLanguage } = useIde();
  const [copiedLink, setCopiedLink] = useState(false);
  const [partnerInput, setPartnerInput] = useState('');
  const [partnerMsg, setPartnerMsg] = useState<string | null>(null);

  if (!currentUser) return null;

  const isFriendOnline = friendUser ? onlineUserIds.includes(friendUser.id) : false;

  const myStats = userStats[currentUser.id] || {
    streak: currentUser.streak,
    solvedCount: 0,
    pendingCount: 0,
    totalAssigned: 0,
    successRate: 100,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    languagesPracticedToday: [] as string[],
  };

  const featuredDaily = getTodaysFeaturedDailyQuestions();

  const friendStats = (friendUser && userStats[friendUser.id]) || {
    streak: friendUser?.streak || 0,
    solvedCount: 0,
    pendingCount: 0,
    totalAssigned: 0,
    successRate: 100,
  };

  // Find today's primary challenge
  const todayStr = new Date().toISOString().split('T')[0];
  const todayQuestion =
    questions.find(q => {
      const isAssigned =
        q.assignedTo === 'both' ||
        (q.assignedTo === 'me' && q.createdBy === currentUser.id) ||
        (q.assignedTo === 'friend' && q.createdBy !== currentUser.id);
      return isAssigned && q.dueDate >= todayStr;
    }) || questions[0];

  const isTodaySolved = todayQuestion
    ? isQuestionSolvedByUser(todayQuestion.id, currentUser.id)
    : false;

  const totalPossible = questions.length;
  const progressPct =
    totalPossible > 0 ? Math.round((myStats.solvedCount / totalPossible) * 100) : 0;

  // Recent submissions
  const recentSubmissions = submissions.slice(0, 4);

  const webAccessUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const myInviteCode = currentUser.username || currentUser.id;
  const shareUrl = `${webAccessUrl}/?invite=${encodeURIComponent(myInviteCode)}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSendEmailInvite = () => {
    const targetEmail = friendUser?.email || '';
    const subject = encodeURIComponent('Practice C programming together on Code Battle');
    const body = encodeURIComponent(
      `Hi ${friendUser?.name || 'Friend'},\n\nI've invited you to practice C programming with me on Code Battle!\n\nOpen our invite link to join:\n${shareUrl}\n\n1. Click "Register Personal ID" to create your personal account.\n2. Choose your own personal Login ID and password.\n3. Log in strictly through the Sign In form using your Login ID or Personal Email.\n\nMy Login ID: ${currentUser.username}\nSee you in the Arena!`
    );
    if (targetEmail) {
      window.open(`mailto:${targetEmail}?subject=${subject}&body=${body}`, '_blank');
    } else {
      window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
    }
  };

  const handleConnectPartner = () => {
    if (!partnerInput.trim()) return;
    const res = setPartnerByLoginIdOrEmail(partnerInput.trim());
    if (res.success && res.partner) {
      setPartnerMsg(`Successfully connected with ${res.partner.name} (@${res.partner.username})!`);
      setPartnerInput('');
    } else {
      setPartnerMsg(res.error || 'User not found. They can register using your invite link.');
    }
    setTimeout(() => setPartnerMsg(null), 5000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Header / Real-time Welcome Banner */}
      <div className="rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm text-slate-900 dark:text-slate-100">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 inline-flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                {isRealtimeConnected ? 'Real-Time Sync Active' : 'Offline / Standalone'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Welcome back, <span className="font-extrabold text-slate-900 dark:text-white">{currentUser.name}</span>!
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl">
              Daily multi-language coding practice across all {LANGUAGE_LIST.length} programming languages. Assign questions to your friend, complete daily sets, and review solutions together.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveTab('daily-practice')}
              className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-sm flex items-center gap-2 transition-all hover:scale-[1.01]"
            >
              <CalendarCheck className="h-4 w-4" />
              Daily Practice ({myStats.languagesPracticedToday?.length || 0}/{LANGUAGE_LIST.length})
            </button>
            <button
              onClick={() => setActiveTab('add-question')}
              className="px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold text-sm border border-slate-700 dark:border-white shadow-sm flex items-center gap-2 transition-all hover:scale-[1.01]"
            >
              <PlusCircle className="h-4 w-4" />
              Assign Question
            </button>
            <button
              onClick={() => {
                if (todayQuestion) {
                  setSelectedLanguage?.(normalizeLanguage(todayQuestion.language));
                  setSelectedQuestionId(todayQuestion.id);
                  setActiveTab('editor');
                }
              }}
              className="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm flex items-center gap-2 transition-all"
            >
              <Code2 className="h-4 w-4 text-slate-700 dark:text-slate-300" />
              {isTodaySolved ? 'Review Code' : 'Solve Today\'s Task'}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Direct Invite & Friend Pairing Banner */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-slate-900 dark:text-slate-100">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-white">Study Partner Connection & Invite</span>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded-full font-mono">
                  Personal ID Auth • No Hotspot Required
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {friendUser ? (
                  <span>
                    Current Study Partner: <strong className="text-slate-900 dark:text-white">{friendUser.name}</strong> (@{friendUser.username})
                    <span className={`inline-block ml-2 px-1.5 py-0.5 rounded text-[10px] ${isFriendOnline ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'}`}>
                      {isFriendOnline ? 'Online' : 'Offline'}
                    </span>
                  </span>
                ) : (
                  'Invite or pair with your friend using their Login ID or Personal Email.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
            <button
              onClick={handleCopyLink}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-semibold text-xs flex items-center gap-1.5 transition-all border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              {copiedLink ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-4 w-4 text-slate-600 dark:text-slate-400" />}
              <span>{copiedLink ? 'Copied Link!' : 'Copy Invite Link'}</span>
            </button>
            <button
              onClick={handleSendEmailInvite}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 dark:border-white shadow-sm transition-all"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send Email Invite</span>
            </button>
          </div>
        </div>

        {/* Quick Connect by Friend Login ID or Email Input */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 text-xs">
          <span className="text-slate-600 dark:text-slate-400 font-semibold whitespace-nowrap">Connect Partner by Login ID or Email:</span>
          <div className="flex items-center gap-2 flex-1">
            <input
              type="text"
              placeholder="e.g. friend_login_id or friend@email.com"
              value={partnerInput}
              onChange={(e) => setPartnerInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleConnectPartner()}
              className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 text-xs focus:border-slate-400 dark:focus:border-slate-600 outline-none"
            />
            <button
              onClick={handleConnectPartner}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold text-xs border border-slate-700 dark:border-white shadow-sm transition-colors whitespace-nowrap"
            >
              Pair Friend
            </button>
          </div>
          {partnerMsg && (
            <span className={`text-[11px] font-medium ${partnerMsg.includes('Successfully') ? 'text-emerald-400' : 'text-amber-400'}`}>
              {partnerMsg}
            </span>
          )}
        </div>
      </div>

      {/* 3. Key Learning Metrics Row (No Points) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Questions Solved */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Solved by Me</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
            {myStats.solvedCount} <span className="text-xs text-slate-400 dark:text-slate-500 font-normal">/ {totalPossible}</span>
          </div>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
            {myStats.easySolved}E • {myStats.mediumSolved}M • {myStats.hardSolved}H
          </p>
        </div>

        {/* Pending Tasks */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Tasks</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400 font-mono">
            {myStats.pendingCount}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {myStats.pendingCount === 0 ? 'All caught up! 🎉' : 'Waiting for submission ⚡'}
          </p>
        </div>

        {/* Daily Streak */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Practice Streak</span>
            <div className="p-2 rounded-xl bg-orange-500/10 text-orange-500 dark:text-orange-400">
              <Flame className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-orange-600 dark:text-orange-400 font-mono flex items-center gap-1.5">
            {myStats.streak} <span className="text-sm font-sans text-slate-400 font-normal">days</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Best streak: <span className="text-slate-900 dark:text-white font-semibold">{currentUser.bestStreak} days</span>
          </p>
        </div>

        {/* Friend's Solved Count */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Friend's Solved</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-purple-600 dark:text-purple-300 font-mono">
            {friendStats.solvedCount}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
            <span>{friendUser?.name.split(' ')[0]}: {isFriendOnline ? 'Online' : 'Offline'}</span>
          </p>
        </div>
      </div>

      {/* 4. Today's Assigned Challenge & Friend Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Question Hero Card (2 cols) */}
        {todayQuestion && (
          <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between shadow-sm text-slate-900 dark:text-slate-100">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    Daily Challenge
                  </span>
                  <DifficultyBadge difficulty={todayQuestion.difficulty} />
                  <TargetBadge assignedTo={todayQuestion.assignedTo} />
                </div>
                <div className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
                  <Clock className="h-3.5 w-3.5 text-amber-400" />
                  Due: <span className="text-slate-200">{todayQuestion.dueDate}</span>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-cyan-500 transition-colors">
                  {todayQuestion.title}
                </h3>
                <p className="text-xs font-medium text-slate-600 dark:text-cyan-300/90 mt-1 flex items-center gap-2 flex-wrap">
                  <LanguageBadge language={todayQuestion.language} />
                  <span>Topic: {todayQuestion.topic} ({todayQuestion.category})</span>
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 line-clamp-2 leading-relaxed">
                  {todayQuestion.description}
                </p>
              </div>

              {todayQuestion.teacherNote && (
                <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 rounded-xl text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">Note: </span>
                  {todayQuestion.teacherNote}
                </div>
              )}

              {/* Sample test input snippet */}
              <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-300 flex items-center justify-between">
                <div>
                  <span className="text-slate-500">Sample Input: </span>
                  <span className="text-slate-900 dark:text-slate-100 font-bold">{todayQuestion.sampleInput}</span>
                </div>
                <div>
                  <span className="text-slate-500">Expected: </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">{todayQuestion.sampleOutput}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-slate-200 dark:border-slate-800 mt-4">
              <div className="flex items-center gap-2">
                {isTodaySolved ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/30">
                    <CheckCircle2 className="h-4 w-4" /> Solved
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/30">
                    <AlertCircle className="h-4 w-4" /> Pending completion
                  </span>
                )}
              </div>

              <button
                onClick={() => {
                  const lang = normalizeLanguage(todayQuestion.language);
                  const safeName = todayQuestion.title.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
                  openForLanguage({
                    language: lang,
                    code: '',
                    filename: safeName,
                    meta: {
                      title: todayQuestion.title,
                      topic: todayQuestion.topic,
                      difficulty: todayQuestion.difficulty,
                    },
                  });
                  setSelectedLanguage?.(lang);
                  setSelectedQuestionId(todayQuestion.id);
                  setActiveTab('editor');
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold text-xs flex items-center gap-2 border border-slate-700 dark:border-white shadow-sm transition-all"
              >
                <Monitor className="h-4 w-4 text-emerald-400 dark:text-emerald-600" />
                <span>Open in {getIdeForLanguage(todayQuestion.language).shortName}</span>
              </button>
            </div>
          </div>
        )}

        {/* Friend's Progress & Status Card (1 col) */}
        <div className="rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between shadow-sm text-slate-900 dark:text-slate-100">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                Friend's Activity
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Live Partner</span>
            </div>

            {friendUser && (
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 mb-4">
                <img
                  src={friendUser.avatar}
                  alt={friendUser.name}
                  className="h-10 w-10 rounded-xl object-cover ring-1 ring-slate-300 dark:ring-slate-700"
                />
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    {friendUser.name}
                    <span className="text-[10px] text-purple-700 dark:text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded">
                      {friendUser.level}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">@{friendUser.username}</p>
                </div>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">Problems Completed:</span>
                <span className="font-bold text-slate-900 dark:text-white font-mono">{friendStats.solvedCount}</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">Current Streak:</span>
                <span className="font-bold text-amber-600 dark:text-amber-400 font-mono">{friendStats.streak} days</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">Pending Tasks:</span>
                <span className="font-bold text-slate-900 dark:text-white font-mono">{friendStats.pendingCount}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 mt-4 space-y-2">
            <button
              onClick={() => setActiveTab('friend-tasks')}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-sm"
            >
              <Eye className="h-3.5 w-3.5" />
              Inspect Friend's Code & Tasks
            </button>
          </div>
        </div>
      </div>

      {/* 4.5. Today's Multi-Language Daily Practice Strip */}
      <div className="rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              Today's Daily Practice — All {LANGUAGE_LIST.length} Languages
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Rotating daily challenge per programming language. Pick any language to keep your streak alive!
            </p>
          </div>
          <button
            onClick={() => setActiveTab('daily-practice')}
            className="text-xs font-bold text-slate-900 dark:text-white hover:underline self-start sm:self-auto"
          >
            View All {LANGUAGE_LIST.length} Languages →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {featuredDaily.slice(0, 8).map(dq => {
            const lang = normalizeLanguage(dq.language);
            const solved = isQuestionSolvedByUser(dq.id, currentUser.id);
            return (
              <button
                key={dq.id}
                onClick={() => {
                  setSelectedLanguage?.(lang);
                  setSelectedQuestionId(dq.id);
                  setActiveTab('editor');
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all space-y-2 hover:shadow-md ${
                  solved
                    ? 'bg-emerald-500/5 border-emerald-500/40'
                    : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <LanguageBadge language={lang} />
                  {solved ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <DifficultyBadge difficulty={dq.difficulty} />
                  )}
                </div>
                <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                  {dq.title}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {dq.topic}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Recent Code Submissions Feed */}
      <div className="rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 p-6 shadow-sm text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Live Activity Feed</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Latest multi-language submissions completed in real time</p>
          </div>
          <button
            onClick={() => setActiveTab('friend-tasks')}
            className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold"
          >
            Review All →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {recentSubmissions.map(sub => (
            <div
              key={sub.id}
              className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <img
                    src={sub.userAvatar}
                    alt=""
                    className="h-5 w-5 rounded-full object-cover ring-1 ring-slate-700"
                  />
                  <span className="font-semibold text-slate-200 truncate max-w-[100px]">
                    {sub.userName}
                  </span>
                </div>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    sub.verdict === 'Accepted'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {sub.verdict}
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium truncate">
                {sub.questionTitle}
              </p>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span>{sub.passedTests}/{sub.totalTests} tests passed</span>
                <span>{sub.executionTimeMs} ms</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
