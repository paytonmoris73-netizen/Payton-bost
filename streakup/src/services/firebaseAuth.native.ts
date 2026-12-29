import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FirebaseAuth from 'firebase/auth';
import type { FirebaseApp } from 'firebase/app';

// getReactNativePersistence only exists in the React Native build, so it isn't in the shared types.
const { initializeAuth, getReactNativePersistence } = FirebaseAuth as typeof FirebaseAuth & {
  getReactNativePersistence: (storage: unknown) => FirebaseAuth.Persistence;
};

export const authFor = (app: FirebaseApp): FirebaseAuth.Auth =>
  initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
