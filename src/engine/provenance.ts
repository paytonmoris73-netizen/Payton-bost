export interface DataSource {
  id: string;
  name: string;
  url?: string;
  type: SourceType;
  retrievedAt: string;
  lastVerified?: string;
  reliability: 'high' | 'medium' | 'low' | 'unverified';
}

export type SourceType =
  | 'manufacturer'
  | 'independent_review'
  | 'lab_testing'
  | 'retailer'
  | 'customer_review'
  | 'community';

export type VerificationStatus =
  | 'verified'
  | 'multiple_sources'
  | 'community_reported'
  | 'unverified'
  | 'outdated'
  | 'unavailable';

export interface DataClaim {
  id: string;
  productId: string;
  field: string;
  value: string;
  source: DataSource;
  verificationStatus: VerificationStatus;
  lastChecked: string;
  notes?: string;
}

export function getVerificationLabel(status: VerificationStatus): string {
  switch (status) {
    case 'verified': return 'Verified';
    case 'multiple_sources': return 'Multiple Sources';
    case 'community_reported': return 'Community Reported';
    case 'unverified': return 'Unverified';
    case 'outdated': return 'May Be Outdated';
    case 'unavailable': return 'Information Unavailable';
  }
}

export function getVerificationColor(status: VerificationStatus): string {
  switch (status) {
    case 'verified': return 'var(--success)';
    case 'multiple_sources': return 'var(--success)';
    case 'community_reported': return 'var(--info)';
    case 'unverified': return 'var(--warning)';
    case 'outdated': return 'var(--warning)';
    case 'unavailable': return 'var(--text-tertiary)';
  }
}

export function getSourceTypeLabel(type: SourceType): string {
  switch (type) {
    case 'manufacturer': return 'Official Manufacturer';
    case 'independent_review': return 'Independent Review';
    case 'lab_testing': return 'Published Testing';
    case 'retailer': return 'Retailer Listing';
    case 'customer_review': return 'Customer Review';
    case 'community': return 'Community Submission';
  }
}

export function getReliabilityOrder(type: SourceType): number {
  switch (type) {
    case 'lab_testing': return 1;
    case 'manufacturer': return 2;
    case 'independent_review': return 3;
    case 'retailer': return 4;
    case 'customer_review': return 5;
    case 'community': return 6;
  }
}

export function createDemoClaim(productId: string, field: string, value: string): DataClaim {
  return {
    id: `claim_${productId}_${field}`,
    productId,
    field,
    value,
    source: {
      id: 'demo',
      name: 'Demonstration Data',
      type: 'community',
      retrievedAt: new Date().toISOString(),
      reliability: 'low',
    },
    verificationStatus: 'unverified',
    lastChecked: new Date().toISOString(),
    notes: 'This is demonstration data for illustration purposes.',
  };
}
