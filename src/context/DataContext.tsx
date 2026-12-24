import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Question,
  Submission,
  FriendChallenge,
  NotificationItem,
  UserStats,
  Verdict,
  ProgrammingLanguage,
} from '../types';
import {
  getQuestions,
  saveQuestions,
  getSubmissions,
  saveSubmissions,
  getChallenges,
  saveChallenges,
  getNotifications,
  saveNotifications,
  resetAllData,
  updateUserStreak,
  DATA_CHANGE_EVENT,
} from '../services/storage';
import { getDailyQuestionById } from '../data/dailyPracticeBank';
import { normalizeLanguage } from '../data/languages';
import { realtime } from '../services/realtime';
import { useAuth } from './AuthContext';
import confetti from 'canvas-confetti';

interface DataContextType {
  questions: Question[];
  submissions: Submission[];
  challenges: FriendChallenge[];
  notifications: NotificationItem[];
  userStats: Record<string, UserStats>;
  isRealtimeConnected: boolean;
  networkInfo: { ip: string; webUrl: string } | null;
  // Question assignment
  createQuestion: (q: Omit<Question, 'id' | 'created_at' | 'createdBy' | 'createdByName'>) => Promise<Question>;
  editQuestion: (q: Question) => Promise<void>;
  removeQuestion: (id: string) => Promise<void>;
  // Code submission
  submitCode: (params: {
    questionId: string;
    code: string;
    language?: ProgrammingLanguage;
    verdict: Verdict;
    passedTests: number;
    totalTests: number;
    executionTimeMs: number;
    memoryKb?: number;
    errorMessage?: string;
  }) => Promise<{ isFirstSolveToday: boolean }>;
  // Code Review
  submitReviewComment: (submissionId: string, comment: string) => Promise<void>;
  // Challenge operations
  sendChallenge: (params: {
    receiverId: string;
    questionId: string;
    note?: string;
  }) => Promise<FriendChallenge> | FriendChallenge;
  acceptChallenge: (challengeId: string) => Promise<void> | void;
  // Notification operations
  markAsRead: (id: string) => void;
  markAllRead: () => void;
  // Reset
  resetApp: () => Promise<void>;
  // Helper getters
  getQuestionById: (id: string) => Question | undefined;
  getUserSubmissions: (userId: string) => Submission[];
  isQuestionSolvedByUser: (questionId: string, userId: string) => boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, friendUser, allUsers } = useAuth();
  const [questions, setQuestions] = useState<Question[]>(getQuestions());
  const [submissions, setSubmissions] = useState<Submission[]>(getSubmissions());
  const [challenges, setChallenges] = useState<FriendChallenge[]>(getChallenges());
  const [notifications, setNotifications] = useState<NotificationItem[]>(getNotifications());
  const [isRealtimeConnected, setIsRealtimeConnected] = useState<boolean>(realtime.getIsConnected());
  const [networkInfo, setNetworkInfo] = useState<{ ip: string; webUrl: string } | null>(null);

  // Initial server load & WS event subscription
  useEffect(() => {
    // 1. Fetch server state if available
    realtime.fetchServerState().then((serverData) => {
      if (serverData) {
        if (serverData.questions) {
          setQuestions(serverData.questions);
          saveQuestions(serverData.questions);
        }
        if (serverData.submissions) {
          setSubmissions(serverData.submissions);
          saveSubmissions(serverData.submissions);
        }
        if (serverData.challenges) {
          setChallenges(serverData.challenges);
          saveChallenges(serverData.challenges);
        }
        if (serverData.notifications) {
          setNotifications(serverData.notifications);
          saveNotifications(serverData.notifications);
        }
      }
    });

    // Fetch network IP for easy friend sharing
    realtime.getNetworkIp().then((info) => {
      if (info) setNetworkInfo(info);
    });

    // 2. Subscribe to real-time events from server WebSocket
    const unsubscribe = realtime.subscribe((event) => {
      if (event.type === 'CONNECTION_CHANGE') {
        setIsRealtimeConnected(event.payload.connected);
      } else if (event.type === 'INIT_STATE' && event.data) {
        if (event.data.questions) setQuestions(event.data.questions);
        if (event.data.submissions) setSubmissions(event.data.submissions);
        if (event.data.challenges) setChallenges(event.data.challenges);
        if (event.data.notifications) setNotifications(event.data.notifications);
      } else if (event.type === 'QUESTION_ASSIGNED' && event.question) {
        setQuestions((prev) => [event.question, ...prev.filter((q) => q.id !== event.question.id)]);
        if (event.state?.notifications) setNotifications(event.state.notifications);
      } else if (event.type === 'QUESTION_UPDATED' && event.question) {
        setQuestions((prev) => prev.map((q) => (q.id === event.question.id ? event.question : q)));
      } else if (event.type === 'QUESTION_DELETED' && event.questionId) {
        setQuestions((prev) => prev.filter((q) => q.id !== event.questionId));
      } else if (event.type === 'SUBMISSION_RECORDED' && event.submission) {
        setSubmissions((prev) => [event.submission, ...prev.filter((s) => s.id !== event.submission.id)]);
        if (event.state?.notifications) setNotifications(event.state.notifications);
      } else if (event.type === 'REVIEW_ADDED' && event.submission) {
        setSubmissions((prev) => prev.map((s) => (s.id === event.submission.id ? event.submission : s)));
        if (event.state?.notifications) setNotifications(event.state.notifications);
      } else if (event.type === 'CHALLENGE_CREATED' && event.challenge) {
        setChallenges((prev) => [event.challenge, ...prev.filter((c) => c.id !== event.challenge.id)]);
        if (event.state?.notifications) setNotifications(event.state.notifications);
      } else if (event.type === 'CHALLENGE_UPDATED' && event.challenge) {
        setChallenges((prev) => prev.map((c) => (c.id === event.challenge.id ? event.challenge : c)));
      } else if (event.type === 'RESET_STATE' && event.state) {
        setQuestions(event.state.questions || []);
        setSubmissions(event.state.submissions || []);
        setChallenges(event.state.challenges || []);
        setNotifications(event.state.notifications || []);
      }
    });

    const handleStorageChange = () => {
      setQuestions(getQuestions());
      setSubmissions(getSubmissions());
      setChallenges(getChallenges());
      setNotifications(getNotifications());
    };

    window.addEventListener(DATA_CHANGE_EVENT, handleStorageChange);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      unsubscribe();
      window.removeEventListener(DATA_CHANGE_EVENT, handleStorageChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const getQuestionById = (id: string) =>
    questions.find(q => q.id === id) || getDailyQuestionById(id);

  const getUserSubmissions = (userId: string) =>
    submissions.filter(s => s.userId === userId);

  const isQuestionSolvedByUser = (questionId: string, userId: string) =>
    submissions.some(s => s.questionId === questionId && s.userId === userId && s.verdict === 'Accepted');

  // Compute UserStats for all users (No points, purely learning progress across all languages)
  const todayStr = new Date().toISOString().split('T')[0];
  const userStats: Record<string, UserStats> = {};
  for (const user of allUsers) {
    const userSubs = submissions.filter(s => s.userId === user.id);
    const acceptedSubs = userSubs.filter(s => s.verdict === 'Accepted');
    const solvedQIds = new Set(acceptedSubs.map(s => s.questionId));
    const solvedTodayIds = new Set(
      acceptedSubs
        .filter(s => s.submittedAt?.startsWith(todayStr))
        .map(s => s.questionId)
    );
    const languagesPracticedToday = Array.from(
      new Set(
        acceptedSubs
          .filter(s => s.submittedAt?.startsWith(todayStr))
          .map(s => normalizeLanguage(s.language))
      )
    );

    let easyCount = 0;
    let mediumCount = 0;
    let hardCount = 0;
    const topicMastery: Record<string, number> = {};
    const languageBreakdown: Record<string, number> = {};

    // Track unique (questionId, language) solved per language
    const solvedByLangKey = new Set<string>();
    acceptedSubs.forEach(s => {
      const lang = normalizeLanguage(s.language);
      const key = `${s.questionId}::${lang}`;
      if (!solvedByLangKey.has(key)) {
        solvedByLangKey.add(key);
        languageBreakdown[lang] = (languageBreakdown[lang] || 0) + 1;
      }
    });

    solvedQIds.forEach(qId => {
      const q = getQuestionById(qId);
      if (q) {
        if (q.difficulty === 'Easy') easyCount++;
        else if (q.difficulty === 'Medium') mediumCount++;
        else if (q.difficulty === 'Hard') hardCount++;

        topicMastery[q.topic] = (topicMastery[q.topic] || 0) + 1;
      }
    });

    // Assigned questions for this user
    const assignedQuestions = questions.filter(q => {
      if (q.assignedTo === 'both') return true;
      if (q.assignedTo === 'me' && q.createdBy === user.id) return true;
      if (q.assignedTo === 'friend' && q.createdBy !== user.id) return true;
      return false;
    });

    const pending = assignedQuestions.filter(q => !solvedQIds.has(q.id)).length;
    const totalAssigned = assignedQuestions.length;
    const successRate = userSubs.length > 0 ? Math.round((acceptedSubs.length / userSubs.length) * 100) : 100;

    userStats[user.id] = {
      userId: user.id,
      streak: user.streak,
      solvedCount: solvedQIds.size,
      easySolved: easyCount,
      mediumSolved: mediumCount,
      hardSolved: hardCount,
      totalAssigned,
      pendingCount: pending,
      successRate,
      topicMastery,
      languageBreakdown,
      dailySolvedToday: solvedTodayIds.size,
      languagesPracticedToday,
    };
  }

  // Question actions (Real-time synced)
  const createQuestion = async (qData: Omit<Question, 'id' | 'created_at' | 'createdBy' | 'createdByName'>) => {
    const payload = {
      ...qData,
      language: normalizeLanguage(qData.language),
      createdBy: currentUser?.id || 'user',
      createdByName: currentUser?.name || 'User',
    };

    // Send to backend server
    const serverQuestion = await realtime.assignQuestion(payload);
    const resultQ: Question = serverQuestion || {
      ...payload,
      id: `q_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      created_at: new Date().toISOString(),
    };

    if (!serverQuestion) {
      // Local fallback
      setQuestions((prev) => [resultQ, ...prev]);
      saveQuestions([resultQ, ...questions]);
    }
    return resultQ;
  };

  const editQuestion = async (q: Question) => {
    await realtime.updateQuestion(q.id, q);
    setQuestions((prev) => prev.map((item) => (item.id === q.id ? q : item)));
    saveQuestions(questions.map((item) => (item.id === q.id ? q : item)));
  };

  const removeQuestion = async (id: string) => {
    await realtime.deleteQuestion(id);
    setQuestions((prev) => prev.filter((item) => item.id !== id));
    saveQuestions(questions.filter((item) => item.id !== id));
  };

  // Submit code (Real-time synced)
  const submitCode = async (params: {
    questionId: string;
    code: string;
    language?: ProgrammingLanguage;
    verdict: Verdict;
    passedTests: number;
    totalTests: number;
    executionTimeMs: number;
    memoryKb?: number;
    errorMessage?: string;
  }) => {
    if (!currentUser) return { isFirstSolveToday: false };

    const q = getQuestionById(params.questionId);
    const resolvedLang = normalizeLanguage(params.language || q?.language);
    const alreadySolved = isQuestionSolvedByUser(params.questionId, currentUser.id);

    if (params.verdict === 'Accepted') {
      updateUserStreak(currentUser.id, true);
      try {
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#06b6d4', '#6366f1', '#10b981', '#f59e0b'],
        });
      } catch {}
    }

    const newSubData = {
      questionId: params.questionId,
      questionTitle: q?.title || 'Coding Challenge',
      userId: currentUser.id,
      userName: currentUser.name,
      userAvatar: currentUser.avatar,
      code: params.code,
      language: resolvedLang,
      verdict: params.verdict,
      passedTests: params.passedTests,
      totalTests: params.totalTests,
      executionTimeMs: params.executionTimeMs,
      memoryKb: params.memoryKb || 1200 + Math.floor(Math.random() * 600),
      errorMessage: params.errorMessage,
    };

    const serverSub = await realtime.submitCode(newSubData);
    if (!serverSub) {
      // Fallback local
      const localSub: Submission = {
        ...newSubData,
        id: `sub_${Date.now()}`,
        submittedAt: new Date().toISOString(),
      };
      setSubmissions((prev) => [localSub, ...prev]);
      saveSubmissions([localSub, ...submissions]);
    }

    return {
      isFirstSolveToday: !alreadySolved && params.verdict === 'Accepted',
    };
  };

  // Code Review comments
  const submitReviewComment = async (submissionId: string, comment: string) => {
    await realtime.addReviewComment(submissionId, comment, currentUser?.name);
    setSubmissions((prev) =>
      prev.map((s) => (s.id === submissionId ? { ...s, reviewComment: comment } : s))
    );
  };

  // Friend Challenges (Synced in Real Time)
  const sendChallenge = async (params: { receiverId: string; questionId: string; note?: string }) => {
    const q = getQuestionById(params.questionId);
    const receiver = allUsers.find(u => u.id === params.receiverId);
    const newChallenge: FriendChallenge = {
      id: `chal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      senderId: currentUser?.id || 'user',
      senderName: currentUser?.name || 'User',
      receiverId: params.receiverId,
      receiverName: receiver?.name || 'Friend',
      questionId: params.questionId,
      questionTitle: q?.title || 'Coding Challenge',
      questionDifficulty: q?.difficulty || 'Medium',
      language: normalizeLanguage(q?.language),
      status: 'pending',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86400000 * 3).toISOString(),
      note: params.note || `I assigned this challenge for both of us!`,
    };

    const serverChal = await realtime.createChallenge(newChallenge);
    const finalChal = serverChal || newChallenge;
    setChallenges((prev) => [finalChal, ...prev.filter(c => c.id !== finalChal.id)]);
    saveChallenges([finalChal, ...challenges]);
    return finalChal;
  };

  const acceptChallenge = async (challengeId: string) => {
    await realtime.updateChallenge(challengeId, { status: 'accepted' });
    setChallenges((prev) =>
      prev.map((c) => (c.id === challengeId ? { ...c, status: 'accepted' } : c))
    );
    saveChallenges(challenges.map((c) => (c.id === challengeId ? { ...c, status: 'accepted' } : c)));
  };

  // Notifications
  const markAsRead = (id: string) => {
    if (currentUser) realtime.markNotificationsRead(currentUser.id, id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllRead = () => {
    if (currentUser) {
      realtime.markNotificationsRead(currentUser.id);
      setNotifications((prev) => prev.map((n) => (n.userId === currentUser.id ? { ...n, read: true } : n)));
    }
  };

  // Reset
  const resetApp = async () => {
    await realtime.resetServerState();
    resetAllData();
  };

  return (
    <DataContext.Provider
      value={{
        questions,
        submissions,
        challenges,
        notifications,
        userStats,
        isRealtimeConnected,
        networkInfo,
        createQuestion,
        editQuestion,
        removeQuestion,
        submitCode,
        submitReviewComment,
        sendChallenge,
        acceptChallenge,
        markAsRead,
        markAllRead,
        resetApp,
        getQuestionById,
        getUserSubmissions,
        isQuestionSolvedByUser,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
