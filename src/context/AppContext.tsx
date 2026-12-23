import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react';
import type { Product, Comparison, CommunityPost, Comment, Collection, Notification, UserProfile } from '../data/types';
import { demoProducts, demoComparisons, demoPosts, demoComments, demoCollections, demoNotifications, demoUsers } from '../data/demo-data';

interface Vote {
  comparisonId: string;
  choice: string;
  reason?: string;
  timestamp: string;
}

interface CommentLike {
  commentId: string;
  timestamp: string;
}

interface SavedItem {
  id: string;
  type: 'product' | 'comparison' | 'post';
  timestamp: string;
}

interface AppState {
  products: Product[];
  comparisons: Comparison[];
  posts: CommunityPost[];
  comments: Record<string, Comment[]>;
  collections: Collection[];
  notifications: Notification[];
  currentUser: UserProfile;
  votes: Vote[];
  commentLikes: CommentLike[];
  savedItems: SavedItem[];
  userComparisons: Comparison[];
}

type Action =
  | { type: 'VOTE'; comparisonId: string; choice: string; reason?: string }
  | { type: 'UNVOTE'; comparisonId: string }
  | { type: 'ADD_COMMENT'; targetId: string; comment: Comment }
  | { type: 'REPLY_COMMENT'; targetId: string; parentId: string; reply: Comment }
  | { type: 'EDIT_COMMENT'; targetId: string; commentId: string; body: string }
  | { type: 'DELETE_COMMENT'; targetId: string; commentId: string }
  | { type: 'LIKE_COMMENT'; commentId: string }
  | { type: 'UNLIKE_COMMENT'; commentId: string }
  | { type: 'SAVE_ITEM'; item: SavedItem }
  | { type: 'UNSAVE_ITEM'; id: string }
  | { type: 'CREATE_COMPARISON'; comparison: Comparison }
  | { type: 'CREATE_POST'; post: CommunityPost }
  | { type: 'CREATE_COLLECTION'; collection: Collection }
  | { type: 'ADD_TO_COLLECTION'; collectionId: string; item: Collection['items'][0] }
  | { type: 'MARK_NOTIFICATION_READ'; id: string }
  | { type: 'MARK_ALL_NOTIFICATIONS_READ' }
  | { type: 'SET_STATE'; state: Partial<AppState> };

function findAndUpdateComment(comments: Comment[], commentId: string, updater: (c: Comment) => Comment | null): Comment[] {
  const result: Comment[] = [];
  for (const c of comments) {
    if (c.id === commentId) {
      const updated = updater(c);
      if (updated) result.push(updated);
    } else {
      result.push({ ...c, replies: findAndUpdateComment(c.replies, commentId, updater) });
    }
  }
  return result;
}

function addReplyToComment(comments: Comment[], parentId: string, reply: Comment): Comment[] {
  return comments.map(c => {
    if (c.id === parentId) {
      return { ...c, replies: [...c.replies, reply] };
    }
    return { ...c, replies: addReplyToComment(c.replies, parentId, reply) };
  });
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'VOTE': {
      const existing = state.votes.find(v => v.comparisonId === action.comparisonId);
      if (existing) return state;
      const newVote: Vote = {
        comparisonId: action.comparisonId,
        choice: action.choice,
        reason: action.reason,
        timestamp: new Date().toISOString(),
      };
      const comparisons = state.comparisons.map(c => {
        if (c.id !== action.comparisonId) return c;
        if (c.items.length < 2) return c;
        const isA = action.choice === c.items[0].productId;
        return {
          ...c,
          voteCountA: c.voteCountA + (isA ? 1 : 0),
          voteCountB: c.voteCountB + (isA ? 0 : 1),
        };
      });
      return { ...state, votes: [...state.votes, newVote], comparisons };
    }

    case 'UNVOTE': {
      const existing = state.votes.find(v => v.comparisonId === action.comparisonId);
      if (!existing) return state;
      const comparisons = state.comparisons.map(c => {
        if (c.id !== action.comparisonId) return c;
        if (c.items.length < 2) return c;
        const isA = existing.choice === c.items[0].productId;
        return {
          ...c,
          voteCountA: Math.max(0, c.voteCountA - (isA ? 1 : 0)),
          voteCountB: Math.max(0, c.voteCountB - (isA ? 0 : 1)),
        };
      });
      return { ...state, votes: state.votes.filter(v => v.comparisonId !== action.comparisonId), comparisons };
    }

    case 'ADD_COMMENT': {
      const existing = state.comments[action.targetId] || [];
      const comparisons = state.comparisons.map(c =>
        c.id === action.targetId ? { ...c, commentCount: c.commentCount + 1 } : c
      );
      return {
        ...state,
        comments: { ...state.comments, [action.targetId]: [...existing, action.comment] },
        comparisons,
      };
    }

    case 'REPLY_COMMENT': {
      const existing = state.comments[action.targetId] || [];
      return {
        ...state,
        comments: { ...state.comments, [action.targetId]: addReplyToComment(existing, action.parentId, action.reply) },
      };
    }

    case 'EDIT_COMMENT': {
      const existing = state.comments[action.targetId] || [];
      return {
        ...state,
        comments: {
          ...state.comments,
          [action.targetId]: findAndUpdateComment(existing, action.commentId, c => ({ ...c, body: action.body })),
        },
      };
    }

    case 'DELETE_COMMENT': {
      const existing = state.comments[action.targetId] || [];
      return {
        ...state,
        comments: {
          ...state.comments,
          [action.targetId]: findAndUpdateComment(existing, action.commentId, () => null),
        },
      };
    }

    case 'LIKE_COMMENT': {
      if (state.commentLikes.find(l => l.commentId === action.commentId)) return state;
      const newLike: CommentLike = { commentId: action.commentId, timestamp: new Date().toISOString() };
      const updatedComments: Record<string, Comment[]> = {};
      for (const [key, comments] of Object.entries(state.comments)) {
        updatedComments[key] = findAndUpdateComment(comments, action.commentId, c => ({ ...c, likes: c.likes + 1 }));
      }
      return { ...state, commentLikes: [...state.commentLikes, newLike], comments: updatedComments };
    }

    case 'UNLIKE_COMMENT': {
      if (!state.commentLikes.find(l => l.commentId === action.commentId)) return state;
      const updatedComments: Record<string, Comment[]> = {};
      for (const [key, comments] of Object.entries(state.comments)) {
        updatedComments[key] = findAndUpdateComment(comments, action.commentId, c => ({ ...c, likes: Math.max(0, c.likes - 1) }));
      }
      return { ...state, commentLikes: state.commentLikes.filter(l => l.commentId !== action.commentId), comments: updatedComments };
    }

    case 'SAVE_ITEM': {
      if (state.savedItems.find(s => s.id === action.item.id)) return state;
      return { ...state, savedItems: [...state.savedItems, action.item] };
    }

    case 'UNSAVE_ITEM':
      return { ...state, savedItems: state.savedItems.filter(s => s.id !== action.id) };

    case 'CREATE_COMPARISON': {
      return {
        ...state,
        comparisons: [action.comparison, ...state.comparisons],
        userComparisons: [action.comparison, ...state.userComparisons],
      };
    }

    case 'CREATE_POST':
      return { ...state, posts: [action.post, ...state.posts] };

    case 'CREATE_COLLECTION':
      return { ...state, collections: [action.collection, ...state.collections] };

    case 'ADD_TO_COLLECTION': {
      return {
        ...state,
        collections: state.collections.map(col =>
          col.id === action.collectionId ? { ...col, items: [...col.items, action.item] } : col
        ),
      };
    }

    case 'MARK_NOTIFICATION_READ':
      return {
        ...state,
        notifications: state.notifications.map(n => n.id === action.id ? { ...n, read: true } : n),
      };

    case 'MARK_ALL_NOTIFICATIONS_READ':
      return { ...state, notifications: state.notifications.map(n => ({ ...n, read: true })) };

    case 'SET_STATE':
      return { ...state, ...action.state };

    default:
      return state;
  }
}

const STORAGE_KEY = 'finda_app_state';

function loadPersistedState(): Partial<AppState> {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return { votes: parsed.votes || [], commentLikes: parsed.commentLikes || [], savedItems: parsed.savedItems || [] };
    }
  } catch {}
  return {};
}

function persistState(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      votes: state.votes,
      commentLikes: state.commentLikes,
      savedItems: state.savedItems,
    }));
  } catch {}
}

function getInitialState(): AppState {
  const persisted = loadPersistedState();
  const commentsMap: Record<string, Comment[]> = {};
  commentsMap['c1'] = [...demoComments];

  return {
    products: demoProducts,
    comparisons: demoComparisons,
    posts: demoPosts,
    comments: commentsMap,
    collections: demoCollections,
    notifications: demoNotifications,
    currentUser: demoUsers[5],
    votes: persisted.votes || [],
    commentLikes: persisted.commentLikes || [],
    savedItems: persisted.savedItems || [],
    userComparisons: [],
  };
}

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  hasVoted: (comparisonId: string) => boolean;
  getVote: (comparisonId: string) => Vote | undefined;
  hasLiked: (commentId: string) => boolean;
  isSaved: (id: string) => boolean;
  getProductById: (id: string) => Product | undefined;
  getComparisonById: (id: string) => Comparison | undefined;
  getCommentsFor: (targetId: string) => Comment[];
  unreadNotificationCount: number;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, getInitialState);

  useEffect(() => {
    persistState(state);
  }, [state.votes, state.commentLikes, state.savedItems]);

  const value: AppContextValue = {
    state,
    dispatch,
    hasVoted: (id) => state.votes.some(v => v.comparisonId === id),
    getVote: (id) => state.votes.find(v => v.comparisonId === id),
    hasLiked: (id) => state.commentLikes.some(l => l.commentId === id),
    isSaved: (id) => state.savedItems.some(s => s.id === id),
    getProductById: (id) => state.products.find(p => p.id === id),
    getComparisonById: (id) => state.comparisons.find(c => c.id === id) || state.userComparisons.find(c => c.id === id),
    getCommentsFor: (id) => state.comments[id] || [],
    unreadNotificationCount: state.notifications.filter(n => !n.read).length,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
