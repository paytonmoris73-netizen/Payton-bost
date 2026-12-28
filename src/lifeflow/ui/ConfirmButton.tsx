import { useState } from "react";
import { Button } from "./Button";

/** Two-step destructive button: first press asks, second confirms. */
export function ConfirmButton({ label, onConfirm, className = "" }: { label: string; onConfirm: () => void; className?: string }) {
  const [asking, setAsking] = useState(false);
  return asking ? (
    <span className={className} style={{ display: "inline-flex", gap: 8 }}>
      <Button variant="danger" onClick={() => { setAsking(false); onConfirm(); }}>Confirm delete</Button>
      <Button variant="ghost" onClick={() => setAsking(false)}>Cancel</Button>
    </span>
  ) : (
    <Button variant="ghost" icon="trash" className={className} onClick={() => setAsking(true)}>{label}</Button>
  );
}
