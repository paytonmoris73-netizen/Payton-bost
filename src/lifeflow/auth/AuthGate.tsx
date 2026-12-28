import type { ReactNode } from "react";
import { Backdrop } from "../ui/Backdrop";
import { SignIn } from "./SignIn";
import { useAuth } from "./useAuth";

/** Shows the app, or the sign-in screen when Supabase is configured and nobody is signed in. Local dev mode skips it. */
export function AuthGate({ children }: { children: ReactNode }) {
  const auth = useAuth();
  if (auth.status === "local" || auth.status === "signedIn") return <>{children}</>;
  return (
    <>
      <Backdrop />
      {auth.status === "signedOut" ? <SignIn /> : <div className="auth-screen" role="status" aria-live="polite">Loading…</div>}
    </>
  );
}
