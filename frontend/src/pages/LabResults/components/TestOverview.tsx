/**
 * LEVEL 2: Test Overview Page
 * Shows TWO cards: "View Trends" and "Test Results"
 * NO individual parameters at this level
 */

import { useNavigate, useParams } from 'react-router-dom';
import { TrendingUp, FileText, ArrowLeft } from 'lucide-react';

interface TestOverviewProps {
  testName: string;
  testFullName: string;
}

export const TestOverview = ({ testName, testFullName }: TestOverviewProps) => {
  const navigate = useNavigate();
  const params = useParams();
  const testCode = params.testCode || testName;

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Breadcrumb */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/lab-results')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          <span>Lab Results</span>
        </button>
        <div className="text-sm text-gray-500 mb-2">LAB RESULTS &gt; {testCode.toUpperCase()}</div>
        <h1 className="text-3xl font-bold text-gray-900">{testCode.toUpperCase()}</h1>
        <p className="text-gray-600">{testFullName}</p>
      </div>

      {/* Two Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        {/* Card 1: View Trends */}
        <div className="bg-white border-2 border-gray-200 rounded-xl p-8 hover:shadow-xl transition-all duration-200">
          <div className="bg-purple-100 rounded-lg p-4 w-fit mb-6">
            <TrendingUp className="w-8 h-8 text-purple-600" />
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-3">View Trends</h2>
          <p className="text-gray-600 mb-6">
            Track clinical pattern changes for {testCode} parameters over time. Essential for
            longitudinal care.
          </p>

          <button
            onClick={() => navigate(`/lab-results/${testCode.toLowerCase()}/trends`)}
            className="bg-purple-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center"
          >
            Analyze Patterns
            <TrendingUp className="w-4 h-4 ml-2" />
          </button>
        </div>

        {/* Card 2: Test Results */}
        <div className="bg-white border-2 border-gray-200 rounded-xl p-8 hover:shadow-xl transition-all duration-200">
          <div className="bg-green-100 rounded-lg p-4 w-fit mb-6">
            <FileText className="w-8 h-8 text-green-600" />
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-3">Test Results</h2>
          <p className="text-gray-600 mb-6">
            Access individual test reports grouped by sample collection dates. View detailed
            parameter reports.
          </p>

          <button
            onClick={() => navigate(`/lab-results/${testCode.toLowerCase()}/history`)}
            className="bg-green-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center"
          >
            Browse Reports
            <FileText className="w-4 h-4 ml-2" />
          </button>
        </div>
      </div>
    </div>
  );
};
