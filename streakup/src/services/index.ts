import type { Circle } from '@/domain/types';
import { emulatorHost, firebaseConfig } from './config';
import { createDemoBackend } from './demo';
import { createFirebaseBackend } from './firebase';
import type { Backend } from './types';

let instance: Backend | null = null;

/** The single switch between the demo data layer and Firebase. */
export const backend = (readCircles: () => Circle[]): Backend =>
  (instance ??= firebaseConfig
    ? createFirebaseBackend(firebaseConfig, emulatorHost)
    : createDemoBackend(readCircles));
