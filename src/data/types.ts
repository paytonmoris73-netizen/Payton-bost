export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  subcategory?: string;
  price?: number;
  currency?: string;
  imageUrl?: string;
  description: string;
  specs: Record<string, string>;
  features: string[];
  strengths: string[];
  weaknesses: string[];
  qualityScores: QualityScore[];
  overallScore?: number;
  reviewCount?: number;
  communityRating?: number;
  verified: boolean;
  sourceNote?: string;
}

export interface QualityScore {
  criterion: string;
  score: number;
  maxScore: number;
  explanation?: string;
  source: 'community' | 'editorial' | 'aggregated' | 'demo';
}

export interface Comparison {
  id: string;
  title: string;
  description?: string;
  category: string;
  items: ComparisonItem[];
  criteria: QualityCriterion[];
  author: UserProfile;
  createdAt: string;
  updatedAt?: string;
  voteCountA: number;
  voteCountB: number;
  commentCount: number;
  viewCount: number;
  summary?: string;
  tags: string[];
  status: 'active' | 'closed' | 'featured';
}

export interface ComparisonItem {
  productId: string;
  product: Product;
  scores: QualityScore[];
}

export interface QualityCriterion {
  key: string;
  label: string;
  description?: string;
  weight?: number;
}

export interface CommunityPost {
  id: string;
  type: 'comparison' | 'question' | 'discussion' | 'recommendation';
  title: string;
  body: string;
  author: UserProfile;
  category: string;
  tags: string[];
  createdAt: string;
  updatedAt?: string;
  voteCount: number;
  commentCount: number;
  viewCount: number;
  comparisonId?: string;
  options?: PollOption[];
  pinned?: boolean;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
  percentage?: number;
}

export interface Comment {
  id: string;
  author: UserProfile;
  body: string;
  createdAt: string;
  likes: number;
  replies: Comment[];
  parentId?: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatar?: string;
  bio?: string;
  joinedAt: string;
  followers: number;
  following: number;
  comparisons: number;
  reputation: number;
  badges: string[];
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  owner: UserProfile;
  items: CollectionItem[];
  isPublic: boolean;
  createdAt: string;
  updatedAt?: string;
  coverImage?: string;
}

export interface CollectionItem {
  id: string;
  type: 'product' | 'comparison';
  itemId: string;
  addedAt: string;
  note?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description: string;
  productCount: number;
  comparisonCount: number;
  criteria: QualityCriterion[];
}

export interface Notification {
  id: string;
  type: 'follow' | 'comment' | 'reply' | 'vote' | 'mention' | 'comparison_update';
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  link?: string;
  actorAvatar?: string;
}

export interface SearchResult {
  type: 'product' | 'comparison' | 'post' | 'user' | 'category';
  id: string;
  title: string;
  subtitle?: string;
  image?: string;
  category?: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  products?: Product[];
  comparisons?: Comparison[];
}
