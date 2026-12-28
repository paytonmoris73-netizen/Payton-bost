import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, deleteDoc, doc, getDocsFromServer, onSnapshot, setDoc } from 'firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useState, type Context, type ReactNode } from 'react';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/logic/validation';
import { firebase } from '@/services/firebase';
import { Outbox, overlay, type Entry } from '@/services/outbox';
import type { CollectionName, Collections } from '@/types';
import { profileKey, useSession } from './session';

const NAMES: CollectionName[] = ['events', 'tasks', 'notes', 'routines'];
const cacheKey = (uid: string, name: CollectionName) => `dayflow:cache:${uid}:${name}`;
const outboxKey = (uid: string) => `dayflow:outbox:${uid}`;

interface Slice<N extends CollectionName> {
  items: Collections[N][];
  ready: boolean;
}

// One context per collection, so editing a note doesn't re-render the calendar.
const contexts = Object.fromEntries(NAMES.map((n) => [n, createContext<Slice<CollectionName>>({ items: [], ready: false })])) as {
  [N in CollectionName]: Context<Slice<N>>;
};

interface Actions {
  save: <N extends CollectionName>(name: N, item: Collections[N]) => void;
  remove: (name: CollectionName, id: string) => void;
  newId: () => string;
  /** Deletes everything this user owns. Needs a connection. */
  eraseAll: () => Promise<void>;
  exportAll: () => Promise<string>;
}

const ActionsCtx = createContext<Actions | null>(null);
const SyncCtx = createContext({ pending: 0, offline: false });

export const useData = <N extends CollectionName>(name: N): Slice<N> => useContext(contexts[name] as Context<Slice<N>>);
export const useActions = () => useContext(ActionsCtx)!;
export const useSync = () => useContext(SyncCtx);

function CollectionProvider({ name, uid, pending, onCache, children }: {
  name: CollectionName;
  uid: string;
  pending: Entry[];
  onCache: (name: CollectionName, fromCache: boolean) => void;
  children: ReactNode;
}) {
  const toast = useToast();
  const [base, setBase] = useState<Collections[CollectionName][]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!firebase) return;
    let live = true;
    let fromServer = false;
    void AsyncStorage.getItem(cacheKey(uid, name)).then((raw) => {
      if (!live || fromServer) return;
      if (raw) {
        setBase(JSON.parse(raw));
        setReady(true);
      }
    });
    // Offline with nothing cached: show the empty state instead of loading forever.
    const timer = setTimeout(() => setReady(true), 4000);
    const stop = onSnapshot(
      collection(firebase.db, 'users', uid, name),
      { includeMetadataChanges: true },
      (snap) => {
        onCache(name, snap.metadata.fromCache);
        // Cache-only snapshots can be partial; unsent writes come from the outbox instead.
        if (snap.metadata.fromCache) return;
        fromServer = true;
        const items = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Collections[CollectionName]);
        setBase(items);
        setReady(true);
        void AsyncStorage.setItem(cacheKey(uid, name), JSON.stringify(items));
      },
      (e) => {
        setReady(true);
        toast(errorMessage(e));
      },
    );
    return () => {
      live = false;
      clearTimeout(timer);
      stop();
    };
  }, [name, uid, onCache, toast]);

  const items = useMemo(() => overlay(base, pending, name), [base, pending, name]);
  const value = useMemo(() => ({ items, ready }), [items, ready]);
  const Ctx = contexts[name] as Context<Slice<CollectionName>>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const uid = useSession().user!.uid;
  const toast = useToast();
  const [pending, setPending] = useState<Entry[]>([]);
  const [cached, setCached] = useState<Partial<Record<CollectionName, boolean>>>({});
  const [offline, setOffline] = useState(false);

  const outbox = useMemo(
    () =>
      new Outbox(
        AsyncStorage,
        outboxKey(uid),
        ({ path, data }) => {
          const ref = doc(firebase!.db, `users/${uid}/${path}`);
          return data ? setDoc(ref, data) : deleteDoc(ref);
        },
        (e) => toast(`Not saved: ${errorMessage(e)}`),
      ),
    [uid, toast],
  );

  useEffect(() => {
    const stop = outbox.subscribe(() => setPending(outbox.pending()));
    void outbox.replay();
    return stop;
  }, [outbox]);

  const onCache = useMemo(
    () => (name: CollectionName, fromCache: boolean) =>
      setCached((c) => (c[name] === fromCache ? c : { ...c, [name]: fromCache })),
    [],
  );

  // Only call it offline if cache-only persists; a cold start is briefly cached too.
  const anyCached = NAMES.some((n) => cached[n] !== false);
  useEffect(() => {
    if (!anyCached) return setOffline(false);
    const t = setTimeout(() => setOffline(true), 4000);
    return () => clearTimeout(t);
  }, [anyCached]);

  const actions = useMemo<Actions>(() => {
    const col = (name: CollectionName) => collection(firebase!.db, 'users', uid, name);
    return {
      save: (name, { id, ...data }) => void outbox.write(`${name}/${id}`, data),
      remove: (name, id) => void outbox.write(`${name}/${id}`, null),
      newId: () => doc(col('tasks')).id,
      eraseAll: async () => {
        for (const name of NAMES) {
          const snap = await getDocsFromServer(col(name));
          await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
        }
        await deleteDoc(doc(firebase!.db, 'users', uid));
        await Promise.all([outboxKey(uid), profileKey(uid), ...NAMES.map((n) => cacheKey(uid, n))].map((k) => AsyncStorage.removeItem(k)));
      },
      exportAll: async () => {
        const out: Record<string, unknown[]> = {};
        for (const name of NAMES) {
          const snap = await getDocsFromServer(col(name));
          out[name] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        }
        return JSON.stringify(out, null, 2);
      },
    };
  }, [uid, outbox]);

  const sync = useMemo(() => ({ pending: pending.length, offline }), [pending.length, offline]);

  return (
    <ActionsCtx.Provider value={actions}>
      <SyncCtx.Provider value={sync}>
        {NAMES.reduceRight<ReactNode>(
          (inner, name) => (
            <CollectionProvider key={`${uid}:${name}`} name={name} uid={uid} pending={pending} onCache={onCache}>
              {inner}
            </CollectionProvider>
          ),
          children,
        )}
      </SyncCtx.Provider>
    </ActionsCtx.Provider>
  );
}

/** Removes readable copies of the user's data from the device; unsent writes are kept. */
export async function clearLocalCache(uid: string) {
  await Promise.all([profileKey(uid), ...NAMES.map((n) => cacheKey(uid, n))].map((k) => AsyncStorage.removeItem(k)));
}
