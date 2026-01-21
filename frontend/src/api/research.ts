/**
 * Research Search API Client
 * Provides functions to interact with the Anti-Gravity research search API
 */

const RESEARCH_API_BASE = 'http://localhost:5002/api/research';
const CLINICAL_API_BASE = 'http://172.17.80.1:5003/api/clinical';

// Types
export interface ParsedQuery {
  test_name: string;
  operator: 'lt' | 'gt' | 'lte' | 'gte' | 'eq' | 'between';
  value: number;
  value2?: number;
}

export interface ResearchFilters {
  test_name?: string;
  date_from?: string;
  date_to?: string;
  source?: 'his' | 'apex' | 'both';
}

export interface ResearchResult {
  uhid: string;
  patient_name: string;
  test_name: string;
  parameter_name: string;
  result: string;
  result_numeric: number | null;
  unit: string;
  test_date: string;
  source: 'HIS' | 'Apex';
  age: string | number;
  sex: string;
  reference_range: string;
  normal: string;
}

export interface SearchResponse {
  success: boolean;
  total: number;
  results: ResearchResult[];
  parsed_query: ParsedQuery | null;
}

export interface AggregationsResponse {
  total_uhids: number;
  total_records: number;
  distinct_tests: number;
  statistics: {
    min: number | null;
    max: number | null;
    avg: number | null;
    median: number | null;
  };
}

export interface TrendDataPoint {
  date: string;
  count: number;
  avg_value: number | null;
}

export interface TrendsResponse {
  grouping: 'monthly' | 'yearly';
  data: TrendDataPoint[];
}

export interface DemographicsResponse {
  age_groups: {
    '0-18': number;
    '19-40': number;
    '41-60': number;
    '60+': number;
    'Unknown': number;
  };
  gender_distribution: {
    Male: number;
    Female: number;
    Other: number;
    Unknown: number;
  };
  total_unique_patients: number;
}

export interface BrowseResult {
  uhid: string;
  patient_name: string;
  age: string | number;
  gender: string;
  parameter: string;
  value: string | number;
  unit: string;
  date: string;
  reference_range: string;
  source: 'HIS' | 'APEX';
}

export interface BrowseParameterResponse {
  parameter: string;
  totalResults: number;
  results: BrowseResult[];
  mode: string;
  note: string;
}

export interface ParametersResponse {
  parameters: string[];
  total: number;
}

/**
 * Search for lab results using natural language or structured filters
 */
export async function searchResearch(
  query: string,
  filters?: ResearchFilters
): Promise<SearchResponse> {
  try {
    const response = await fetch(`${RESEARCH_API_BASE}/search`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, filters }),
    });

    if (!response.ok) {
      throw new Error(`Search failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Research search error:', error);
    throw error;
  }
}

/**
 * Get autocomplete suggestions for test/parameter names
 */
export async function getAutocomplete(searchTerm: string): Promise<string[]> {
  try {
    if (!searchTerm || searchTerm.length < 2) {
      return [];
    }

    const response = await fetch(
      `${RESEARCH_API_BASE}/autocomplete?q=${encodeURIComponent(searchTerm)}`
    );

    if (!response.ok) {
      throw new Error(`Autocomplete failed: ${response.statusText}`);
    }

    const data = await response.json();
    return data.suggestions || [];
  } catch (error) {
    console.error('Autocomplete error:', error);
    return [];
  }
}

/**
 * Get aggregations and statistics for search results
 */
export async function getAggregations(
  query: string,
  filters?: ResearchFilters
): Promise<AggregationsResponse> {
  try {
    const response = await fetch(`${RESEARCH_API_BASE}/aggregations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, filters }),
    });

    if (!response.ok) {
      throw new Error(`Aggregations failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Aggregations error:', error);
    throw error;
  }
}

/**
 * Get trend analysis data
 */
export async function getTrends(
  query: string,
  filters?: ResearchFilters,
  grouping: 'monthly' | 'yearly' = 'monthly'
): Promise<TrendsResponse> {
  try {
    const response = await fetch(`${RESEARCH_API_BASE}/trends`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, filters, grouping }),
    });

    if (!response.ok) {
      throw new Error(`Trends failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Trends error:', error);
    throw error;
  }
}

/**
 * Get demographic analysis
 */
export async function getDemographics(
  query: string,
  filters?: ResearchFilters
): Promise<DemographicsResponse> {
  try {
    const response = await fetch(`${RESEARCH_API_BASE}/demographics`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, filters }),
    });

    if (!response.ok) {
      throw new Error(`Demographics failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Demographics error:', error);
    throw error;
  }
}

/**
 * Health check for research API
 */
export async function checkHealth(): Promise<{ status: string; elasticsearch: string }> {
  try {
    const response = await fetch(`${RESEARCH_API_BASE}/health`);
    return await response.json();
  } catch (error) {
    console.error('Health check error:', error);
    return { status: 'error', elasticsearch: 'disconnected' };
  }
}

/**
 * Get list of available clinical parameters
 */
export async function getParameters(): Promise<ParametersResponse> {
  try {
    const response = await fetch(`${CLINICAL_API_BASE}/parameters`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch parameters: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Get parameters error:', error);
    throw error;
  }
}

/**
 * Browse all results for a parameter (Browse Mode - no filtering)
 * Returns most recent results sorted by date DESC
 */
export async function browseParameter(
  parameter: string,
  dateFrom?: string,
  dateTo?: string,
  limit: number = 100
): Promise<BrowseParameterResponse> {
  try {
    const response = await fetch(`${CLINICAL_API_BASE}/browse-parameter`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        parameter,
        dateFrom,
        dateTo,
        limit,
      }),
    });
    
    if (!response.ok) {
      throw new Error(`Browse parameter failed: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Browse parameter error:', error);
    throw error;
  }
}
