/**
 * Type definitions for Lab Results feature
 * Supports generic, reusable lab test data structure
 */

export type ParameterStatus = 'NORMAL' | 'HIGH' | 'LOW';

/**
 * Individual lab parameter result
 */
export interface LabParameter {
  name: string;
  value: number | string;
  unit: string;
  referenceRange: string;
  status: ParameterStatus;
  reportDate: string; // ISO date string
}

/**
 * Lab test instance (one test on a specific date)
 */
export interface LabTestInstance {
  testName: string; // e.g., "CBP", "LFT", "RFT"
  testFullName: string; // e.g., "Complete Blood Picture"
  reportDate: string; // ISO date string
  parameters: LabParameter[];
  sampleCollectionDate?: string;
  reportId?: string;
}

/**
 * Test category for Level 1 display
 */
export interface TestCategory {
  code: string; // e.g., "LFT", "CBP", "RFT"
  name: string; // e.g., "Liver Function Test"
  category: string; // e.g., "BIOCHEMISTRY", "HEMATOLOGY"
  icon?: string;
  description?: string;
}

/**
 * Trend data point for analytics
 */
export interface TrendDataPoint {
  date: string; // ISO date string
  value: number;
}

/**
 * Parameter trend for analytics display
 */
export interface ParameterTrend {
  parameterName: string;
  unit: string;
  referenceRange: string;
  latestValue: number | string;
  latestStatus: ParameterStatus;
  trend: TrendDataPoint[];
}

/**
 * Grouped test data by date
 */
export interface TestHistoryGroup {
  reportDate: string;
  displayDate: string; // Formatted date for display
  testCount: number; // Number of parameters in this test
}

/**
 * API response for lab test data
 */
export interface LabTestDataResponse {
  testName: string;
  testFullName: string;
  instances: LabTestInstance[];
}
