import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useDependencies } from '@/di/DependencyProvider';
import type { UserProfile } from '@/domain/models';
import type {
  EmailOtpPurpose,
  SignUpOutcome,
} from '@/services/supabase/authAndStorageServices';

export interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signInWithGoogle: () => Promise<UserProfile>;
  signUp: (email: string, password: string, displayName?: string) => Promise<SignUpOutcome>;
  sendEmailOtp: (email: string, purpose: EmailOtpPurpose) => Promise<void>;
  verifyEmailOtp: (
    email: string,
    token: string,
    purpose: EmailOtpPurpose,
  ) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Reactive authentication boundary backed by AuthenticationServiceProtocol.
 * Restores encrypted sessions via expo-secure-store on startup without crashing
 * when Supabase is offline or unconfigured (guests remain seamlessly usable).
 */
export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const { authService } = useDependencies();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const current = await authService.currentUser();
      setUser(current);
    } finally {
      setIsLoading(false);
    }
  }, [authService]);

  useEffect(() => {
    let active = true;

    void authService
      .currentUser()
      .then((current) => {
        if (active) {
          setUser(current);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    const unsubscribe = authService.onAuthStateChange?.((nextUser) => {
      if (active) {
        setUser(nextUser);
      }
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [authService]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<UserProfile> => {
      const signedIn = await authService.signIn(email, password);
      setUser(signedIn);
      return signedIn;
    },
    [authService],
  );

  const signInWithGoogle = useCallback(async (): Promise<UserProfile> => {
    const signedIn = await authService.signInWithGoogle();
    setUser(signedIn);
    return signedIn;
  }, [authService]);

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string,
    ): Promise<SignUpOutcome> => {
      if (typeof authService.signUpWithOutcome === 'function') {
        const outcome = await authService.signUpWithOutcome(email, password, displayName);
        if (outcome.user) {
          setUser(outcome.user);
        }
        return outcome;
      }

      const created = await authService.signUp(email, password, displayName);
      setUser(created);
      return { user: created, requiresEmailConfirmation: false };
    },
    [authService],
  );

  const sendEmailOtp = useCallback(
    async (email: string, purpose: EmailOtpPurpose): Promise<void> => {
      if (typeof authService.sendEmailOtp !== 'function') {
        throw new Error('OTP gönderimi desteklenmiyor.');
      }
      await authService.sendEmailOtp(email, purpose);
    },
    [authService],
  );

  const verifyEmailOtp = useCallback(
    async (
      email: string,
      token: string,
      purpose: EmailOtpPurpose,
    ): Promise<UserProfile> => {
      if (typeof authService.verifyEmailOtp !== 'function') {
        throw new Error('OTP doğrulama desteklenmiyor.');
      }
      const verified = await authService.verifyEmailOtp(email, token, purpose);
      setUser(verified);
      return verified;
    },
    [authService],
  );

  const signOut = useCallback(async (): Promise<void> => {
    await authService.signOut();
    setUser(null);
  }, [authService]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      signIn,
      signInWithGoogle,
      signUp,
      sendEmailOtp,
      verifyEmailOtp,
      signOut,
      refreshSession,
    }),
    [
      user,
      isLoading,
      signIn,
      signInWithGoogle,
      signUp,
      sendEmailOtp,
      verifyEmailOtp,
      signOut,
      refreshSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
