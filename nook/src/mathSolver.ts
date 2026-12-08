/**
 * A small, honest math engine: arithmetic evaluation, linear equations (ax+b=c)
 * and quadratic equations (ax^2+bx+c=0). No LLM involved — these are closed-form
 * algorithms, so results are exact and the steps shown are the real steps.
 * Anything outside this (word problems, geometry proofs, calculus) is NOT
 * guessed at — detectProblem() reports "unsupported" and the caller should hand
 * it to the AI tutor instead of faking a solve.
 */

export interface Step {
  text: string;
  math: string;
}

export interface SolveResult {
  kind: "arithmetic" | "linear" | "quadratic";
  input: string;
  steps: Step[];
  answer: string;
}

/* ---------------- arithmetic: a small recursive-descent evaluator (no eval()) ---------------- */

export function evaluateArithmetic(src: string): number | null {
  const s = src.replace(/[×x]/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
  if (!/^[0-9+\-*/^().]+$/.test(s) || s.length === 0) return null;
  let i = 0;

  function peek(): string {
    return s[i];
  }
  function parseNumber(): number {
    const start = i;
    if (s[i] === "-") i++;
    while (i < s.length && /[0-9.]/.test(s[i])) i++;
    const text = s.slice(start, i);
    if (!text || text === "-") throw new Error("bad number");
    return parseFloat(text);
  }
  function parseAtom(): number {
    if (peek() === "(") {
      i++;
      const v = parseExpr();
      if (peek() !== ")") throw new Error("missing )");
      i++;
      return v;
    }
    if (peek() === "-") {
      i++;
      return -parseAtom();
    }
    return parseNumber();
  }
  function parsePow(): number {
    let left = parseAtom();
    if (peek() === "^") {
      i++;
      const right = parsePow();
      left = Math.pow(left, right);
    }
    return left;
  }
  function parseTerm(): number {
    let left = parsePow();
    while (peek() === "*" || peek() === "/") {
      const op = peek();
      i++;
      const right = parsePow();
      left = op === "*" ? left * right : left / right;
    }
    return left;
  }
  function parseExpr(): number {
    let left = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = peek();
      i++;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  try {
    const v = parseExpr();
    if (i !== s.length || !Number.isFinite(v)) return null;
    return Math.round(v * 1e9) / 1e9;
  } catch {
    return null;
  }
}

/* ---------------- linear: ax + b = c (b and c may be on either side) ---------------- */

interface LinearTerms {
  a: number;
  b: number;
  c: number;
}

/** Parses a single side like "2x + 3" or "-x" or "7" into {a*x + b}. */
function parseLinearSide(side: string): { a: number; b: number } | null {
  const cleaned = side.replace(/\s+/g, "").replace(/-/g, "+-");
  const terms = cleaned.split("+").filter(Boolean);
  let a = 0;
  let b = 0;
  for (const term of terms) {
    const m = term.match(/^(-?\d*\.?\d*)x$/i);
    if (m) {
      const coef = m[1] === "" || m[1] === "-" ? (m[1] === "-" ? -1 : 1) : parseFloat(m[1]);
      a += coef;
      continue;
    }
    const n = term.match(/^-?\d*\.?\d+$/);
    if (n) {
      b += parseFloat(term);
      continue;
    }
    return null; // unsupported term (e.g. x^2, another variable)
  }
  return { a, b };
}

export function parseLinearEquation(input: string): LinearTerms | null {
  if (!/^[^=]+=[^=]+$/.test(input.replace(/\s+/g, ""))) return null;
  const [lhsRaw, rhsRaw] = input.split("=");
  const lhs = parseLinearSide(lhsRaw);
  const rhs = parseLinearSide(rhsRaw);
  if (!lhs || !rhs) return null;
  // Move everything to: (lhs.a - rhs.a) x = (rhs.b - lhs.b)
  const a = lhs.a - rhs.a;
  const c = rhs.b - lhs.b;
  return { a, b: 0, c };
}

export function solveLinear(input: string): SolveResult | null {
  const t = parseLinearEquation(input);
  if (!t || t.a === 0) return null;
  const x = t.c / t.a;
  const steps: Step[] = [
    { text: "Start with the equation.", math: input.trim() },
    { text: `Collect the x terms on one side and the numbers on the other.`, math: `${fmt(t.a)}x = ${fmt(t.c)}` },
    { text: `Divide both sides by ${fmt(t.a)}.`, math: `x = ${fmt(t.c)} / ${fmt(t.a)}` },
  ];
  const rounded = Math.round(x * 1e6) / 1e6;
  steps.push({ text: "Simplify.", math: `x = ${fmt(rounded)}` });
  return { kind: "linear", input, steps, answer: `x = ${fmt(rounded)}` };
}

/* ---------------- quadratic: ax^2 + bx + c = 0 ---------------- */

export function parseQuadratic(input: string): { a: number; b: number; c: number } | null {
  const cleaned = input.replace(/\s+/g, "").toLowerCase();
  const m = cleaned.match(/^([+-]?\d*\.?\d*)x\^2([+-]\d*\.?\d*x)?([+-]\d*\.?\d+)?=0$/);
  if (!m) return null;
  const a = m[1] === "" || m[1] === "-" || m[1] === "+" ? (m[1] === "-" ? -1 : 1) : parseFloat(m[1]);
  let b = 0;
  if (m[2]) {
    const bTerm = m[2].replace("x", "");
    b = bTerm === "+" || bTerm === "" ? 1 : bTerm === "-" ? -1 : parseFloat(bTerm);
  }
  const c = m[3] ? parseFloat(m[3]) : 0;
  if (a === 0) return null;
  return { a, b, c };
}

export function solveQuadratic(input: string): SolveResult | null {
  const q = parseQuadratic(input);
  if (!q) return null;
  const { a, b, c } = q;
  const disc = b * b - 4 * a * c;
  const steps: Step[] = [
    { text: "Start with the equation in standard form.", math: `${fmt(a)}x² + ${fmt(b)}x + ${fmt(c)} = 0` },
    { text: "Apply the quadratic formula.", math: "x = (-b ± √(b² - 4ac)) / 2a" },
    { text: "Compute the discriminant, b² - 4ac.", math: `${fmt(b)}² - 4(${fmt(a)})(${fmt(c)}) = ${fmt(disc)}` },
  ];
  if (disc < 0) {
    steps.push({ text: "The discriminant is negative, so there are no real roots.", math: `√(${fmt(disc)}) is not a real number` });
    return { kind: "quadratic", input, steps, answer: "No real solutions" };
  }
  const sqrtDisc = Math.sqrt(disc);
  const x1 = (-b + sqrtDisc) / (2 * a);
  const x2 = (-b - sqrtDisc) / (2 * a);
  steps.push({ text: "Take the square root and solve both signs.", math: `x = (${fmt(-b)} ± ${fmt(sqrtDisc)}) / ${fmt(2 * a)}` });
  if (Math.abs(x1 - x2) < 1e-9) {
    steps.push({ text: "Both signs give the same value: one repeated root.", math: `x = ${fmt(round(x1))}` });
    return { kind: "quadratic", input, steps, answer: `x = ${fmt(round(x1))}` };
  }
  steps.push({ text: "Simplify both roots.", math: `x = ${fmt(round(x1))}  or  x = ${fmt(round(x2))}` });
  return { kind: "quadratic", input, steps, answer: `x = ${fmt(round(x1))} or x = ${fmt(round(x2))}` };
}

function round(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}
function fmt(n: number): string {
  const r = Math.round(n * 1e6) / 1e6;
  return Number.isInteger(r) ? String(r) : r.toFixed(Math.min(4, (r.toString().split(".")[1] || "").length)).replace(/0+$/, "").replace(/\.$/, "");
}

/* ---------------- classify + solve a single detected problem line ---------------- */

export type ProblemKind = "arithmetic" | "linear" | "quadratic" | "unsupported";

export function detectAndSolve(raw: string): SolveResult | { kind: "unsupported"; input: string } {
  const input = raw.trim();
  if (!input) return { kind: "unsupported", input };
  if (/x\^2/.test(input.toLowerCase().replace(/\s+/g, ""))) {
    const q = solveQuadratic(input);
    if (q) return q;
  }
  if (/[a-z]/i.test(input) && input.includes("=")) {
    const l = solveLinear(input);
    if (l) return l;
  }
  if (!/[a-z]/i.test(input) && /^[0-9+\-*/^().\s=]+$/.test(input)) {
    const withoutEquals = input.includes("=") ? input.split("=")[0] : input;
    const v = evaluateArithmetic(withoutEquals);
    if (v !== null) {
      return {
        kind: "arithmetic",
        input,
        steps: [
          { text: "Evaluate the expression following order of operations (PEMDAS).", math: withoutEquals.trim() },
          { text: "Result.", math: `${fmt(v)}` },
        ],
        answer: fmt(v),
      };
    }
  }
  return { kind: "unsupported", input };
}
