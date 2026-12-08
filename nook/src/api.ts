/**
 * Calls the server tutor (api/tutor.ts, a Vercel function backed by Claude).
 * Throws on any failure — callers must fall back to the offline engine; this
 * module never fabricates a reply of its own.
 */
export interface TutorApiMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TutorApiContext {
  mode: string;
  personality: string;
  subject: string;
  topic: string | null;
  noteText?: string;
  grade?: string;
  explanationStyle?: string;
}

export async function callTutorApi(messages: TutorApiMessage[], context: TutorApiContext): Promise<string> {
  const res = await fetch("/api/tutor", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages, context }),
  });
  if (!res.ok) {
    let msg = `Server tutor unavailable (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) msg = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  const body = await res.json();
  if (!body?.text) throw new Error("Empty response from server tutor");
  return body.text as string;
}
