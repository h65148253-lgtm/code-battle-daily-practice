import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import {
  LayoutDashboard,
  CalendarCheck,
  Code2,
  PlusCircle,
  CheckSquare,
  Users2,
  Trophy,
  BarChart3,
  Swords,
  User,
  Settings,
  Sparkles,
  Radio,
  Flame,
  Monitor,
} from 'lucide-react';
import { LANGUAGE_LIST } from '../../data/languages';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { currentUser, friendUser, onlineUserIds } = useAuth();
  const { questions, isQuestionSolvedByUser, isRealtimeConnected, userStats } = useData();

  const isFriendOnline = friendUser ? onlineUserIds.includes(friendUser.id) : false;
  const langsToday = currentUser ? (userStats[currentUser.id]?.languagesPracticedToday?.length || 0) : 0;

  const myPendingCount = questions.filter(q => {
    const isAssigned =
      q.assignedTo === 'both' ||
      (q.assignedTo === 'me' && q.createdBy === currentUser?.id) ||
      (q.assignedTo === 'friend' && q.createdBy !== currentUser?.id);
    return isAssigned && !isQuestionSolvedByUser(q.id, currentUser?.id || '');
  }).length;

  const friendPendingCount = questions.filter(q => {
    const isAssigned =
      q.assignedTo === 'both' ||
      (q.assignedTo === 'friend' && q.createdBy === currentUser?.id) ||
      (q.assignedTo === 'me' && q.createdBy === friendUser?.id);
    return isAssigned && !isQuestionSolvedByUser(q.id, friendUser?.id || '');
  }).length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'daily-practice', label: 'Daily Practice', icon: CalendarCheck, badge: `${langsToday}/${LANGUAGE_LIST.length}`, badgeColor: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' },
    { id: 'add-question', label: 'Assign Question', icon: PlusCircle, isHighlight: true },
    { id: 'challenges', label: 'All Challenges', icon: Code2, badge: questions.length },
    { id: 'my-tasks', label: 'My Tasks', icon: CheckSquare, badge: myPendingCount > 0 ? myPendingCount : undefined, badgeColor: 'bg-amber-500/20 text-amber-600 dark:text-amber-300' },
    { id: 'friend-tasks', label: "Friend's Tasks", icon: Users2, badge: friendPendingCount > 0 ? friendPendingCount : undefined, badgeColor: 'bg-purple-500/20 text-purple-600 dark:text-purple-300' },
    { id: 'editor', label: 'Code Arena', icon: Monitor },
    { id: 'challenge', label: 'Compare Code & Duels', icon: Swords },
    { id: 'leaderboard', label: 'Progress & Activity', icon: Trophy },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 flex-shrink-0 hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e0e10] min-h-[calc(100vh-61px)] p-4 justify-between transition-colors duration-150">
      {/* Navigation Links */}
      <div className="space-y-4">
        {/* Quick Assign CTA */}
        <button
          onClick={() => setActiveTab('add-question')}
          className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 dark:border-white shadow-sm transition-all hover:scale-[1.01]"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Assign New Question</span>
        </button>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3 mb-2">
            Navigation
          </p>
          <nav className="space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 transition-colors ${
                        isActive
                          ? 'text-white dark:text-slate-900'
                          : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>

                  {item.badge !== undefined && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.badgeColor || (isActive ? 'bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300')
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Real-time Connection Widget */}
      <div className="rounded-2xl p-3.5 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
          <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <Radio className="h-3.5 w-3.5 text-emerald-500 animate-pulse" /> Real-time Live
          </span>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
            {isRealtimeConnected ? 'Connected' : 'Offline'}
          </span>
        </div>

        {friendUser && (
          <div className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 text-xs">
            <img
              src={friendUser.avatar}
              className="h-6 w-6 rounded-full object-cover ring-1 ring-slate-300 dark:ring-slate-700"
              alt=""
            />
            <div className="flex-1 truncate">
              <span className="font-semibold text-slate-900 dark:text-white truncate block">
                {friendUser.name.split(' ')[0]}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isFriendOnline ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-600'
                  }`}
                />
                {isFriendOnline ? 'Online now' : 'Away'}
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
