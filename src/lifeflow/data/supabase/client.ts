import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client. Only the public URL and anon key belong here; they are
 * safe to ship because row-level security protects the data. The service-role key
 * must never be put in a VITE_ variable.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** False means "local development mode": data stays in this browser's localStorage. */
export const cloudEnabled = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = cloudEnabled ? createClient(url!, anonKey!) : null;

export const signInWithEmail = (email: string, password: string) =>
  supabase!.auth.signInWithPassword({ email, password });

export const signUpWithEmail = (email: string, password: string) =>
  supabase!.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });

export const signInWithGoogle = () =>
  supabase!.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });

export const signOut = () => supabase!.auth.signOut();

/** Headers for calling our own Express API as the signed-in user. */
export async function authHeaders(): Promise<Record<string, string>> {
  if (!supabase) return {};
  const { data } = await supabase.auth.getSession();
  return data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {};
}

export const sendPasswordReset = (email: string) =>
  supabase!.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
