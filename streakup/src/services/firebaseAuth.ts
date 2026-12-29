import { getAuth, type Auth } from 'firebase/auth';
import type { FirebaseApp } from 'firebase/app';

// Web keeps the session in IndexedDB by default. Native uses firebaseAuth.native.ts.
export const authFor = (app: FirebaseApp): Auth => getAuth(app);
