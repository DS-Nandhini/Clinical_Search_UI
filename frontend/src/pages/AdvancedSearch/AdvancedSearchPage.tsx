import { useState } from 'react';
import { NavigationHeader } from '../../components/NavigationHeader';
import { Search, Loader2, AlertCircle, Users, Activity, AlertTriangle, CheckCircle, Download } from 'lucide-react';
import { searchAdvanced, AdvancedSearchResponse } from '@api/advancedSearch';
import { AgeDistributionChart } from './components/AgeDistributionChart';
import { ValueDistributionChart } from './components/ValueDistributionChart';
import { MatchingUHIDsTable } from './components/MatchingUHIDsTable';

/**
 * Advanced Search Page
 * Natural language query interface for finding patient cohorts based on lab test criteria
 * Matches the design from the screenshot with teal gradient header and comprehensive visualizations
 */
export const AdvancedSearchPage = () => {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<AdvancedSearchResponse | null>(null);
  const [activeFilters, setActiveFilters] = useState<string[]>([]);

  // Handle search execution
  const handleSearch = async () => {
    if (!query.trim()) {
      setError('Please enter a search query');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await searchAdvanced(query);
      setResults(response);
      
      // Extract filters from query for display
      const filters = extractFilters(query);
      setActiveFilters(filters);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed. Please try again.');
      setResults(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Extract filter chips from query
  const extractFilters = (searchQuery: string): string[] => {
    const filters: string[] = [];
    const patterns = [
      /(\w+)\s*([<>=]+)\s*(\d+\.?\d*)/g
    ];

    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(searchQuery)) !== null) {
        filters.push(`${match[1]} ${match[2]} ${match[3]}`);
      }
    });

    return filters;
  };

  // Handle export to CSV
  const handleExportCSV = () => {
    if (!results || !results.matchingUhids || results.matchingUhids.length === 0) {
      return;
    }

    const headers = ['UHID', 'Patient Name', 'Age', 'Matched Parameters', 'Values'];
    const rows = results.matchingUhids.map(record => [
      record.uhid,
      record.patientName,
      record.age?.toString() || '',
      record.matchedParameters.join(', '),
      record.testValues.map(tv => `${tv.testName}: ${tv.value}`).join('; ')
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `advanced_search_results_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <NavigationHeader />

      {/* Header Section */}
      <div className="bg-gradient-to-r from-teal-500 via-cyan-500 to-blue-500 text-white shadow-lg">
        <div className="max-w-[1600px] mx-auto px-6 py-8">
          <div className="flex items-center gap-3 mb-3">
            <Search className="w-8 h-8" />
            <h1 className="text-3xl font-bold">Advanced Search</h1>
          </div>
          <p className="text-teal-50 text-sm">
            Search records using natural language queries. Find UHIDs matching specific parameter criteria.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1600px] mx-auto px-6 py-8">
        {/* Search Input Section */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="flex gap-3">
            <div className="flex-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="hemoglobin > 5 and creatinine > 7"
                className="w-full px-4 py-3 text-lg border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                disabled={isLoading}
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={isLoading || !query.trim()}
              className="px-8 py-3 bg-cyan-600 text-white rounded-lg font-semibold hover:bg-cyan-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2 shadow-md hover:shadow-lg"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Searching...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  Search
                </>
              )}
            </button>
          </div>

          {/* Active Filters Display */}
          {activeFilters.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {activeFilters.map((filter, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm font-medium border border-slate-300"
                >
                  {filter}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Results Section */}
        {results && (
          <>
            {/* Query Summary */}
            <div className="mb-6">
              <p className="text-slate-600 text-sm">
                Results for: <span className="font-semibold text-slate-800">{query}</span>
              </p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              {/* Total UHIDs Card */}
              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500">
                <div className="flex items-center justify-between mb-2">
                  <Users className="w-8 h-8 text-blue-500" />
                  <span className="text-3xl font-bold text-slate-800">
                    {results.summary.totalUhids}
                  </span>
                </div>
                <p className="text-slate-600 text-sm font-medium">Total UHIDs</p>
              </div>

              {/* Parameters Analyzed Card */}
              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-cyan-500">
                <div className="flex items-center justify-between mb-2">
                  <Activity className="w-8 h-8 text-cyan-500" />
                  <span className="text-3xl font-bold text-slate-800">
                    {results.summary.parametersAnalyzed}
                  </span>
                </div>
                <p className="text-slate-600 text-sm font-medium">Parameters Analyzed</p>
              </div>

              {/* Critical Values Card */}
              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-red-500">
                <div className="flex items-center justify-between mb-2">
                  <AlertTriangle className="w-8 h-8 text-red-500" />
                  <span className="text-3xl font-bold text-slate-800">
                    {results.summary.criticalValues}
                  </span>
                </div>
                <p className="text-slate-600 text-sm font-medium">Critical Values</p>
              </div>

              {/* Normal Range Card */}
              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-500">
                <div className="flex items-center justify-between mb-2">
                  <CheckCircle className="w-8 h-8 text-green-500" />
                  <span className="text-3xl font-bold text-slate-800">
                    {results.summary.normalRange}
                  </span>
                </div>
                <p className="text-slate-600 text-sm font-medium">Normal Range</p>
              </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Age Distribution Chart */}
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-4">Age Distribution</h3>
                <p className="text-sm text-slate-600 mb-4">Patient count by age group</p>
                <AgeDistributionChart data={results.ageDistribution} />
              </div>

              {/* Value Distribution Chart */}
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-4">Value Distribution</h3>
                <p className="text-sm text-slate-600 mb-4">
                  {results.valueDistribution.testName} Levels By Category
                </p>
                <ValueDistributionChart data={results.valueDistribution} />
              </div>
            </div>

            {/* Matching UHIDs Table */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Matching UHIDs</h3>
                  <p className="text-sm text-slate-600 mt-1">
                    {results.matchingUhids.length} patients found
                  </p>
                </div>
                <button
                  onClick={handleExportCSV}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors shadow-md"
                >
                  <Download className="w-4 h-4" />
                  Export CSV
                </button>
              </div>
              <MatchingUHIDsTable data={results.matchingUhids} />
            </div>
          </>
        )}

        {/* Empty State */}
        {!results && !error && !isLoading && (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <Search className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-700 mb-2">
              Start Your Advanced Search
            </h3>
            <p className="text-slate-500 mb-6 max-w-md mx-auto">
              Enter a natural language query to find patient cohorts based on lab test parameters.
            </p>
            <div className="bg-slate-50 rounded-lg p-4 max-w-xl mx-auto">
              <p className="text-sm font-semibold text-slate-700 mb-3">Example Queries:</p>
              <ul className="text-sm text-slate-600 space-y-2 text-left">
                <li className="flex items-start gap-2">
                  <span className="text-cyan-600 font-mono">•</span>
                  <span><code className="bg-white px-2 py-1 rounded">hemoglobin &gt; 5 and creatinine &gt; 7</code></span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-600 font-mono">•</span>
                  <span><code className="bg-white px-2 py-1 rounded">glucose &gt; 200</code></span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-600 font-mono">•</span>
                  <span><code className="bg-white px-2 py-1 rounded">creatinine &lt; 0.5 and urea &gt; 50</code></span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdvancedSearchPage;
