import { apiClient } from '../client';
import { LabTestInstance, TestCategory } from '@/pages/LabResults/types';

/**
 * Response type for test categories endpoint
 */
interface TestCategoriesResponse {
  tests: TestCategory[];
}

/**
 * Response type for test data endpoint
 */
interface TestDataResponse {
  testName: string;
  testFullName: string;
  instances: LabTestInstance[];
  totalInstances: number;
}

/**
 * Response type for test report endpoint
 */
interface TestReportResponse {
  testName: string;
  testFullName: string;
  reportDate: string;
  parameters: any[];
  totalParameters: number;
}

/**
 * Lab Results API endpoints
 * Connects to lab_results_api.py backend
 */
export const labResultsApi = {
  /**
   * Get all available test categories
   */
  getTestCategories: async (): Promise<TestCategory[]> => {
    const response = await apiClient.get<TestCategoriesResponse>('/api/lab-results/tests');
    return response.data.tests;
  },

  /**
   * Get all test instances for a specific test (all dates)
   * @param testName - Test name (e.g., "LFT", "CBP", "RFT")
   */
  getTestData: async (testName: string): Promise<TestDataResponse> => {
    const response = await apiClient.get<TestDataResponse>(`/api/lab-results/${testName}/data`);
    return response.data;
  },

  /**
   * Get test parameters for a specific date
   * @param testName - Test name
   * @param reportDate - Report date in YYYY-MM-DD format
   */
  getTestReport: async (testName: string, reportDate: string): Promise<TestReportResponse> => {
    const response = await apiClient.get<TestReportResponse>(
      `/api/lab-results/${testName}/report/${reportDate}`
    );
    return response.data;
  },
};
