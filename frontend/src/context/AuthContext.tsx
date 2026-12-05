import React, { createContext, useContext, useEffect, useState } from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabase/client';
import { idbDelete, idbGet, idbPut } from '@/services/indexedDb';
import type { AuthUser } from '@/types/smartwrite';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isCloudMode: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ error?: string; message?: string; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ error?: string; message?: string }>;
  updatePassword: (newPassword: string) => Promise<{ error?: string }>;
  enterLocalDemo: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface StoredLocalUser {
  id: string;
  user: AuthUser;
}

interface StoredCredential {
  id: string;
  email: string;
  password: string;
  display_name: string;
  user_id: string;
}

const SESSION_KEY = 'current-session';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let subscription: { unsubscribe: () => void } | null = null;

    async function bootstrap() {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (mounted && data.session?.user) {
          const u = data.session.user;
          setUser({
            id: u.id,
            email: u.email ?? '',
            display_name:
              (u.user_metadata?.full_name as string | undefined) ??
              u.email?.split('@')[0] ??
              'Author',
            mode: 'supabase',
          });
        } else {
          // Support local demo fallback even when Supabase is configured
          const stored = await idbGet<StoredLocalUser>('auth_state', SESSION_KEY);
          if (mounted && stored?.user && stored.user.mode === 'local') {
            setUser(stored.user);
          }
        }
        const sub = supabase.auth.onAuthStateChange((_event, session) => {
          if (!mounted) return;
          if (session?.user) {
            setUser({
              id: session.user.id,
              email: session.user.email ?? '',
              display_name:
                (session.user.user_metadata?.full_name as string | undefined) ??
                session.user.email?.split('@')[0] ??
                'Author',
              mode: 'supabase',
            });
          } else {
            setUser((prev) => (prev?.mode === 'local' ? prev : null));
          }
        });
        subscription = sub.data.subscription;
      } else {
        const stored = await idbGet<StoredLocalUser>('auth_state', SESSION_KEY);
        if (mounted && stored?.user) {
          setUser(stored.user);
        }
      }
      if (mounted) setLoading(false);
    }

    void bootstrap();
    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string): Promise<{ error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { error: 'Email and password are required.' };
    }

    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) return { error: error.message };
      if (data.user) {
        await idbDelete('auth_state', SESSION_KEY);
        setUser({
          id: data.user.id,
          email: data.user.email ?? cleanEmail,
          display_name:
            (data.user.user_metadata?.full_name as string | undefined) ??
            cleanEmail.split('@')[0],
          mode: 'supabase',
        });
      }
      return {};
    }

    const cred = await idbGet<StoredCredential>('auth_state', `cred:${cleanEmail}`);
    if (!cred) {
      return { error: 'No local account found for this email. Register or use Demo Workspace.' };
    }
    if (cred.password !== password) {
      return { error: 'Incorrect password.' };
    }
    const authUser: AuthUser = {
      id: cred.user_id,
      email: cred.email,
      display_name: cred.display_name,
      mode: 'local',
    };
    await idbPut('auth_state', { id: SESSION_KEY, user: authUser });
    setUser(authUser);
    return {};
  };

  const signUp = async (
    name: string,
    email: string,
    password: string
  ): Promise<{ error?: string; message?: string; needsEmailConfirmation?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    if (!cleanName || !cleanEmail || password.length < 6) {
      return { error: 'Provide a name, valid email, and password (min 6 characters).' };
    }

    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: cleanName },
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });
      if (error) return { error: error.message };
      if (data.session && data.user) {
        await idbDelete('auth_state', SESSION_KEY);
        setUser({
          id: data.user.id,
          email: cleanEmail,
          display_name: cleanName,
          mode: 'supabase',
        });
        return {};
      }
      return {
        needsEmailConfirmation: true,
        message: 'Account created! Please check your email inbox to confirm your address before signing in.',
      };
    }

    const existing = await idbGet<StoredCredential>('auth_state', `cred:${cleanEmail}`);
    if (existing) {
      return { error: 'An account with this email already exists locally.' };
    }
    const userId = `local-${crypto.randomUUID()}`;
    const cred: StoredCredential = {
      id: `cred:${cleanEmail}`,
      email: cleanEmail,
      password,
      display_name: cleanName,
      user_id: userId,
    };
    const authUser: AuthUser = {
      id: userId,
      email: cleanEmail,
      display_name: cleanName,
      mode: 'local',
    };
    await idbPut('auth_state', cred);
    await idbPut('auth_state', { id: SESSION_KEY, user: authUser });
    setUser(authUser);
    return {};
  };

  const signOut = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    await idbDelete('auth_state', SESSION_KEY);
    setUser(null);
  };

  const requestPasswordReset = async (
    email: string
  ): Promise<{ error?: string; message?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return { error: 'Enter your email address.' };
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) return { error: error.message };
      return { message: 'Password reset link dispatched to your inbox.' };
    }
    return {
      message: `Local workspace mode active: proceed to Reset Password to update credentials for ${cleanEmail}.`,
    };
  };

  const updatePassword = async (newPassword: string): Promise<{ error?: string }> => {
    if (newPassword.length < 6) {
      return { error: 'Password must be at least 6 characters.' };
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { error: error.message };
      return {};
    }
    if (user) {
      const cred = await idbGet<StoredCredential>('auth_state', `cred:${user.email}`);
      if (cred) {
        await idbPut('auth_state', { ...cred, password: newPassword });
      }
    }
    return {};
  };

  const enterLocalDemo = async () => {
    const demoUser: AuthUser = {
      id: 'local-demo-user',
      email: 'demo@smartwrite.local',
      display_name: 'Demo Author',
      mode: 'local',
    };
    await idbPut('auth_state', { id: SESSION_KEY, user: demoUser });
    setUser(demoUser);
  };

  const updateDisplayName = async (name: string) => {
    if (!user) return;
    const clean = name.trim() || user.display_name;
    const updated: AuthUser = { ...user, display_name: clean };
    const supabase = getSupabaseClient();
    if (supabase && user.mode === 'supabase') {
      await supabase.auth.updateUser({ data: { full_name: clean } });
      await supabase
        .from('profiles')
        .upsert({ id: user.id, email: user.email, display_name: clean, updated_at: new Date().toISOString() });
    } else {
      await idbPut('auth_state', { id: SESSION_KEY, user: updated });
    }
    setUser(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isCloudMode: isSupabaseConfigured,
        signIn,
        signUp,
        signOut,
        requestPasswordReset,
        updatePassword,
        enterLocalDemo,
        updateDisplayName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
