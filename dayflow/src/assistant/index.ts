import AsyncStorage from '@react-native-async-storage/async-storage';
import { toKey } from '../logic/dates';
import { firebase } from '../services/firebase';
import { answer } from './engine';
import { askRemote, type RemoteConfig } from './remote';
import type { AssistantProvider, Reply, Context, Awaiting } from './types';

export const assistantName = 'On-device assistant';

export const localProvider: AssistantProvider = {
  name: assistantName,
  disclosure: 'Rule-based and private: it runs on your device, sends nothing anywhere and costs nothing. It is not an AI language model.',
  available: async () => true,
  respond: async (message, context, awaiting) => answer(message, context, awaiting),
};

const url = process.env.EXPO_PUBLIC_ASSISTANT_URL;
export const externalConfigured = !!url;

function remoteConfig(uid: string): RemoteConfig {
  const key = () => `dayflow:ai-usage:${uid}:${toKey(new Date())}`;
  const usedToday = async () => Number((await AsyncStorage.getItem(key())) ?? 0);
  return {
    url: url!,
    token: () => firebase!.auth.currentUser!.getIdToken(),
    usedToday,
    countUse: async () => AsyncStorage.setItem(key(), String((await usedToday()) + 1)),
  };
}

/** On-device first. An external provider, if configured and allowed, only gets what that can't handle. */
export async function respond(message: string, context: Context, awaiting?: Awaiting | null): Promise<Reply> {
  const local = await localProvider.respond(message, context, awaiting);
  if (!local.unsupported || !url || !context.settings.external) return local;
  return askRemote(message, remoteConfig(context.uid));
}
