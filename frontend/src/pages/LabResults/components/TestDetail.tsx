/**
 * LEVEL 4: Test Detail Page (Date-Specific)
 * Shows ONLY parameters belonging to the selected date
 * NO cross-date mixing
 */

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Search, Calendar } from 'lucide-react';
import { LabParameter } from '../types';
import { getStatusColor, formatDate } from '../utils';

interface TestDetailProps {
  testName: string;
  testFullName: string;
  reportDate: string;
  parameters: LabParameter[];
}

export const TestDetail = ({ testName, testFullName, reportDate, parameters }: TestDetailProps) => {
  const navigate = useNavigate();
  const params = useParams();
  const testCode = params.testCode || testName;
  const [searchQuery, setSearchQuery] = useState('');

  // Filter parameters based on search
  const filteredParameters = parameters.filter((param) =>
    param.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderParameterCard = (parameter: LabParameter) => {
    return (
      <div
        key={parameter.name}
        className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-all"
      >
        <div className="flex items-start justify-between mb-3">
          <h3 className="font-bold text-gray-900 text-lg">{parameter.name}</h3>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(parameter.status)}`}>
            {parameter.status}
          </span>
        </div>

        <div className="mb-3">
          <div className="text-3xl font-bold text-gray-900">
            {parameter.value} <span className="text-lg text-gray-500">{parameter.unit}</span>
          </div>
        </div>

        <div className="text-sm text-gray-600">
          <div className="mb-1">
            <span className="font-medium">Reference Range:</span> {parameter.referenceRange}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Breadcrumb */}
      <div className="mb-6">
        <button
          onClick={() => navigate(`/lab-results/${testCode.toLowerCase()}/history`)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          <span>Back to History</span>
        </button>
        <div className="text-sm text-gray-500 mb-2">
          LAB RESULTS &gt; {testCode.toUpperCase()} &gt; RECORDS &gt; {formatDate(reportDate).toUpperCase()}
        </div>
        <div className="flex items-center mb-2">
          <Calendar className="w-6 h-6 mr-2 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">{testCode.toUpperCase()}</h1>
        </div>
        <p className="text-gray-600">Report Date: {formatDate(reportDate)}</p>
      </div>

      {/* Search Bar */}
      <div className="mb-6 relative">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Search 7 parameters..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Parameter Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredParameters.map((param) => renderParameterCard(param))}
      </div>

      {filteredParameters.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No parameters found matching "{searchQuery}"
        </div>
      )}
    </div>
  );
};
