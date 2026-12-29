import type { PlannedNotification } from '@/domain/reminders';

// The web build doesn't schedule notifications; the settings screen says so.
export const notificationsSupported = false;
export const requestPermission = async (): Promise<boolean> => false;
export const schedule = async (_plan: PlannedNotification[]) => {};
export const notifyNow = async (_title: string, _body: string) => {};
