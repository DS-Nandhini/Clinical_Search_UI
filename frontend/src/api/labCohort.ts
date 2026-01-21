/**
 * Lab Cohort Search API
 * Free-text and structured search for lab test cohorts
 */

const LAB_COHORT_API_URL = import.meta.env.VITE_LAB_COHORT_API_URL || 'http://localhost:5003';

export interface TestCondition {
  name: string;
  operator: '<' | '<=' | '=' | '>=' | '>';
  value: number;
}

export interface DateRange {
  from?: string;
  to?: string;
}

export interface LabCohortSearchRequest {
  query?: string;
  filters?: {
    tests?: TestCondition[];
    dateRange?: DateRange;
  };
  page?: number;
  pageSize?: number;
  groupByUhid?: boolean;
}

export interface LabTestRecord {
  uhid: string;
  test_name: string;
  test_value: number | null;
  test_value_text: string;
  units: string;
  result_date: string;
  age: number | null;
  gender: string;
  source: 'HIS' | 'APEX';
}

export interface GroupedUhidRecord {
  uhid: string;
  age: number | null;
  gender: string;
  test_count: number;
  tests: LabTestRecord[];
}

export interface AgeCategory {
  category: string;
  count: number;
}

export interface ValueCategory {
  category: string;
  count: number;
}

export interface LabCohortSearchResponse {
  total_uhids: number;
  total_records: number;
  page: number;
  page_size: number;
  total_pages: number;
  data: LabTestRecord[] | GroupedUhidRecord[];
  grouped: boolean;
  aggregations: {
    age_categories: AgeCategory[];
    value_categories: ValueCategory[];
  };
}

/**
 * Search lab cohort with free-text query and/or structured filters
 */
export const searchLabCohort = async (
  params: LabCohortSearchRequest
): Promise<LabCohortSearchResponse> => {
  const response = await fetch(`${LAB_COHORT_API_URL}/api/lab-cohort/search`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(errorData.error || `HTTP error ${response.status}`);
  }

  return response.json();
};

/**
 * Get list of common test names for autocomplete
 */
export const getTestNames = async (): Promise<string[]> => {
  const response = await fetch(`${LAB_COHORT_API_URL}/api/lab-cohort/test-names`);

  if (!response.ok) {
    throw new Error(`HTTP error ${response.status}`);
  }

  const data = await response.json();
  return data.tests || [];
};

/**
 * Health check for lab cohort API
 */
export const checkLabCohortHealth = async (): Promise<{ status: string; elasticsearch: string }> => {
  const response = await fetch(`${LAB_COHORT_API_URL}/api/lab-cohort/health`);

  if (!response.ok) {
    throw new Error(`HTTP error ${response.status}`);
  }

  return response.json();
};
