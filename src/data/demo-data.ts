import type { Product, Comparison, CommunityPost, UserProfile, Collection, Notification, Comment } from './types';

export const demoUsers: UserProfile[] = [
  { id: 'u1', username: 'techreviewer', displayName: 'Alex Chen', bio: 'Hardware enthusiast. I test so you don\'t have to.', joinedAt: '2024-03-15', followers: 12400, following: 340, comparisons: 89, reputation: 4850, badges: ['Top Reviewer', 'Verified'] },
  { id: 'u2', username: 'gadgetpro', displayName: 'Sarah Kim', bio: 'Professional tech journalist covering consumer electronics.', joinedAt: '2024-01-20', followers: 8900, following: 210, comparisons: 56, reputation: 3200, badges: ['Verified', 'Expert'] },
  { id: 'u3', username: 'budgetfinder', displayName: 'Marcus Johnson', bio: 'Finding the best value in every category.', joinedAt: '2024-06-10', followers: 5600, following: 450, comparisons: 124, reputation: 2800, badges: ['Value Expert'] },
  { id: 'u4', username: 'designlover', displayName: 'Emma Larsson', bio: 'Industrial designer turned product analyst.', joinedAt: '2024-02-28', followers: 7200, following: 180, comparisons: 42, reputation: 3600, badges: ['Design Expert'] },
  { id: 'u5', username: 'fitgear', displayName: 'David Park', bio: 'Fitness instructor reviewing workout gear and tech.', joinedAt: '2024-04-05', followers: 3400, following: 290, comparisons: 67, reputation: 1950, badges: ['Fitness Expert'] },
  { id: 'u6', username: 'currentuser', displayName: 'You', bio: 'Discovering the best options.', joinedAt: '2024-09-01', followers: 42, following: 85, comparisons: 3, reputation: 150, badges: [] },
];

export const demoProducts: Product[] = [
  {
    id: 'p1', name: 'MacBook Pro 16" M4 Pro', brand: 'Apple', category: 'tech', subcategory: 'Laptops',
    price: 2499, currency: 'USD',
    description: 'Professional-grade laptop with the M4 Pro chip, delivering exceptional performance for demanding workflows.',
    specs: { 'Processor': 'Apple M4 Pro (14-core CPU)', 'GPU': 'Apple M4 Pro (20-core GPU)', 'Memory': '24GB Unified', 'Memory Type': 'LPDDR5', 'Storage': '512GB SSD', 'Storage Speed': '7.4 GB/s read', 'Display': '16.2" Liquid Retina XDR', 'Resolution': '3456 x 2234', 'Refresh Rate': '120Hz ProMotion', 'Peak Brightness': '1600 nits (HDR)', 'Color Gamut': 'P3 Wide Color', 'Battery': 'Up to 24 hours', 'Battery Capacity': '100 Wh', 'Charging': '140W MagSafe / USB-C', 'Ports': '3x Thunderbolt 4, HDMI 2.1, SD slot, MagSafe, 3.5mm', 'WiFi': 'Wi-Fi 6E (802.11ax)', 'Bluetooth': '5.3', 'Webcam': '1080p FaceTime HD', 'Speakers': '6-speaker system with woofers', 'Keyboard': 'Full-size Magic Keyboard', 'Trackpad': 'Force Touch (large)', 'Dimensions': '35.57 x 24.81 x 1.68 cm', 'Weight': '2.14 kg', 'OS': 'macOS Sequoia', 'Material': 'Aluminum unibody' },
    features: ['ProMotion display', 'MagSafe charging', 'HDMI port', 'SD card slot', 'Thunderbolt 4'],
    strengths: ['Outstanding battery life', 'Exceptional single-thread performance', 'Brilliant display', 'Silent under light loads', 'Premium build quality'],
    weaknesses: ['High starting price', 'Limited RAM upgrade options', 'Base storage could be larger', 'No touchscreen'],
    qualityScores: [
      { criterion: 'Performance', score: 94, maxScore: 100, source: 'demo', explanation: 'Demo score based on typical benchmark positioning' },
      { criterion: 'Build Quality', score: 96, maxScore: 100, source: 'demo', explanation: 'Demo score based on general market perception' },
      { criterion: 'Battery Life', score: 97, maxScore: 100, source: 'demo', explanation: 'Demo score based on advertised battery life' },
      { criterion: 'Display', score: 95, maxScore: 100, source: 'demo', explanation: 'Demo score based on display specifications' },
      { criterion: 'Value', score: 72, maxScore: 100, source: 'demo', explanation: 'Demo score reflecting premium pricing' },
    ],
    overallScore: 91, reviewCount: 1247, communityRating: 4.6, verified: false, sourceNote: 'Demo data for illustration'
  },
  {
    id: 'p2', name: 'ThinkPad X1 Carbon Gen 12', brand: 'Lenovo', category: 'tech', subcategory: 'Laptops',
    price: 1649, currency: 'USD',
    description: 'Ultra-lightweight business laptop with Intel Core Ultra processors and legendary ThinkPad keyboard.',
    specs: { 'Processor': 'Intel Core Ultra 7 155H', 'GPU': 'Intel Arc (integrated)', 'Memory': '32GB LPDDR5x', 'Memory Type': 'LPDDR5x', 'Storage': '512GB SSD', 'Storage Speed': '3.5 GB/s read', 'Display': '14" 2.8K OLED', 'Resolution': '2880 x 1800', 'Refresh Rate': '120Hz', 'Peak Brightness': '400 nits (SDR)', 'Color Gamut': '100% DCI-P3', 'Battery': 'Up to 15 hours', 'Battery Capacity': '57 Wh', 'Charging': '65W USB-C', 'Ports': '2x Thunderbolt 4, 2x USB-A, HDMI 2.1, 3.5mm', 'WiFi': 'Wi-Fi 6E (802.11ax)', 'Bluetooth': '5.3', 'Webcam': '1080p IR + ToF', 'Speakers': 'Dolby Atmos dual speakers', 'Keyboard': 'ThinkPad precision keyboard', 'Trackpad': 'Glass surface + TrackPoint', 'Dimensions': '31.56 x 22.13 x 1.49 cm', 'Weight': '1.09 kg', 'OS': 'Windows 11 Pro', 'Material': 'Carbon fiber / magnesium' },
    features: ['OLED display option', 'Fingerprint reader', 'IR camera', 'Thunderbolt 4', 'TrackPoint'],
    strengths: ['Incredibly lightweight', 'Excellent keyboard', 'Beautiful OLED display', 'Strong enterprise features', 'Good port selection'],
    weaknesses: ['Fan noise under load', 'OLED can drain battery faster', 'GPU performance limited', 'Webcam quality average'],
    qualityScores: [
      { criterion: 'Performance', score: 82, maxScore: 100, source: 'demo', explanation: 'Demo score for mobile Intel platform' },
      { criterion: 'Build Quality', score: 90, maxScore: 100, source: 'demo', explanation: 'Demo score for ThinkPad build standards' },
      { criterion: 'Battery Life', score: 80, maxScore: 100, source: 'demo', explanation: 'Demo score based on advertised battery' },
      { criterion: 'Display', score: 92, maxScore: 100, source: 'demo', explanation: 'Demo score for OLED panel' },
      { criterion: 'Value', score: 84, maxScore: 100, source: 'demo', explanation: 'Demo score for price-to-feature ratio' },
    ],
    overallScore: 86, reviewCount: 834, communityRating: 4.4, verified: false, sourceNote: 'Demo data for illustration'
  },
  {
    id: 'p3', name: 'Sony WH-1000XM5', brand: 'Sony', category: 'entertainment', subcategory: 'Headphones',
    price: 348, currency: 'USD',
    description: 'Industry-leading noise-canceling headphones with exceptional sound quality and comfort.',
    specs: { 'Driver': '30mm carbon fiber', 'Driver Type': 'Dynamic', 'Frequency Response': '4Hz – 40,000Hz', 'Impedance': '48 ohms', 'Noise Canceling': 'Adaptive ANC (8 mics)', 'Transparency Mode': 'Yes (Ambient Sound)', 'Battery': '30 hours (ANC on)', 'Charging Time': '3.5 hours (full), 3 min = 3 hrs', 'Charging Port': 'USB-C', 'Weight': '250g', 'Connectivity': 'Bluetooth 5.2, 3.5mm', 'Codec': 'LDAC, AAC, SBC', 'Multipoint': 'Yes (2 devices)', 'Microphones': '8 (ANC) + 2 (voice)', 'Controls': 'Touch panel', 'Ear Cushion': 'Synthetic leather', 'Foldable': 'Yes (flat fold)', 'Water Resistance': 'None', 'App': 'Sony Headphones Connect' },
    features: ['Multipoint connection', 'Speak-to-Chat', 'Adaptive Sound Control', 'Touch controls', 'Foldable design'],
    strengths: ['Best-in-class ANC', 'Comfortable for long sessions', 'Excellent sound quality', 'Great call quality', 'Long battery life'],
    weaknesses: ['Premium price', 'No waterproofing', 'Touch controls can misfire', 'Not the most detailed bass'],
    qualityScores: [
      { criterion: 'Sound Quality', score: 91, maxScore: 100, source: 'demo' },
      { criterion: 'Noise Canceling', score: 95, maxScore: 100, source: 'demo' },
      { criterion: 'Comfort', score: 90, maxScore: 100, source: 'demo' },
      { criterion: 'Battery', score: 92, maxScore: 100, source: 'demo' },
      { criterion: 'Value', score: 82, maxScore: 100, source: 'demo' },
    ],
    overallScore: 90, reviewCount: 2156, communityRating: 4.5, verified: false, sourceNote: 'Demo data for illustration'
  },
  {
    id: 'p4', name: 'AirPods Max', brand: 'Apple', category: 'entertainment', subcategory: 'Headphones',
    price: 549, currency: 'USD',
    description: 'Premium over-ear headphones with Apple\'s computational audio and high-fidelity sound.',
    specs: { 'Driver': '40mm Apple-designed', 'Driver Type': 'Dynamic (dual neodymium)', 'Frequency Response': '20Hz – 20,000Hz', 'Impedance': '—', 'Noise Canceling': 'Active ANC (9 mics)', 'Transparency Mode': 'Yes', 'Battery': '20 hours (ANC on)', 'Charging Time': '2 hours (full), 5 min = 1.5 hrs', 'Charging Port': 'Lightning / USB-C (2024)', 'Weight': '384g', 'Connectivity': 'Bluetooth 5.0', 'Codec': 'AAC only', 'Multipoint': 'No', 'Microphones': '9 (ANC) + 3 (voice)', 'Controls': 'Digital Crown + button', 'Ear Cushion': 'Breathable knit mesh', 'Foldable': 'No', 'Water Resistance': 'None', 'App': 'Apple Settings (native)' },
    features: ['Spatial Audio', 'Digital Crown controls', 'Transparency mode', 'Automatic head detection', 'Find My support'],
    strengths: ['Exceptional sound quality', 'Superb build materials', 'Spatial Audio is immersive', 'Seamless Apple integration', 'Premium design'],
    weaknesses: ['Very expensive', 'Heavy compared to competitors', 'No USB-C on older model', 'Smart case doesn\'t protect well', 'Limited codec support'],
    qualityScores: [
      { criterion: 'Sound Quality', score: 93, maxScore: 100, source: 'demo' },
      { criterion: 'Noise Canceling', score: 90, maxScore: 100, source: 'demo' },
      { criterion: 'Comfort', score: 78, maxScore: 100, source: 'demo' },
      { criterion: 'Battery', score: 75, maxScore: 100, source: 'demo' },
      { criterion: 'Value', score: 62, maxScore: 100, source: 'demo' },
    ],
    overallScore: 80, reviewCount: 1823, communityRating: 4.2, verified: false, sourceNote: 'Demo data for illustration'
  },
  {
    id: 'p5', name: 'iPhone 16 Pro', brand: 'Apple', category: 'tech', subcategory: 'Phones',
    price: 999, currency: 'USD',
    description: 'Flagship smartphone with A18 Pro chip, advanced camera system, and titanium design.',
    specs: { 'Processor': 'A18 Pro (6-core CPU)', 'GPU': 'A18 Pro (6-core GPU)', 'RAM': '8GB', 'Display': '6.3" Super Retina XDR OLED', 'Resolution': '2622 x 1206', 'Refresh Rate': '1-120Hz ProMotion', 'Peak Brightness': '2000 nits (outdoor)', 'Main Camera': '48MP f/1.78 (Fusion)', 'Ultra Wide': '48MP f/2.2', 'Telephoto': '12MP 5x optical zoom', 'Front Camera': '12MP TrueDepth', 'Video': '4K 120fps Dolby Vision', 'Battery': 'Up to 27 hours video', 'Charging Speed': '30W wired / 25W MagSafe', 'Storage Options': '128GB / 256GB / 512GB / 1TB', 'Weight': '199g', 'Dimensions': '149.6 x 71.5 x 8.25 mm', 'Water Resistance': 'IP68 (6m, 30 min)', 'Connectivity': '5G (mmWave + sub-6)', 'WiFi': 'Wi-Fi 7', 'Bluetooth': '5.3', 'SIM': 'eSIM (US) / nano-SIM + eSIM', 'Biometrics': 'Face ID', 'Material': 'Grade 5 Titanium', 'OS': 'iOS 18' },
    features: ['Action Button', 'Camera Control', 'USB-C', 'Titanium frame', 'Always-On Display'],
    strengths: ['Excellent camera system', 'Outstanding performance', 'Premium build quality', 'Long software support', 'ProMotion display'],
    weaknesses: ['Base storage is 128GB', 'Incremental upgrade over 15 Pro', 'No USB-C fast charge brick included', 'Expensive accessories'],
    qualityScores: [
      { criterion: 'Performance', score: 96, maxScore: 100, source: 'demo' },
      { criterion: 'Camera', score: 94, maxScore: 100, source: 'demo' },
      { criterion: 'Build Quality', score: 95, maxScore: 100, source: 'demo' },
      { criterion: 'Battery Life', score: 85, maxScore: 100, source: 'demo' },
      { criterion: 'Value', score: 74, maxScore: 100, source: 'demo' },
    ],
    overallScore: 89, reviewCount: 3421, communityRating: 4.5, verified: false, sourceNote: 'Demo data for illustration'
  },
  {
    id: 'p6', name: 'Galaxy S24 Ultra', brand: 'Samsung', category: 'tech', subcategory: 'Phones',
    price: 1299, currency: 'USD',
    description: 'Samsung\'s most powerful smartphone with integrated S Pen, titanium frame, and AI features.',
    specs: { 'Processor': 'Snapdragon 8 Gen 3 (8-core)', 'GPU': 'Adreno 750', 'RAM': '12GB', 'Display': '6.8" Dynamic AMOLED 2X', 'Resolution': '3120 x 1440 (QHD+)', 'Refresh Rate': '1-120Hz LTPO', 'Peak Brightness': '2600 nits', 'Main Camera': '200MP f/1.7', 'Ultra Wide': '12MP f/2.2', 'Telephoto': '50MP 5x + 10MP 3x', 'Front Camera': '12MP f/2.2', 'Video': '8K 30fps / 4K 120fps', 'Battery': '5,000mAh', 'Charging Speed': '45W wired / 15W wireless', 'Storage Options': '256GB / 512GB / 1TB', 'Weight': '232g', 'Dimensions': '162.3 x 79 x 8.6 mm', 'Water Resistance': 'IP68 (1.5m, 30 min)', 'Connectivity': '5G (mmWave + sub-6)', 'WiFi': 'Wi-Fi 7', 'Bluetooth': '5.3', 'SIM': 'nano-SIM + eSIM', 'Biometrics': 'Ultrasonic fingerprint + Face', 'Material': 'Titanium frame, Gorilla Armor', 'OS': 'Android 14 (One UI 6.1)' },
    features: ['S Pen', 'Galaxy AI', 'Titanium frame', 'QHD+ 120Hz display', 'Ray tracing'],
    strengths: ['Incredible 200MP camera', 'S Pen productivity', 'Large bright display', 'Galaxy AI features', 'Versatile zoom range'],
    weaknesses: ['Heavy and large', 'Expensive', 'S Pen slot takes space', 'Fingerprint scanner could be faster', 'Samsung bloatware'],
    qualityScores: [
      { criterion: 'Performance', score: 93, maxScore: 100, source: 'demo' },
      { criterion: 'Camera', score: 95, maxScore: 100, source: 'demo' },
      { criterion: 'Build Quality', score: 92, maxScore: 100, source: 'demo' },
      { criterion: 'Battery Life', score: 83, maxScore: 100, source: 'demo' },
      { criterion: 'Value', score: 70, maxScore: 100, source: 'demo' },
    ],
    overallScore: 87, reviewCount: 2876, communityRating: 4.4, verified: false, sourceNote: 'Demo data for illustration'
  },
  {
    id: 'p7', name: 'PlayStation 5 Pro', brand: 'Sony', category: 'gaming', subcategory: 'Consoles',
    price: 699, currency: 'USD',
    description: 'Enhanced PlayStation console with more powerful GPU and advanced ray tracing.',
    specs: { 'CPU': 'Custom Zen 2, 3.85GHz (8-core)', 'GPU': 'Custom RDNA, 16.7 TFLOPS', 'GPU Clock': '2.35 GHz', 'RAM': '16GB GDDR6', 'RAM Speed': '18 Gbps', 'Storage': '2TB NVMe SSD', 'Read Speed': '5.5 GB/s', 'Expandable Storage': 'M.2 NVMe slot', 'Optical Drive': 'None (attachment sold separately)', 'Max Resolution': '8K', 'Frame Rate': 'Up to 120fps (4K)', 'Ray Tracing': 'Advanced hardware RT', 'HDR': 'HDR10', 'Audio': '3D Audio (Tempest Engine)', 'Ports': '2x USB-C, 1x USB-A, HDMI 2.1, Ethernet', 'WiFi': 'Wi-Fi 7', 'Bluetooth': '5.1', 'Controller': 'DualSense (haptic feedback)', 'Power': '350W', 'Dimensions': '388 x 89 x 216 mm', 'Weight': '3.1 kg', 'Backward Compat': 'PS4 + PS VR2' },
    features: ['PlayStation VR2 support', '8K output', 'Wi-Fi 7', 'Ultra HD Blu-ray (with drive attachment)', 'DualSense controller'],
    strengths: ['Significant GPU upgrade', 'Large 2TB storage', 'Better ray tracing', 'Quieter operation', 'Backward compatible'],
    weaknesses: ['No disc drive included', 'Expensive', 'Large form factor', 'Limited exclusive enhanced titles at launch'],
    qualityScores: [
      { criterion: 'Performance', score: 91, maxScore: 100, source: 'demo' },
      { criterion: 'Build Quality', score: 85, maxScore: 100, source: 'demo' },
      { criterion: 'Features', score: 88, maxScore: 100, source: 'demo' },
      { criterion: 'Game Library', score: 92, maxScore: 100, source: 'demo' },
      { criterion: 'Value', score: 72, maxScore: 100, source: 'demo' },
    ],
    overallScore: 86, reviewCount: 1567, communityRating: 4.3, verified: false, sourceNote: 'Demo data for illustration'
  },
  {
    id: 'p8', name: 'Xbox Series X', brand: 'Microsoft', category: 'gaming', subcategory: 'Consoles',
    price: 499, currency: 'USD',
    description: 'Microsoft\'s flagship console with powerful hardware and Game Pass integration.',
    specs: { 'CPU': 'Custom Zen 2, 3.8GHz (8-core)', 'GPU': 'Custom RDNA 2, 12 TFLOPS', 'GPU Clock': '1.825 GHz', 'RAM': '16GB GDDR6', 'RAM Speed': '10 Gbps (10GB) / 6 Gbps (6GB)', 'Storage': '1TB NVMe SSD', 'Read Speed': '2.4 GB/s', 'Expandable Storage': '1TB expansion card slot', 'Optical Drive': '4K UHD Blu-ray (included)', 'Max Resolution': '8K', 'Frame Rate': 'Up to 120fps (4K)', 'Ray Tracing': 'Hardware-accelerated RT', 'HDR': 'Dolby Vision, HDR10', 'Audio': 'Dolby Atmos, DTS:X', 'Ports': '3x USB-A, 1x USB-C, HDMI 2.1, Ethernet', 'WiFi': 'Wi-Fi 6E', 'Bluetooth': '5.2', 'Controller': 'Xbox Wireless (AA batteries)', 'Power': '315W', 'Dimensions': '301 x 151 x 151 mm', 'Weight': '4.45 kg', 'Backward Compat': 'Xbox One, 360, Original Xbox' },
    features: ['Game Pass', 'Quick Resume', 'Smart Delivery', 'Backward compatibility', '4K Blu-ray'],
    strengths: ['Game Pass is incredible value', 'Quick Resume works great', 'Strong backward compatibility', 'Included disc drive', 'Competitive price'],
    weaknesses: ['Fewer exclusive titles', 'Controller uses AA batteries', 'UI can be cluttered', 'Expansion storage is expensive'],
    qualityScores: [
      { criterion: 'Performance', score: 87, maxScore: 100, source: 'demo' },
      { criterion: 'Build Quality', score: 86, maxScore: 100, source: 'demo' },
      { criterion: 'Features', score: 90, maxScore: 100, source: 'demo' },
      { criterion: 'Game Library', score: 84, maxScore: 100, source: 'demo' },
      { criterion: 'Value', score: 88, maxScore: 100, source: 'demo' },
    ],
    overallScore: 87, reviewCount: 2134, communityRating: 4.3, verified: false, sourceNote: 'Demo data for illustration'
  },
  {
    id: 'p9', name: 'Razer DeathAdder V3 Pro', brand: 'Razer', category: 'gaming', subcategory: 'Mice',
    price: 149, currency: 'USD',
    description: 'Professional-grade wireless gaming mouse with Focus Pro 30K sensor.',
    specs: { 'Sensor': 'Focus Pro 30K', 'DPI Range': '100 – 30,000', 'Tracking Speed': '750 IPS', 'Acceleration': '70G', 'Polling Rate': '4000Hz (HyperPolling)', 'Switches': 'Optical Gen-3 (100M clicks)', 'Buttons': '5 programmable', 'Scroll Wheel': 'Tactile scroll', 'Weight': '63g', 'Battery': '90 hours (1000Hz)', 'Charging': 'USB-C', 'Connection': '2.4GHz dongle / Bluetooth', 'Cable': 'Speedflex USB-C (paracord)', 'Grip Type': 'Ergonomic (right-hand)', 'Feet': 'PTFE', 'Onboard Memory': '5 profiles', 'RGB': 'None', 'Dimensions': '128.3 x 67.7 x 43.7 mm', 'Software': 'Razer Synapse 4' },
    features: ['HyperPolling Wireless', 'Ergonomic shape', 'On-board memory', 'Razer Synapse', 'USB-C charging'],
    strengths: ['Flawless sensor', 'Incredibly lightweight', 'Comfortable ergonomic shape', 'Outstanding battery life', 'No perceptible latency'],
    weaknesses: ['Right-handed only', 'No RGB', 'Expensive for a mouse', 'Dongle required for best performance'],
    qualityScores: [
      { criterion: 'Performance', score: 96, maxScore: 100, source: 'demo' },
      { criterion: 'Build Quality', score: 88, maxScore: 100, source: 'demo' },
      { criterion: 'Comfort', score: 91, maxScore: 100, source: 'demo' },
      { criterion: 'Battery', score: 93, maxScore: 100, source: 'demo' },
      { criterion: 'Value', score: 80, maxScore: 100, source: 'demo' },
    ],
    overallScore: 90, reviewCount: 923, communityRating: 4.6, verified: false, sourceNote: 'Demo data for illustration'
  },
  {
    id: 'p10', name: 'Nike Air Zoom Pegasus 41', brand: 'Nike', category: 'fitness', subcategory: 'Running Shoes',
    price: 140, currency: 'USD',
    description: 'Versatile daily running shoe with responsive Zoom Air cushioning.',
    specs: { 'Weight': '283g (Men\'s US 10)', 'Drop': '10mm', 'Stack Height': '33mm heel / 23mm forefoot', 'Cushioning': 'ReactX + Zoom Air', 'Midsole': 'ReactX foam', 'Outsole': 'Rubber waffle pattern', 'Upper': 'Engineered mesh (breathable)', 'Lacing': 'Flywire cables + traditional', 'Heel Counter': 'Internal', 'Tongue': 'Padded, gusseted', 'Arch Support': 'Neutral', 'Best For': 'Daily training, 5K–Marathon', 'Terrain': 'Road', 'Reflective': 'Heel tab', 'Sizes': 'Men 6–15, Women 5–12', 'Width Options': 'Standard, Wide, Extra Wide', 'Carbon Plate': 'No', 'Sustainability': 'Standard materials' },
    features: ['Zoom Air unit', 'ReactX foam', 'Flywire cables', 'Padded tongue', 'Breathable mesh'],
    strengths: ['Versatile for all distances', 'Comfortable daily trainer', 'Reliable cushioning', 'Good breathability', 'Wide size availability'],
    weaknesses: ['Not the lightest option', 'Outsole durability average', 'Not ideal for speed work', 'Basic color options'],
    qualityScores: [
      { criterion: 'Performance', score: 84, maxScore: 100, source: 'demo' },
      { criterion: 'Comfort', score: 88, maxScore: 100, source: 'demo' },
      { criterion: 'Durability', score: 80, maxScore: 100, source: 'demo' },
      { criterion: 'Value', score: 86, maxScore: 100, source: 'demo' },
    ],
    overallScore: 85, reviewCount: 4521, communityRating: 4.4, verified: false, sourceNote: 'Demo data for illustration'
  },
  {
    id: 'p11', name: 'ASICS Gel-Nimbus 26', brand: 'ASICS', category: 'fitness', subcategory: 'Running Shoes',
    price: 160, currency: 'USD',
    description: 'Premium cushioned running shoe with FF BLAST PLUS ECO foam.',
    specs: { 'Weight': '295g (Men\'s US 10)', 'Drop': '8mm', 'Stack Height': '41mm heel / 33mm forefoot', 'Cushioning': 'FF BLAST PLUS ECO', 'Midsole': 'FF BLAST PLUS ECO foam', 'Outsole': 'AHAR+ rubber', 'Upper': 'Engineered knit (stretchy)', 'Lacing': 'Traditional flat lace', 'Heel Counter': 'External stabilizer', 'Tongue': 'Thin gusseted', 'Arch Support': 'Neutral (OrthoLite sockliner)', 'Best For': 'Long runs, recovery', 'Terrain': 'Road', 'Reflective': 'Yes (multiple zones)', 'Sizes': 'Men 6–16, Women 5–13', 'Width Options': 'Standard, Wide', 'Carbon Plate': 'No', 'Sustainability': 'Recycled materials (20%+)' },
    features: ['PureGEL technology', 'OrthoLite sockliner', 'Reflective details', 'Engineered knit upper', 'Wide option available'],
    strengths: ['Incredible cushioning', 'Very comfortable for long runs', 'Good stability', 'Durable outsole', 'Sustainable materials'],
    weaknesses: ['Heavier than competitors', 'Not responsive enough for tempo runs', 'Runs warm', 'Premium price'],
    qualityScores: [
      { criterion: 'Performance', score: 82, maxScore: 100, source: 'demo' },
      { criterion: 'Comfort', score: 93, maxScore: 100, source: 'demo' },
      { criterion: 'Durability', score: 89, maxScore: 100, source: 'demo' },
      { criterion: 'Value', score: 80, maxScore: 100, source: 'demo' },
    ],
    overallScore: 86, reviewCount: 2876, communityRating: 4.5, verified: false, sourceNote: 'Demo data for illustration'
  },
  {
    id: 'p12', name: 'Samsung 65" S90D OLED', brand: 'Samsung', category: 'home', subcategory: 'TVs',
    price: 1799, currency: 'USD',
    description: 'QD-OLED TV with stunning contrast, vibrant colors, and smart features.',
    specs: { 'Panel Type': 'QD-OLED', 'Screen Size': '65 inches', 'Resolution': '4K (3840 x 2160)', 'Refresh Rate': '120Hz (144Hz VRR)', 'Response Time': '0.1ms', 'HDR': 'HDR10+, Dolby Vision, HLG', 'Peak Brightness': '2000 nits', 'Color Gamut': '99.3% DCI-P3', 'Contrast Ratio': 'Infinite (OLED)', 'Viewing Angle': '178°', 'Smart TV OS': 'Tizen OS 8.0', 'Voice Assistants': 'Bixby, Alexa, Google', 'HDMI Ports': '4x HDMI 2.1', 'USB Ports': '2x USB', 'eARC': 'Yes (HDMI 3)', 'VRR': 'AMD FreeSync Premium', 'ALLM': 'Yes', 'Audio': '60W 4.2.2ch (Dolby Atmos)', 'Speakers': 'Object Tracking Sound+', 'Dimensions (w/stand)': '1449 x 892 x 290 mm', 'Weight': '21.2 kg', 'Wall Mount': 'VESA 300x300' },
    features: ['Quantum Dot OLED', 'Dolby Atmos', 'Gaming Hub', '4x HDMI 2.1', 'AI Upscaling'],
    strengths: ['Exceptional picture quality', 'Perfect blacks', 'Vibrant QD-OLED colors', 'Great for gaming', 'Thin design'],
    weaknesses: ['Risk of burn-in', 'ABL can be aggressive', 'Stand is wide', 'Tizen ads'],
    qualityScores: [
      { criterion: 'Picture Quality', score: 94, maxScore: 100, source: 'demo' },
      { criterion: 'Build Quality', score: 87, maxScore: 100, source: 'demo' },
      { criterion: 'Features', score: 88, maxScore: 100, source: 'demo' },
      { criterion: 'Value', score: 85, maxScore: 100, source: 'demo' },
    ],
    overallScore: 89, reviewCount: 1234, communityRating: 4.5, verified: false, sourceNote: 'Demo data for illustration'
  },
];

export const demoComparisons: Comparison[] = [
  {
    id: 'c1',
    title: 'MacBook Pro M4 Pro vs ThinkPad X1 Carbon',
    description: 'Comparing the two premium laptops for professionals who need the best portable workstation.',
    category: 'tech',
    items: [
      { productId: 'p1', product: demoProducts[0], scores: demoProducts[0].qualityScores },
      { productId: 'p2', product: demoProducts[1], scores: demoProducts[1].qualityScores },
    ],
    criteria: [
      { key: 'performance', label: 'Performance' },
      { key: 'build_quality', label: 'Build Quality' },
      { key: 'battery', label: 'Battery Life' },
      { key: 'display', label: 'Display' },
      { key: 'value', label: 'Value' },
    ],
    author: demoUsers[0],
    createdAt: '2024-11-15',
    voteCountA: 1847,
    voteCountB: 1234,
    commentCount: 342,
    viewCount: 45200,
    summary: 'The MacBook Pro leads in raw performance and battery life, while the ThinkPad X1 Carbon wins on portability and value.',
    tags: ['laptops', 'productivity', 'premium'],
    status: 'featured',
  },
  {
    id: 'c2',
    title: 'Sony WH-1000XM5 vs AirPods Max',
    description: 'The ultimate noise-canceling headphone showdown.',
    category: 'entertainment',
    items: [
      { productId: 'p3', product: demoProducts[2], scores: demoProducts[2].qualityScores },
      { productId: 'p4', product: demoProducts[3], scores: demoProducts[3].qualityScores },
    ],
    criteria: [
      { key: 'sound', label: 'Sound Quality' },
      { key: 'anc', label: 'Noise Canceling' },
      { key: 'comfort', label: 'Comfort' },
      { key: 'battery', label: 'Battery' },
      { key: 'value', label: 'Value' },
    ],
    author: demoUsers[1],
    createdAt: '2024-11-10',
    voteCountA: 2345,
    voteCountB: 1567,
    commentCount: 456,
    viewCount: 67800,
    summary: 'Sony offers better value and noise canceling, while Apple delivers superior sound quality and ecosystem integration.',
    tags: ['headphones', 'audio', 'noise-canceling'],
    status: 'featured',
  },
  {
    id: 'c3',
    title: 'iPhone 16 Pro vs Galaxy S24 Ultra',
    description: 'Flagship phone face-off: Apple\'s refinement vs Samsung\'s everything-including-the-kitchen-sink approach.',
    category: 'tech',
    items: [
      { productId: 'p5', product: demoProducts[4], scores: demoProducts[4].qualityScores },
      { productId: 'p6', product: demoProducts[5], scores: demoProducts[5].qualityScores },
    ],
    criteria: [
      { key: 'performance', label: 'Performance' },
      { key: 'camera', label: 'Camera' },
      { key: 'build', label: 'Build Quality' },
      { key: 'battery', label: 'Battery' },
      { key: 'value', label: 'Value' },
    ],
    author: demoUsers[2],
    createdAt: '2024-11-08',
    voteCountA: 3456,
    voteCountB: 2890,
    commentCount: 892,
    viewCount: 123400,
    summary: 'iPhone leads in performance and ecosystem, Galaxy wins with camera versatility and customization.',
    tags: ['phones', 'flagship', 'mobile'],
    status: 'active',
  },
  {
    id: 'c4',
    title: 'PS5 Pro vs Xbox Series X',
    description: 'Which console deserves a spot under your TV?',
    category: 'gaming',
    items: [
      { productId: 'p7', product: demoProducts[6], scores: demoProducts[6].qualityScores },
      { productId: 'p8', product: demoProducts[7], scores: demoProducts[7].qualityScores },
    ],
    criteria: [
      { key: 'performance', label: 'Performance' },
      { key: 'build', label: 'Build Quality' },
      { key: 'features', label: 'Features' },
      { key: 'library', label: 'Game Library' },
      { key: 'value', label: 'Value' },
    ],
    author: demoUsers[3],
    createdAt: '2024-11-05',
    voteCountA: 4120,
    voteCountB: 3890,
    commentCount: 1245,
    viewCount: 189000,
    summary: 'PS5 Pro has the edge in raw power, but Xbox wins on value with Game Pass.',
    tags: ['consoles', 'gaming', 'entertainment'],
    status: 'active',
  },
  {
    id: 'c5',
    title: 'Nike Pegasus 41 vs ASICS Gel-Nimbus 26',
    description: 'Two daily trainers compared for comfort, durability, and performance.',
    category: 'fitness',
    items: [
      { productId: 'p10', product: demoProducts[9], scores: demoProducts[9].qualityScores },
      { productId: 'p11', product: demoProducts[10], scores: demoProducts[10].qualityScores },
    ],
    criteria: [
      { key: 'performance', label: 'Performance' },
      { key: 'comfort', label: 'Comfort' },
      { key: 'durability', label: 'Durability' },
      { key: 'value', label: 'Value' },
    ],
    author: demoUsers[4],
    createdAt: '2024-11-01',
    voteCountA: 1890,
    voteCountB: 2100,
    commentCount: 234,
    viewCount: 34500,
    summary: 'Nike is more versatile and lighter, ASICS offers superior cushioning for long-distance runners.',
    tags: ['running', 'shoes', 'fitness'],
    status: 'active',
  },
];

export const demoPosts: CommunityPost[] = [
  {
    id: 'post1', type: 'question', title: 'Best budget wireless earbuds under $80?',
    body: 'Looking for wireless earbuds that have decent sound quality and good battery life. I mainly listen to hip-hop and podcasts. ANC would be nice but not required. What are you all using?',
    author: demoUsers[2], category: 'entertainment', tags: ['earbuds', 'budget', 'audio'],
    createdAt: '2024-11-18', voteCount: 89, commentCount: 34, viewCount: 2340,
  },
  {
    id: 'post2', type: 'discussion', title: 'Is OLED really worth the premium for a gaming TV?',
    body: 'I\'ve been going back and forth between a high-end LED and an OLED for my gaming setup. The price difference is significant. Those of you who made the switch to OLED - was it worth it? Any burn-in issues with static HUD elements?',
    author: demoUsers[3], category: 'gaming', tags: ['tv', 'oled', 'gaming-setup'],
    createdAt: '2024-11-17', voteCount: 156, commentCount: 67, viewCount: 5670,
  },
  {
    id: 'post3', type: 'recommendation', title: 'The standing desk that changed my workflow',
    body: 'After trying three different standing desks over the past year, I finally found one that checks all the boxes. Sharing my experience and what to look for when shopping for one.',
    author: demoUsers[0], category: 'home', tags: ['desk', 'ergonomics', 'home-office'],
    createdAt: '2024-11-16', voteCount: 234, commentCount: 45, viewCount: 8900,
  },
  {
    id: 'post4', type: 'comparison', title: 'I tested 5 robot vacuums so you don\'t have to',
    body: 'Spent the last month rotating through five popular robot vacuums in my 1,500 sq ft apartment. Here\'s how they stacked up across suction power, navigation, app experience, and noise levels.',
    author: demoUsers[1], category: 'home', tags: ['robot-vacuum', 'smart-home', 'cleaning'],
    createdAt: '2024-11-14', voteCount: 445, commentCount: 89, viewCount: 15600,
    comparisonId: 'c1',
  },
  {
    id: 'post5', type: 'question', title: 'Mechanical keyboard for programming - what do you recommend?',
    body: 'Software developer here, typing 8+ hours a day. Need something with good tactile feedback that won\'t wake up my partner. Budget is flexible for the right keyboard.',
    author: demoUsers[4], category: 'tech', tags: ['keyboard', 'programming', 'mechanical'],
    createdAt: '2024-11-13', voteCount: 178, commentCount: 92, viewCount: 7800,
  },
];

export const demoComments: Comment[] = [
  {
    id: 'cm1', author: demoUsers[1], body: 'Great comparison! I went with the MacBook Pro and haven\'t looked back. The battery life alone makes it worth the premium.', createdAt: '2024-11-16', likes: 23,
    replies: [
      { id: 'cm1r1', author: demoUsers[2], body: 'How\'s the performance for video editing? I\'m torn between the two.', createdAt: '2024-11-16', likes: 8, replies: [] },
    ],
  },
  {
    id: 'cm2', author: demoUsers[3], body: 'The ThinkPad keyboard is unmatched though. As someone who types all day, that matters more than raw performance.', createdAt: '2024-11-16', likes: 45, replies: [],
  },
  {
    id: 'cm3', author: demoUsers[4], body: 'Worth noting that the ThinkPad is significantly lighter. If you travel a lot, that 1kg difference is huge.', createdAt: '2024-11-17', likes: 31, replies: [],
  },
];

export const demoCollections: Collection[] = [
  {
    id: 'col1', name: 'My Dream Setup', description: 'The ultimate workspace I\'m building towards.',
    owner: demoUsers[5], items: [
      { id: 'ci1', type: 'product', itemId: 'p1', addedAt: '2024-11-10', note: 'Need this for work' },
      { id: 'ci2', type: 'product', itemId: 'p3', addedAt: '2024-11-10' },
      { id: 'ci3', type: 'product', itemId: 'p12', addedAt: '2024-11-12' },
    ],
    isPublic: true, createdAt: '2024-11-10',
  },
  {
    id: 'col2', name: 'Gift Ideas 2024', description: 'Holiday shopping research.',
    owner: demoUsers[5], items: [
      { id: 'ci4', type: 'product', itemId: 'p3', addedAt: '2024-11-15' },
      { id: 'ci5', type: 'product', itemId: 'p9', addedAt: '2024-11-15' },
      { id: 'ci6', type: 'comparison', itemId: 'c2', addedAt: '2024-11-16' },
    ],
    isPublic: false, createdAt: '2024-11-15',
  },
  {
    id: 'col3', name: 'Best Running Gear', description: 'Curated running equipment recommendations.',
    owner: demoUsers[4], items: [
      { id: 'ci7', type: 'product', itemId: 'p10', addedAt: '2024-10-20' },
      { id: 'ci8', type: 'product', itemId: 'p11', addedAt: '2024-10-20' },
      { id: 'ci9', type: 'comparison', itemId: 'c5', addedAt: '2024-11-01' },
    ],
    isPublic: true, createdAt: '2024-10-20',
  },
];

export const demoNotifications: Notification[] = [
  { id: 'n1', type: 'vote', title: 'New votes on your comparison', body: '12 people voted on "MacBook Pro M4 Pro vs ThinkPad X1 Carbon"', read: false, createdAt: '2024-11-18T10:30:00Z', link: '/compare/c1' },
  { id: 'n2', type: 'comment', title: 'New comment', body: 'Sarah Kim commented on your comparison', read: false, createdAt: '2024-11-18T09:15:00Z', link: '/compare/c1' },
  { id: 'n3', type: 'follow', title: 'New follower', body: 'techreviewer started following you', read: true, createdAt: '2024-11-17T14:20:00Z', link: '/profile/techreviewer' },
  { id: 'n4', type: 'mention', title: 'You were mentioned', body: 'Marcus Johnson mentioned you in a discussion about budget laptops', read: true, createdAt: '2024-11-17T11:00:00Z' },
  { id: 'n5', type: 'reply', title: 'Reply to your comment', body: 'Alex Chen replied to your comment on the headphone comparison', read: true, createdAt: '2024-11-16T16:45:00Z', link: '/compare/c2' },
];

export function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toString();
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getScoreColor(score: number): string {
  if (score >= 90) return 'var(--score-excellent)';
  if (score >= 80) return 'var(--score-good)';
  if (score >= 70) return 'var(--score-average)';
  if (score >= 60) return 'var(--score-below)';
  return 'var(--score-poor)';
}
