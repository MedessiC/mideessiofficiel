import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, supabaseConfig } from '../lib/supabase';
import { getStoredRedirectTarget, clearStoredRedirectTarget, peekStoredRedirectTarget } from '../utils/authRedirect';
import { User, Session } from '@supabase/supabase-js';
import { normalizeEmail, sanitizeUsername, validatePassword } from '../utils/authProfile';

// ── Types ────────────────────────────────────────────────────

export type AppRole = 'admin' | 'cofondateur' | 'membre';

export interface UserProfile {
  id: string;
  username: string | null;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  nationality: string | null;
  avatar_url: string | null;
  role: AppRole;
  is_active: boolean;
  is_banned: boolean;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  profile: UserProfile | null;
  currentUserProfile: UserProfile | null;
  isAdmin: boolean;
  isCofondateur: boolean;
  refreshProfile: () => Promise<void>;
  signUp: (
    email: string,
    password: string,
    username: string,
    fullName?: string,
    nationality?: string,
    phone?: string
  ) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithProvider: (provider: 'google') => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

// ── Context ──────────────────────────────────────────────────

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ── Provider ─────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // ── Chargement du profil depuis la table profiles ──────────
  const loadProfile = async (userId: string, accessToken?: string | null) => {
    try {
      if (accessToken && supabaseConfig.url && supabaseConfig.anonKey) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        try {
          const params = new URLSearchParams({
            select: 'id,username,full_name,email,phone,nationality,avatar_url,role,is_active,is_banned,created_at',
            id: `eq.${userId}`,
          });
          const res = await fetch(`${supabaseConfig.url}/rest/v1/profiles?${params.toString()}`, {
            method: 'GET',
            headers: {
              apikey: supabaseConfig.anonKey,
              Authorization: `Bearer ${accessToken}`,
              Accept: 'application/vnd.pgrst.object+json',
            },
            signal: controller.signal,
          });
          clearTimeout(timer);
          if (res.ok) {
            const profileRow = (await res.json()) as UserProfile;
            setProfile(profileRow);
            return;
          }
          if (res.status === 406) {
            setProfile(null);
            return;
          }
        } catch {
          clearTimeout(timer);
          // Fallback to SDK query below
        }
      }

      const profilePromise = supabase
        .from('profiles')
        .select('id, username, full_name, email, phone, nationality, avatar_url, role, is_active, is_banned, created_at')
        .eq('id', userId)
        .maybeSingle();

      const timeoutPromise = new Promise<{ data: null; error: { message: string } }>((resolve) =>
        setTimeout(() => resolve({ data: null, error: { message: 'Profile fetch timeout' } }), 5000)
      );

      const { data, error } = await Promise.race([profilePromise, timeoutPromise]);

      if (error) {
        console.error('[Auth] Erreur chargement profil:', error.message);
        return;
      }

      setProfile(data as UserProfile | null);
    } catch (err) {
      console.error('[Auth] Exception chargement profil:', err);
    }
  };

  const refreshProfile = async () => {
    if (user) await loadProfile(user.id, session?.access_token);
  };

  // ── Helper session synchrone (évite les deadlocks SDK v2) ─
  const applySessionState = (nextSession: Session | null, allowOAuthRedirect = false) => {
    setSession(nextSession);
    setUser(nextSession?.user ?? null);

    if (!nextSession?.user) {
      setProfile(null);
      return false;
    }

    if (allowOAuthRedirect && typeof window !== 'undefined') {
      try {
        const target = peekStoredRedirectTarget();
        const currentUrl = window.location.pathname + window.location.search;
        if (
          target &&
          target !== '/login' &&
          target !== '/signup' &&
          currentUrl !== target &&
          window.location.pathname === '/'
        ) {
          clearStoredRedirectTarget();
          window.location.replace(target);
          return true;
        }
      } catch (_) { /* ignore */ }
    }

    return false;
  };

  // ── Initialisation au montage ─────────────────────────────
  useEffect(() => {
    let mounted = true;
    let isInitializing = true;

    // Safety net: never block the UI more than 2 seconds
    const safetyTimer = setTimeout(() => {
      if (isInitializing && mounted) {
        isInitializing = false;
        setLoading(false);
      }
    }, 2000);

    const init = async () => {
      try {
        let resolvedSession: Session | null = null;
        let fromOAuth = false;

        // Gère le retour OAuth PKCE (?code=...) ou hash (#access_token=...) via SDK v2
        if (typeof window !== 'undefined' && window.location.search.includes('code=')) {
          const code = new URLSearchParams(window.location.search).get('code');
          if (code) {
            fromOAuth = true;
            const { data, error } = await supabase.auth.exchangeCodeForSession(code);
            if (!error && data?.session) {
              resolvedSession = data.session;
              window.history.replaceState(null, '', window.location.pathname);
            } else {
              const { data: sessionData } = await supabase.auth.getSession();
              resolvedSession = sessionData.session;
            }
          }
        } else {
          if (typeof window !== 'undefined' && window.location.hash.includes('access_token')) {
            fromOAuth = true;
          }
          const sessionResult = await Promise.race([
            supabase.auth.getSession(),
            new Promise<{ data: { session: null } }>((resolve) =>
              setTimeout(() => resolve({ data: { session: null } }), 3000)
            ),
          ]);
          resolvedSession = sessionResult.data.session;
          if (fromOAuth && typeof window !== 'undefined') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }

        if (!mounted) return;
        const redirected = applySessionState(resolvedSession, fromOAuth);
        if (!redirected && resolvedSession?.user) {
          void loadProfile(resolvedSession.user.id, resolvedSession.access_token);
        }
      } catch (err) {
        console.error('[Auth] Erreur initialisation:', err);
        if (mounted) {
          setUser(null);
          setSession(null);
          setProfile(null);
        }
      } finally {
        clearTimeout(safetyTimer);
        isInitializing = false;
        if (mounted) {
          setLoading(false);
        }
      }
    };

    init();

    // IMPORTANT: callback strictly synchronous to avoid Supabase GoTrue lock deadlocks on mobile
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      try {
        const allowRedirect = event === 'SIGNED_IN';
        const redirected = applySessionState(nextSession, allowRedirect);
        if (!redirected && nextSession?.user) {
          const userId = nextSession.user.id;
          const accessToken = nextSession.access_token;
          window.setTimeout(() => {
            if (mounted) {
              void loadProfile(userId, accessToken);
            }
          }, 0);
        }
      } catch (err) {
        console.error('[Auth] Erreur onAuthStateChange:', err);
      } finally {
        if (!isInitializing && mounted) {
          setLoading(false);
        }
      }
    });

    return () => {
      mounted = false;
      clearTimeout(safetyTimer);
      subscription?.unsubscribe();
    };
  }, []);

  // ── Inscription ───────────────────────────────────────────
  const signUp = async (
    email: string,
    password: string,
    username: string,
    fullName?: string,
    nationality?: string,
    phone?: string
  ): Promise<{ error: string | null }> => {
    const normalizedEmail = normalizeEmail(email);
    const safeUsername = sanitizeUsername(username);
    const passwordValidation = validatePassword(password);

    if (!normalizedEmail || !password || !safeUsername) {
      return { error: 'Tous les champs sont requis' };
    }
    if (!passwordValidation.valid) {
      return { error: passwordValidation.message || 'Mot de passe invalide' };
    }
    if (safeUsername.length < 3) {
      return { error: "Le nom d'utilisateur doit contenir au moins 3 caractères" };
    }

    try {
      const { error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            username: safeUsername,
            full_name: fullName || null,
            nationality: nationality || null,
            phone: phone || null,
          },
        },
      });

      if (error) {
        if (error.message.includes('User already registered')) {
          return { error: 'Cet email est déjà enregistré' };
        }
        return { error: error.message };
      }

      // Le trigger handle_new_user() crée automatiquement le profil en base
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Une erreur est survenue' };
    }
  };

  // ── Connexion ─────────────────────────────────────────────
  const signIn = async (
    email: string,
    password: string
  ): Promise<{ error: string | null }> => {
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return { error: 'Email et mot de passe requis' };
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          return { error: 'Email ou mot de passe incorrect' };
        }
        return { error: error.message };
      }

      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Une erreur est survenue' };
    }
  };

  // ── Connexion OAuth (Google) ──────────────────────────────
  const signInWithProvider = async (
    provider: 'google'
  ): Promise<{ error: string | null }> => {
    try {
      const redirectTo = import.meta.env.VITE_SUPABASE_OAUTH_REDIRECT_URL || window.location.origin;
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      });

      if (error) return { error: error.message };
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Une erreur est survenue' };
    }
  };

  // ── Déconnexion ───────────────────────────────────────────
  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setUser(null);
    setSession(null);
  };

  // ── Valeurs dérivées ──────────────────────────────────────
  const isAdmin = profile?.role === 'admin' && profile.is_active && !profile.is_banned;
  const isCofondateur = (profile?.role === 'cofondateur' || profile?.role === 'admin') && profile.is_active && !profile.is_banned;

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        profile,
        currentUserProfile: profile,
        isAdmin,
        isCofondateur,
        refreshProfile,
        signUp,
        signIn,
        signInWithProvider,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth doit être utilisé dans AuthProvider');
  }
  return context;
}
