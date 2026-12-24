import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { FriendChallenge, ProgrammingLanguage } from '../types';
import { DifficultyBadge, LanguageBadge } from '../components/common/Badge';
import { DAILY_PRACTICE_BANK } from '../data/dailyPracticeBank';
import { getLanguageMeta, normalizeLanguage } from '../data/languages';
import {
  Swords,
  Clock,
  CheckCircle2,
  Trophy,
  Send,
  Code2,
  ChevronRight,
  Eye,
  FileCode,
  Zap,
} from 'lucide-react';

interface ChallengeFriendPageProps {
  setActiveTab: (tab: string) => void;
  setSelectedQuestionId: (id: string) => void;
  setSelectedLanguage?: (lang: ProgrammingLanguage) => void;
}

export const ChallengeFriendPage: React.FC<ChallengeFriendPageProps> = ({
  setActiveTab,
  setSelectedQuestionId,
  setSelectedLanguage,
}) => {
  const { currentUser, friendUser } = useAuth();
  const {
    challenges,
    questions,
    sendChallenge,
    acceptChallenge,
    submissions,
  } = useData();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedQuestionIdForDuel, setSelectedQuestionIdForDuel] = useState<string>(
    questions[0]?.id || ''
  );
  const [duelNote, setDuelNote] = useState('');
  const [comparisonDuel, setComparisonDuel] = useState<FriendChallenge | null>(null);

  if (!currentUser || !friendUser) {
    return (
      <div className="p-8 text-center text-slate-400">
        Please make sure both friend accounts are configured.
      </div>
    );
  }

  const handleSendDuel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuestionIdForDuel) return;

    await sendChallenge({
      receiverId: friendUser.id,
      questionId: selectedQuestionIdForDuel,
      note: duelNote.trim() || 'Let us see how each of us solves this C programming challenge!',
    });

    setShowCreateModal(false);
    setDuelNote('');
  };

  const getSubmissionsForChallenge = (chal: FriendChallenge) => {
    const senderSub = submissions.find(
      s => s.id === chal.senderSubmissionId || (s.questionId === chal.questionId && s.userId === chal.senderId && s.verdict === 'Accepted')
    );
    const receiverSub = submissions.find(
      s => s.id === chal.receiverSubmissionId || (s.questionId === chal.questionId && s.userId === chal.receiverId && s.verdict === 'Accepted')
    );
    return { senderSub, receiverSub };
  };

  const activeDuels = challenges.filter(c => c.status !== 'completed');
  const completedDuels = challenges.filter(c => c.status === 'completed');

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
            <Swords className="h-8 w-8 text-slate-800 dark:text-cyan-400" />
            Compare Code & Duels
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Challenge your friend to a timed C battle and compare your memory and algorithmic approaches side-by-side.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold text-xs shadow-sm flex items-center gap-2 transition-all border border-slate-900 dark:border-white"
        >
          <Swords className="h-4 w-4" /> Start Speed Duel
        </button>
      </div>

      {/* Head-to-Head Banner */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex -space-x-3">
            <img
              src={currentUser.avatar}
              className="h-14 w-14 rounded-2xl object-cover ring-2 ring-slate-300 dark:ring-cyan-500 shadow-md"
              alt=""
            />
            <img
              src={friendUser.avatar}
              className="h-14 w-14 rounded-2xl object-cover ring-2 ring-slate-300 dark:ring-purple-500 shadow-md"
              alt=""
            />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {currentUser.name} <span className="text-rose-600 dark:text-rose-400 font-black">VS</span> {friendUser.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Total Duels Completed: <span className="text-slate-900 dark:text-white font-bold">{completedDuels.length}</span> • Active: <span className="text-slate-900 dark:text-cyan-300 font-bold">{activeDuels.length}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <div className="px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-center">
            <span className="text-slate-500 text-[10px] uppercase block font-sans font-semibold">Your Wins</span>
            <span className="text-slate-900 dark:text-cyan-400 font-bold text-base">
              {completedDuels.filter(d => d.winnerUserId === currentUser.id).length}
            </span>
          </div>
          <div className="px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-center">
            <span className="text-slate-500 text-[10px] uppercase block font-sans font-semibold">Friend's Wins</span>
            <span className="text-slate-900 dark:text-purple-400 font-bold text-base">
              {completedDuels.filter(d => d.winnerUserId === friendUser.id).length}
            </span>
          </div>
        </div>
      </div>

      {/* Active & Pending Duels */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Zap className="h-4 w-4 text-amber-500 dark:text-amber-400" /> Active Challenges
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeDuels.map(duel => {
            const isReceiver = duel.receiverId === currentUser.id;

            return (
              <div
                key={duel.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-800 hover:border-cyan-500/50 transition-all shadow-lg space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-white">{duel.questionTitle}</span>
                    <LanguageBadge language={duel.language} />
                    <DifficultyBadge difficulty={duel.questionDifficulty} />
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      duel.status === 'accepted'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-indigo-500/20 text-indigo-300'
                    }`}
                  >
                    {duel.status === 'accepted' ? 'In Progress' : 'Pending Acceptance'}
                  </span>
                </div>

                <p className="text-xs text-slate-300 italic bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
                  "{duel.note}"
                </p>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                  <span>
                    From: <span className="text-slate-200 font-semibold">{duel.senderName}</span>
                  </span>
                  <span>Due: {new Date(duel.expiresAt).toLocaleDateString()}</span>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  {duel.status === 'pending' && isReceiver && (
                    <button
                      onClick={() => acceptChallenge(duel.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs"
                    >
                      Accept Duel
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setSelectedLanguage?.(normalizeLanguage(duel.language));
                      setSelectedQuestionId(duel.questionId);
                      setActiveTab('editor');
                    }}
                    className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs flex items-center gap-1 shadow-sm"
                  >
                    Enter Arena <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {activeDuels.length === 0 && (
            <div className="col-span-2 p-8 text-center rounded-2xl bg-white dark:bg-[#121214] border border-slate-800 text-slate-500 text-xs">
              No active duels at the moment. Click "Start Speed Duel" above to challenge your friend!
            </div>
          )}
        </div>
      </div>

      {/* Completed Duels History (Side-by-Side Code Diff) */}
      <div className="space-y-4 pt-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-400" /> Completed Code Battles & Side-by-Side Comparisons
        </h2>

        <div className="space-y-4">
          {completedDuels.map(duel => {
            return (
              <div
                key={duel.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-800 shadow-xl space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-white text-base">{duel.questionTitle}</h3>
                      <DifficultyBadge difficulty={duel.questionDifficulty} />
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Completed on {new Date(duel.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <span className="px-3 py-1 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5">
                    <Trophy className="h-3.5 w-3.5" /> Finished First:{' '}
                    {duel.winnerUserId === currentUser.id ? currentUser.name : friendUser.name}
                  </span>
                </div>

                {/* Compare Approaches Action */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs">
                  <span className="text-slate-400">
                    Both users solved this problem. Inspect the two distinct C implementations side-by-side.
                  </span>
                  <button
                    onClick={() => setComparisonDuel(duel)}
                    className="px-4 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 border border-cyan-500/30 font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5" /> Side-by-Side Code Diff
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal: Issue New Duel Challenge */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <Swords className="h-5 w-5 text-rose-500 dark:text-rose-400" />
                Challenge {friendUser.name} to a Duel
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendDuel} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Select Coding Challenge</label>
                <select
                  value={selectedQuestionIdForDuel}
                  onChange={e => setSelectedQuestionIdForDuel(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none"
                >
                  <optgroup label="Assigned Challenges">
                    {questions.map(q => (
                      <option key={q.id} value={q.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                        [{getLanguageMeta(q.language).shortName}] {q.title} ({q.difficulty})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Daily Practice Bank (All Languages)">
                    {DAILY_PRACTICE_BANK.map(q => (
                      <option key={q.id} value={q.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                        [{getLanguageMeta(q.language).shortName}] {q.title} ({q.difficulty})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Challenge Message</label>
                <textarea
                  rows={3}
                  value={duelNote}
                  onChange={e => setDuelNote(e.target.value)}
                  placeholder="e.g. Let's see who can reverse this linked list without extra memory first!"
                  className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold flex items-center gap-1.5 border border-slate-900 dark:border-white shadow-sm"
                >
                  <Send className="h-3.5 w-3.5" /> Send Challenge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Side-by-Side Code Diff Viewer */}
      {comparisonDuel && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#121214] border border-slate-700 rounded-3xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <Code2 className="h-5 w-5 text-cyan-400" />
                  Code Approaches Comparison: {comparisonDuel.questionTitle}
                </h3>
                <p className="text-xs text-slate-400">
                  Compare how each of you structured pointers, memory, and algorithms.
                </p>
              </div>
              <button
                onClick={() => setComparisonDuel(null)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {/* Split Screen 2-Code Panels */}
            {(() => {
              const { senderSub, receiverSub } = getSubmissionsForChallenge(comparisonDuel);
              return (
                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto">
                  {/* Sender Code */}
                  <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 flex flex-col">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-cyan-300">{comparisonDuel.senderName}</span>
                      </div>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {senderSub?.executionTimeMs || 12}ms
                      </span>
                    </div>

                    <pre className="font-mono text-xs text-slate-200 overflow-x-auto flex-1 leading-relaxed bg-slate-50 dark:bg-[#18181b] p-3 rounded-xl border border-slate-800">
                      {senderSub?.code || '// Code implementation'}
                    </pre>
                  </div>

                  {/* Receiver Code */}
                  <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 flex flex-col">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-purple-300">{comparisonDuel.receiverName}</span>
                      </div>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {receiverSub?.executionTimeMs || 16}ms
                      </span>
                    </div>

                    <pre className="font-mono text-xs text-slate-200 overflow-x-auto flex-1 leading-relaxed bg-slate-50 dark:bg-[#18181b] p-3 rounded-xl border border-slate-800">
                      {receiverSub?.code || '// Code implementation'}
                    </pre>
                  </div>
                </div>
              );
            })()}

            <div className="pt-3 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setComparisonDuel(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
              >
                Close Comparison
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
