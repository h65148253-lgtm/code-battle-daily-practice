import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { LANGUAGE_LIST } from '../data/languages';
import {
  BarChart3,
  Calendar,
  Code2,
  Layers,
  PieChart as PieIcon,
  Flame,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';

export const AnalyticsPage: React.FC = () => {
  const { currentUser, friendUser } = useAuth();
  const { userStats } = useData();

  if (!currentUser) return null;

  const myStats = userStats[currentUser.id] || {
    streak: currentUser.streak,
    solvedCount: 0,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    successRate: 100,
    languageBreakdown: {} as Record<string, number>,
  };

  const friendStats = (friendUser && userStats[friendUser.id]) || {
    streak: friendUser?.streak || 0,
    solvedCount: 0,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    successRate: 100,
    languageBreakdown: {} as Record<string, number>,
  };

  const languageChartData = LANGUAGE_LIST.map(lang => ({
    language: lang.name,
    me: myStats.languageBreakdown?.[lang.id] || 0,
    friend: friendStats.languageBreakdown?.[lang.id] || 0,
  }));

  // Difficulty Distribution
  const difficultyData = [
    { name: 'Easy', value: myStats.easySolved || 1, color: '#10b981' },
    { name: 'Medium', value: myStats.mediumSolved || 1, color: '#f59e0b' },
    { name: 'Hard', value: myStats.hardSolved || 1, color: '#f43f5e' },
  ];

  // Weekly Solved Problems Comparison
  const weeklyData = [
    { day: 'Mon', me: 1, friend: 2 },
    { day: 'Tue', me: 2, friend: 1 },
    { day: 'Wed', me: 2, friend: 2 },
    { day: 'Thu', me: 3, friend: 2 },
    { day: 'Fri', me: 1, friend: 3 },
    { day: 'Sat', me: 3, friend: 2 },
    { day: 'Sun', me: 4, friend: 3 },
  ];

  // Topic Mastery Radar Chart
  const radarTopics = [
    { topic: 'Loops & If-Else', me: 90, friend: 85 },
    { topic: 'Patterns', me: 80, friend: 75 },
    { topic: 'Arrays & Strings', me: 85, friend: 80 },
    { topic: 'Pointers', me: 95, friend: 85 },
    { topic: 'Recursion', me: 75, friend: 90 },
    { topic: 'Linked Lists', me: 90, friend: 70 },
    { topic: 'Dynamic Memory', me: 85, friend: 75 },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
          <BarChart3 className="h-8 w-8 text-slate-800 dark:text-cyan-400" />
          Study Analytics & Topic Mastery
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Detailed metrics and topic mastery breakdowns for your daily C programming sessions.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase">Total Solved</span>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono mt-1">
            {myStats.solvedCount}
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            vs {friendStats.solvedCount} by {friendUser?.name.split(' ')[0] || 'Friend'}
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase">Success Rate</span>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono mt-1">
            {myStats.successRate}%
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Test case pass accuracy</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase">Practice Streak</span>
          <div className="text-2xl font-extrabold text-orange-600 dark:text-orange-400 font-mono mt-1 flex items-center gap-1.5">
            <Flame className="h-5 w-5" /> {myStats.streak} days
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            Best streak: {currentUser.bestStreak} days
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase">Pending Tasks</span>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-cyan-300 font-mono mt-1">
            {myStats.pendingCount}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Tasks awaiting solution</span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Solved Bar Chart (2 cols) */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-700 dark:text-cyan-400" />
              Weekly Solved Problems Comparison
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Problems solved per day ({currentUser.name.split(' ')[0]} vs {friendUser?.name.split(' ')[0] || 'Friend'})
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    borderColor: '#27272a',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="me" name={currentUser.name.split(' ')[0]} fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="friend"
                  name={friendUser?.name.split(' ')[0] || 'Friend'}
                  fill="#9333ea"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Difficulty Distribution Donut Chart (1 col) */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <PieIcon className="h-4 w-4 text-amber-500 dark:text-amber-400" />
              Difficulty Distribution
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">Solved problem complexity breakdown</p>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={difficultyData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {difficultyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    borderColor: '#27272a',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold block">{myStats.easySolved}</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">Easy</span>
            </div>
            <div>
              <span className="text-amber-600 dark:text-amber-400 font-bold block">{myStats.mediumSolved}</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">Medium</span>
            </div>
            <div>
              <span className="text-rose-600 dark:text-rose-400 font-bold block">{myStats.hardSolved}</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">Hard</span>
            </div>
          </div>
        </div>
      </div>

      {/* Problems Solved by Language */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <Code2 className="h-4 w-4 text-emerald-500" />
            Daily Practice by Programming Language
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Accepted solutions across all {LANGUAGE_LIST.length} supported languages
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={languageChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
              <XAxis dataKey="language" stroke="#64748b" fontSize={10} angle={-25} textAnchor="end" interval={0} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#18181b',
                  borderColor: '#27272a',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }} />
              <Bar dataKey="me" name={currentUser.name.split(' ')[0]} fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar
                dataKey="friend"
                name={friendUser?.name.split(' ')[0] || 'Friend'}
                fill="#8b5cf6"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Topic Mastery Radar */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <Layers className="h-4 w-4 text-slate-700 dark:text-purple-400" />
            C Topics Mastery Radar
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Comparative syllabus proficiency in Loops, Pointers, Recursion, Memory, and Data Structures
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarTopics}>
              <PolarGrid stroke="#334155" />
              <PolarAngleAxis dataKey="topic" stroke="#94a3b8" fontSize={10} />
              <PolarRadiusAxis stroke="#475569" angle={30} domain={[0, 100]} />
              <Radar
                name={currentUser.name.split(' ')[0]}
                dataKey="me"
                stroke="#06b6d4"
                fill="#06b6d4"
                fillOpacity={0.5}
              />
              <Radar
                name={friendUser?.name.split(' ')[0] || 'Friend'}
                dataKey="friend"
                stroke="#a855f7"
                fill="#a855f7"
                fillOpacity={0.4}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
