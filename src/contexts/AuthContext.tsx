import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { selectUserRole, type AppRole } from '@/lib/userRole';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  userRole: AppRole | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isPropertyOwner: boolean;
  signUp: (email: string, password: string, fullName: string, returnPath?: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<AppRole | null>(null);

  const fetchUserRole = async (userId: string) => {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);

    if (error) {
      console.error('Error fetching user role:', error);
      return null;
    }

    return selectUserRole((data ?? []).map((row) => row.role));
  };

  useEffect(() => {
    let isMounted = true;

    const loadUserRole = async (userId: string) => {
      // A deactivated account is signed out as soon as the app loads.
      const { data: profile } = await supabase
        .from('profiles')
        .select('is_active')
        .eq('id', userId)
        .maybeSingle();
      if (profile?.is_active === false) {
        await supabase.auth.signOut();
        return;
      }
      const role = await fetchUserRole(userId);
      if (isMounted) {
        setUserRole(role);
        setLoading(false);
      }
    };

    // Set up auth state listener FIRST - NEVER use async callback directly
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        // Only synchronous state updates here
        setSession(session);
        setUser(session?.user ?? null);

        // Defer Supabase calls with setTimeout to prevent deadlock
        if (session?.user) {
          setTimeout(() => {
            loadUserRole(session.user.id);
          }, 0);
        } else {
          setUserRole(null);
          setLoading(false);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        loadUserRole(session.user.id);
      } else {
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName: string, returnPath = '/') => {
    // The confirmation email brings the guest back to where they were, e.g. their booking.
    const redirectUrl = `${window.location.origin}${returnPath}`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
        },
      },
    });
    return { error: error as Error | null };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUserRole(null);
  };

  const isSuperAdmin = userRole === 'super_admin';
  const isAdmin = userRole === 'admin' || isSuperAdmin;
  const isPropertyOwner = userRole === 'property_owner' || isAdmin;

  return (
    <AuthContext.Provider value={{ 
      user, 
      session, 
      loading, 
      userRole,
      isAdmin,
      isSuperAdmin,
      isPropertyOwner,
      signUp, 
      signIn, 
      signOut 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Use this in shared/public UI (like Header/Footer) to avoid a hard crash
// if a component is ever rendered outside AuthProvider (e.g. during HMR).
export const useAuthOptional = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (context) return context;

  return {
    user: null,
    session: null,
    loading: true,
    userRole: null,
    isAdmin: false,
    isSuperAdmin: false,
    isPropertyOwner: false,
    signUp: async () => ({ error: new Error('AuthProvider is missing') }),
    signIn: async () => ({ error: new Error('AuthProvider is missing') }),
    signOut: async () => {},
  };
};

