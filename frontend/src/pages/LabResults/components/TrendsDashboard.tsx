/**
 * LEVEL 3A: Trends / Analytics Page
 * Displays parameter trends across ALL available dates
 * Shows mini trend graphs with latest values
 */

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Search, TrendingUp, TrendingDown } from 'lucide-react';
import { ParameterTrend } from '../types';
import { getStatusColor, calculatePercentageChange } from '../utils';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';

interface TrendsDashboardProps {
  testName: string;
  testFullName: string;
  trends: ParameterTrend[];
}

export const TrendsDashboard = ({ testName, testFullName, trends }: TrendsDashboardProps) => {
  const navigate = useNavigate();
  const params = useParams();
  const testCode = params.testCode || testName;
  const [searchQuery, setSearchQuery] = useState('');

  // Filter trends based on search
  const filteredTrends = trends.filter((trend) =>
    trend.parameterName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderTrendCard = (trend: ParameterTrend) => {
    const percentChange = calculatePercentageChange(trend.trend);

    return (
      <div
        key={trend.parameterName}
        className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all"
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-bold text-gray-900 text-lg">{trend.parameterName}</h3>
            <p className="text-sm text-gray-500 mt-1">
              REF RANGE: {trend.referenceRange}
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(trend.latestStatus)}`}>
            {trend.latestStatus}
          </span>
        </div>

        {/* Latest Value */}
        <div className="mb-4">
          <div className="text-3xl font-bold text-gray-900">
            {trend.latestValue} <span className="text-lg text-gray-500">{trend.unit}</span>
          </div>
          {percentChange !== null && (
            <div className="flex items-center mt-2">
              {percentChange > 0 ? (
                <TrendingUp className="w-4 h-4 text-red-500 mr-1" />
              ) : (
                <TrendingDown className="w-4 h-4 text-green-500 mr-1" />
              )}
              <span className={`text-sm font-medium ${percentChange > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {Math.abs(percentChange).toFixed(1)}%
              </span>
            </div>
          )}
        </div>

        {/* Mini Trend Graph */}
        <div className="h-24">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend.trend}>
              <XAxis
                dataKey="date"
                hide
              />
              <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
              <Tooltip
                labelFormatter={(value) => new Date(value).toLocaleDateString()}
                formatter={(value: any) => [`${value} ${trend.unit}`, trend.parameterName]}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={trend.latestStatus === 'NORMAL' ? '#10b981' : '#ef4444'}
                strokeWidth={2}
                dot={{ fill: trend.latestStatus === 'NORMAL' ? '#10b981' : '#ef4444', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Timeline View Button */}
        <button className="text-sm text-gray-500 hover:text-gray-700 mt-2 flex items-center">
          <span className="text-xs">TIMELINE VIEW</span>
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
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
          LAB RESULTS &gt; {testCode.toUpperCase()} &gt; ANALYTICS
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          <TrendingUp className="inline-block w-8 h-8 mr-2" />
          {testCode.toUpperCase()} Trends
        </h1>
        <p className="text-gray-600">Longitudinal Clinical Progress</p>
      </div>

      {/* Search Bar */}
      <div className="mb-6 relative">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Search markers..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
      </div>

      {/* Trend Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTrends.map((trend) => renderTrendCard(trend))}
      </div>

      {filteredTrends.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No parameters found matching "{searchQuery}"
        </div>
      )}
    </div>
  );
};
