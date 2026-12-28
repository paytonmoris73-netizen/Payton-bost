import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

interface Shared {
  label: string;
  error?: string | null;
  hint?: string;
  className?: string;
}

function Wrapper({ id, label, error, hint, className, children }: Shared & { id: string; children: ReactNode }) {
  return (
    <div className={`field ${className ?? ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <span className="field-hint" id={`${id}-hint`}>{hint}</span>}
      {error && <span className="field-error" id={`${id}-err`} role="alert">{error}</span>}
    </div>
  );
}

const describe = (id: string, error?: string | null, hint?: string) =>
  error ? `${id}-err` : hint ? `${id}-hint` : undefined;

export function TextField({ label, error, hint, className, ...rest }: Shared & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} className={className}>
      <input id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={describe(id, error, hint)} {...rest} />
    </Wrapper>
  );
}

export function TextArea({ label, error, hint, className, ...rest }: Shared & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} className={className}>
      <textarea id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={describe(id, error, hint)} {...rest} />
    </Wrapper>
  );
}

export function SelectField({ label, error, hint, className, children, ...rest }: Shared & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} className={className}>
      <select id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={describe(id, error, hint)} {...rest}>
        {children}
      </select>
    </Wrapper>
  );
}
