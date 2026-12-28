import { useEffect, useState } from "react";
import { supabase } from "../data/supabase/client";

export type AuthState =
  | { status: "local" } // Supabase not configured: local development mode
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "signedIn"; email: string };

/** Who is using the app. "local" means local development mode: no accounts, data stays in this browser. */
export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>(supabase ? { status: "loading" } : { status: "local" });
  useEffect(() => {
    if (!supabase) return;
    const apply = (email: string | null | undefined, signedIn: boolean) =>
      setState(signedIn ? { status: "signedIn", email: email ?? "" } : { status: "signedOut" });
    void supabase.auth.getSession().then(({ data }) => apply(data.session?.user.email, Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => apply(session?.user.email, Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);
  return state;
}
