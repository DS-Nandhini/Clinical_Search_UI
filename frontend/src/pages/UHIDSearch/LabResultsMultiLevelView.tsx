/**
 * Lab Results Multi-Level View (Integrated with UHID Search)
 * Uses REAL data from API, not mock data
 */

import React, { useState } from 'react';

// Add CSS animations
const styles = `
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes slideIn {
    from {
      opacity: 0;
      transform: translateX(-20px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }
  
  .card-hover {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  
  .card-hover:hover {
    transform: translateY(-4px) scale(1.02);
    box-shadow: 0 8px 20px rgba(79, 209, 197, 0.25);
  }
`;
import { TestTube2, ChevronRight, TrendingUp, FileText, ArrowLeft, Calendar, Search } from 'lucide-react';
import { groupLabResultsByTestAndDate, extractTestCategories } from './dataTransformer';
import { calculateTrends, groupByDate, formatDate, getStatusColor } from '../LabResults/utils';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';

interface ApiLabResult {
  uhid: string;
  patient_name?: string;
  age?: string;
  sex?: string;
  item_name?: string;
  parameter_name?: string;
  result?: string;
  unit_name?: string;
  result_datetime?: string;
  reference_range?: string;
  normal?: string;
  _source_index?: string;
  [key: string]: any;
}

interface Props {
  hisResults: ApiLabResult[];
  apexResults: ApiLabResult[];
  patientName?: string;
}

type ViewLevel = 'categories' | 'overview' | 'trends' | 'history' | 'detail';

export const LabResultsMultiLevelView: React.FC<Props> = ({ hisResults, apexResults, patientName }) => {
  const [currentLevel, setCurrentLevel] = useState<ViewLevel>('categories');
  const [selectedTest, setSelectedTest] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Transform API data
  const testCategories = extractTestCategories(hisResults, apexResults);
  const groupedData = groupLabResultsByTestAndDate(hisResults, apexResults);

  // Debug logging
  console.log('LabResultsMultiLevelView - Test Categories:', testCategories);
  console.log('LabResultsMultiLevelView - Grouped Data:', groupedData);
  console.log('LabResultsMultiLevelView - Total HIS Results:', hisResults.length);
  console.log('LabResultsMultiLevelView - Total Apex Results:', apexResults.length);

  // Navigate to test overview
  const handleTestSelect = (testName: string) => {
    setSelectedTest(testName);
    setCurrentLevel('overview');
  };

  // Navigate back
  const handleBack = () => {
    if (currentLevel === 'detail') {
      setCurrentLevel('history');
    } else if (currentLevel === 'history' || currentLevel === 'trends') {
      setCurrentLevel('overview');
    } else if (currentLevel === 'overview') {
      setCurrentLevel('categories');
      setSelectedTest(null);
    }
  };

  // LEVEL 1: Test Category Cards
  const renderCategories = () => {
    const getCategoryColor = (category: string): { bg: string; border: string; icon: string } => {
      const colors: Record<string, { bg: string; border: string; icon: string }> = {
        BIOCHEMISTRY: { bg: '#e3f2fd', border: '#1565c0', icon: '#1976d2' },
        HEMATOLOGY: { bg: '#f3e5f5', border: '#7b1fa2', icon: '#8e24aa' },
        OTHER: { bg: '#f5f5f5', border: '#757575', icon: '#616161' },
      };
      return colors[category] || { bg: '#f5f5f5', border: '#757575', icon: '#616161' };
    };

    return (
      <div style={{ padding: '24px', animation: 'fadeIn 0.4s ease-in-out' }}>
        <style>{styles}</style>
        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#0d3b4c', marginBottom: '8px' }}>Lab Results</h1>
        {patientName && <p style={{ color: '#666', marginBottom: '24px', fontSize: '15px' }}>Patient: <strong>{patientName}</strong></p>}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: '16px'
        }}>
          {testCategories.map((test, idx) => {
            const colors = getCategoryColor(test.category);
            return (
              <div
                key={test.name}
                onClick={() => handleTestSelect(test.name)}
                className="card-hover"
                style={{
                  backgroundColor: 'white',
                  border: `2px solid ${colors.border}`,
                  borderRadius: '14px',
                  padding: '20px',
                  cursor: 'pointer',
                  boxShadow: '0 3px 10px rgba(0,0,0,0.08)',
                  minHeight: '180px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  animation: `slideIn 0.4s ease-out ${idx * 0.05}s both`
                }}
              >
                <div style={{ display: 'flex', alignItems: 'start', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{
                    background: `linear-gradient(135deg, ${colors.bg} 0%, ${colors.bg}dd 100%)`,
                    borderRadius: '12px',
                    padding: '12px',
                    boxShadow: `0 2px 8px ${colors.border}40`
                  }}>
                    <TestTube2 style={{ width: '24px', height: '24px', color: colors.icon }} />
                  </div>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: '600',
                    color: colors.border,
                    backgroundColor: colors.bg,
                    padding: '4px 10px',
                    borderRadius: '6px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    {test.category}
                  </span>
                </div>

                <h3 style={{
                  fontSize: '16px',
                  fontWeight: '700',
                  color: '#0d3b4c',
                  marginBottom: '4px',
                  lineHeight: '1.4',
                  flex: 1
                }}>
                  {test.name}
                </h3>
                <p style={{ fontSize: '13px', color: '#666', marginBottom: '8px' }}>Click to view details</p>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  color: colors.border,
                  fontSize: '13px',
                  fontWeight: '600',
                  paddingTop: '10px',
                  borderTop: '1px solid #f5f5f5'
                }}>
                  View Details
                  <ChevronRight style={{ width: '16px', height: '16px', marginLeft: '4px' }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // LEVEL 2: Test Overview (Two Cards)
  const renderOverview = () => {
    if (!selectedTest) return null;

    const testData = groupedData[selectedTest] || [];

    return (
      <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto', animation: 'fadeIn 0.4s ease-in-out' }}>
        <style>{styles}</style>
        <button 
          onClick={handleBack}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            color: '#4fd1c5',
            cursor: 'pointer',
            marginBottom: '16px',
            padding: '8px 16px',
            backgroundColor: 'white',
            borderRadius: '8px',
            border: '2px solid #4fd1c5',
            fontSize: '14px',
            fontWeight: '600',
            transition: 'all 0.2s'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = '#4fd1c5';
            e.currentTarget.style.color = 'white';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = 'white';
            e.currentTarget.style.color = '#4fd1c5';
          }}
        >
          <ArrowLeft style={{ width: '16px', height: '16px', marginRight: '8px' }} />
          <span>Back to Lab Results</span>
        </button>

        <div style={{ fontSize: '13px', color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          LAB RESULTS &gt; {selectedTest}
        </div>
        <h1 style={{ fontSize: '32px', fontWeight: '700', color: '#0d3b4c', marginBottom: '6px' }}>{selectedTest}</h1>
        <p style={{ color: '#666', marginBottom: '32px', fontSize: '15px' }}>Test Results Overview</p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '20px'
        }}>
          {/* View Trends Card */}
          <div 
            className="card-hover"
            style={{
              backgroundColor: 'white',
              border: '2px solid #e3f2fd',
              borderRadius: '14px',
              padding: '32px',
              boxShadow: '0 3px 10px rgba(0,0,0,0.08)',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div style={{
              background: 'linear-gradient(135deg, #f3e5f5 0%, #e1bee7 100%)',
              borderRadius: '12px',
              padding: '16px',
              width: 'fit-content',
              marginBottom: '24px',
              boxShadow: '0 4px 12px rgba(156, 39, 176, 0.2)'
            }}>
              <TrendingUp style={{ width: '32px', height: '32px', color: '#7b1fa2' }} />
            </div>

            <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#0d3b4c', marginBottom: '12px' }}>View Trends</h2>
            <p style={{ color: '#666', marginBottom: '24px', fontSize: '14px', lineHeight: '1.6', flex: 1 }}>
              Track clinical pattern changes for {selectedTest} parameters over time. Essential for longitudinal care.
            </p>

            <button
              onClick={() => setCurrentLevel('trends')}
              style={{
                background: 'linear-gradient(135deg, #7b1fa2 0%, #9c27b0 100%)',
                color: 'white',
                padding: '12px 24px',
                borderRadius: '10px',
                fontWeight: '600',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px',
                transition: 'all 0.2s',
                boxShadow: '0 4px 12px rgba(123, 31, 162, 0.3)'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(123, 31, 162, 0.4)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(123, 31, 162, 0.3)';
              }}
            >
              Analyze Patterns
              <TrendingUp style={{ width: '16px', height: '16px', marginLeft: '8px' }} />
            </button>
          </div>

          {/* Test Results Card */}
          <div 
            className="card-hover"
            style={{
              backgroundColor: 'white',
              border: '2px solid #e8f5e9',
              borderRadius: '14px',
              padding: '32px',
              boxShadow: '0 3px 10px rgba(0,0,0,0.08)',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div style={{
              background: 'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)',
              borderRadius: '12px',
              padding: '16px',
              width: 'fit-content',
              marginBottom: '24px',
              boxShadow: '0 4px 12px rgba(46, 125, 50, 0.2)'
            }}>
              <FileText style={{ width: '32px', height: '32px', color: '#2e7d32' }} />
            </div>

            <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#0d3b4c', marginBottom: '12px' }}>Test Results</h2>
            <p style={{ color: '#666', marginBottom: '24px', fontSize: '14px', lineHeight: '1.6', flex: 1 }}>
              Access individual test reports grouped by sample collection dates. View detailed parameter reports.
            </p>

            <button
              onClick={() => setCurrentLevel('history')}
              style={{
                background: 'linear-gradient(135deg, #2e7d32 0%, #388e3c 100%)',
                color: 'white',
                padding: '12px 24px',
                borderRadius: '10px',
                fontWeight: '600',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px',
                transition: 'all 0.2s',
                boxShadow: '0 4px 12px rgba(46, 125, 50, 0.3)'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(46, 125, 50, 0.4)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(46, 125, 50, 0.3)';
              }}
            >
              Browse Reports
              <FileText style={{ width: '16px', height: '16px', marginLeft: '8px' }} />
            </button>
          </div>
        </div>

        <div style={{ marginTop: '24px', fontSize: '13px', color: '#888', textAlign: 'center' }}>
          Total records: <strong style={{ color: '#0d3b4c' }}>{testData.length}</strong>
        </div>
      </div>
    );
  };

  // LEVEL 3A: Trends Dashboard
  const renderTrends = () => {
    if (!selectedTest) return null;

    const testData = groupedData[selectedTest] || [];
    const trends = calculateTrends(testData);

    console.log('Trends - Selected Test:', selectedTest);
    console.log('Trends - Test Data:', testData);
    console.log('Trends - Calculated Trends:', trends);

    const filteredTrends = trends.filter((trend) =>
      trend.parameterName.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <div className="p-6 max-w-7xl mx-auto">
        <button onClick={handleBack} className="flex items-center text-gray-600 hover:text-gray-900 mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          <span>Back to {selectedTest}</span>
        </button>

        <div className="text-sm text-gray-500 mb-2">LAB RESULTS &gt; {selectedTest} &gt; ANALYTICS</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          <TrendingUp className="inline-block w-8 h-8 mr-2" />
          {selectedTest} Trends
        </h1>
        <p className="text-gray-600 mb-6">Longitudinal Clinical Progress</p>

        {/* Search Bar */}
        <div className="mb-6 relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search parameters..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        {/* Trend Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTrends.map((trend) => (
            <div key={trend.parameterName} className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">{trend.parameterName}</h3>
                  <p className="text-sm text-gray-500 mt-1">REF: {trend.referenceRange}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(trend.latestStatus)}`}>
                  {trend.latestStatus}
                </span>
              </div>

              <div className="mb-4">
                <div className="text-3xl font-bold text-gray-900">
                  {trend.latestValue} <span className="text-lg text-gray-500">{trend.unit}</span>
                </div>
              </div>

              {/* Mini Trend Graph */}
              {trend.trend.length > 0 && (
                <div className="h-24">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trend.trend}>
                      <XAxis dataKey="date" hide />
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
              )}
            </div>
          ))}
        </div>

        {filteredTrends.length === 0 && (
          <div className="text-center py-12 text-gray-500">No parameters found matching "{searchQuery}"</div>
        )}
      </div>
    );
  };

  // LEVEL 3B: Test History (Date Grouping)
  const renderHistory = () => {
    if (!selectedTest) return null;

    const testData = groupedData[selectedTest] || [];
    const historyGroups = groupByDate(testData);

    console.log('History - Selected Test:', selectedTest);
    console.log('History - Test Data:', testData);
    console.log('History - History Groups:', historyGroups);

    return (
      <div className="p-6 max-w-4xl mx-auto">
        <button onClick={handleBack} className="flex items-center text-gray-600 hover:text-gray-900 mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          <span>Back to {selectedTest}</span>
        </button>

        <div className="text-sm text-gray-500 mb-2">LAB RESULTS &gt; {selectedTest} &gt; RECORDS</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{selectedTest} History</h1>
        <p className="text-gray-600 mb-6">
          Clinical Timeline • {historyGroups.length} Record{historyGroups.length !== 1 ? 's' : ''}
        </p>

        <div className="space-y-4">
          {historyGroups.map((group) => (
            <div
              key={group.reportDate}
              onClick={() => {
                setSelectedDate(group.reportDate);
                setCurrentLevel('detail');
              }}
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

  // LEVEL 4: Test Detail (Date-Specific)
  const renderDetail = () => {
    if (!selectedTest || !selectedDate) return null;

    const testData = groupedData[selectedTest] || [];
    const instance = testData.find((inst) => inst.reportDate === selectedDate);

    if (!instance) {
      return <div className="p-6 text-center text-gray-500">Test report not found</div>;
    }

    const filteredParameters = instance.parameters.filter((param) =>
      param.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <div className="p-6 max-w-7xl mx-auto">
        <button onClick={handleBack} className="flex items-center text-gray-600 hover:text-gray-900 mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          <span>Back to History</span>
        </button>

        <div className="text-sm text-gray-500 mb-2">
          LAB RESULTS &gt; {selectedTest} &gt; RECORDS &gt; {formatDate(selectedDate).toUpperCase()}
        </div>
        <div className="flex items-center mb-2">
          <Calendar className="w-6 h-6 mr-2 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">{selectedTest}</h1>
        </div>
        <p className="text-gray-600 mb-6">Report Date: {formatDate(selectedDate)}</p>

        {/* Search Bar */}
        <div className="mb-6 relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder={`Search ${instance.parameters.length} parameters...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Parameter Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredParameters.map((param) => (
            <div key={param.name} className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-all">
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-bold text-gray-900 text-lg">{param.name}</h3>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(param.status)}`}>
                  {param.status}
                </span>
              </div>

              <div className="mb-3">
                <div className="text-3xl font-bold text-gray-900">
                  {param.value} <span className="text-lg text-gray-500">{param.unit}</span>
                </div>
              </div>

              <div className="text-sm text-gray-600">
                <div className="mb-1">
                  <span className="font-medium">Reference:</span> {param.referenceRange}
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredParameters.length === 0 && (
          <div className="text-center py-12 text-gray-500">No parameters found matching "{searchQuery}"</div>
        )}
      </div>
    );
  };

  // Render current level
  return (
    <div className="min-h-screen bg-gray-50">
      {currentLevel === 'categories' && renderCategories()}
      {currentLevel === 'overview' && renderOverview()}
      {currentLevel === 'trends' && renderTrends()}
      {currentLevel === 'history' && renderHistory()}
      {currentLevel === 'detail' && renderDetail()}
    </div>
  );
};
