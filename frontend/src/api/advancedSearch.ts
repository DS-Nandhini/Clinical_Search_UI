/**
 * Advanced Search API Client
 * Handles communication with the advanced search backend
 */

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5004';

export interface TestValue {
  testName: string;
  value: string;
  unit?: string;
}

export interface MatchingUHID {
  uhid: string;
  patientName: string;
  age?: number;
  gender?: string;
  matchedParameters: string[];
  testValues: TestValue[];
}

export interface AgeDistributionData {
  ageGroup: string;
  count: number;
  label: string;
}

export interface ValueDistributionData {
  testName: string;
  categories: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
}

export interface AdvancedSearchResponse {
  query: string;
  summary: {
    totalUhids: number;
    parametersAnalyzed: number;
    criticalValues: number;
    normalRange: number;
  };
  ageDistribution: AgeDistributionData[];
  valueDistribution: ValueDistributionData;
  matchingUhids: MatchingUHID[];
  totalRecords: number;
  executionTime: number;
}

/**
 * Execute advanced search with natural language query
 */
export const searchAdvanced = async (query: string): Promise<AdvancedSearchResponse> => {
  try {
    const response = await axios.post<AdvancedSearchResponse>(
      `${API_BASE_URL}/api/advanced-search/search`,
      { query },
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 60000, // 60 second timeout for complex queries
      }
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = error.response?.data?.error || error.message || 'Search request failed';
      throw new Error(message);
    }
    throw new Error('An unexpected error occurred during search');
  }
};

/**
 * Health check for advanced search API
 */
export const checkAdvancedSearchHealth = async (): Promise<boolean> => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/advanced-search/health`);
    return response.status === 200;
  } catch (error) {
    console.error('Advanced Search API health check failed:', error);
    return false;
  }
};

/**
 * Get example queries for user guidance
 */
export const getExampleQueries = (): string[] => {
  return [
    'hemoglobin > 5 and creatinine > 7',
    'glucose > 200',
    'creatinine < 0.5 and urea > 50',
    'hemoglobin < 10',
    'hba1c > 6.5 and glucose > 140',
  ];
};
