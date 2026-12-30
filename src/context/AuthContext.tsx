import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import {
  getUsers,
  saveUsers,
  getSessionUser,
  setSessionUser,
  DATA_CHANGE_EVENT,
} from '../services/storage';
import { realtime } from '../services/realtime';

interface AuthContextType {
  currentUser: User | null;
  friendUser: User | null;
  allUsers: User[];
  isAdmin: boolean;
  loginWithEmail: (identifier: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  registerWithEmail: (data: {
    email: string;
    loginId?: string;
    password: string;
    name: string;
    role: UserRole;
    avatar?: string;
  }) => Promise<{ success: boolean; error?: string; user?: User }>;
  logout: () => void;
  updateCurrentUser: (updates: Partial<User>) => void;
  setPartnerByLoginIdOrEmail: (loginIdOrEmail: string) => { success: boolean; error?: string; partner?: User };
  onlineUserIds: string[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>(getUsers());
  const [currentUser, setCurrentUserState] = useState<User | null>(getSessionUser());
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [partnerIdState, setPartnerIdState] = useState<string | null>(
    typeof window !== 'undefined' ? localStorage.getItem('codebattle_partner_id') : null
  );

  useEffect(() => {
    if (currentUser) {
      realtime.setUserId(currentUser.id);
    }

    const unsubscribe = realtime.subscribe((event) => {
      if (event.type === 'ONLINE_USERS_UPDATE' && event.onlineUserIds) {
        setOnlineUserIds(event.onlineUserIds);
      }
      if (event.type === 'INIT_STATE' && event.data?.users) {
        setUsers(event.data.users);
      }
      if (event.type === 'USER_REGISTERED' && event.user) {
        setUsers((prev) => [...prev.filter((u) => u.id !== event.user.id), event.user]);
      }
      if (event.type === 'USER_UPDATED' && event.user) {
        setUsers((prev) => prev.map((u) => (u.id === event.user.id ? event.user : u)));
      }
    });

    const handleStorageChange = () => {
      const freshUsers = getUsers();
      setUsers(freshUsers);
      const session = getSessionUser();
      setCurrentUserState(session);
      setPartnerIdState(localStorage.getItem('codebattle_partner_id'));
    };

    window.addEventListener(DATA_CHANGE_EVENT, handleStorageChange);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      unsubscribe();
      window.removeEventListener(DATA_CHANGE_EVENT, handleStorageChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [currentUser?.id]);

  // Find partner/friend dynamically based on explicit partner ID, or other registered user
  const friendUser = currentUser
    ? (partnerIdState
        ? users.find((u) => u.id === partnerIdState || u.username.toLowerCase() === partnerIdState.toLowerCase() || u.email.toLowerCase() === partnerIdState.toLowerCase())
        : null) ||
      (currentUser.partnerId ? users.find((u) => u.id === currentUser.partnerId) : null) ||
      users.find((u) => u.id !== currentUser.id) ||
      null
    : null;

  const isAdmin = currentUser?.role === 'admin';

  // 1. Login with Login ID or Email (Session is ONLY created here!)
  const loginWithEmail = async (
    identifier: string,
    pass: string
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanId = identifier.trim().toLowerCase();

    // Try server API first (skip on static GitHub Pages)
    if (typeof window === 'undefined' || !window.location.hostname.endsWith('.github.io')) {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: cleanId, loginId: cleanId, email: cleanId, password: pass }),
        });
        if ((res.headers.get('content-type') || '').includes('application/json')) {
          const data = await res.json();
          if (res.ok && data.success && data.user) {
            setCurrentUserState(data.user);
            setSessionUser(data.user);
            realtime.setUserId(data.user.id);
            return { success: true };
          }
          if (data.error) {
            return { success: false, error: data.error };
          }
        }
      } catch (e) {
        // Offline / Local storage fallback
      }
    }

    // Local DB verification by username or email
    const found = users.find(
      (u) =>
        u.email.toLowerCase() === cleanId ||
        u.username.toLowerCase() === cleanId ||
        u.id.toLowerCase() === cleanId
    );

    if (!found) {
      return { success: false, error: 'No registered account found with this Login ID or Email. Please register first.' };
    }

    if (found.password && found.password !== pass) {
      return { success: false, error: 'Incorrect password. Please try again.' };
    }

    setCurrentUserState(found);
    setSessionUser(found);
    realtime.setUserId(found.id);
    return { success: true };
  };

  // 2. Register Personal Account (Registers permanently, but DOES NOT auto-login!)
  const registerWithEmail = async (data: {
    email: string;
    loginId?: string;
    password: string;
    name: string;
    role: UserRole;
    avatar?: string;
  }): Promise<{ success: boolean; error?: string; user?: User }> => {
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanLoginId = (data.loginId || cleanEmail.split('@')[0])
      .trim()
      .toLowerCase()
      .replace(/[^a-zA-Z0-9_-]/g, '');

    if (typeof window === 'undefined' || !window.location.hostname.endsWith('.github.io')) {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanEmail,
            loginId: cleanLoginId,
            username: cleanLoginId,
            password: data.password,
            name: data.name.trim(),
            role: data.role,
            avatar: data.avatar,
          }),
        });
        if ((res.headers.get('content-type') || '').includes('application/json')) {
          const resJson = await res.json();
          if (res.ok && resJson.success && resJson.user) {
            // Update registered users list, but DO NOT log in!
            setUsers((prev) => [...prev.filter((u) => u.id !== resJson.user.id), resJson.user]);
            saveUsers([...users.filter((u) => u.id !== resJson.user.id), resJson.user]);
            return { success: true, user: resJson.user };
          }
          if (resJson.error) {
            return { success: false, error: resJson.error };
          }
        }
      } catch (e) {}
    }

    // Local fallback
    const existsEmail = users.some((u) => u.email.toLowerCase() === cleanEmail);
    if (existsEmail) {
      return { success: false, error: 'An account with this email/personal ID already exists. Please log in.' };
    }
    const existsUsername = users.some((u) => u.username.toLowerCase() === cleanLoginId);
    if (existsUsername) {
      return { success: false, error: `Login ID "@${cleanLoginId}" is already taken. Please choose another Login ID.` };
    }

    const newUser: User = {
      id: `user_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      username: cleanLoginId,
      name: data.name.trim(),
      email: cleanEmail,
      password: data.password,
      role: data.role,
      avatar: data.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanLoginId}`,
      streak: 0,
      bestStreak: 0,
      lastActiveDate: new Date().toISOString().split('T')[0],
      bio: data.role === 'admin' ? 'Task Creator & C Programmer' : 'Task Participant & C Programmer',
      level: 'C Apprentice',
      created_at: new Date().toISOString(),
    };

    const updated = [...users, newUser];
    setUsers(updated);
    saveUsers(updated);
    // DO NOT auto-login! User must sign in via login form.
    return { success: true, user: newUser };
  };

  // 3. Set Partner / Friend by Login ID or Email
  const setPartnerByLoginIdOrEmail = (loginIdOrEmail: string): { success: boolean; error?: string; partner?: User } => {
    const raw = loginIdOrEmail.trim().toLowerCase();
    const partner = users.find(u => u.username.toLowerCase() === raw || u.email.toLowerCase() === raw || u.id.toLowerCase() === raw);
    if (partner) {
      localStorage.setItem('codebattle_partner_id', partner.id);
      setPartnerIdState(partner.id);
      if (currentUser) {
        updateCurrentUser({ partnerId: partner.id });
      }
      return { success: true, partner };
    }
    return { success: false, error: `No registered friend account found with Login ID or Email "${loginIdOrEmail}".` };
  };

  // 4. Logout
  const logout = () => {
    setCurrentUserState(null);
    setSessionUser(null);
  };

  const updateCurrentUser = (updates: Partial<User>) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...updates };
    setCurrentUserState(updated);
    setSessionUser(updated);
    const updatedUsers = users.map((u) => (u.id === currentUser.id ? updated : u));
    setUsers(updatedUsers);
    saveUsers(updatedUsers);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        friendUser,
        allUsers: users,
        isAdmin,
        loginWithEmail,
        registerWithEmail,
        logout,
        updateCurrentUser,
        setPartnerByLoginIdOrEmail,
        onlineUserIds,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
