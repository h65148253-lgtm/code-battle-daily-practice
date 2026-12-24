import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Difficulty, ProgrammingLanguage, TestCase } from '../types';
import { LANGUAGE_LIST, getLanguageMeta, getIdeForLanguage } from '../data/languages';
import { PlusCircle, Trash2, CheckCircle2, ArrowLeft, Send, User, Users, Code2 } from 'lucide-react';

interface AddQuestionPageProps {
  setActiveTab: (tab: string) => void;
  initialLanguage?: ProgrammingLanguage;
}

export const AddQuestionPage: React.FC<AddQuestionPageProps> = ({ setActiveTab, initialLanguage = 'c' }) => {
  const { currentUser, friendUser } = useAuth();
  const { createQuestion } = useData();

  const [language, setLanguage] = useState<ProgrammingLanguage>(initialLanguage);
  const langMeta = getLanguageMeta(language);

  const [assignedTo, setAssignedTo] = useState<'me' | 'friend' | 'both'>('friend');
  const [category, setCategory] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [topic, setTopic] = useState<string>(getLanguageMeta(initialLanguage).topics.Beginner[0]);
  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [description, setDescription] = useState('');
  const [teacherNote, setTeacherNote] = useState('');
  const [inputFormat, setInputFormat] = useState('First line contains integer N.');
  const [outputFormat, setOutputFormat] = useState('Print the calculated result followed by a newline.');
  const [sampleInput, setSampleInput] = useState('5');
  const [sampleOutput, setSampleOutput] = useState('15');
  const [constraints, setConstraints] = useState<string[]>(['1 <= N <= 10000', 'Time limit: 1.0 second']);
  const [hints, setHints] = useState<string[]>(['Check boundary conditions for 0 and negative inputs.']);
  const [starterCode, setStarterCode] = useState(getLanguageMeta(initialLanguage).starterTemplate);

  useEffect(() => {
    setLanguage(initialLanguage);
    const nextMeta = getLanguageMeta(initialLanguage);
    setTopic(nextMeta.topics[category][0] || nextMeta.topics.Beginner[0]);
    setStarterCode(nextMeta.starterTemplate);
  }, [initialLanguage]);

  const handleLanguageChange = (nextLang: ProgrammingLanguage) => {
    setLanguage(nextLang);
    const nextMeta = getLanguageMeta(nextLang);
    setTopic(nextMeta.topics[category][0] || nextMeta.topics.Beginner[0]);
    setStarterCode(nextMeta.starterTemplate);
  };

  const [testCases, setTestCases] = useState<TestCase[]>([
    { id: 'tc_1', input: '5', expectedOutput: '15', isHidden: false, explanation: 'Sample case 1' },
    { id: 'tc_2', input: '10', expectedOutput: '55', isHidden: true, explanation: 'Hidden evaluation test' },
  ]);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCategoryChange = (cat: 'Beginner' | 'Intermediate' | 'Advanced') => {
    setCategory(cat);
    setTopic(langMeta.topics[cat][0]);
  };

  const addConstraint = () => setConstraints([...constraints, '']);
  const updateConstraint = (idx: number, val: string) => {
    const list = [...constraints];
    list[idx] = val;
    setConstraints(list);
  };
  const removeConstraint = (idx: number) =>
    setConstraints(constraints.filter((_, i) => i !== idx));

  const addHint = () => setHints([...hints, '']);
  const updateHint = (idx: number, val: string) => {
    const list = [...hints];
    list[idx] = val;
    setHints(list);
  };
  const removeHint = (idx: number) => setHints(hints.filter((_, i) => i !== idx));

  const addTestCase = (isHidden: boolean) => {
    setTestCases([
      ...testCases,
      {
        id: `tc_${Date.now()}`,
        input: '',
        expectedOutput: '',
        isHidden,
        explanation: isHidden ? 'Hidden evaluation case' : 'Sample visible case',
      },
    ]);
  };

  const updateTestCase = (idx: number, field: keyof TestCase, val: any) => {
    const list = [...testCases];
    list[idx] = { ...list[idx], [field]: val };
    setTestCases(list);
  };

  const removeTestCase = (idx: number) =>
    setTestCases(testCases.filter((_, i) => i !== idx));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      alert('Please fill out the question title and description.');
      return;
    }

    setIsSubmitting(true);

    const finalTestCases = testCases.map((tc, idx) => {
      if (idx === 0 && !tc.input && sampleInput) {
        return { ...tc, input: sampleInput, expectedOutput: sampleOutput };
      }
      return tc;
    });

    await createQuestion({
      title: title.trim(),
      description: description.trim(),
      language,
      topic,
      category,
      difficulty,
      inputFormat: inputFormat.trim() || 'Standard input format',
      outputFormat: outputFormat.trim() || 'Standard output format',
      constraints: constraints.filter(Boolean),
      hints: hints.filter(Boolean),
      sampleInput: sampleInput.trim(),
      sampleOutput: sampleOutput.trim(),
      starterCode: starterCode.trim(),
      testCases: finalTestCases.filter(tc => tc.input || tc.expectedOutput),
      assignedTo,
      dueDate,
      teacherNote: teacherNote.trim(),
    });

    setIsSubmitting(false);
    setSavedSuccess(true);

    setTimeout(() => {
      setActiveTab('challenges');
    }, 1200);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setActiveTab('challenges')}
          className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Challenges
        </button>

        <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-cyan-500/10 text-slate-800 dark:text-cyan-300 border border-slate-200 dark:border-cyan-500/20 font-semibold">
          Real-Time Question Assignment
        </span>
      </div>

      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <PlusCircle className="h-6 w-6 text-slate-700 dark:text-cyan-400" />
            Assign a Programming Question
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Pick any of the {LANGUAGE_LIST.length} supported programming languages and assign to your friend ({friendUser?.name || 'Friend'}), yourself, or both of you.
          </p>
        </div>

        {savedSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" /> Question successfully assigned and synced in real-time! Redirecting...
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 text-xs">
          {/* Primary Step: Who is this assigned to? */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <label className="font-bold text-slate-900 dark:text-white text-xs block">
              1. Who are you assigning this question to? *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setAssignedTo('friend')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  assignedTo === 'friend'
                    ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-500 text-purple-900 dark:text-white shadow-md'
                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 text-purple-700 dark:text-purple-300">
                  <User className="h-4 w-4" /> Assign to Friend
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Sends directly to {friendUser?.name || 'Friend'} to solve.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAssignedTo('both')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  assignedTo === 'both'
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-900 dark:text-white shadow-md'
                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300">
                  <Users className="h-4 w-4" /> Both of Us
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Both solve and compare C code approaches.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAssignedTo('me')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  assignedTo === 'me'
                    ? 'bg-blue-50 dark:bg-cyan-950/40 border-blue-500 dark:border-cyan-500 text-blue-900 dark:text-white shadow-md'
                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 text-blue-700 dark:text-cyan-300">
                  <User className="h-4 w-4" /> Assign to Myself
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Set a daily practice challenge for yourself.
                </p>
              </button>
            </div>
          </div>

          {/* Language Picker */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <label className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-1.5">
              <Code2 className="h-4 w-4 text-emerald-500" />
              2. Programming Language *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
              {LANGUAGE_LIST.map(lang => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => handleLanguageChange(lang.id)}
                  className={`px-2 py-2 rounded-xl border text-center transition-all text-[11px] font-bold ${
                    language === lang.id
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lang.name}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Specified IDE for <strong>{langMeta.name}</strong>: <strong>{getIdeForLanguage(language).name}</strong> ({getIdeForLanguage(language).vendor})
            </p>
          </div>

          {/* Row: Title & Difficulty */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Question Title *</label>
              <input
                type="text"
                placeholder="e.g. Invert Binary Tree in C or Check Palindrome with Pointers"
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-slate-900 dark:focus:border-slate-400 text-slate-900 dark:text-white placeholder-slate-400 outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Difficulty Level</label>
              <select
                value={difficulty}
                onChange={e => setDifficulty(e.target.value as Difficulty)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none"
              >
                <option value="Easy" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Easy</option>
                <option value="Medium" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Medium</option>
                <option value="Hard" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Hard</option>
              </select>
            </div>
          </div>

          {/* Row: Category, Topic & Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Category</label>
              <select
                value={category}
                onChange={e =>
                  handleCategoryChange(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
                }
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none"
              >
                <option value="Beginner" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Beginner</option>
                <option value="Intermediate" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Intermediate</option>
                <option value="Advanced" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Advanced</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">{langMeta.name} Topic</label>
              <select
                value={topic}
                onChange={e => setTopic(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none"
              >
                {langMeta.topics[category].map(t => (
                  <option key={t} value={t} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Completion Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none"
              />
            </div>
          </div>

          {/* Teacher / Study Partner Note */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300">
              Note for your friend (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Make sure to free dynamically allocated nodes before program terminates!"
              value={teacherNote}
              onChange={e => setTeacherNote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 placeholder-slate-400 outline-none"
            />
          </div>

          {/* Problem Description */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Problem Description *</label>
            <textarea
              rows={4}
              placeholder="Explain the problem statement, math formulas, and expected logic..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-slate-900 dark:focus:border-slate-400 text-slate-900 dark:text-white placeholder-slate-400 outline-none leading-relaxed"
            />
          </div>

          {/* Input & Output Formats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Input Format</label>
              <textarea
                rows={2}
                value={inputFormat}
                onChange={e => setInputFormat(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Output Format</label>
              <textarea
                rows={2}
                value={outputFormat}
                onChange={e => setOutputFormat(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none"
              />
            </div>
          </div>

          {/* Sample Input & Output */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Sample Input</label>
              <textarea
                rows={3}
                value={sampleInput}
                onChange={e => setSampleInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-slate-900 dark:text-cyan-300 outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Sample Output</label>
              <textarea
                rows={3}
                value={sampleOutput}
                onChange={e => setSampleOutput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-emerald-700 dark:text-emerald-300 outline-none"
              />
            </div>
          </div>

          {/* Starter Boilerplate Code */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Starter {langMeta.name} Boilerplate Code</label>
            <textarea
              rows={6}
              value={starterCode}
              onChange={e => setStarterCode(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#18181b] border border-slate-200 dark:border-slate-800 font-mono text-slate-900 dark:text-slate-300 outline-none"
            />
          </div>

          {/* Test Cases Builder */}
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">Evaluation Test Cases</h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Visible sample cases and hidden verification test cases.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => addTestCase(false)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700"
                >
                  + Sample Case
                </button>
                <button
                  type="button"
                  onClick={() => addTestCase(true)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-cyan-600/30 dark:hover:bg-cyan-600/50 text-slate-800 dark:text-cyan-300 font-semibold border border-slate-200 dark:border-cyan-500/30"
                >
                  + Hidden Case
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {testCases.map((tc, idx) => (
                <div
                  key={tc.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-800 dark:text-slate-300 flex items-center gap-1.5">
                      Case #{idx + 1}
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] ${
                          tc.isHidden
                            ? 'bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30 font-semibold'
                            : 'bg-blue-500/20 text-blue-700 dark:text-cyan-300 border border-blue-500/30 font-semibold'
                        }`}
                      >
                        {tc.isHidden ? 'Hidden' : 'Visible'}
                      </span>
                    </span>
                    {testCases.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTestCase(idx)}
                        className="text-slate-500 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono">
                    <input
                      type="text"
                      placeholder="Input (stdin)"
                      value={tc.input}
                      onChange={e => updateTestCase(idx, 'input', e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-cyan-300 outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Expected Output (stdout)"
                      value={tc.expectedOutput}
                      onChange={e => updateTestCase(idx, 'expectedOutput', e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-300 outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('challenges')}
              className="px-5 py-2.5 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold border border-slate-900 dark:border-white shadow-sm text-xs flex items-center gap-2 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{isSubmitting ? 'Syncing...' : 'Assign & Sync in Real Time'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
