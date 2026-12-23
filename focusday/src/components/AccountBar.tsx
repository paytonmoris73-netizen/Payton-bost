import { useState } from "react";
import { openPortal, type Me } from "../api";

interface Props {
  me: Me;
  onUpgrade: () => void;
  onLogout: () => void;
  onReminders: () => void;
}

export default function AccountBar({ me, onUpgrade, onLogout, onReminders }: Props) {
  const [busy, setBusy] = useState(false);
  if (!me.user) return null;
  const { user, limits } = me;
  const left = limits ? Math.max(0, limits.plan.max - limits.plan.used) : null;

  async function manage() {
    setBusy(true);
    try {
      window.location.href = await openPortal();
    } catch {
      setBusy(false);
    }
  }

  return (
    <div className="account">
      <span className={`tier ${user.pro ? "pro" : ""}`}>{user.pro ? "Pro" : "Free"}</span>
      <span className="muted small email" title={user.email}>
        {user.email}
      </span>
      {!user.pro && left !== null && (
        <span className="muted small quota">
          · {left} plan{left === 1 ? "" : "s"} left today
        </span>
      )}
      <span className="spacer" />
      {!user.pro && me.billing.enabled && (
        <button className="link inline" onClick={onUpgrade}>
          Upgrade
        </button>
      )}
      {user.hasBilling && (
        <button className="link inline" onClick={manage} disabled={busy}>
          Billing
        </button>
      )}
      <button className="link inline" onClick={onReminders}>
        Reminders
      </button>
      <button className="link inline" onClick={onLogout}>
        Sign out
      </button>
    </div>
  );
}
