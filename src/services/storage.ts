import { User, Question, Submission, FriendChallenge, NotificationItem } from '../types';
import {
  INITIAL_USERS,
  INITIAL_QUESTIONS,
  INITIAL_SUBMISSIONS,
  INITIAL_CHALLENGES,
  INITIAL_NOTIFICATIONS,
} from '../data/seedData';

const STORAGE_KEYS = {
  USERS: 'codebattle_users',
  SESSION_USER: 'codebattle_active_user',
  QUESTIONS: 'codebattle_questions',
  SUBMISSIONS: 'codebattle_submissions',
  CHALLENGES: 'codebattle_challenges',
  NOTIFICATIONS: 'codebattle_notifications',
  SETTINGS: 'codebattle_settings',
};

export const DATA_CHANGE_EVENT = 'codebattle_data_change';

function notifyDataChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DATA_CHANGE_EVENT));
  }
}

// ============ USERS & SESSION ============

export function getUsers(): User[] {
  const data = localStorage.getItem(STORAGE_KEYS.USERS);
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
    return INITIAL_USERS;
  }
  try {
    const list: User[] = JSON.parse(data);
    // Purge legacy demo accounts user_alex and user_sam
    const realUsers = list.filter(u => u.id !== 'user_alex' && u.id !== 'user_sam');
    if (realUsers.length !== list.length) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(realUsers));
    }
    return realUsers;
  } catch {
    return INITIAL_USERS;
  }
}

export function saveUsers(users: User[]): void {
  const realUsers = users.filter(u => u.id !== 'user_alex' && u.id !== 'user_sam');
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(realUsers));
  notifyDataChange();
}

export function getSessionUser(): User | null {
  const current = localStorage.getItem(STORAGE_KEYS.SESSION_USER);
  if (!current) return null;
  try {
    const user: User = JSON.parse(current);
    if (user.id === 'user_alex' || user.id === 'user_sam') {
      localStorage.removeItem(STORAGE_KEYS.SESSION_USER);
      return null;
    }
    return user;
  } catch {
    return null;
  }
}

export function setSessionUser(user: User | null): void {
  if (!user) {
    localStorage.removeItem(STORAGE_KEYS.SESSION_USER);
  } else {
    localStorage.setItem(STORAGE_KEYS.SESSION_USER, JSON.stringify(user));
  }
  notifyDataChange();
}

export function updateUserStreak(userId: string, solvedToday: boolean): User | null {
  const users = getUsers();
  const idx = users.findIndex(u => u.id === userId);
  if (idx === -1) return null;

  const user = { ...users[idx] };
  const today = new Date().toISOString().split('T')[0];
  if (solvedToday && (user.lastActiveDate !== today || user.streak === 0)) {
    user.streak += 1;
    if (user.streak > user.bestStreak) {
      user.bestStreak = user.streak;
    }
    user.lastActiveDate = today;
  }

  users[idx] = user;
  saveUsers(users);

  // Update session if it's the current user
  const session = getSessionUser();
  if (session && session.id === userId) {
    setSessionUser(user);
  }

  return user;
}

// ============ QUESTIONS ============

export function getQuestions(): Question[] {
  const data = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
  if (!data) {
    const fresh = INITIAL_QUESTIONS.map(q => ({ ...q, starterCode: '' }));
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(fresh));
    return fresh;
  }
  try {
    const list: Question[] = JSON.parse(data);
    // Ensure all questions have 100% blank starterCode for hands-on typing from scratch
    let modified = false;
    const cleaned = list.map(q => {
      if (q.starterCode && q.starterCode.trim().length > 0) {
        modified = true;
        return { ...q, starterCode: '' };
      }
      return q;
    });
    if (modified) {
      localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(cleaned));
      return cleaned;
    }
    return list;
  } catch {
    return INITIAL_QUESTIONS.map(q => ({ ...q, starterCode: '' }));
  }
}

export function saveQuestions(questions: Question[]): void {
  localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
  notifyDataChange();
}

// ============ SUBMISSIONS ============

export function getSubmissions(): Submission[] {
  const data = localStorage.getItem(STORAGE_KEYS.SUBMISSIONS);
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.SUBMISSIONS, JSON.stringify(INITIAL_SUBMISSIONS));
    return INITIAL_SUBMISSIONS;
  }
  try {
    const list: Submission[] = JSON.parse(data);
    const cleaned = list.filter(s => s.userId !== 'user_alex' && s.userId !== 'user_sam');
    if (cleaned.length !== list.length) {
      localStorage.setItem(STORAGE_KEYS.SUBMISSIONS, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return INITIAL_SUBMISSIONS;
  }
}

export function saveSubmissions(submissions: Submission[]): void {
  const cleaned = submissions.filter(s => s.userId !== 'user_alex' && s.userId !== 'user_sam');
  localStorage.setItem(STORAGE_KEYS.SUBMISSIONS, JSON.stringify(cleaned));
  notifyDataChange();
}

// ============ CHALLENGES ============

export function getChallenges(): FriendChallenge[] {
  const data = localStorage.getItem(STORAGE_KEYS.CHALLENGES);
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.CHALLENGES, JSON.stringify(INITIAL_CHALLENGES));
    return INITIAL_CHALLENGES;
  }
  try {
    const list: FriendChallenge[] = JSON.parse(data);
    const cleaned = list.filter(c => c.senderId !== 'user_alex' && c.senderId !== 'user_sam');
    if (cleaned.length !== list.length) {
      localStorage.setItem(STORAGE_KEYS.CHALLENGES, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return INITIAL_CHALLENGES;
  }
}

export function saveChallenges(challenges: FriendChallenge[]): void {
  localStorage.setItem(STORAGE_KEYS.CHALLENGES, JSON.stringify(challenges));
  notifyDataChange();
}

// ============ NOTIFICATIONS ============

export function getNotifications(userId?: string): NotificationItem[] {
  const data = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
  let notifs: NotificationItem[] = [];
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    notifs = INITIAL_NOTIFICATIONS;
  } else {
    try {
      notifs = JSON.parse(data);
    } catch {
      notifs = INITIAL_NOTIFICATIONS;
    }
  }

  if (userId) {
    return notifs.filter(n => n.userId === userId);
  }
  return notifs;
}

export function saveNotifications(notifications: NotificationItem[]): void {
  localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
  notifyDataChange();
}

// ============ RESET DATA ============

export function resetAllData(): void {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
  localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(INITIAL_QUESTIONS));
  localStorage.setItem(STORAGE_KEYS.SUBMISSIONS, JSON.stringify(INITIAL_SUBMISSIONS));
  localStorage.setItem(STORAGE_KEYS.CHALLENGES, JSON.stringify(INITIAL_CHALLENGES));
  localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
  notifyDataChange();
}
