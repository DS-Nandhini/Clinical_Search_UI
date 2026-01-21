/**
 * Trends Dashboard Page (Level 3A)
 * Shows parameter trends across all dates
 */

import { useParams } from 'react-router-dom';
import { TrendsDashboard } from './components/TrendsDashboard';
import { ParameterTrend } from './types';
import { calculateTrends } from './utils';
import { useTestData } from './hooks/useLabResults';

export const TrendsDashboardPage = () => {
  const { testCode } = useParams<{ testCode: string }>();
  
  // Fetch real data from API
  const { data, isLoading, error } = useTestData(testCode || '');
  
  // Calculate trends from real data
  const trends: ParameterTrend[] = data?.instances ? calculateTrends(data.instances) : [];

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <h1 className="text-3xl font-bold text-gray-900">Loading trends...</h1>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Error loading trend data. Please try again.
        </div>
      </div>
    );
  }

  return (
    <TrendsDashboard
      testName={testCode || ''}
      testFullName={data?.testFullName || testCode || ''}
      trends={trends}
    />
  );
};
