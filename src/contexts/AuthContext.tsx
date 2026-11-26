import React, { createContext, useCallback, useContext, useState } from 'react';
import { markUserOnboarded, signOutCurrentUser } from '@/api/auth';
import type { User } from '@/types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  needsOnboarding: boolean;
  sessionExpired: boolean;
  setAuthenticatedUser: (user: User, needsOnboarding?: boolean) => void;
  completeOnboarding: () => Promise<void>;
  expireSession: () => void;
  resumeSession: (user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  const setAuthenticatedUser = useCallback((nextUser: User, onboardingRequired = false) => {
    setUser(nextUser);
    setNeedsOnboarding(onboardingRequired);
    setSessionExpired(false);
  }, []);

  const completeOnboarding = useCallback(async () => {
    if (user) {
      await markUserOnboarded(user.id);
    }
    setNeedsOnboarding(false);
  }, [user]);

  const expireSession = useCallback(() => {
    if (user) {
      setSessionExpired(true);
    }
  }, [user]);

  const resumeSession = useCallback((nextUser: User) => {
    setUser(nextUser);
    setSessionExpired(false);
  }, []);

  const logout = useCallback(async () => {
    await signOutCurrentUser();
    setUser(null);
    setNeedsOnboarding(false);
    setSessionExpired(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        needsOnboarding,
        sessionExpired,
        setAuthenticatedUser,
        completeOnboarding,
        expireSession,
        resumeSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
