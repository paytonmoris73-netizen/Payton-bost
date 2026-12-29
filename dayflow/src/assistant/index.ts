import { localProvider } from './local';
import type { AssistantProvider } from './types';

/** Swap the provider here to add an external one later. Keys must live on a server, never in the app. */
export const assistant: AssistantProvider = localProvider;
