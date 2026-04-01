import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: { nama: string; departemen: string; avatar_initials: string; username?: string; kode_operator?: string } | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (identifier: string, password: string, remember: boolean) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthContextType['profile']>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setTimeout(() => {
          fetchProfile(session.user.id);
          fetchRole(session.user.id);
        }, 0);
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
        fetchRole(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function fetchProfile(userId: string) {
    const { data } = await supabase
      .from('profiles')
      .select('nama, departemen, avatar_initials, username, kode_operator')
      .eq('user_id', userId)
      .single();
    if (data) setProfile(data);
  }

  async function fetchRole(userId: string) {
    const { data } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .single();
    setIsAdmin(data?.role === 'admin');
  }

  async function signIn(identifier: string, password: string, remember: boolean) {
    // Lookup email via RPC (username atau kode_operator)
    let emailToUse = identifier;
    if (!identifier.includes('@')) {
      const { data: emailResult, error: rpcErr } = await supabase
        .rpc('get_email_by_identifier', { identifier });
      if (rpcErr || !emailResult) {
        return { error: { message: 'Username atau kode operator tidak ditemukan' } };
      }
      emailToUse = emailResult;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: emailToUse,
      password,
      options: remember ? undefined : undefined, // Supabase handles session persistence via storage
    });

    if (!error && !remember) {
      // If "don't remember", clear on tab close via sessionStorage override
      // Supabase uses localStorage by default; we can't easily override per-login,
      // so we store a flag and sign out on page unload if not remembered
      sessionStorage.setItem('kas_no_persist', '1');
    } else {
      sessionStorage.removeItem('kas_no_persist');
    }

    return { error };
  }

  async function signOut() {
    sessionStorage.removeItem('kas_no_persist');
    await supabase.auth.signOut();
  }

  return (
    <AuthContext.Provider value={{ user, session, profile, isAdmin, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
