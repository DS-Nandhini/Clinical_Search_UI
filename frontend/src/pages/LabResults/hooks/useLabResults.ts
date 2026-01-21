/**
 * Custom hooks for Lab Results feature
 * Fetches real data from backend APIs
 */

import { useQuery } from '@tanstack/react-query';
import { labResultsApi } from '@/api';
import { TestCategory, LabTestInstance } from '../types';

/**
 * Fetch all test categories
 */
export const useTestCategories = () => {
  return useQuery({
    queryKey: ['testCategories'],
    queryFn: () => labResultsApi.getTestCategories(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

/**
 * Fetch test data for a specific test (all dates)
 */
export const useTestData = (testName: string) => {
  return useQuery({
    queryKey: ['testData', testName],
    queryFn: () => labResultsApi.getTestData(testName),
    enabled: !!testName,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Fetch test report for a specific date
 */
export const useTestReport = (testName: string, reportDate: string) => {
  return useQuery({
    queryKey: ['testReport', testName, reportDate],
    queryFn: () => labResultsApi.getTestReport(testName, reportDate),
    enabled: !!testName && !!reportDate,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
