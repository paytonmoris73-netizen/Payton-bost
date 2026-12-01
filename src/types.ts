export type Category =
  | "Fruits" | "Vegetables" | "Meats" | "Seafood" | "Dairy" | "Cheese" | "Grains" | "Pasta"
  | "Sauces" | "Spices" | "Snacks" | "Desserts" | "Nuts & Seeds" | "International" | "Drinks" | "Baking" | "Other";

export type Taste = "sweet" | "salty" | "sour" | "bitter" | "umami" | "fat" | "heat";
export type Texture = "crisp" | "creamy" | "soft" | "chewy" | "juicy" | "crumbly" | "liquid";

export interface Nutrition { calories: number; protein: number; carbs: number; fat: number; fiber: number; sugar: number; sodium: number }

export interface Ingredient {
  id: string; name: string; category: Category; emoji: string; description: string;
  taste: Partial<Record<Taste, number>>; textures: Texture[];
  per100g: Nutrition; allergens: string[]; uses: string[]; storage: string; substitutes: string[];
  tags?: string[]; // vegan, vegetarian, gluten-free...
  custom?: boolean;
}

export interface RecipeIngredient { name: string; amount: string }
export type Difficulty = "Easy" | "Medium" | "Hard";

export interface Recipe {
  id: string; title: string; description: string; emoji: string; hue: number;
  creatorId: string; ingredients: RecipeIngredient[]; steps: { text: string; timerMin?: number }[];
  prepMin: number; cookMin: number; servings: number; difficulty: Difficulty; cuisine: string;
  meal: string; categories: string[]; diet: string[]; price: number; rating: number; reviews: number;
  sales: number; views: number; nutrition: Nutrition; allergens: string[]; equipment: string[];
  substitutions: string[]; storage: string; status: "published" | "draft" | "unpublished" | "removed" | "review";
  createdAt: string; photo?: string; bundleOf?: string[]; ai?: boolean; featured?: boolean; seasonal?: string;
}

export interface Creator {
  id: string; name: string; handle: string; emoji: string; hue: number; bio: string;
  followers: number; badges: string[]; rating: number; verified?: boolean;
}

export interface Review { id: string; recipeId: string; userId: string; userName: string; rating: number; text: string; verified: boolean; createdAt: string }

export interface Comment {
  id: string; userName: string; text: string; userId?: string;
  /** Social extensions (all optional so older saved comments keep working). */
  parentId?: string; likes?: number; pinned?: boolean; at?: string; hidden?: boolean;
}

/** One social item. Shorts, long-form videos and posts all share this record so likes, comments, saves,
 *  search and the feed work the same everywhere. Older posts have no `kind` and are read by `kindOf()`. */
export type SocialKind = "short" | "video" | "post";
export type PostType = "photo" | "carousel" | "text" | "recipe" | "combo" | "review" | "progress" | "question" | "poll" | "tip";
export type Reaction = "like" | "love" | "interesting" | "helpful" | "creative";
export type Visibility = "public" | "followers" | "private";
export interface MediaRef { kind: "image" | "video"; id: string }
export interface Poll { q: string; options: { id: string; text: string; votes: number }[]; endsAt?: string }
export interface Chapter { t: number; label: string }

export interface Post {
  id: string; userId: string; userName: string; userEmoji: string; text: string; emoji: string; hue: number;
  ingredients: string[]; recipeId?: string; likes: number; comments: Comment[];
  saves: number; reposts: number; createdAt: string; challengeId?: string; hidden?: boolean;
  /** Photo or short video for Bites. The file itself lives in IndexedDB under `id` (see src/media.ts). */
  media?: MediaRef;

  kind?: SocialKind; postType?: PostType; title?: string;
  /** Carousel / progress photos (IndexedDB ids) with optional per-image captions. */
  images?: { id: string; caption?: string }[];
  /** Custom or chosen-frame thumbnail (IndexedDB id). */
  thumb?: string;
  /** Seconds. Videos only. */
  duration?: number; trim?: { start: number; end: number }; chapters?: Chapter[];
  /** WebVTT text track (IndexedDB id) for videos; `overlay` is the on-screen text a Short creator adds. */
  captionsId?: string; overlay?: { text: string; y: number };
  hashtags?: string[]; mentions?: string[]; category?: string; tags?: string[];
  visibility?: Visibility; commentMode?: "everyone" | "followers" | "off"; audience?: "everyone" | "adults";
  communityId?: string; poll?: Poll; rating?: number; comboIngredients?: string[]; equipment?: string[];
  /** ISO time. Older posts only have the relative `createdAt` label. */
  at?: string;
  /** Engagement tracked by the app (never seeded): views, watch time, completed views, shares, reactions. */
  views?: number; watchMs?: number; completions?: number; shares?: number; reactions?: Partial<Record<Reaction, number>>;
  /** Pinned to its creator's profile. */
  pinned?: boolean;
}

export interface Story {
  id: string; userId: string; userName: string; userEmoji: string; at: string;
  media?: MediaRef; hue: number; caption: string; stickers: { emoji: string; x: number; y: number }[];
  poll?: { q: string; a: string; b: string; votes: { a: number; b: number } }; mentions: { id: string; name: string }[];
  recipeId?: string; comboIngredients?: string[]; audience: "everyone" | "followers"; views: string[]; reactions: { userId: string; emoji: string }[];
}

export interface Community {
  id: string; name: string; emoji: string; hue: number; description: string; guidelines: string[]; tags: string[];
  ownerId: string; moderators: string[]; createdAt: string; custom?: boolean;
}

export interface SavedCollection { id: string; name: string; isPublic: boolean; items: { kind: "post" | "recipe" | "combo"; id: string }[] }
export interface WatchEntry { pos: number; dur: number; at: string }
export interface Draft { id: string; kind: SocialKind; at: string; title: string; data: Record<string, unknown> }
export interface FollowRequest { id: string; from: string; to: string; at: string }

export interface SocialPrefs {
  privateAccount: boolean; whoCanComment: "everyone" | "followers" | "off"; whoCanMessage: "everyone" | "followers" | "nobody";
  archiveStories: boolean; pauseHistory: boolean; cover?: string; links: string[]; pinnedId?: string; featuredIds: string[];
}

export interface Challenge { id: string; title: string; description: string; emoji: string; endsIn: string; rule: string }

export interface Combo {
  id: string; name: string; items: { id: string; qty: number; unit: string }[]; notes: string; createdAt: string; photo?: string;
}

export interface ShoppingItem { id: string; name: string; qty: string; category: string; checked: boolean }
export interface ShoppingList { id: string; name: string; items: ShoppingItem[] }

export interface Msg {
  id: string; from: "me" | "them"; text: string; at: string;
  /** Sender account id (threads between accounts on this device). */
  fromId?: string; image?: string; share?: { kind: "post" | "short" | "video" | "recipe" | "story" | "combo"; id: string; title: string; emoji: string };
}
export interface Thread {
  id: string; withId: string; withName: string; emoji: string; messages: Msg[]; unread: number;
  /** Social extensions: account ids in the conversation, a group name, who still has to accept it as a request, per-account unread. */
  members?: string[]; group?: string; requestFor?: string[]; unreadBy?: Record<string, number>; owner?: string;
}

export type NotifCat = "social" | "creator" | "comments" | "system";
export interface Notif {
  id: string; type: "follow" | "like" | "comment" | "purchase" | "post" | "review" | "challenge" | "update" | "reply" | "mention" | "share" | "request" | "community" | "recipe" | "story";
  text: string; at: string; read: boolean;
  /** Recipient account (absent = everyone on this device, as before), link target and category for the Notifications page. */
  to?: string; link?: string; cat?: NotifCat; fromId?: string; ts?: string;
}

export type RefundReason = "misleading" | "incomplete" | "unsafe" | "allergen" | "duplicate" | "other" | "changed-mind" | "taste" | "my-mistake" | "found-free";
export interface RefundRecord { reason: RefundReason | "removed"; details: string; ids: string[]; at: string; state: "requested" | "approved" | "denied" | "auto"; decidedAt?: string; note?: string; amount?: number }
export interface Purchase {
  id: string; recipeIds: string[]; total: number; at: string; status: "paid" | "refund_requested" | "refunded"; method: "demo" | "stripe";
  unitPrices?: Record<string, number>; refundedIds?: string[]; refund?: RefundRecord;
}

export type ReportCategory = "unsafe" | "illness" | "scam" | "inappropriate" | "misleading" | "stolen" | "spam" | "harassment" | "other";
export interface Report {
  id: string; kind: "listing" | "creator" | "post" | "copyright" | "comment" | "story" | "message"; targetId: string; reason: string; at: string; status: "open" | "actioned" | "dismissed";
  reporterId?: string; category?: ReportCategory; weight?: number; suspicious?: boolean;
}

/** Safety system records (all local for now; see docs/BACKEND.md for the server-side version). */
export interface Strike { id: string; accountId: string; reason: string; at: string; targetId?: string; revoked?: boolean; kind?: "content" | "scam" | "false-report" }
export interface Hold { targetId: string; kind: "recipe" | "post"; reason: "scan" | "reports" | "new-account"; flags: string[]; at: string }
export interface Appeal { id: string; accountId: string; targetId: string; text: string; at: string; status: "open" | "approved" | "denied" }
export interface Removal { id: string; what: string; category: ReportCategory | "scan"; outcome: string; at: string; example?: boolean }
export interface ReporterStats { upheld: number; dismissed: number; pausedUntil?: string; falseReports?: number }

export interface Account {
  id: string; name: string; email: string; handle: string; bio: string; emoji: string;
  birthYear: number; role: "user" | "admin"; plus: boolean; xp: number; createdAt: string;
  diet: string[]; allergies: string[]; level: "Beginner" | "Home cook" | "Confident" | "Pro";
  notify: Record<string, boolean>; privacy: { publicProfile: boolean; showActivity: boolean; allowDMs: boolean };
  social?: SocialPrefs;
}

export interface Folder { id: string; name: string; description?: string; recipeIds: string[] }
export type CookStatus = "want" | "planned" | "cooked" | "favorite";
export interface AIConfig { endpoint: string; model: string; key: string }
