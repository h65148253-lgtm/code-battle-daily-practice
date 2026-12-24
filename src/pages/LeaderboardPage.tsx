import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import {
  Trophy,
  Flame,
  CheckCircle2,
  Clock,
  Swords,
  TrendingUp,
  User,
  Radio,
  PlusCircle,
} from 'lucide-react';

interface LeaderboardPageProps {
  setActiveTab: (tab: string) => void;
}

export const LeaderboardPage: React.FC<LeaderboardPageProps> = ({ setActiveTab }) => {
  const { allUsers, currentUser, friendUser, onlineUserIds } = useAuth();
  const { userStats } = useData();

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
            <Trophy className="h-8 w-8 text-amber-500 dark:text-amber-400" />
            Study Progress & Activity Tracker
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Real-time practice status, task completion, and daily streaks between you and your friend.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('add-question')}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold border border-slate-900 dark:border-white shadow-sm text-xs flex items-center gap-2"
        >
          <PlusCircle className="h-4 w-4" /> Assign New Task
        </button>
      </div>

      {/* 2-Player Side-by-Side Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {allUsers.map((u) => {
          const stats = userStats[u.id] || {
            streak: u.streak,
            solvedCount: 0,
            pendingCount: 0,
            easySolved: 0,
            mediumSolved: 0,
            hardSolved: 0,
            successRate: 100,
          };
          const isOnline = onlineUserIds.includes(u.id);
          const isMe = u.id === currentUser?.id;

          return (
            <div
              key={u.id}
              className={`p-6 rounded-3xl bg-white dark:bg-[#121214] border transition-all shadow-sm space-y-5 ${
                isMe ? 'border-slate-300 dark:border-cyan-500/40' : 'border-slate-300 dark:border-purple-500/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="relative">
                    <img
                      src={u.avatar}
                      alt={u.name}
                      className="h-14 w-14 rounded-2xl object-cover ring-2 ring-slate-300 dark:ring-slate-700 shadow-sm"
                    />
                    <span
                      className={`absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-[#121214] ${
                        isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                      }`}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{u.name}</h3>
                      {isMe && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-cyan-500/20 text-slate-800 dark:text-cyan-300 border border-slate-200 dark:border-cyan-500/30">
                          You
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">@{u.username}</p>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                      isOnline
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                        : 'bg-slate-100 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {isOnline ? '🟢 Connected' : '⚪ Offline'}
                  </span>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-3 gap-2.5 text-xs text-center font-mono">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Solved</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 text-lg">{stats.solvedCount}</span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Pending</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400 text-lg">{stats.pendingCount}</span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Streak</span>
                  <span className="font-bold text-orange-600 dark:text-orange-400 text-lg">{u.streak}d</span>
                </div>
              </div>

              {/* Difficulty Breakdown */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Problem Breakdown:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {stats.easySolved} Easy • {stats.mediumSolved} Medium • {stats.hardSolved} Hard
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Activity Table */}
      <div className="rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800/80 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">Real-Time Activity Summary</h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">Synchronized live via WebSocket</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-600 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-6">User</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6">Problems Solved</th>
                <th className="py-3.5 px-6">Pending Tasks</th>
                <th className="py-3.5 px-6">Daily Streak</th>
                <th className="py-3.5 px-6">Success Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {allUsers.map((u) => {
                const stats = userStats[u.id] || {
                  solvedCount: 0,
                  pendingCount: 0,
                  successRate: 100,
                  streak: u.streak,
                };
                const isOnline = onlineUserIds.includes(u.id);

                return (
                  <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={u.avatar}
                          alt={u.name}
                          className="h-8 w-8 rounded-xl object-cover ring-1 ring-slate-300 dark:ring-slate-700"
                        />
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white">{u.name}</span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">@{u.username}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isOnline
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {isOnline ? 'Active Now' : 'Offline'}
                      </span>
                    </td>

                    <td className="py-4 px-6 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {stats.solvedCount} solved
                    </td>

                    <td className="py-4 px-6 font-mono text-amber-600 dark:text-amber-400">
                      {stats.pendingCount} pending
                    </td>

                    <td className="py-4 px-6">
                      <span className="inline-flex items-center gap-1 font-bold text-orange-600 dark:text-orange-400 font-mono">
                        <Flame className="h-3.5 w-3.5" /> {u.streak} days
                      </span>
                    </td>

                    <td className="py-4 px-6 font-mono font-bold text-slate-900 dark:text-cyan-400">
                      {stats.successRate}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
