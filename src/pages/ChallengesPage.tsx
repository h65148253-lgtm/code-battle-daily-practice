import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useIde } from '../context/IdeContext';
import { Question, ProgrammingLanguage } from '../types';
import { DifficultyBadge, CategoryBadge, TargetBadge, LanguageBadge } from '../components/common/Badge';
import { LANGUAGE_LIST, normalizeLanguage, getIdeForLanguage } from '../data/languages';
import {
  Code2,
  Search,
  Clock,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  ChevronRight,
  Trash2,
  Users,
  Monitor,
} from 'lucide-react';

interface ChallengesPageProps {
  setActiveTab: (tab: string) => void;
  setSelectedQuestionId: (id: string) => void;
  setSelectedLanguage?: (lang: ProgrammingLanguage) => void;
}

export const ChallengesPage: React.FC<ChallengesPageProps> = ({
  setActiveTab,
  setSelectedQuestionId,
  setSelectedLanguage,
}) => {
  const { currentUser, friendUser } = useAuth();
  const { questions, removeQuestion, isQuestionSolvedByUser } = useData();
  const { openForLanguage } = useIde();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedLanguageFilter, setSelectedLanguageFilter] = useState<string>('All');
  const [selectedTarget, setSelectedTarget] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [selectedQuestionModal, setSelectedQuestionModal] = useState<Question | null>(null);

  const filteredQuestions = questions.filter(q => {
    const matchesSearch =
      q.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.topic.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.description.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDifficulty =
      selectedDifficulty === 'All' || q.difficulty === selectedDifficulty;

    const matchesCategory =
      selectedCategory === 'All' || q.category === selectedCategory;

    const matchesLanguage =
      selectedLanguageFilter === 'All' || normalizeLanguage(q.language) === selectedLanguageFilter;

    const isAssignedToMe =
      q.assignedTo === 'both' ||
      (q.assignedTo === 'me' && q.createdBy === currentUser?.id) ||
      (q.assignedTo === 'friend' && q.createdBy !== currentUser?.id);

    const isAssignedToFriend =
      q.assignedTo === 'both' ||
      (q.assignedTo === 'friend' && q.createdBy === currentUser?.id) ||
      (q.assignedTo === 'me' && q.createdBy !== currentUser?.id);

    const matchesTarget =
      selectedTarget === 'All' ||
      (selectedTarget === 'me' && isAssignedToMe) ||
      (selectedTarget === 'friend' && isAssignedToFriend);

    const isSolved = currentUser ? isQuestionSolvedByUser(q.id, currentUser.id) : false;
    const matchesStatus =
      selectedStatus === 'All' ||
      (selectedStatus === 'Solved' && isSolved) ||
      (selectedStatus === 'Pending' && !isSolved);

    return matchesSearch && matchesDifficulty && matchesCategory && matchesLanguage && matchesTarget && matchesStatus;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
            <Code2 className="h-8 w-8 text-slate-800 dark:text-cyan-400" />
            Assigned Coding Challenges
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Questions across all languages assigned to {friendUser?.name.split(' ')[0] || 'your friend'}, to you, or shared between both of you.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('add-question')}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold border border-slate-900 dark:border-white shadow-sm text-xs flex items-center gap-2 transition-all self-start sm:self-auto"
        >
          <PlusCircle className="h-4 w-4" /> Assign New Question
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by challenge title, C topic, keyword..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none transition-all"
            />
          </div>

          {/* Language Filter */}
          <select
            value={selectedLanguageFilter}
            onChange={e => setSelectedLanguageFilter(e.target.value)}
            aria-label="Filter by language"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none"
          >
            <option value="All">All Languages</option>
            {LANGUAGE_LIST.map(lang => (
              <option key={lang.id} value={lang.id}>{lang.name}</option>
            ))}
          </select>

          {/* Difficulty Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {['All', 'Easy', 'Medium', 'Hard'].map(diff => (
              <button
                key={diff}
                onClick={() => setSelectedDifficulty(diff)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${selectedDifficulty === diff
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-800'
                  }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        {/* Sub-Filters: Target & Category */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800/60 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-600 dark:text-slate-500 font-semibold">Assignment Target:</span>
            {['All', 'friend', 'me'].map(target => (
              <button
                key={target}
                onClick={() => setSelectedTarget(target)}
                className={`px-2.5 py-1 rounded-lg font-medium capitalize transition-colors ${selectedTarget === target
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
              >
                {target === 'All' ? 'Everyone' : target === 'friend' ? `Assigned to ${friendUser?.name.split(' ')[0] || 'Friend'}` : 'Assigned to Me'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-600 dark:text-slate-500 font-semibold">Topic Category:</span>
            {['All', 'Beginner', 'Intermediate', 'Advanced'].map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${selectedCategory === cat
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Questions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredQuestions.map(q => {
          const isSolved = currentUser ? isQuestionSolvedByUser(q.id, currentUser.id) : false;

          return (
            <div
              key={q.id}
              className={`rounded-2xl bg-white dark:bg-[#121214] border transition-all duration-200 p-5 flex flex-col justify-between shadow-sm hover:shadow-md ${isSolved
                  ? 'border-emerald-500/30 hover:border-emerald-500/50'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <LanguageBadge language={q.language} />
                    <CategoryBadge category={q.category} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <DifficultyBadge difficulty={q.difficulty} />
                    <TargetBadge assignedTo={q.assignedTo} />
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base hover:text-slate-700 dark:hover:text-cyan-400 transition-colors line-clamp-1">
                    {q.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-cyan-300 font-medium mt-0.5">{q.topic}</p>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {q.description}
                </p>

                {q.teacherNote && (
                  <p className="text-[11px] text-slate-700 dark:text-indigo-300 bg-slate-50 dark:bg-indigo-950/30 p-1.5 rounded border border-slate-200 dark:border-indigo-500/20 truncate">
                    Note: {q.teacherNote}
                  </p>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between text-[11px] text-slate-500 border-t border-slate-200 dark:border-slate-800/60">
                  <div className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                    <span>Due: {q.dueDate}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                    <span>By: {q.createdByName}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {isSolved ? (
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Solved
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5" /> Pending
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setSelectedQuestionModal(q)}
                    className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    Details
                  </button>

                  <button
                    onClick={() => {
                      if (confirm(`Delete "${q.title}"?`)) removeQuestion(q.id);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Delete question"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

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
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-all"
                    title={`Opens ${getIdeForLanguage(q.language).name} automatically (or directs to download page)`}
                  >
                    <Monitor className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
                    <span>Open in {getIdeForLanguage(q.language).shortName}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Details Modal */}
      {selectedQuestionModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 flex-wrap">
                <LanguageBadge language={selectedQuestionModal.language} showExtension />
                <DifficultyBadge difficulty={selectedQuestionModal.difficulty} />
                <CategoryBadge category={selectedQuestionModal.category} />
                <TargetBadge assignedTo={selectedQuestionModal.assignedTo} />
              </div>
              <button
                onClick={() => setSelectedQuestionModal(null)}
                className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selectedQuestionModal.title}</h2>
              <p className="text-xs text-slate-600 dark:text-cyan-300 font-medium mt-0.5">
                Topic: {selectedQuestionModal.topic}
              </p>
            </div>

            <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
              <div>
                <h4 className="font-bold text-slate-900 dark:text-slate-200 mb-1">Description:</h4>
                <p className="whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">
                  {selectedQuestionModal.description}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 dark:text-slate-200 mb-1">Input Format:</h4>
                <p className="text-slate-600 dark:text-slate-400">{selectedQuestionModal.inputFormat}</p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 dark:text-slate-200 mb-1">Output Format:</h4>
                <p className="text-slate-600 dark:text-slate-400">{selectedQuestionModal.outputFormat}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono">
                  <div className="text-slate-500 mb-1 text-[11px] font-semibold">Sample Input:</div>
                  <pre className="text-slate-900 dark:text-cyan-300 whitespace-pre-wrap font-medium">
                    {selectedQuestionModal.sampleInput}
                  </pre>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono">
                  <div className="text-slate-500 mb-1 text-[11px] font-semibold">Sample Output:</div>
                  <pre className="text-emerald-700 dark:text-emerald-300 whitespace-pre-wrap font-medium">
                    {selectedQuestionModal.sampleOutput}
                  </pre>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                onClick={() => setSelectedQuestionModal(null)}
                className="px-4 py-2 rounded-xl text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setSelectedQuestionId(selectedQuestionModal.id);
                  setSelectedQuestionModal(null);
                  setActiveTab('editor');
                }}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold text-xs flex items-center gap-2 border border-slate-900 dark:border-white shadow-sm"
              >
                Open in Arena <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
