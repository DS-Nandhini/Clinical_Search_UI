/**
 * LEVEL 3B: Test History (Date Grouping)
 * Displays test instances grouped ONLY by report date
 * NO parameters shown here - just dates
 */

import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, ChevronRight } from 'lucide-react';
import { TestHistoryGroup } from '../types';

interface TestHistoryProps {
  testName: string;
  testFullName: string;
  historyGroups: TestHistoryGroup[];
}

export const TestHistory = ({ testName, testFullName, historyGroups }: TestHistoryProps) => {
  const navigate = useNavigate();
  const params = useParams();
  const testCode = params.testCode || testName;

  const handleDateClick = (reportDate: string) => {
    navigate(`/lab-results/${testCode.toLowerCase()}/report/${reportDate}`);
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Breadcrumb */}
      <div className="mb-6">
        <button
          onClick={() => navigate(`/lab-results/${testCode.toLowerCase()}`)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          <span>Back to {testCode.toUpperCase()}</span>
        </button>
        <div className="text-sm text-gray-500 mb-2">
          LAB RESULTS &gt; {testCode.toUpperCase()} &gt; RECORDS
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{testCode.toUpperCase()} History</h1>
        <p className="text-gray-600">
          Clinical Timeline • {historyGroups.length} Record{historyGroups.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Date Cards */}
      <div className="space-y-4">
        {historyGroups.map((group) => (
          <div
            key={group.reportDate}
            onClick={() => handleDateClick(group.reportDate)}
            className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg hover:border-blue-300 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-blue-100 rounded-lg p-3">
                  <Calendar className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <div className="text-sm text-gray-500 uppercase">Report Date</div>
                  <h3 className="text-xl font-bold text-gray-900">{group.displayDate}</h3>
                </div>
              </div>
              <ChevronRight className="w-6 h-6 text-gray-400" />
            </div>
          </div>
        ))}
      </div>

      {historyGroups.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No test records found</p>
        </div>
      )}
    </div>
  );
};
