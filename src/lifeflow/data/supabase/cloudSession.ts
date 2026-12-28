import { getSnapshot, replaceState, reportStorageError, setSyncHook } from "../store";
import type { AppData } from "../types";
import { emptyData } from "../validate";
import { supabase } from "./client";
import { cloudIsEmpty, cloudLoad, cloudPush } from "./cloudSync";

/**
 * Connects the local data layer to Supabase once a user is signed in. Does nothing in local
 * development mode (no Supabase settings). Call once at startup.
 *
 * - First sign-in with an empty cloud account: this browser's data is uploaded.
 * - Otherwise the cloud copy replaces the local one.
 * - After that every local change is pushed in order; failures show in the app's storage banner.
 * - Signing out clears local data so the next person on this browser never sees (or uploads) it.
 */
export function startCloudSync() {
  if (!supabase) return;
  let currentUser: string | null = null;
  let queue: Promise<void> = Promise.resolve();

  const push = (prev: AppData, next: AppData) => {
    queue = queue
      .then(() => cloudPush(prev, next))
      .then(() => reportStorageError(null))
      .catch((e: unknown) =>
        reportStorageError(`Your changes could not be saved to your account (${e instanceof Error ? e.message : "unknown error"}). They are kept in this browser for now.`),
      );
  };

  supabase.auth.onAuthStateChange((_event, session) => {
    const userId = session?.user.id ?? null;
    if (userId === currentUser) return; // token refresh etc.
    currentUser = userId;
    setSyncHook(null);
    if (!userId) {
      replaceState(emptyData());
      return;
    }
    void (async () => {
      try {
        const local = getSnapshot();
        if (await cloudIsEmpty()) {
          await cloudPush(emptyData(), local);
        } else {
          replaceState(await cloudLoad());
        }
        if (currentUser === userId) setSyncHook(push);
      } catch (e) {
        reportStorageError(`Could not reach your account (${e instanceof Error ? e.message : "unknown error"}). Working offline in this browser.`);
      }
    })();
  });
}
