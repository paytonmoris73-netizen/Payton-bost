export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

/** Human wording for Firebase error codes; never leaks which emails exist. */
export function errorMessage(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'That email and password don’t match.',
    'auth/wrong-password': 'That email and password don’t match.',
    'auth/user-not-found': 'That email and password don’t match.',
    'auth/email-already-in-use': 'An account already exists for that email. Try signing in.',
    'auth/weak-password': 'Use a password with at least 8 characters.',
    'auth/invalid-email': 'That email address looks incomplete.',
    'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
    'auth/network-request-failed': 'You appear to be offline. Check your connection.',
    'auth/popup-closed-by-user': 'Google sign-in was cancelled.',
    'auth/operation-not-allowed': 'This sign-in method isn’t enabled in your Firebase project.',
    'permission-denied': 'The server refused that change.',
    unavailable: 'You appear to be offline. Check your connection.',
  };
  return map[code] ?? (e instanceof Error ? e.message : 'Something went wrong.');
}
