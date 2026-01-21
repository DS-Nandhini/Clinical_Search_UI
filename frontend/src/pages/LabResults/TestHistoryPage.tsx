/**
 * Test History Page (Level 3B)
 * Shows test instances grouped by date
 */

import { useParams } from 'react-router-dom';
import { TestHistory } from './components/TestHistory';
import { groupByDate } from './utils';
import { useTestData } from './hooks/useLabResults';

export const TestHistoryPage = () => {
  const { testCode } = useParams<{ testCode: string }>();
  
  // Fetch real data from API
  const { data, isLoading, error } = useTestData(testCode || '');
  
  // Group by date
  const historyGroups = data?.instances ? groupByDate(data.instances) : [];

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-3xl font-bold text-gray-900">Loading test history...</h1>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Error loading test history. Please try again.
        </div>
      </div>
    );
  }

  return (
    <TestHistory
      testName={testCode || ''}
      testFullName={data?.testFullName || testCode || ''}
      historyGroups={historyGroups}
    />
  );
};
