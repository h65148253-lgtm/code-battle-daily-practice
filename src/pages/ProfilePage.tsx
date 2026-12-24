import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import {
  User,
  Award,
  Flame,
  CheckCircle2,
  Calendar,
  Code2,
  FileCode,
} from 'lucide-react';
import { Submission } from '../types';
import { LanguageBadge } from '../components/common/Badge';

export const ProfilePage: React.FC = () => {
  const { currentUser } = useAuth();
  const { userStats, submissions } = useData();
  const [viewCodeSub, setViewCodeSub] = useState<Submission | null>(null);

  if (!currentUser) return null;

  const stats = userStats[currentUser.id] || {
    streak: currentUser.streak,
    solvedCount: 0,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    languageBreakdown: {} as Record<string, number>,
  };

  const languagesPracticedCount = Object.keys(stats.languageBreakdown || {}).length;

  const mySubmissions = submissions.filter(s => s.userId === currentUser.id);

  const achievements = [
    {
      id: 'first_solve',
      title: 'First Challenge Solved',
      desc: 'Completed your first programming task',
      unlocked: stats.solvedCount >= 1,
      icon: '🚀',
    },
    {
      id: 'streak_7',
      title: '7-Day Practice Streak',
      desc: 'Consistent daily coding for 7 days in a row',
      unlocked: currentUser.streak >= 7 || currentUser.bestStreak >= 7,
      icon: '🔥',
    },
    {
      id: 'polyglot_3',
      title: 'Polyglot Coder',
      desc: 'Solved problems in 3+ programming languages',
      unlocked: languagesPracticedCount >= 3,
      icon: '🌐',
    },
    {
      id: 'data_structures',
      title: 'Data Structures Master',
      desc: 'Solved a Hard algorithmic or systems challenge',
      unlocked: stats.hardSolved >= 1,
      icon: '💎',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Profile Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-indigo-500/30 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            className="h-24 w-24 rounded-3xl object-cover ring-4 ring-slate-300 dark:ring-cyan-500/50 shadow-sm"
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">{currentUser.name}</h1>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-cyan-500/20 text-slate-800 dark:text-cyan-300 border border-slate-200 dark:border-cyan-500/30">
                {currentUser.level}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-cyan-300 font-mono">
              @{currentUser.username} • {currentUser.email}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md leading-relaxed pt-1">
              {currentUser.bio || 'Daily C Programmer tackling algorithms, memory management, and data structures.'}
            </p>
          </div>
        </div>

        {/* Stats Pills (No Points) */}
        <div className="grid grid-cols-2 gap-3 text-xs font-mono">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-center min-w-[100px]">
            <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Practice Streak</span>
            <span className="text-xl font-bold text-orange-600 dark:text-orange-400">{currentUser.streak}d</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-center min-w-[100px]">
            <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Solved</span>
            <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{stats.solvedCount}</span>
          </div>
        </div>
      </div>

      {/* Badges & Achievements */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-500 dark:text-amber-400" />
          Milestones & Badges
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {achievements.map(ach => (
            <div
              key={ach.id}
              className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                ach.unlocked
                  ? 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-cyan-500/30 shadow-sm'
                  : 'bg-slate-50/50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800/60 opacity-50'
              }`}
            >
              <span className="text-2xl p-2 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                {ach.icon}
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">{ach.title}</h3>
                  {ach.unlocked && (
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">✓</span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{ach.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Submission History Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileCode className="h-5 w-5 text-slate-700 dark:text-cyan-400" />
          Submissions History & Source Code Archive
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase text-[10px] tracking-wider bg-slate-50 dark:bg-slate-950/40">
                <th className="py-3 px-4">Challenge</th>
                <th className="py-3 px-4">Language</th>
                <th className="py-3 px-4">Verdict</th>
                <th className="py-3 px-4">Tests Passed</th>
                <th className="py-3 px-4">Exec Time</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4 text-right">Code</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {mySubmissions.map(sub => (
                <tr key={sub.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-200">
                    {sub.questionTitle}
                  </td>
                  <td className="py-3.5 px-4">
                    <LanguageBadge language={sub.language} />
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        sub.verdict === 'Accepted'
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                          : 'bg-rose-500/20 text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {sub.verdict}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-700 dark:text-slate-300">
                    {sub.passedTests} / {sub.totalTests}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-400">
                    {sub.executionTimeMs} ms
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                    {new Date(sub.submittedAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => setViewCodeSub(sub)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-cyan-300 text-xs font-semibold transition-colors border border-slate-200 dark:border-slate-700"
                    >
                      View Source
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Source Code Modal */}
      {viewCodeSub && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-700 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">{viewCodeSub.questionTitle}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {viewCodeSub.verdict} • {viewCodeSub.executionTimeMs}ms
                </p>
              </div>
              <button
                onClick={() => setViewCodeSub(null)}
                className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <pre className="font-mono text-xs text-slate-900 dark:text-slate-200 overflow-x-auto max-h-96 leading-relaxed bg-slate-50 dark:bg-[#18181b] p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              {viewCodeSub.code}
            </pre>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setViewCodeSub(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
