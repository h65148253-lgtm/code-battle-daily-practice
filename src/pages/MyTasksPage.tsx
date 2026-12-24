import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useIde } from '../context/IdeContext';
import { DifficultyBadge, TargetBadge, LanguageBadge } from '../components/common/Badge';
import { ProgrammingLanguage } from '../types';
import { normalizeLanguage, getIdeForLanguage } from '../data/languages';
import {
  CheckSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  Calendar,
  ChevronRight,
  PlusCircle,
  Monitor,
  Code2,
} from 'lucide-react';

interface MyTasksPageProps {
  setActiveTab: (tab: string) => void;
  setSelectedQuestionId: (id: string) => void;
  setSelectedLanguage?: (lang: ProgrammingLanguage) => void;
}

export const MyTasksPage: React.FC<MyTasksPageProps> = ({
  setActiveTab,
  setSelectedQuestionId,
  setSelectedLanguage,
}) => {
  const { currentUser } = useAuth();
  const { questions, isQuestionSolvedByUser } = useData();
  const { openForLanguage } = useIde();

  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'completed' | 'overdue'>('pending');

  if (!currentUser) return null;

  const todayStr = new Date().toISOString().split('T')[0];

  // Questions assigned to me or both
  const myAssignedQuestions = questions.filter(q => {
    return (
      q.assignedTo === 'both' ||
      (q.assignedTo === 'me' && q.createdBy === currentUser.id) ||
      (q.assignedTo === 'friend' && q.createdBy !== currentUser.id)
    );
  });

  const categorizedTasks = myAssignedQuestions.map(q => {
    const isSolved = isQuestionSolvedByUser(q.id, currentUser.id);
    const isOverdue = !isSolved && q.dueDate < todayStr;
    const isPending = !isSolved && !isOverdue;

    let status: 'completed' | 'pending' | 'overdue' = 'pending';
    if (isSolved) status = 'completed';
    else if (isOverdue) status = 'overdue';

    return { question: q, status, isSolved };
  });

  const pendingTasks = categorizedTasks.filter(t => t.status === 'pending');
  const completedTasks = categorizedTasks.filter(t => t.status === 'completed');
  const overdueTasks = categorizedTasks.filter(t => t.status === 'overdue');

  const displayedTasks = categorizedTasks.filter(t => {
    if (activeFilter === 'all') return true;
    return t.status === activeFilter;
  });

  const completionPct =
    categorizedTasks.length > 0
      ? Math.round((completedTasks.length / categorizedTasks.length) * 100)
      : 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
            <CheckSquare className="h-8 w-8 text-slate-800 dark:text-cyan-400" />
            My Assigned Tasks
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Track daily C programming challenges assigned to you or shared for study.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Completion Rate</p>
            <p className="text-sm font-bold text-slate-900 dark:text-white font-mono">
              {completedTasks.length} / {categorizedTasks.length} ({completionPct}%)
            </p>
          </div>

          <button
            onClick={() => setActiveTab('add-question')}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold border border-slate-900 dark:border-white shadow-sm text-xs flex items-center gap-1.5"
          >
            <PlusCircle className="h-4 w-4" /> Assign Task
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto text-xs">
        <button
          onClick={() => setActiveFilter('pending')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all ${
            activeFilter === 'pending'
              ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          Pending Tasks ({pendingTasks.length})
        </button>

        <button
          onClick={() => setActiveFilter('completed')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all ${
            activeFilter === 'completed'
              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Completed ({completedTasks.length})
        </button>

        <button
          onClick={() => setActiveFilter('overdue')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all ${
            activeFilter === 'overdue'
              ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
        >
          <AlertCircle className="h-3.5 w-3.5" />
          Overdue ({overdueTasks.length})
        </button>

        <button
          onClick={() => setActiveFilter('all')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all ${
            activeFilter === 'all'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
        >
          All My Tasks ({categorizedTasks.length})
        </button>
      </div>

      {/* Task Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {displayedTasks.map(({ question: q, status, isSolved }) => (
          <div
            key={q.id}
            className={`rounded-2xl bg-white dark:bg-[#121214] border p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition-all ${
              status === 'completed'
                ? 'border-emerald-500/30 hover:border-emerald-500/50'
                : status === 'overdue'
                ? 'border-rose-500/30 hover:border-rose-500/50'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                    status === 'completed'
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                      : status === 'overdue'
                      ? 'bg-rose-500/20 text-rose-700 dark:text-rose-400'
                      : 'bg-amber-500/20 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {status}
                </span>

                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  <LanguageBadge language={q.language} />
                  <DifficultyBadge difficulty={q.difficulty} />
                  <TargetBadge assignedTo={q.assignedTo} />
                </div>
              </div>

              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base hover:text-slate-700 dark:hover:text-cyan-400 transition-colors line-clamp-1">
                  {q.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-cyan-300/80 font-medium mt-0.5">{q.topic}</p>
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
                <span className="text-slate-500 dark:text-slate-400">By: {q.createdByName}</span>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
              {isSolved ? (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4" /> Solved
                </span>
              ) : (
                <span className="text-xs font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Clock className="h-4 w-4" /> Ready to solve
                </span>
              )}

              <button
                onClick={() => {
                  const lang = normalizeLanguage(q.language);
                  const safeName = q.title.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
                  openForLanguage({
                    language: lang,
                    code: '',
                    filename: safeName,
                    meta: {
                      title: q.title,
                      topic: q.topic,
                      difficulty: q.difficulty,
                    },
                  });
                  setSelectedLanguage?.(lang);
                  setSelectedQuestionId(q.id);
                  setActiveTab('editor');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  isSolved
                    ? 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    : 'bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold border border-slate-900 dark:border-white shadow-sm'
                }`}
                title={`Opens ${getIdeForLanguage(q.language).name} automatically (or directs to download page)`}
              >
                <Monitor className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
                <span>Open in {getIdeForLanguage(q.language).shortName}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {displayedTasks.length === 0 && (
        <div className="text-center py-16 rounded-2xl bg-white dark:bg-[#121214] border border-slate-800 text-slate-500">
          <CheckSquare className="h-10 w-10 mx-auto text-slate-600 mb-2" />
          <p className="text-sm font-semibold text-slate-400">No tasks in this category</p>
          <p className="text-xs text-slate-500 mt-1">
            {activeFilter === 'pending'
              ? 'All caught up! Assign a new question to keep practicing.'
              : 'Select another filter above.'}
          </p>
        </div>
      )}
    </div>
  );
};
