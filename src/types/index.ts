export type UserRole = 'admin' | 'friend';

export type ProgrammingLanguage =
  | 'c'
  | 'cpp'
  | 'python'
  | 'java'
  | 'javascript'
  | 'typescript'
  | 'csharp'
  | 'go'
  | 'rust'
  | 'kotlin'
  | 'swift'
  | 'php'
  | 'ruby'
  | 'sql'
  | 'dart'
  | 'bash'
  | 'r'
  | 'scala'
  | 'perl'
  | 'lua'
  | 'haskell'
  | 'elixir'
  | 'clojure'
  | 'fsharp'
  | 'octave'
  | 'julia'
  | 'powershell'
  | 'nasm';

export type LanguageCategory =
  | 'Systems'
  | 'Web & Scripting'
  | 'Enterprise & JVM'
  | 'Mobile'
  | 'Functional'
  | 'Data & Shell';

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  avatar: string;
  streak: number;
  bestStreak: number;
  lastActiveDate: string;
  bio?: string;
  level: string;
  created_at: string;
  isOnline?: boolean;
  partnerId?: string;
}

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type CTopic =
  // Beginner
  | 'Introduction to C'
  | 'Variables and Data Types'
  | 'Operators'
  | 'Conditional Statements'
  | 'If-Else'
  | 'Switch Case'
  | 'Loops (For, While, Do-While)'
  | 'Pattern Printing'
  // Intermediate
  | 'Arrays'
  | 'Strings'
  | 'Functions'
  | 'Recursion'
  | 'Pointers'
  | 'Structures and Unions'
  | 'Searching Algorithms'
  | 'Sorting Algorithms'
  // Advanced
  | 'Dynamic Memory Allocation'
  | 'File Handling'
  | 'Linked Lists'
  | 'Stack and Queue'
  | 'Data Structures'
  | 'Advanced Pointers';

export type Topic = CTopic | (string & {});

export interface TestCase {
  id: string;
  input: string;
  expectedOutput: string;
  isHidden?: boolean;
  explanation?: string;
}

export interface Question {
  id: string;
  title: string;
  description: string;
  language?: ProgrammingLanguage;
  topic: Topic;
  category: 'Beginner' | 'Intermediate' | 'Advanced';
  difficulty: Difficulty;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  hints: string[];
  sampleInput: string;
  sampleOutput: string;
  starterCode: string;
  solutionCode?: string;
  testCases: TestCase[];
  assignedTo: 'me' | 'friend' | 'both';
  targetUserId?: string;
  dueDate: string;
  scheduledDate?: string;
  createdBy: string;
  createdByName: string;
  created_at: string;
  teacherNote?: string;
  isDailyPractice?: boolean;
  dailySlot?: 1 | 2 | 3;
}

export type TaskStatus = 'pending' | 'completed' | 'overdue';

export interface AssignedTask {
  id: string;
  questionId: string;
  userId: string;
  assignedByUserId: string;
  dueDate: string;
  status: TaskStatus;
  completedAt?: string;
}

export type Verdict = 'Accepted' | 'Wrong Answer' | 'Compile Error' | 'Time Limit Exceeded' | 'Runtime Error';

export interface Submission {
  id: string;
  questionId: string;
  questionTitle: string;
  userId: string;
  userName: string;
  userAvatar: string;
  code: string;
  language: ProgrammingLanguage;
  verdict: Verdict;
  passedTests: number;
  totalTests: number;
  executionTimeMs: number;
  memoryKb?: number;
  errorMessage?: string;
  submittedAt: string;
  reviewComment?: string;
}

export type ChallengeStatus = 'pending' | 'accepted' | 'completed' | 'expired';

export interface FriendChallenge {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  receiverName: string;
  questionId: string;
  questionTitle: string;
  questionDifficulty: Difficulty;
  language?: ProgrammingLanguage;
  status: ChallengeStatus;
  createdAt: string;
  expiresAt: string;
  senderSubmissionId?: string;
  receiverSubmissionId?: string;
  senderTimeSeconds?: number;
  receiverTimeSeconds?: number;
  winnerUserId?: string;
  note?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'task_assigned' | 'deadline' | 'friend_completed' | 'streak' | 'challenge_invite';
  read: boolean;
  createdAt: string;
  link?: string;
}

export interface UserStats {
  userId: string;
  streak: number;
  solvedCount: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  totalAssigned: number;
  pendingCount: number;
  successRate: number;
  topicMastery: Record<string, number>;
  languageBreakdown: Record<string, number>;
  dailySolvedToday: number;
  languagesPracticedToday: string[];
}

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  compileOutput?: string;
  exitCode: number;
  executionTimeMs: number;
  success: boolean;
  isCompileError: boolean;
  isTimeout: boolean;
  compiler?: string;
}
