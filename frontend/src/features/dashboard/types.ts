/**
 * Dashboard feature types
 */

export interface DashboardStats {
  totalResults: number;
  totalPatients: number;
  totalTests: number;
  recentSearches: number;
}

export interface RecentSearch {
  id: string;
  query: string;
  timestamp: string;
  resultsCount: number;
}

export interface SearchFilter {
  field: string;
  operator: 'eq' | 'contains' | 'gte' | 'lte' | 'between';
  value: string | number | [string, string];
}
