import { signOut } from "../data/supabase/client";
import { Button } from "../ui/Button";
import { Glass } from "../ui/Glass";
import { useAuth } from "./useAuth";

/** Settings card that says plainly where the user's data lives. */
export function AccountCard() {
  const auth = useAuth();
  return (
    <Glass aria-labelledby="account-h">
      <h2 className="section-title" id="account-h" style={{ marginBottom: 12 }}>Account</h2>
      {auth.status === "signedIn" ? (
        <>
          <p>Signed in as <strong>{auth.email}</strong>. Your data is saved to your account and private to you.</p>
          <div style={{ marginTop: 12 }}><Button onClick={() => void signOut()}>Sign out</Button></div>
        </>
      ) : (
        <p>
          <strong>Local development mode.</strong> There are no accounts here: everything you add stays in this browser only.
          Connect Supabase (see docs/supabase-setup.md) to turn on sign-in and sync.
        </p>
      )}
    </Glass>
  );
}
