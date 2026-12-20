export interface Website {
  id: string;
  name: string;
  url: string;
  status: 'healthy' | 'warning' | 'critical' | 'offline';
  uptime: number;
  lastChecked: string;
  activeIssues: number;
  category: string;
  monitoringEnabled: boolean;
  addedDate: string;
  responseTime: number;
  pages: MonitoredPage[];
}

export interface MonitoredPage {
  path: string;
  label: string;
  status: 'ok' | 'warning' | 'error';
  lastChecked: string;
}

export interface Issue {
  id: string;
  websiteId: string;
  websiteName: string;
  title: string;
  description: string;
  severity: 'critical' | 'warning' | 'info';
  status: 'open' | 'investigating' | 'resolved';
  firstDetected: string;
  lastDetected: string;
  category: string;
}

export interface Alert {
  id: string;
  websiteId: string;
  websiteName: string;
  title: string;
  message: string;
  severity: 'critical' | 'warning' | 'info' | 'resolved';
  timestamp: string;
  read: boolean;
}

export interface AgencyClient {
  id: string;
  name: string;
  websites: number;
  healthyWebsites: number;
  activeIssues: number;
  lastReport: string;
  plan: string;
}

export interface UptimeEntry {
  date: string;
  uptime: number;
  responseTime: number;
}

// Demo data label
export const DEMO_LABEL = 'Sample data for demonstration purposes';

export const websites: Website[] = [
  {
    id: 'w1',
    name: 'Sunrise Bakery',
    url: 'https://sunrisebakery.com',
    status: 'healthy',
    uptime: 99.97,
    lastChecked: new Date(Date.now() - 120000).toISOString(),
    activeIssues: 0,
    category: 'Restaurant',
    monitoringEnabled: true,
    addedDate: '2024-09-15',
    responseTime: 245,
    pages: [
      { path: '/', label: 'Homepage', status: 'ok', lastChecked: new Date(Date.now() - 120000).toISOString() },
      { path: '/menu', label: 'Menu', status: 'ok', lastChecked: new Date(Date.now() - 120000).toISOString() },
      { path: '/order', label: 'Online Order', status: 'ok', lastChecked: new Date(Date.now() - 120000).toISOString() },
      { path: '/contact', label: 'Contact', status: 'ok', lastChecked: new Date(Date.now() - 120000).toISOString() },
    ],
  },
  {
    id: 'w2',
    name: 'Peak Dental Care',
    url: 'https://peakdentalcare.com',
    status: 'warning',
    uptime: 99.82,
    lastChecked: new Date(Date.now() - 300000).toISOString(),
    activeIssues: 2,
    category: 'Healthcare',
    monitoringEnabled: true,
    addedDate: '2024-10-02',
    responseTime: 890,
    pages: [
      { path: '/', label: 'Homepage', status: 'ok', lastChecked: new Date(Date.now() - 300000).toISOString() },
      { path: '/book', label: 'Book Appointment', status: 'warning', lastChecked: new Date(Date.now() - 300000).toISOString() },
      { path: '/services', label: 'Services', status: 'ok', lastChecked: new Date(Date.now() - 300000).toISOString() },
      { path: '/contact', label: 'Contact', status: 'error', lastChecked: new Date(Date.now() - 300000).toISOString() },
    ],
  },
  {
    id: 'w3',
    name: 'Metro Plumbing Co',
    url: 'https://metroplumbing.co',
    status: 'critical',
    uptime: 97.4,
    lastChecked: new Date(Date.now() - 60000).toISOString(),
    activeIssues: 3,
    category: 'Home Services',
    monitoringEnabled: true,
    addedDate: '2024-08-20',
    responseTime: 2450,
    pages: [
      { path: '/', label: 'Homepage', status: 'error', lastChecked: new Date(Date.now() - 60000).toISOString() },
      { path: '/quote', label: 'Get a Quote', status: 'error', lastChecked: new Date(Date.now() - 60000).toISOString() },
      { path: '/services', label: 'Services', status: 'warning', lastChecked: new Date(Date.now() - 60000).toISOString() },
      { path: '/emergency', label: 'Emergency', status: 'error', lastChecked: new Date(Date.now() - 60000).toISOString() },
    ],
  },
  {
    id: 'w4',
    name: 'Coastal Realty',
    url: 'https://coastalrealty.com',
    status: 'healthy',
    uptime: 99.99,
    lastChecked: new Date(Date.now() - 180000).toISOString(),
    activeIssues: 0,
    category: 'Real Estate',
    monitoringEnabled: true,
    addedDate: '2024-07-10',
    responseTime: 320,
    pages: [
      { path: '/', label: 'Homepage', status: 'ok', lastChecked: new Date(Date.now() - 180000).toISOString() },
      { path: '/listings', label: 'Listings', status: 'ok', lastChecked: new Date(Date.now() - 180000).toISOString() },
      { path: '/contact', label: 'Contact Agent', status: 'ok', lastChecked: new Date(Date.now() - 180000).toISOString() },
    ],
  },
  {
    id: 'w5',
    name: 'Bloom Flower Shop',
    url: 'https://bloomflowers.shop',
    status: 'healthy',
    uptime: 99.91,
    lastChecked: new Date(Date.now() - 240000).toISOString(),
    activeIssues: 0,
    category: 'Retail',
    monitoringEnabled: true,
    addedDate: '2024-11-01',
    responseTime: 410,
    pages: [
      { path: '/', label: 'Homepage', status: 'ok', lastChecked: new Date(Date.now() - 240000).toISOString() },
      { path: '/shop', label: 'Shop', status: 'ok', lastChecked: new Date(Date.now() - 240000).toISOString() },
      { path: '/delivery', label: 'Delivery Info', status: 'ok', lastChecked: new Date(Date.now() - 240000).toISOString() },
    ],
  },
  {
    id: 'w6',
    name: 'Summit Fitness',
    url: 'https://summitfitness.com',
    status: 'warning',
    uptime: 99.6,
    lastChecked: new Date(Date.now() - 420000).toISOString(),
    activeIssues: 1,
    category: 'Health & Fitness',
    monitoringEnabled: true,
    addedDate: '2024-10-15',
    responseTime: 670,
    pages: [
      { path: '/', label: 'Homepage', status: 'ok', lastChecked: new Date(Date.now() - 420000).toISOString() },
      { path: '/classes', label: 'Class Schedule', status: 'warning', lastChecked: new Date(Date.now() - 420000).toISOString() },
      { path: '/join', label: 'Join Now', status: 'ok', lastChecked: new Date(Date.now() - 420000).toISOString() },
    ],
  },
];

export const issues: Issue[] = [
  {
    id: 'i1',
    websiteId: 'w3',
    websiteName: 'Metro Plumbing Co',
    title: 'Homepage returning 503 error',
    description: 'The main homepage is intermittently returning 503 Service Unavailable errors. Potential server overload or misconfiguration detected.',
    severity: 'critical',
    status: 'open',
    firstDetected: new Date(Date.now() - 3600000).toISOString(),
    lastDetected: new Date(Date.now() - 60000).toISOString(),
    category: 'Availability',
  },
  {
    id: 'i2',
    websiteId: 'w3',
    websiteName: 'Metro Plumbing Co',
    title: 'Quote request form not submitting',
    description: 'The quote request form on /quote fails to submit. The form action endpoint returns a 404 error. Customers cannot request quotes.',
    severity: 'critical',
    status: 'investigating',
    firstDetected: new Date(Date.now() - 7200000).toISOString(),
    lastDetected: new Date(Date.now() - 60000).toISOString(),
    category: 'Forms',
  },
  {
    id: 'i3',
    websiteId: 'w2',
    websiteName: 'Peak Dental Care',
    title: 'Booking widget loading slowly',
    description: 'The third-party booking widget on /book takes over 8 seconds to load. Potential customers may leave before the form appears.',
    severity: 'warning',
    status: 'open',
    firstDetected: new Date(Date.now() - 86400000).toISOString(),
    lastDetected: new Date(Date.now() - 300000).toISOString(),
    category: 'Performance',
  },
  {
    id: 'i4',
    websiteId: 'w2',
    websiteName: 'Peak Dental Care',
    title: 'Contact phone number link broken',
    description: 'The tel: link on the contact page is malformed and does not trigger the phone dialer on mobile devices.',
    severity: 'warning',
    status: 'open',
    firstDetected: new Date(Date.now() - 172800000).toISOString(),
    lastDetected: new Date(Date.now() - 300000).toISOString(),
    category: 'Links',
  },
  {
    id: 'i5',
    websiteId: 'w3',
    websiteName: 'Metro Plumbing Co',
    title: 'Emergency page unreachable',
    description: 'The /emergency page returns a 500 Internal Server Error. Emergency customers cannot access urgent contact information.',
    severity: 'critical',
    status: 'open',
    firstDetected: new Date(Date.now() - 1800000).toISOString(),
    lastDetected: new Date(Date.now() - 60000).toISOString(),
    category: 'Availability',
  },
  {
    id: 'i6',
    websiteId: 'w6',
    websiteName: 'Summit Fitness',
    title: 'Class schedule page outdated',
    description: 'The class schedule page has not been updated in 14 days. Content may be stale and inaccurate for current visitors.',
    severity: 'info',
    status: 'open',
    firstDetected: new Date(Date.now() - 1209600000).toISOString(),
    lastDetected: new Date(Date.now() - 420000).toISOString(),
    category: 'Content',
  },
  {
    id: 'i7',
    websiteId: 'w1',
    websiteName: 'Sunrise Bakery',
    title: 'SSL certificate renewed successfully',
    description: 'SSL certificate was automatically renewed. No action required.',
    severity: 'info',
    status: 'resolved',
    firstDetected: new Date(Date.now() - 604800000).toISOString(),
    lastDetected: new Date(Date.now() - 604800000).toISOString(),
    category: 'Security',
  },
];

export const alerts: Alert[] = [
  {
    id: 'a1',
    websiteId: 'w3',
    websiteName: 'Metro Plumbing Co',
    title: 'Critical: Homepage down',
    message: 'Metro Plumbing Co homepage is returning 503 errors and may be inaccessible to customers.',
    severity: 'critical',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    read: false,
  },
  {
    id: 'a2',
    websiteId: 'w3',
    websiteName: 'Metro Plumbing Co',
    title: 'Critical: Quote form broken',
    message: 'The quote request form is not submitting. Potential customers cannot request quotes.',
    severity: 'critical',
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    read: false,
  },
  {
    id: 'a3',
    websiteId: 'w2',
    websiteName: 'Peak Dental Care',
    title: 'Warning: Slow booking widget',
    message: 'The booking widget on Peak Dental Care is loading slowly (8+ seconds).',
    severity: 'warning',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    read: true,
  },
  {
    id: 'a4',
    websiteId: 'w3',
    websiteName: 'Metro Plumbing Co',
    title: 'Critical: Emergency page down',
    message: 'The emergency contact page is returning 500 errors.',
    severity: 'critical',
    timestamp: new Date(Date.now() - 1800000).toISOString(),
    read: false,
  },
  {
    id: 'a5',
    websiteId: 'w1',
    websiteName: 'Sunrise Bakery',
    title: 'Resolved: SSL renewed',
    message: 'SSL certificate for Sunrise Bakery was automatically renewed.',
    severity: 'resolved',
    timestamp: new Date(Date.now() - 604800000).toISOString(),
    read: true,
  },
  {
    id: 'a6',
    websiteId: 'w6',
    websiteName: 'Summit Fitness',
    title: 'Info: Stale content detected',
    message: 'Class schedule page has not been updated in 14 days.',
    severity: 'info',
    timestamp: new Date(Date.now() - 1209600000).toISOString(),
    read: true,
  },
];

export const agencyClients: AgencyClient[] = [
  { id: 'c1', name: 'Riverside Group', websites: 4, healthyWebsites: 3, activeIssues: 2, lastReport: '2024-12-15', plan: 'Professional' },
  { id: 'c2', name: 'Downtown Collective', websites: 7, healthyWebsites: 7, activeIssues: 0, lastReport: '2024-12-14', plan: 'Agency' },
  { id: 'c3', name: 'Harbor Ventures', websites: 3, healthyWebsites: 2, activeIssues: 1, lastReport: '2024-12-13', plan: 'Professional' },
  { id: 'c4', name: 'Summit Partners', websites: 5, healthyWebsites: 5, activeIssues: 0, lastReport: '2024-12-12', plan: 'Agency' },
  { id: 'c5', name: 'Valley Tech Co', websites: 2, healthyWebsites: 1, activeIssues: 3, lastReport: '2024-12-10', plan: 'Starter' },
];

export function generateUptimeData(days: number): UptimeEntry[] {
  const data: UptimeEntry[] = [];
  const now = new Date();
  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    data.push({
      date: date.toISOString().split('T')[0],
      uptime: 97 + Math.random() * 3,
      responseTime: 200 + Math.random() * 400,
    });
  }
  return data;
}

export const weeklyStats = {
  checksPerformed: 12847,
  issuesDetected: 8,
  issuesResolved: 5,
  avgResponseTime: 342,
  uptimeAvg: 99.4,
};
