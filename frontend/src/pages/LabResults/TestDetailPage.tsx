/**
 * Test Detail Page (Level 4)
 * Shows parameters for a specific date
 */

import { useParams } from 'react-router-dom';
import { TestDetail } from './components/TestDetail';
import { useTestReport } from './hooks/useLabResults';

export const TestDetailPage = () => {
  const { testCode, reportDate } = useParams<{ testCode: string; reportDate: string }>();
  
  // Fetch real data for this specific date
  const { data, isLoading, error } = useTestReport(testCode || '', reportDate || '');

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <h1 className="text-3xl font-bold text-gray-900">Loading test report...</h1>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Test report not found for the selected date.
        </div>
      </div>
    );
  }

  return (
    <TestDetail
      testName={testCode || ''}
      testFullName={data.testFullName}
      reportDate={data.reportDate}
      parameters={data.parameters}
    />
  );
};
