import AsyncStorage from '@react-native-async-storage/async-storage';
import { arrayRemove, collection, deleteDoc, deleteField, doc, getDocsFromServer, limit, onSnapshot, orderBy, query, updateDoc, where, type Query } from 'firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useState, type Context, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useToast } from '@/components/ui/Toast';
import type { Doc } from '@/logic/merge';
import { errorMessage } from '@/logic/validation';
import { firebase } from '@/services/firebase';
import { Outbox, overlay, type Entry } from '@/services/outbox';
import { send } from '@/services/sync';
import type { Chat, CollectionName, Collections, Notice, SharedList } from '@/types';
import { profileKey, useSession } from './session';
import { planKey } from './usePlanState';

const NAMES: Exclude<CollectionName, 'chats'>[] = ['events', 'tasks', 'notes', 'routines', 'reminders', 'projects', 'notifications'];
type SliceName = CollectionName | 'lists';
type EagerName = Exclude<SliceName, 'chats'>;
// Conversations are read only when the assistant is opened, so they aren't in NAMES.
const SLICES: EagerName[] = [...NAMES, 'lists'];
const OWNED: CollectionName[] = [...NAMES, 'chats'];
const cacheKey = (uid: string, name: SliceName) => `dayflow:cache:${uid}:${name}`;
const outboxKey = (uid: string) => `dayflow:outbox:${uid}`;
const searchKey = (uid: string) => `dayflow:searches:${uid}`;
export const HISTORY_LIMIT = 100;

type Item<N extends SliceName> = N extends CollectionName ? Collections[N] : SharedList;
interface Slice<T> { items: T[]; ready: boolean }

// One context per collection, so editing a note doesn't re-render the calendar.
const contexts = Object.fromEntries(SLICES.map((n) => [n, createContext<Slice<{ id: string }>>({ items: [], ready: false })])) as Record<EagerName, Context<Slice<{ id: string }>>>;

interface Actions {
  save: <N extends CollectionName>(name: N, item: Collections[N]) => void;
  remove: (name: CollectionName, id: string) => void;
  saveList: (list: SharedList) => void;
  removeList: (id: string) => void;
  newId: () => string;
  /** Deletes everything this user owns. Needs a connection. */
  eraseAll: () => Promise<void>;
  /** Deletes every conversation, including ones not loaded. Needs a connection. */
  clearChats: () => Promise<void>;
  exportAll: () => Promise<string>;
}

const ActionsCtx = createContext<Actions | null>(null);
const StoreCtx = createContext<{ uid: string; store: Store; pending: Entry[]; failed: Set<string> } | null>(null);
const SyncCtx = createContext({ pending: 0, offline: false });

export const useData = <N extends EagerName>(name: N) => useContext(contexts[name]) as unknown as Slice<Item<N>>;
export const useActions = () => useContext(ActionsCtx)!;
export const useSync = () => useContext(SyncCtx);

/** Server copies keyed by collection path, shared by the listeners and the write queue. */
class Store {
  private data = new Map<string, { id: string }[]>();
  private listeners = new Set<() => void>();
  /** Single documents being viewed that may be older than the loaded page. */
  private pinned = new Map<string, { id: string }>();
  get = (name: SliceName) => this.data.get(name) ?? EMPTY;
  find = (name: SliceName, id: string) => this.get(name).find((x) => x.id === id) ?? this.pinned.get(`${name}/${id}`);
  pin(name: SliceName, item: { id: string }) {
    this.pinned.set(`${name}/${item.id}`, item);
  }
  set(name: SliceName, items: { id: string }[]) {
    this.data.set(name, items);
    this.listeners.forEach((l) => l());
  }
  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  };
}
const EMPTY: { id: string }[] = [];

const nameOf = (path: string): SliceName => (path.startsWith('lists/') ? 'lists' : (path.split('/')[2] as CollectionName));

function CollectionProvider({ name, uid, store, pending, onCache, children }: {
  name: EagerName; uid: string; store: Store; pending: Entry[];
  onCache: (name: SliceName, fromCache: boolean) => void; children: ReactNode;
}) {
  const toast = useToast();
  const [base, setBase] = useState(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => store.subscribe(() => setBase(store.get(name))), [store, name]);

  useEffect(() => {
    if (!firebase) return;
    let live = true;
    let fromServer = false;
    void AsyncStorage.getItem(cacheKey(uid, name)).then((raw) => {
      if (!live || fromServer || !raw) return;
      store.set(name, JSON.parse(raw));
      setReady(true);
    });
    // Offline with nothing cached: show the empty state instead of loading forever.
    const timer = setTimeout(() => setReady(true), 4000);
    let source: Query = name === 'lists'
      ? query(collection(firebase.db, 'lists'), where('members', 'array-contains', uid))
      : collection(firebase.db, 'users', uid, name);
    if (name === 'notifications') source = query(source, orderBy('at', 'desc'), limit(HISTORY_LIMIT));
    const stop = onSnapshot(
      source,
      { includeMetadataChanges: true },
      (snap) => {
        onCache(name, snap.metadata.fromCache);
        // Cache-only snapshots can be partial; unsent changes come from the queue instead.
        if (snap.metadata.fromCache) return;
        fromServer = true;
        const items = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
        store.set(name, items);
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
  }, [name, uid, store, onCache, toast]);

  const items = useMemo(() => overlay(base, pending, name === 'lists' ? 'lists/' : `users/${uid}/${name}/`), [base, pending, name, uid]);
  const value = useMemo(() => ({ items, ready }), [items, ready]);
  const Ctx = contexts[name as EagerName];
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const uid = useSession().user!.uid;
  const toast = useToast();
  const [pending, setPending] = useState<Entry[]>([]);
  const [cached, setCached] = useState<Partial<Record<SliceName, boolean>>>({});
  const [offline, setOffline] = useState(false);
  const store = useMemo(() => new Store(), [uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const outbox = useMemo(() => {
    const box: Outbox = new Outbox(
      AsyncStorage,
      outboxKey(uid),
      {
        send,
        committed: ({ path, data }, result) => {
          // Show the saved version at once instead of waiting for the listener.
          const name = nameOf(path);
          const id = path.slice(path.lastIndexOf('/') + 1);
          const rest = store.get(name).filter((x) => x.id !== id);
          store.set(name, result.data ? [...rest, { ...result.data, id }] : rest);
          // A conversation edited on two devices just merges its messages.
          if (!result.conflicts.length || name === 'chats') return;
          const title = String(data?.title ?? result.data?.title ?? 'An item');
          toast(`“${title}” was also changed elsewhere. Kept the newer version.`);
          // Never lose written text: keep my version of a note as a second copy.
          if (name === 'notes' && data) {
            const copy = `users/${uid}/notes/${doc(collection(firebase!.db, 'users', uid, 'notes')).id}`;
            void box.write(copy, { ...data, title: `${title} (your offline copy)`.slice(0, 200) }, null);
          }
          const notice: Omit<Notice, 'id'> = { kind: 'sync', sourceId: id, title: 'Sync conflict', body: `“${title}” was changed elsewhere first, so that version was kept.`.slice(0, 300), at: Date.now(), read: false };
          void box.write(`users/${uid}/notifications/conflict-${id}-${Date.now()}`, notice as unknown as Doc, null);
        },
        rejected: (_entry, e) => toast(`Not saved: ${errorMessage(e)}`),
      },
      // Entries queued by the previous release used paths relative to the user.
      (p) => (p.startsWith('users/') || p.startsWith('lists/') ? p : `users/${uid}/${p}`),
    );
    return box;
  }, [uid, store, toast]);

  useEffect(() => {
    const stopListening = outbox.subscribe(() => setPending(outbox.pending()));
    outbox.start();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void outbox.flush());
    return () => {
      stopListening();
      sub.remove();
      outbox.stop();
    };
  }, [outbox]);

  const onCache = useMemo(
    () => (name: SliceName, fromCache: boolean) => setCached((c) => (c[name] === fromCache ? c : { ...c, [name]: fromCache })),
    [],
  );

  // Only call it offline if cache-only persists; a cold start is briefly cached too.
  const anyCached = SLICES.some((n) => cached[n] !== false);
  useEffect(() => {
    if (!anyCached) {
      setOffline(false);
      void outbox.flush();
      return;
    }
    const t = setTimeout(() => setOffline(true), 4000);
    return () => clearTimeout(t);
  }, [anyCached, outbox]);

  const actions = useMemo<Actions>(() => {
    const db = () => firebase!.db;
    const path = (name: CollectionName, id: string) => `users/${uid}/${name}/${id}`;
    const current = (name: SliceName, p: string, id: string): Doc | null => {
      const queued = outbox.pending().find((e) => e.path === p);
      if (queued) return queued.data;
      const found = store.find(name, id);
      if (!found) return null;
      const { id: _id, ...data } = found;
      return data;
    };
    const write = (name: SliceName, p: string, id: string, data: Doc | null) => void outbox.write(p, data, current(name, p, id));
    const ownedDocs = async () => {
      const own = await Promise.all(OWNED.map(async (n) => [n, await getDocsFromServer(collection(db(), 'users', uid, n))] as const));
      const lists = await getDocsFromServer(query(collection(db(), 'lists'), where('members', 'array-contains', uid)));
      return { own, lists };
    };
    return {
      save: (name, { id, ...data }) => write(name, path(name, id), id, data as unknown as Doc),
      remove: (name, id) => write(name, path(name, id), id, null),
      saveList: ({ id, ...data }) => write('lists', `lists/${id}`, id, data as unknown as Doc),
      removeList: (id) => write('lists', `lists/${id}`, id, null),
      newId: () => doc(collection(db(), 'users', uid, 'tasks')).id,
      clearChats: async () => {
        const all = await getDocsFromServer(collection(db(), 'users', uid, 'chats'));
        await Promise.all(all.docs.map((d) => deleteDoc(d.ref)));
        outbox.drop(`users/${uid}/chats/`);
        store.set('chats', []);
        await AsyncStorage.removeItem(cacheKey(uid, 'chats'));
      },
      eraseAll: async () => {
        const { own, lists } = await ownedDocs();
        for (const [, snap] of own) await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
        for (const d of lists.docs) {
          if (d.data().ownerId === uid) await deleteDoc(d.ref);
          else await updateDoc(d.ref, { members: arrayRemove(uid), [`roles.${uid}`]: deleteField(), [`names.${uid}`]: deleteField() });
        }
        const sent = await getDocsFromServer(query(collection(db(), 'invites'), where('fromId', '==', uid)));
        await Promise.all(sent.docs.map((d) => deleteDoc(d.ref)));
        // Invitations addressed to me are only visible once my email is verified.
        const me = firebase!.auth.currentUser;
        if (me?.emailVerified) {
          const got = await getDocsFromServer(query(collection(db(), 'invites'), where('to', '==', me.email!.toLowerCase())));
          await Promise.all(got.docs.map((d) => deleteDoc(d.ref)));
        }
        await deleteDoc(doc(db(), 'users', uid, 'metrics', 'usage'));
        await deleteDoc(doc(db(), 'entitlements', uid));
        await deleteDoc(doc(db(), 'users', uid));
        await clearLocalCache(uid);
        await AsyncStorage.removeItem(outboxKey(uid));
        await AsyncStorage.removeItem(`dayflow:outbox-profile:${uid}`);
      },
      exportAll: async () => {
        const { own, lists } = await ownedDocs();
        const out: Record<string, unknown[]> = {};
        for (const [name, snap] of own) out[name] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        out.lists = lists.docs.map((d) => ({ id: d.id, ...d.data() }));
        return JSON.stringify(out, null, 2);
      },
    };
  }, [uid, outbox, store]);

  const sync = useMemo(() => ({ pending: pending.length, offline }), [pending.length, offline]);

  const access = useMemo(() => ({ uid, store, pending, failed: outbox.failed }), [uid, store, pending, outbox]);

  return (
    <StoreCtx.Provider value={access}>
    <ActionsCtx.Provider value={actions}>
      <SyncCtx.Provider value={sync}>
        {SLICES.reduceRight<ReactNode>(
          (inner, name) => (
            <CollectionProvider key={`${uid}:${name}`} name={name} uid={uid} store={store} pending={pending} onCache={onCache}>
              {inner}
            </CollectionProvider>
          ),
          children,
        )}
      </SyncCtx.Provider>
    </ActionsCtx.Provider>
    </StoreCtx.Provider>
  );
}

/** Which saved documents are still waiting for the server, or were refused. */
export function useWriteStatus() {
  const { uid, pending, failed } = useContext(StoreCtx)!;
  return useMemo(() => {
    const waiting = new Set(pending.map((e) => e.path));
    const path = (name: CollectionName | 'lists', id: string) => (name === 'lists' ? `lists/${id}` : `users/${uid}/${name}/${id}`);
    return {
      waiting: (name: CollectionName | 'lists', id: string) => waiting.has(path(name, id)),
      failed: (name: CollectionName | 'lists', id: string) => failed.has(path(name, id)),
    };
  }, [uid, pending, failed]);
}

export const CHAT_PAGE = 20;

/** The most recent conversations, newest first. Older ones are fetched only when asked for. */
export function useChats(max = CHAT_PAGE, openId?: string) {
  const { uid, store, pending } = useContext(StoreCtx)!;
  const toast = useToast();
  const [base, setBase] = useState(() => store.get('chats') as Chat[]);
  const [opened, setOpened] = useState<Chat | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => store.subscribe(() => setBase(store.get('chats') as Chat[])), [store]);

  useEffect(() => {
    if (!firebase) return;
    let live = true, fromServer = false;
    void AsyncStorage.getItem(cacheKey(uid, 'chats')).then((raw) => {
      if (!live || fromServer || !raw) return;
      store.set('chats', JSON.parse(raw));
      setReady(true);
    });
    const timer = setTimeout(() => setReady(true), 3000);
    const stop = onSnapshot(
      query(collection(firebase.db, 'users', uid, 'chats'), orderBy('updatedAt', 'desc'), limit(max)),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache) return;
        fromServer = true;
        const items = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
        store.set('chats', items);
        setReady(true);
        void AsyncStorage.setItem(cacheKey(uid, 'chats'), JSON.stringify(items.slice(0, CHAT_PAGE)));
      },
      (e) => { setReady(true); toast(errorMessage(e)); },
    );
    return () => { live = false; clearTimeout(timer); stop(); };
  }, [uid, store, max, toast]);

  useEffect(() => {
    if (!firebase || !openId) return;
    return onSnapshot(doc(firebase.db, 'users', uid, 'chats', openId), (snap) => {
      if (snap.metadata.fromCache || !snap.exists()) return;
      const chat = { ...(snap.data() as Chat), id: openId };
      store.pin('chats', chat);
      setOpened(chat);
    }, () => {});
  }, [uid, store, openId]);

  const items = useMemo(() => {
    const extra = opened && !base.some((c) => c.id === opened.id) ? [opened] : [];
    return overlay([...base, ...extra], pending, `users/${uid}/chats/`).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [base, opened, pending, uid]);
  return { items, ready, more: base.length >= max };
}

export const recentSearches = {
  load: async (uid: string): Promise<string[]> => JSON.parse((await AsyncStorage.getItem(searchKey(uid))) ?? '[]'),
  save: (uid: string, list: string[]) => AsyncStorage.setItem(searchKey(uid), JSON.stringify(list)),
};

/** Removes readable copies of the user's data from the device; unsent changes are kept. */
export async function clearLocalCache(uid: string) {
  await Promise.all([profileKey(uid), planKey(uid), searchKey(uid), `dayflow:weather:${uid}`, cacheKey(uid, 'chats'), ...SLICES.map((n) => cacheKey(uid, n))].map((k) => AsyncStorage.removeItem(k)));
}
