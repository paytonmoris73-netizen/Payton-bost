import type { Category, QualityCriterion } from './types';

const techCriteria: QualityCriterion[] = [
  { key: 'performance', label: 'Performance', description: 'Processing power, speed, and responsiveness' },
  { key: 'build_quality', label: 'Build Quality', description: 'Materials, construction, and durability' },
  { key: 'battery', label: 'Battery Life', description: 'Battery capacity and real-world usage time' },
  { key: 'display', label: 'Display', description: 'Screen quality, resolution, and color accuracy' },
  { key: 'features', label: 'Features', description: 'Software features and ecosystem integration' },
  { key: 'value', label: 'Value', description: 'Price-to-performance ratio' },
];

const fashionCriteria: QualityCriterion[] = [
  { key: 'materials', label: 'Materials', description: 'Fabric and material quality' },
  { key: 'comfort', label: 'Comfort', description: 'Fit, feel, and wearability' },
  { key: 'durability', label: 'Durability', description: 'Long-term wear resistance' },
  { key: 'design', label: 'Design', description: 'Aesthetics and style' },
  { key: 'sustainability', label: 'Sustainability', description: 'Environmental and ethical practices' },
  { key: 'value', label: 'Value', description: 'Price relative to quality' },
];

const gamingCriteria: QualityCriterion[] = [
  { key: 'performance', label: 'Performance', description: 'Frame rates, latency, and responsiveness' },
  { key: 'build_quality', label: 'Build Quality', description: 'Construction and durability' },
  { key: 'comfort', label: 'Comfort', description: 'Ergonomics for extended sessions' },
  { key: 'features', label: 'Features', description: 'Software, customization, and extras' },
  { key: 'audio', label: 'Audio', description: 'Sound quality and spatial audio' },
  { key: 'value', label: 'Value', description: 'Price-to-quality ratio' },
];

const homeCriteria: QualityCriterion[] = [
  { key: 'build_quality', label: 'Build Quality', description: 'Materials and construction' },
  { key: 'design', label: 'Design', description: 'Aesthetics and integration with spaces' },
  { key: 'functionality', label: 'Functionality', description: 'How well it performs its purpose' },
  { key: 'durability', label: 'Durability', description: 'Longevity and maintenance' },
  { key: 'ease_of_use', label: 'Ease of Use', description: 'Setup and daily operation' },
  { key: 'value', label: 'Value', description: 'Price relative to quality and longevity' },
];

const fitnessCriteria: QualityCriterion[] = [
  { key: 'performance', label: 'Performance', description: 'Tracking accuracy and features' },
  { key: 'comfort', label: 'Comfort', description: 'Wearability during activity' },
  { key: 'durability', label: 'Durability', description: 'Resistance to sweat, impact, and wear' },
  { key: 'battery', label: 'Battery Life', description: 'Usage time between charges' },
  { key: 'ecosystem', label: 'Ecosystem', description: 'App support and integration' },
  { key: 'value', label: 'Value', description: 'Price-to-feature ratio' },
];

export const categories: Category[] = [
  { id: 'tech', name: 'Technology', slug: 'technology', icon: 'Monitor', description: 'Laptops, phones, tablets, and gadgets', productCount: 2840, comparisonCount: 1256, criteria: techCriteria },
  { id: 'gaming', name: 'Gaming', slug: 'gaming', icon: 'Gamepad2', description: 'Consoles, peripherals, and accessories', productCount: 1920, comparisonCount: 892, criteria: gamingCriteria },
  { id: 'fashion', name: 'Fashion', slug: 'fashion', icon: 'Shirt', description: 'Clothing, shoes, and accessories', productCount: 3100, comparisonCount: 745, criteria: fashionCriteria },
  { id: 'home', name: 'Home', slug: 'home', icon: 'Home', description: 'Furniture, decor, and appliances', productCount: 2150, comparisonCount: 634, criteria: homeCriteria },
  { id: 'fitness', name: 'Fitness', slug: 'fitness', icon: 'Dumbbell', description: 'Wearables, equipment, and gear', productCount: 1480, comparisonCount: 523, criteria: fitnessCriteria },
  { id: 'beauty', name: 'Beauty', slug: 'beauty', icon: 'Sparkles', description: 'Skincare, makeup, and grooming', productCount: 2680, comparisonCount: 412, criteria: fashionCriteria },
  { id: 'travel', name: 'Travel', slug: 'travel', icon: 'Plane', description: 'Luggage, gear, and accessories', productCount: 890, comparisonCount: 318, criteria: homeCriteria },
  { id: 'entertainment', name: 'Entertainment', slug: 'entertainment', icon: 'Headphones', description: 'Audio, streaming, and media', productCount: 1560, comparisonCount: 687, criteria: techCriteria },
  { id: 'automotive', name: 'Automotive', slug: 'automotive', icon: 'Car', description: 'Vehicles, parts, and accessories', productCount: 720, comparisonCount: 245, criteria: techCriteria },
  { id: 'outdoor', name: 'Outdoor', slug: 'outdoor', icon: 'Mountain', description: 'Camping, hiking, and adventure gear', productCount: 1120, comparisonCount: 389, criteria: fitnessCriteria },
];
