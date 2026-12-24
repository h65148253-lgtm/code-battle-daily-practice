import React, { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useIde } from '../context/IdeContext';
import {
  LANGUAGE_LIST,
  LANGUAGE_CATEGORIES,
  getLanguageMeta,
  getIdeForLanguage,
  normalizeLanguage,
} from '../data/languages';
import {
  DAILY_PRACTICE_BANK,
  getDailyQuestionsForLanguage,
  getTodaysFeaturedDailyQuestions,
} from '../data/dailyPracticeBank';
import { LanguageCategory, ProgrammingLanguage, Question } from '../types';
import { DifficultyBadge, CategoryBadge, LanguageBadge } from '../components/common/Badge';
import {
  CalendarCheck,
  CheckCircle2,
  Circle,
  Code2,
  Flame,
  PlusCircle,
  Search,
  Shuffle,
  Sparkles,
  Target,
  Send,
  Layers,
  Monitor,
  ArrowLeft,
  Clock,
  BookOpen,
  Check,
  Download,
  ExternalLink,
} from 'lucide-react';

interface DailyPracticePageProps {
  setActiveTab: (tab: string) => void;
  setSelectedQuestionId: (id: string) => void;
  setSelectedLanguage: (lang: ProgrammingLanguage) => void;
  onAssignForLanguage: (lang: ProgrammingLanguage) => void;
}

export const DailyPracticePage: React.FC<DailyPracticePageProps> = ({
  setActiveTab,
  setSelectedQuestionId,
  setSelectedLanguage,
  onAssignForLanguage,
}) => {
  const { currentUser, friendUser } = useAuth();
  const { isQuestionSolvedByUser, createQuestion, userStats, submissions } = useData();
  const { openForLanguage, getIdeStatus, autoOpenEnabled, setAutoOpenEnabled } = useIde();

  const [selectedLangFilter, setSelectedLangFilter] = useState<'all' | ProgrammingLanguage>('all');
  const [selectedCategory, setSelectedCategory] = useState<'All' | LanguageCategory>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Solved' | 'Pending'>('All');
  const [viewMode, setViewMode] = useState<'today' | 'all'>('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [dailyGoal, setDailyGoal] = useState<number>(() => {
    const saved = localStorage.getItem('codebattle_daily_lang_goal');
    const parsed = saved ? parseInt(saved, 10) : 3;
    return isNaN(parsed) || parsed < 1 ? 3 : parsed;
  });
  const [assignedToast, setAssignedToast] = useState<string | null>(null);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const featuredToday = useMemo(() => getTodaysFeaturedDailyQuestions(), []);

  const myStats = currentUser ? userStats[currentUser.id] : undefined;

  // Map of languages practiced today (accepted submission today)
  const languagesSolvedToday = useMemo(() => {
    const set = new Set<ProgrammingLanguage>();
    if (!currentUser) return set;
    submissions
      .filter(s => s.userId === currentUser.id && s.verdict === 'Accepted' && s.submittedAt?.startsWith(todayStr))
      .forEach(s => set.add(normalizeLanguage(s.language)));
    return set;
  }, [submissions, currentUser, todayStr]);

  // All solved daily question count per language
  const solvedCountByLanguage = useMemo(() => {
    const map: Record<string, number> = {};
    if (!currentUser) return map;
    DAILY_PRACTICE_BANK.forEach(q => {
      const lang = normalizeLanguage(q.language);
      if (isQuestionSolvedByUser(q.id, currentUser.id)) {
        map[lang] = (map[lang] || 0) + 1;
      }
    });
    return map;
  }, [currentUser, submissions, isQuestionSolvedByUser]);

  const totalDailySolvedAllTime = useMemo(
    () => Object.values(solvedCountByLanguage).reduce((a, b) => a + b, 0),
    [solvedCountByLanguage]
  );

  const languagesDoneTodayCount = languagesSolvedToday.size;
  const goalPct = Math.min(100, Math.round((languagesDoneTodayCount / dailyGoal) * 100));

  const handleGoalChange = (goal: number) => {
    setDailyGoal(goal);
    localStorage.setItem('codebattle_daily_lang_goal', String(goal));
  };

  const handlePracticeQuestion = (q: Question, shouldOpenIde: boolean = autoOpenEnabled) => {
    const lang = normalizeLanguage(q.language);
    if (shouldOpenIde) {
      const safeName = q.title.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
      openForLanguage({
        language: lang,
        code: '',
        filename: safeName,
        meta: { title: q.title, topic: q.topic, difficulty: q.difficulty },
        isAuto: true,
      });
    }
    setSelectedLanguage(lang);
    setSelectedQuestionId(q.id);
    setActiveTab('editor');
  };

  const handleAssignToFriend = async (q: Question) => {
    const lang = normalizeLanguage(q.language);
    await createQuestion({
      title: q.title,
      description: q.description,
      language: lang,
      topic: q.topic,
      category: q.category,
      difficulty: q.difficulty,
      inputFormat: q.inputFormat,
      outputFormat: q.outputFormat,
      constraints: q.constraints,
      hints: q.hints,
      sampleInput: q.sampleInput,
      sampleOutput: q.sampleOutput,
      starterCode: '',
      testCases: q.testCases,
      assignedTo: 'both',
      dueDate: todayStr,
      teacherNote: `Daily ${getLanguageMeta(lang).name} practice challenge`,
    });
    setAssignedToast(`Assigned "${q.title}" (${getLanguageMeta(lang).name}) to shared tasks!`);
    setTimeout(() => setAssignedToast(null), 3500);
  };

  const handleSurpriseMe = () => {
    const unsolved = featuredToday.filter(q => !currentUser || !isQuestionSolvedByUser(q.id, currentUser.id));
    const pool = unsolved.length > 0 ? unsolved : DAILY_PRACTICE_BANK;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) handlePracticeQuestion(pick);
  };

  // Filtered languages in grid
  const visibleLanguages = LANGUAGE_LIST.filter(lang => {
    const matchesCat = selectedCategory === 'All' || lang.category === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      lang.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lang.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lang.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  // Questions to show in main list
  const displayedQuestions = useMemo(() => {
    let source: Question[] =
      selectedLangFilter !== 'all'
        ? getDailyQuestionsForLanguage(selectedLangFilter)
        : viewMode === 'today'
        ? featuredToday
        : DAILY_PRACTICE_BANK;

    return source.filter(q => {
      const langMeta = getLanguageMeta(q.language);
      if (selectedCategory !== 'All' && langMeta.category !== selectedCategory) return false;
      if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;
      const isSolved = currentUser ? isQuestionSolvedByUser(q.id, currentUser.id) : false;
      if (statusFilter === 'Solved' && !isSolved) return false;
      if (statusFilter === 'Pending' && isSolved) return false;
      if (searchQuery.trim()) {
        const s = searchQuery.toLowerCase();
        return (
          q.title.toLowerCase().includes(s) ||
          q.topic.toLowerCase().includes(s) ||
          q.description.toLowerCase().includes(s) ||
          langMeta.name.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [
    selectedLangFilter,
    viewMode,
    featuredToday,
    selectedCategory,
    difficultyFilter,
    statusFilter,
    searchQuery,
    currentUser,
    isQuestionSolvedByUser,
  ]);

  const focusedLangMeta = selectedLangFilter !== 'all' ? getLanguageMeta(selectedLangFilter) : null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Toast Notification */}
      {assignedToast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-emerald-950 border border-emerald-500/40 text-emerald-100 text-xs font-semibold shadow-2xl flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{assignedToast}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm text-slate-900 dark:text-slate-100">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 inline-flex items-center gap-1.5">
                <CalendarCheck className="h-3.5 w-3.5" />
                Daily Practice • All {LANGUAGE_LIST.length} Languages
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {todayLabel}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Multi-Language Daily Practice Hub
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              Fresh rotating daily challenges across all {LANGUAGE_LIST.length} programming languages. Clicking any challenge automatically opens its specified desktop IDE — or directs you to its official download page if not installed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => setAutoOpenEnabled(!autoOpenEnabled)}
              className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                autoOpenEnabled
                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
              title="Automatically launch the specified IDE for each language (or open its download page if missing)"
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Auto-Open IDE: {autoOpenEnabled ? 'ON' : 'OFF'}</span>
            </button>
            <button
              onClick={handleSurpriseMe}
              className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-2 transition-all"
            >
              <Shuffle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Surprise Me
            </button>
            <button
              onClick={() => onAssignForLanguage(selectedLangFilter === 'all' ? 'python' : selectedLangFilter)}
              className="px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 border border-slate-900 dark:border-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <PlusCircle className="h-4 w-4" />
              Assign Custom Question
            </button>
          </div>
        </div>

        {/* Daily Goal & Stats Bar */}
        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="md:col-span-2 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Target className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Today's Language Goal: {languagesDoneTodayCount} / {dailyGoal} languages
              </span>
              <div className="flex items-center gap-1">
                {[1, 3, 5, LANGUAGE_LIST.length].map(g => (
                  <button
                    key={g}
                    onClick={() => handleGoalChange(g)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all ${
                      dailyGoal === g
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-slate-900 dark:border-white'
                        : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {g === LANGUAGE_LIST.length ? 'All' : g}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>

          <div className="px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-semibold text-slate-500 block">Daily Bank Solved</span>
              <span className="text-lg font-extrabold font-mono text-slate-900 dark:text-white">
                {totalDailySolvedAllTime} <span className="text-xs font-normal text-slate-400">/ {DAILY_PRACTICE_BANK.length}</span>
              </span>
            </div>
            <Sparkles className="h-5 w-5 text-emerald-500" />
          </div>

          <div className="px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-semibold text-slate-500 block">Practice Streak</span>
              <span className="text-lg font-extrabold font-mono text-orange-600 dark:text-orange-400">
                {myStats?.streak ?? currentUser?.streak ?? 0}d
              </span>
            </div>
            <Flame className="h-5 w-5 text-orange-500" />
          </div>
        </div>
      </div>

      {/* Category Pills & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <button
            onClick={() => {
              setSelectedCategory('All');
              setSelectedLangFilter('all');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === 'All' && selectedLangFilter === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
            }`}
          >
            All ({LANGUAGE_LIST.length})
          </button>
          {LANGUAGE_CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setSelectedLangFilter('all');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat && selectedLangFilter === 'all'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative md:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search language, topic, problem..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-slate-400 dark:focus:border-slate-600"
          />
        </div>
      </div>

      {/* All Programming Languages Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="h-4 w-4 text-slate-600 dark:text-slate-400" />
            Choose a Programming Language
          </h2>
          {selectedLangFilter !== 'all' && (
            <button
              onClick={() => setSelectedLangFilter('all')}
              className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Show all languages
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {visibleLanguages.map(lang => {
            const isSelected = selectedLangFilter === lang.id;
            const solvedCount = solvedCountByLanguage[lang.id] || 0;
            const doneToday = languagesSolvedToday.has(lang.id);
            const poolSize = getDailyQuestionsForLanguage(lang.id).length;

            return (
              <button
                key={lang.id}
                onClick={() => setSelectedLangFilter(isSelected ? 'all' : lang.id)}
                className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-slate-900 dark:border-white shadow-md scale-[1.02]'
                    : 'bg-white dark:bg-[#121214] border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 text-slate-900 dark:text-white'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`h-7 w-7 rounded-lg flex items-center justify-center text-[10px] font-extrabold font-mono border ${
                      isSelected
                        ? 'bg-white/15 dark:bg-slate-900/15 border-white/20 dark:border-slate-900/20'
                        : lang.badgeClass
                    }`}
                  >
                    {lang.shortName}
                  </span>
                  {doneToday ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'opacity-40' : 'text-slate-300 dark:text-slate-700'}`} />
                  )}
                </div>

                <div>
                  <div className="font-bold text-xs leading-tight truncate">{lang.name}</div>
                  <div className={`text-[10px] font-mono mt-0.5 truncate ${isSelected ? 'opacity-75' : 'text-slate-500 dark:text-slate-400'}`}>
                    {getIdeForLanguage(lang.id).shortName} • {solvedCount}/{poolSize}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Focused Single-Language Roadmap Card */}
      {focusedLangMeta && (
        <div className="rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`h-12 w-12 rounded-2xl border flex items-center justify-center text-sm font-extrabold font-mono ${focusedLangMeta.badgeClass}`}>
                {focusedLangMeta.shortName}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">{focusedLangMeta.name} Daily Practice</h2>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {focusedLangMeta.runtimeLabel} • .{focusedLangMeta.extension}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{focusedLangMeta.description}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(() => {
                const ideInfo = getIdeForLanguage(focusedLangMeta.id);
                const status = getIdeStatus(focusedLangMeta.id);
                return (
                  <>
                    <button
                      onClick={() => openForLanguage({ language: focusedLangMeta.id, code: focusedLangMeta.starterTemplate, filename: `${focusedLangMeta.id}_practice` })}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                    >
                      {status.installed ? <Monitor className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                      <span>{status.installed ? `Open ${ideInfo.name}` : `Get ${ideInfo.name}`}</span>
                    </button>
                    {!status.installed && (
                      <a
                        href={ideInfo.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1"
                      >
                        <ExternalLink className="h-3 w-3" /> Download Page
                      </a>
                    )}
                  </>
                );
              })()}
              <button
                onClick={() => onAssignForLanguage(focusedLangMeta.id)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 text-xs font-bold flex items-center gap-1.5"
              >
                <PlusCircle className="h-3.5 w-3.5" /> Assign {focusedLangMeta.name} Task
              </button>
              <button
                onClick={() => {
                  const first = getDailyQuestionsForLanguage(focusedLangMeta.id)[0];
                  if (first) handlePracticeQuestion(first);
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
              >
                <Code2 className="h-3.5 w-3.5" /> Open {focusedLangMeta.name} Sandbox
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            {(['Beginner', 'Intermediate', 'Advanced'] as const).map(level => (
              <div key={level} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-slate-500" /> {level} Topics
                  </span>
                  <CategoryBadge category={level} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {focusedLangMeta.topics[level].map(t => (
                    <span
                      key={t}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Bar for Challenge Cards */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {selectedLangFilter === 'all' && (
            <div className="inline-flex rounded-xl p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
              <button
                onClick={() => setViewMode('today')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  viewMode === 'today'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Today's Picks ({featuredToday.length})
              </button>
              <button
                onClick={() => setViewMode('all')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  viewMode === 'all'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All Problems ({DAILY_PRACTICE_BANK.length})
              </button>
            </div>
          )}

          <div className="flex items-center gap-1 text-xs">
            {(['All', 'Easy', 'Medium', 'Hard'] as const).map(diff => (
              <button
                key={diff}
                onClick={() => setDifficultyFilter(diff)}
                className={`px-2.5 py-1.5 rounded-xl font-semibold transition-all ${
                  difficultyFilter === diff
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-white dark:bg-[#121214] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 text-xs">
          {(['All', 'Pending', 'Solved'] as const).map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 rounded-xl font-semibold transition-all ${
                statusFilter === st
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-[#121214] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Daily Practice Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {displayedQuestions.map(q => {
          const langMeta = getLanguageMeta(q.language);
          const isSolved = currentUser ? isQuestionSolvedByUser(q.id, currentUser.id) : false;
          const slotLabel =
            q.dailySlot === 1 ? 'Warmup' : q.dailySlot === 2 ? 'Core' : 'Mastery';

          return (
            <div
              key={q.id}
              className={`rounded-2xl bg-white dark:bg-[#121214] border p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition-all ${
                isSolved
                  ? 'border-emerald-500/40'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <LanguageBadge language={q.language} showExtension />
                    <DifficultyBadge difficulty={q.difficulty} />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {slotLabel}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base line-clamp-1">
                    {q.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    {q.topic} • {langMeta.runtimeLabel}
                  </p>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {q.description}
                </p>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-[11px] grid grid-cols-2 gap-2">
                  <div className="truncate">
                    <span className="text-slate-400 block text-[9px] uppercase font-sans font-semibold">Sample In</span>
                    <span className="text-slate-900 dark:text-slate-200">{q.sampleInput.replace(/\n/g, ' ')}</span>
                  </div>
                  <div className="truncate">
                    <span className="text-slate-400 block text-[9px] uppercase font-sans font-semibold">Expected</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{q.sampleOutput.replace(/\n/g, ' ')}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {isSolved ? (
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Solved
                    </span>
                  ) : (
                    <button
                      onClick={() => handleAssignToFriend(q)}
                      className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Add this challenge to shared tasks with your friend"
                    >
                      <Send className="h-3 w-3" /> Assign
                    </button>
                  )}
                </div>

                <button
                  onClick={() => handlePracticeQuestion(q)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
                  title={`Automatically opens ${getIdeForLanguage(q.language).name} (or directs to download page if not installed)`}
                >
                  <Monitor className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
                  <span>{getIdeForLanguage(q.language).shortName}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {displayedQuestions.length === 0 && (
        <div className="text-center py-14 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 text-slate-500 space-y-2">
          <CalendarCheck className="h-8 w-8 mx-auto opacity-50" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No daily challenges match your filters</p>
          <button
            onClick={() => {
              setSelectedLangFilter('all');
              setSelectedCategory('All');
              setDifficultyFilter('All');
              setStatusFilter('All');
              setSearchQuery('');
            }}
            className="text-xs font-bold text-slate-900 dark:text-white underline"
          >
            Reset all filters
          </button>
        </div>
      )}
    </div>
  );
};

