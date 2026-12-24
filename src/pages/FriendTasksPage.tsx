import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { DifficultyBadge, TargetBadge, LanguageBadge } from '../components/common/Badge';
import { normalizeLanguage } from '../data/languages';
import { ProgrammingLanguage, Submission } from '../types';
import {
  Users2,
  Clock,
  CheckCircle2,
  Eye,
  ChevronRight,
  Calendar,
  Send,
  MessageSquare,
  Sparkles,
} from 'lucide-react';

interface FriendTasksPageProps {
  setActiveTab: (tab: string) => void;
  setSelectedQuestionId: (id: string) => void;
  setSelectedLanguage?: (lang: ProgrammingLanguage) => void;
}

export const FriendTasksPage: React.FC<FriendTasksPageProps> = ({
  setActiveTab,
  setSelectedQuestionId,
  setSelectedLanguage,
}) => {
  const { friendUser, currentUser, onlineUserIds } = useAuth();
  const { questions, submissions, isQuestionSolvedByUser, userStats, submitReviewComment } = useData();

  const [inspectSubmission, setInspectSubmission] = useState<Submission | null>(null);
  const [reviewComment, setReviewComment] = useState('');
  const [commentSent, setCommentSent] = useState(false);

  if (!friendUser) {
    return (
      <div className="p-8 text-center text-slate-400">
        No friend account connected yet.
      </div>
    );
  }

  const isFriendOnline = onlineUserIds.includes(friendUser.id);

  const friendStats = userStats[friendUser.id] || {
    streak: friendUser.streak,
    solvedCount: 0,
    pendingCount: 0,
    totalAssigned: 0,
  };

  // Questions assigned to friend or both
  const friendAssignedQuestions = questions.filter(q => {
    return (
      q.assignedTo === 'both' ||
      (q.assignedTo === 'friend' && q.createdBy !== friendUser.id) ||
      (q.assignedTo === 'me' && q.createdBy === friendUser.id)
    );
  });

  const handleSendReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectSubmission || !reviewComment.trim()) return;

    await submitReviewComment(inspectSubmission.id, reviewComment.trim());
    setInspectSubmission({ ...inspectSubmission, reviewComment: reviewComment.trim() });
    setReviewComment('');
    setCommentSent(true);
    setTimeout(() => setCommentSent(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header with Friend Profile */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="relative">
            <img
              src={friendUser.avatar}
              alt={friendUser.name}
              className="h-16 w-16 rounded-2xl object-cover ring-2 ring-slate-300 dark:ring-purple-500/40 shadow-sm"
            />
            <span
              className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white dark:border-[#121214] ${isFriendOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              title={isFriendOnline ? 'Online now' : 'Offline'}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">{friendUser.name}'s Tasks</h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                {isFriendOnline ? '🟢 Online' : '⚪ Offline'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Review what your friend is working on, inspect their C code, and leave review feedback.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-center">
            <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Solved</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-base">{friendStats.solvedCount}</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-center">
            <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Pending</span>
            <span className="font-bold text-amber-600 dark:text-amber-400 text-base">{friendStats.pendingCount}</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-center">
            <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Streak</span>
            <span className="font-bold text-orange-600 dark:text-orange-400 text-base">{friendUser.streak}d</span>
          </div>
        </div>
      </div>

      {/* Friend's Assigned Questions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {friendAssignedQuestions.map(q => {
          const isFriendSolved = isQuestionSolvedByUser(q.id, friendUser.id);
          const friendSub = submissions.find(
            s => s.questionId === q.id && s.userId === friendUser.id && s.verdict === 'Accepted'
          );

          return (
            <div
              key={q.id}
              className={`rounded-2xl bg-white dark:bg-[#121214] border p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition-all ${isFriendSolved
                  ? 'border-emerald-500/30 hover:border-emerald-500/50'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-purple-500/40'
                }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <LanguageBadge language={q.language} />
                    <DifficultyBadge difficulty={q.difficulty} />
                    <TargetBadge assignedTo={q.assignedTo} />
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${isFriendSolved
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                        : 'bg-amber-500/20 text-amber-700 dark:text-amber-400'
                      }`}
                  >
                    {isFriendSolved ? 'Completed' : 'Pending'}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base hover:text-slate-700 dark:hover:text-purple-400 transition-colors line-clamp-1">
                    {q.title}
                  </h3>
                  <p className="text-xs text-purple-700 dark:text-purple-300 font-medium mt-0.5">{q.topic}</p>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {q.description}
                </p>

                {q.teacherNote && (
                  <p className="text-[11px] text-slate-700 dark:text-indigo-300 bg-slate-50 dark:bg-indigo-950/30 p-1.5 rounded border border-slate-200 dark:border-indigo-500/20 truncate">
                    Note: {q.teacherNote}
                  </p>
                )}

                <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-200 dark:border-slate-800/60">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    Due: <span className="text-slate-800 dark:text-slate-300 font-medium">{q.dueDate}</span>
                  </span>
                  <span>Assigned to: {q.assignedTo}</span>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
                <div>
                  {isFriendSolved && friendSub ? (
                    <button
                      onClick={() => setInspectSubmission(friendSub)}
                      className="px-2.5 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-purple-700 dark:text-purple-300 border border-purple-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" /> Inspect & Review
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" /> Pending solve
                    </span>
                  )}
                </div>

                <button
                  onClick={() => {
                    setSelectedLanguage?.(normalizeLanguage(q.language));
                    setSelectedQuestionId(q.id);
                    setActiveTab('editor');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold border border-slate-900 dark:border-white shadow-sm text-xs flex items-center gap-1 transition-all"
                >
                  Solve Too <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Inspect & Review Friend's Code Modal */}
      {inspectSubmission && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#121214] border border-slate-700 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-purple-400">
                  {friendUser.name}'s Solution Code
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  ({inspectSubmission.executionTimeMs}ms • {inspectSubmission.passedTests}/
                  {inspectSubmission.totalTests} tests)
                </span>
              </div>
              <button
                onClick={() => setInspectSubmission(null)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white">{inspectSubmission.questionTitle}</h2>
              <p className="text-xs text-slate-400">
                Submitted on {new Date(inspectSubmission.submittedAt).toLocaleString()}
              </p>
            </div>

            {/* Code container */}
            <div className="bg-slate-50 dark:bg-[#18181b] p-4 rounded-2xl border border-slate-800 overflow-x-auto max-h-72 font-mono text-xs text-slate-200 leading-relaxed">
              <pre>{inspectSubmission.code}</pre>
            </div>

            {/* Existing Review Comment if any */}
            {inspectSubmission.reviewComment && (
              <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/20 text-xs space-y-1">
                <div className="font-bold text-indigo-300 flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" /> Previous Review Comment:
                </div>
                <p className="text-slate-200">{inspectSubmission.reviewComment}</p>
              </div>
            )}

            {/* Leave Review Form */}
            <form onSubmit={handleSendReview} className="space-y-2 pt-2 border-t border-slate-800">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-cyan-400" /> Leave Feedback for your friend:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Great pointer logic! Try testing with empty string edge cases too."
                  value={reviewComment}
                  onChange={e => setReviewComment(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1 transition-all"
                >
                  <Send className="h-3.5 w-3.5" /> Send
                </button>
              </div>
              {commentSent && (
                <p className="text-xs text-emerald-400 font-semibold">
                  Feedback sent and synced to your friend in real-time!
                </p>
              )}
            </form>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setInspectSubmission(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
