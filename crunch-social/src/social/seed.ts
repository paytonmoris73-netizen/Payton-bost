/* Starter communities and a few sample posts from the built-in sample creators.
   Every count starts at zero: nothing here pretends to be engagement that didn't happen. */
import type { Community, Post } from "../types";

const G = (name: string): string[] => [
  "Be kind. Critique the food, never the cook.",
  "Food and cooking only. Off-topic posts are removed.",
  "Credit recipes and photos that aren't yours.",
  "No selling outside the Crunch Marketplace, no spam, no links to unknown sites.",
  `Keep ${name} safe: flag allergens and never post dangerous \"hacks\".`,
];

export const COMMUNITIES: Community[] = [
  { id: "g-baking", name: "Baking Club", emoji: "🥐", hue: 32, description: "Breads, pastries, laminated dough and the science of a good rise.", guidelines: G("Baking Club"), tags: ["baking", "bread", "pastry", "dough", "sourdough"], ownerId: "c1", moderators: ["c1"], createdAt: "2026-01-04T10:00:00Z" },
  { id: "g-dessert", name: "Dessert Lovers", emoji: "🍰", hue: 345, description: "Cakes, cookies, custards and anything that ends a meal well.", guidelines: G("Dessert Lovers"), tags: ["dessert", "cake", "cookie", "chocolate", "sweet"], ownerId: "c1", moderators: ["c1"], createdAt: "2026-01-06T10:00:00Z" },
  { id: "g-quick", name: "Quick Meals", emoji: "⚡", hue: 48, description: "Dinner in 30 minutes or less, with real food.", guidelines: G("Quick Meals"), tags: ["quick", "weeknight", "15min", "fast"], ownerId: "c2", moderators: ["c2"], createdAt: "2026-01-08T10:00:00Z" },
  { id: "g-home", name: "Home Cooking", emoji: "🏡", hue: 22, description: "Everyday food for the people you love. Share what's on your table.", guidelines: G("Home Cooking"), tags: ["homecooking", "family", "comfort"], ownerId: "c4", moderators: ["c4"], createdAt: "2026-01-09T10:00:00Z" },
  { id: "g-healthy", name: "Healthy Recipe Ideas", emoji: "🥗", hue: 110, description: "Balanced, plant-forward and high-protein ideas that still taste great.", guidelines: G("Healthy Recipe Ideas"), tags: ["healthy", "protein", "vegan", "salad"], ownerId: "c5", moderators: ["c5"], createdAt: "2026-01-10T10:00:00Z" },
  { id: "g-experiments", name: "Food Experiments", emoji: "🧪", hue: 270, description: "Strange combinations, bold swaps and Food Combiner discoveries.", guidelines: G("Food Experiments"), tags: ["experiment", "combo", "fusion", "weird"], ownerId: "c5", moderators: ["c5"], createdAt: "2026-01-11T10:00:00Z" },
  { id: "g-beginner", name: "Beginner Chefs", emoji: "🔰", hue: 200, description: "No question is too basic. Learn knife skills, timing and how to fix mistakes.", guidelines: G("Beginner Chefs"), tags: ["beginner", "learn", "help", "basics"], ownerId: "c3", moderators: ["c3"], createdAt: "2026-01-12T10:00:00Z" },
  { id: "g-intl", name: "International Cuisine", emoji: "🌍", hue: 14, description: "Regional dishes from everywhere, explained by the people who grew up with them.", guidelines: G("International Cuisine"), tags: ["international", "indian", "italian", "westafrican", "japanese"], ownerId: "c6", moderators: ["c6"], createdAt: "2026-01-13T10:00:00Z" },
];

const base = { likes: 0, comments: [], saves: 0, reposts: 0, shares: 0, views: 0 } as const;
export const SOCIAL_SEED: Post[] = [
  { ...base, comments: [], id: "s1", kind: "post", postType: "poll", userId: "c3", userName: "Sofia Marchetti", userEmoji: "🍝", text: "Settle this for my nonna: what goes in a real carbonara? #carbonara #pasta", emoji: "🍝", hue: 42, ingredients: ["Spaghetti", "Egg", "Parmesan"], hashtags: ["carbonara", "pasta"], createdAt: "3h", communityId: "g-intl",
    poll: { q: "Carbonara: cream or no cream?", options: [{ id: "a", text: "Never cream", votes: 0 }, { id: "b", text: "A splash is fine", votes: 0 }, { id: "c", text: "Whatever tastes good", votes: 0 }] } },
  { ...base, comments: [], id: "s2", kind: "post", postType: "tip", userId: "c2", userName: "Kenji Arai", userEmoji: "🍜", text: "Cooking hack: freeze ginger, then grate it straight from frozen. No stringy bits, no waste. #cookinghacks #quick", emoji: "🫚", hue: 40, ingredients: ["Ginger"], hashtags: ["cookinghacks", "quick"], category: "Cooking tips", createdAt: "6h", communityId: "g-quick" },
  { ...base, comments: [], id: "s3", kind: "post", postType: "question", userId: "c4", userName: "Amara Okafor", userEmoji: "🍲", text: "Question for the community: what's your go-to fix when a stew comes out too salty? I've heard potato, but does it really work? #beginner", emoji: "🥔", hue: 30, ingredients: ["Potato"], hashtags: ["beginner"], category: "Discussion", createdAt: "9h", communityId: "g-beginner" },
  { ...base, comments: [], id: "s4", kind: "post", postType: "review", userId: "c6", userName: "Priya Nair", userEmoji: "🍛", text: "Made a restaurant-style dal makhani at home. Overnight soak, slow simmer, a knob of butter at the end. Honest self-review: 4/5, needed more smoke. #dal #restaurantinspired", emoji: "🍛", hue: 28, ingredients: ["Butter", "Heavy cream", "Tomato sauce"], hashtags: ["dal", "restaurantinspired"], rating: 4, category: "Restaurant-inspired", createdAt: "1d", communityId: "g-intl" },
  { ...base, comments: [], id: "s5", kind: "post", postType: "combo", userId: "c5", userName: "Theo Brandt", userEmoji: "🥗", text: "Food Combiner find: watermelon, feta and mint with a crack of black pepper. Salty, juicy, cold. Remix it! #foodexperiments #summer", emoji: "🍉", hue: 350, ingredients: ["Watermelon", "Feta", "Mint", "Black pepper"], hashtags: ["foodexperiments", "summer"], comboIngredients: ["watermelon", "feta", "mint", "black-pepper"], category: "Food combination", createdAt: "1d", communityId: "g-experiments" },
  { ...base, comments: [], id: "s6", kind: "post", postType: "text", userId: "c1", userName: "Marguerite Lowell", userEmoji: "🧁", text: "Bakers: weigh your flour. A cup can be anywhere from 120 g to 160 g depending on how you scoop. That's the difference between a tender crumb and a brick. #baking #tips", emoji: "⚖️", hue: 30, ingredients: ["Flour"], hashtags: ["baking", "tips"], category: "Baking", createdAt: "2d", communityId: "g-baking" },
];
