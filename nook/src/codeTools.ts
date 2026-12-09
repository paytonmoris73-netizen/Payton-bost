/**
 * Lightweight static checks for pasted code — bracket/quote balance and a
 * handful of high-confidence syntax smells. This is NOT a real parser or
 * interpreter: it never claims code "works" or "runs", only flags concrete
 * mismatches it can actually point to a line for.
 */
export interface CodeIssue {
  note: string;
}

const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const CLOSERS = new Set(Object.values(PAIRS));

export function checkCodeBalance(code: string): CodeIssue[] {
  const issues: CodeIssue[] = [];
  const stack: { ch: string; line: number }[] = [];
  let inString: string | null = null;
  const lines = code.split("\n");

  outer: for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inString) {
        if (ch === inString && line[i - 1] !== "\\") inString = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") {
        inString = ch;
        continue;
      }
      if (ch === "#" || (ch === "/" && line[i + 1] === "/")) break; // rest of line is a comment
      if (PAIRS[ch]) {
        stack.push({ ch, line: lineIdx + 1 });
      } else if (CLOSERS.has(ch)) {
        const top = stack.pop();
        if (!top || PAIRS[top.ch] !== ch) {
          issues.push({ note: `Unmatched "${ch}" on line ${lineIdx + 1} — check the brackets around there.` });
          break outer;
        }
      }
    }
  }
  for (const unclosed of stack) {
    issues.push({ note: `"${unclosed.ch}" opened on line ${unclosed.line} is never closed.` });
  }
  if (inString) {
    issues.push({ note: `A ${inString === '"' ? "double-quoted" : inString === "'" ? "single-quoted" : "template"} string looks unterminated.` });
  }
  return issues;
}

/** A few common, high-confidence smells — bounded and explicit so it never reads as a full linter's verdict. */
export function checkCommonMistakes(code: string): CodeIssue[] {
  const issues: CodeIssue[] = [];
  const isPython = /^\s*(def |import |elif |print\()/m.test(code);
  code.split("\n").forEach((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    if (isPython && /^(def |class |if |elif |else\b|for |while |try\b|except|with )/.test(trimmed) && !trimmed.endsWith(":") && !trimmed.endsWith("\\")) {
      issues.push({ note: `Line ${i + 1}: this looks like it's missing a trailing colon — "${trimmed}".` });
    }
    if (isPython && /==\s*(None|True|False)\b/.test(trimmed)) {
      issues.push({ note: `Line ${i + 1}: Python convention is "is" (not "==") when comparing to None/True/False.` });
    }
    if (!isPython && /\bfunction\s+\w+\s*\([^)]*\)\s*$/.test(trimmed)) {
      issues.push({ note: `Line ${i + 1}: function declaration with nothing after it — check the next line opens the "{" body.` });
    }
  });
  return issues.slice(0, 8);
}

export function extractCodeBlock(message: string): { code: string; lang: string | null } | null {
  const m = message.match(/```(\w+)?\n?([\s\S]*?)```/);
  if (m && m[2].trim()) return { code: m[2], lang: m[1] ?? null };
  return null;
}
