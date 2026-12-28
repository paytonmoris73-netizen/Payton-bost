import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';

// Expo inlines EXPO_PUBLIC_* only when referenced literally.
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};

export const emulatorHost = process.env.EXPO_PUBLIC_EMULATOR_HOST || null;

export const missingConfig = (
  [
    ['EXPO_PUBLIC_FIREBASE_API_KEY', config.apiKey],
    ['EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN', config.authDomain],
    ['EXPO_PUBLIC_FIREBASE_PROJECT_ID', config.projectId],
    ['EXPO_PUBLIC_FIREBASE_APP_ID', config.appId],
  ] as const
)
  .filter(([, value]) => !value)
  .map(([name]) => name);

function create(): { auth: firebaseAuth.Auth; db: Firestore } | null {
  if (missingConfig.length) return null;
  const fresh = getApps().length === 0;
  const app = getApps()[0] ?? initializeApp(config);

  let auth: firebaseAuth.Auth;
  if (Platform.OS === 'web' || !fresh) {
    auth = firebaseAuth.getAuth(app);
  } else {
    // Exported only by the React Native build of firebase/auth, so it is absent from the web types.
    const { getReactNativePersistence } = firebaseAuth as unknown as {
      getReactNativePersistence: (storage: typeof AsyncStorage) => firebaseAuth.Persistence;
    };
    auth = firebaseAuth.initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  }
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });

  if (emulatorHost && fresh) {
    firebaseAuth.connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, emulatorHost, 8080);
  }
  return { auth, db };
}

export const firebase = create();
