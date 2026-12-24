import React, { useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { IdeProvider } from './context/IdeContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardPage } from './pages/DashboardPage';
import { DailyPracticePage } from './pages/DailyPracticePage';
import { ChallengesPage } from './pages/ChallengesPage';
import { AddQuestionPage } from './pages/AddQuestionPage';
import { MyTasksPage } from './pages/MyTasksPage';
import { FriendTasksPage } from './pages/FriendTasksPage';
import { CodeEditorPage } from './pages/CodeEditorPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ChallengeFriendPage } from './pages/ChallengeFriendPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { AuthPage } from './pages/AuthPage';
import { ProgrammingLanguage } from './types';
import {
  LayoutDashboard,
  CalendarCheck,
  Code2,
  CheckSquare,
  Trophy,
  Swords,
  Sparkles,
  Monitor,
} from 'lucide-react';

const AppContent: React.FC = () => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>('q_sum_even');
  const [selectedLanguage, setSelectedLanguage] = useState<ProgrammingLanguage>('c');
  const [assignLanguage, setAssignLanguage] = useState<ProgrammingLanguage>('c');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const handleAssignForLanguage = (lang: ProgrammingLanguage) => {
    setAssignLanguage(lang);
    setActiveTab('add-question');
  };

  // If user is logged out or requests auth
  if (!currentUser || isAuthModalOpen) {
    return <AuthPage onSuccess={() => setIsAuthModalOpen(false)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#09090b] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-150">
      {/* Top Navigation Bar */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Layout Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto px-4 lg:px-8 py-6">
          {activeTab === 'dashboard' && (
            <DashboardPage
              setActiveTab={setActiveTab}
              setSelectedQuestionId={setSelectedQuestionId}
              setSelectedLanguage={setSelectedLanguage}
            />
          )}

          {activeTab === 'daily-practice' && (
            <DailyPracticePage
              setActiveTab={setActiveTab}
              setSelectedQuestionId={setSelectedQuestionId}
              setSelectedLanguage={setSelectedLanguage}
              onAssignForLanguage={handleAssignForLanguage}
            />
          )}

          {activeTab === 'challenges' && (
            <ChallengesPage
              setActiveTab={setActiveTab}
              setSelectedQuestionId={setSelectedQuestionId}
              setSelectedLanguage={setSelectedLanguage}
            />
          )}

          {activeTab === 'add-question' && (
            <AddQuestionPage setActiveTab={setActiveTab} initialLanguage={assignLanguage} />
          )}

          {activeTab === 'my-tasks' && (
            <MyTasksPage
              setActiveTab={setActiveTab}
              setSelectedQuestionId={setSelectedQuestionId}
              setSelectedLanguage={setSelectedLanguage}
            />
          )}

          {activeTab === 'friend-tasks' && (
            <FriendTasksPage
              setActiveTab={setActiveTab}
              setSelectedQuestionId={setSelectedQuestionId}
              setSelectedLanguage={setSelectedLanguage}
            />
          )}

          {activeTab === 'editor' && (
            <CodeEditorPage
              selectedQuestionId={selectedQuestionId}
              setSelectedQuestionId={setSelectedQuestionId}
              setActiveTab={setActiveTab}
              selectedLanguage={selectedLanguage}
              setSelectedLanguage={setSelectedLanguage}
            />
          )}

          {activeTab === 'leaderboard' && (
            <LeaderboardPage setActiveTab={setActiveTab} />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsPage />
          )}

          {activeTab === 'challenge' && (
            <ChallengeFriendPage
              setActiveTab={setActiveTab}
              setSelectedQuestionId={setSelectedQuestionId}
              setSelectedLanguage={setSelectedLanguage}
            />
          )}

          {activeTab === 'profile' && (
            <ProfilePage />
          )}

          {activeTab === 'settings' && (
            <SettingsPage />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <div className="lg:hidden sticky bottom-0 z-40 bg-white/95 dark:bg-[#121214]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center justify-around text-xs">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-1 ${
            activeTab === 'dashboard' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
          <span className="text-[10px]">Home</span>
        </button>

        <button
          onClick={() => setActiveTab('daily-practice')}
          className={`flex flex-col items-center gap-1 ${
            activeTab === 'daily-practice' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <CalendarCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span className="text-[10px]">Daily</span>
        </button>

        <button
          onClick={() => setActiveTab('challenges')}
          className={`flex flex-col items-center gap-1 ${
            activeTab === 'challenges' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Code2 className="h-4 w-4" />
          <span className="text-[10px]">Tasks</span>
        </button>

        <button
          onClick={() => setActiveTab('editor')}
          className={`flex flex-col items-center gap-1 ${
            activeTab === 'editor' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Monitor className="h-4 w-4" />
          <span className="text-[10px]">Arena</span>
        </button>

        <button
          onClick={() => setActiveTab('challenge')}
          className={`flex flex-col items-center gap-1 ${
            activeTab === 'challenge' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Swords className="h-4 w-4" />
          <span className="text-[10px]">Duel</span>
        </button>

        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`flex flex-col items-center gap-1 ${
            activeTab === 'leaderboard' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Trophy className="h-4 w-4" />
          <span className="text-[10px]">Ranks</span>
        </button>
      </div>
    </div>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DataProvider>
          <IdeProvider>
            <AppContent />
          </IdeProvider>
        </DataProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
