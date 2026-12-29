import type { ActiveChallenge, DailyDrop, AgeBand, CategoryId, Challenge, Circle, Completion, ReactionKind, RestSchedule, TimePref, WeeklyJoin } from '@/domain/types';

export interface Me {
  uid: string;
  name: string;
  color: number;
  ageBand: AgeBand;
}

export interface Account {
  uid: string;
  email: string;
}

export interface AuthService {
  /** Resolves once the persisted session (if any) has been restored. */
  onChange(listener: (account: Account | null) => void): () => void;
  signUp(email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
}

export interface PublicProfile {
  displayName: string;
  username: string;
  bio?: string;
  /** The server fills in the streak itself. */
  showStreak?: boolean;
  achievements?: string[];
}

/** Everything besides completions that follows the account between devices. */
export interface SyncedState {
  rest: RestSchedule;
  saved: string[];
  custom: Challenge[];
  joinedWeekly: WeeklyJoin[];
  showcase: string[];
  interests: CategoryId[];
  timePref: TimePref;
  active: ActiveChallenge[];
  /** Daily Drop offers and selections, newest last. */
  drops: DailyDrop[];
  dismissed: string[];
  feedback: Record<string, 1 | -1>;
  updatedAt: number;
}

export interface SyncService {
  pullState(uid: string): Promise<SyncedState | null>;
  pushState(uid: string, state: SyncedState): Promise<void>;
  pullUnlocked(uid: string): Promise<Record<string, number>>;
  pullBlocked(uid: string): Promise<{ uid: string; name: string }[]>;
  saveUser(uid: string, data: { ageBand: AgeBand; displayName: string; username: string; bio: string }): Promise<void>;
  publishProfile(uid: string, profile: PublicProfile | null): Promise<void>;
  pushCompletion(uid: string, completion: Completion): Promise<void>;
  pullCompletions(uid: string): Promise<Completion[]>;
}

export interface CircleService {
  list(me: Me): Promise<Circle[]>;
  create(me: Me, input: { name: string; appearance: number }): Promise<Circle>;
  join(me: Me, code: string): Promise<Circle>;
  startWeekly(me: Me, circle: Circle, weeklyId: string): Promise<Circle>;
  react(me: Me, circle: Circle, to: string, kind: ReactionKind): Promise<Circle>;
  leave(me: Me, circle: Circle): Promise<void>;
  report(me: Me, input: { circleId: string; targetUid: string; reason: string }): Promise<void>;
  setBlocked(me: Me, target: { uid: string; name: string }, blocked: boolean): Promise<void>;
}

export interface Backend {
  mode: 'demo' | 'firebase';
  auth: AuthService | null;
  sync: SyncService | null;
  circles: CircleService;
}
