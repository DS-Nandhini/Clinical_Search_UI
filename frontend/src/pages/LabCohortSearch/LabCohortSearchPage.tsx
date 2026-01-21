import { useState, useEffect } from 'react';
import { 
  searchLabCohort, 
  getTestNames,
  LabCohortSearchRequest,
  LabCohortSearchResponse,
  TestCondition,
  LabTestRecord,
  GroupedUhidRecord 
} from '@api/labCohort';
import { NavigationHeader } from '../../components/NavigationHeader';
import { DonutChart } from './components/DonutChart';
import { ResultsTable } from './components/ResultsTable';
import { StructuredFilters } from './components/StructuredFilters';
import { Search, Loader2, AlertCircle } from 'lucide-react';

export const LabCohortSearchPage = () => {
  // State
  const [freeTextQuery, setFreeTextQuery] = useState('');
  const [structuredTests, setStructuredTests] = useState<TestCondition[]>([]);
  const [dateRange, setDateRange] = useState<{ from?: string; to?: string }>({});
  const [groupByUhid, setGroupByUhid] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<LabCohortSearchResponse | null>(null);
  const [availableTests, setAvailableTests] = useState<string[]>([]);

  // Load available test names on mount
  useEffect(() => {
    const loadTestNames = async () => {
      try {
        const tests = await getTestNames();
        setAvailableTests(tests);
      } catch (err) {
        console.error('Failed to load test names:', err);
      }
    };
    loadTestNames();
  }, []);

  // Handle search
  const handleSearch = async () => {
    if (!freeTextQuery.trim() && structuredTests.length === 0) {
      setError('Please enter a query or add structured filters');
      return;
    }

    setIsLoading(true);
    setError(null);
    setPage(1);

    try {
      const params: LabCohortSearchRequest = {
        query: freeTextQuery,
        filters: {
          tests: structuredTests.length > 0 ? structuredTests : undefined,
          dateRange: (dateRange.from || dateRange.to) ? dateRange : undefined,
        },
        page: 1,
        pageSize,
        groupByUhid,
      };

      const response = await searchLabCohort(params);
      setResults(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
      setResults(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle pagination
  const handlePageChange = async (newPage: number) => {
    if (!results) return;

    setIsLoading(true);
    setError(null);

    try {
      const params: LabCohortSearchRequest = {
        query: freeTextQuery,
        filters: {
          tests: structuredTests.length > 0 ? structuredTests : undefined,
          dateRange: (dateRange.from || dateRange.to) ? dateRange : undefined,
        },
        page: newPage,
        pageSize,
        groupByUhid,
      };

      const response = await searchLabCohort(params);
      setResults(response);
      setPage(newPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load page');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle group toggle
  const handleGroupToggle = async () => {
    const newGroupByUhid = !groupByUhid;
    setGroupByUhid(newGroupByUhid);

    if (results) {
      setIsLoading(true);
      try {
        const params: LabCohortSearchRequest = {
          query: freeTextQuery,
          filters: {
            tests: structuredTests.length > 0 ? structuredTests : undefined,
            dateRange: (dateRange.from || dateRange.to) ? dateRange : undefined,
          },
          page: 1,
          pageSize,
          groupByUhid: newGroupByUhid,
        };

        const response = await searchLabCohort(params);
        setResults(response);
        setPage(1);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to toggle grouping');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Header */}
      <NavigationHeader />
      
      {/* Page Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <h1 className="text-2xl font-semibold text-gray-900">Lab Cohort Search</h1>
        <p className="text-sm text-gray-600 mt-1">
          Search for patient cohorts based on lab test criteria
        </p>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Search Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="space-y-4">
            {/* Free-text Query Input */}
            <div>
              <label
                htmlFor="lab-query"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Lab Cohort Query
              </label>
              <div className="flex gap-3">
                <input
                  id="lab-query"
                  type="text"
                  value={freeTextQuery}
                  onChange={(e) => setFreeTextQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder='e.g., "creatinine < 1.5" or "hemoglobin < 10 and creatinine > 2"'
                  className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  disabled={isLoading}
                />
                <button
                  onClick={handleSearch}
                  disabled={isLoading}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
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
              <p className="text-xs text-gray-500 mt-2">
                Examples: "UHIDs with creatinine less than 1.5", "hemoglobin &lt; 10 and creatinine &gt; 2", "creatinine &lt; 1.5 last 30 days"
              </p>
            </div>

            {/* Structured Filters */}
            <StructuredFilters
              availableTests={availableTests}
              structuredTests={structuredTests}
              setStructuredTests={setStructuredTests}
              dateRange={dateRange}
              setDateRange={setDateRange}
            />
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-red-800">Search Error</h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Results Section */}
        {results && (
          <>
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="text-sm text-gray-600">Total UHIDs</div>
                <div className="text-2xl font-semibold text-gray-900 mt-1">
                  {results.total_uhids.toLocaleString()}
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="text-sm text-gray-600">Total Records</div>
                <div className="text-2xl font-semibold text-gray-900 mt-1">
                  {results.total_records.toLocaleString()}
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="text-sm text-gray-600">View Mode</div>
                <div className="text-2xl font-semibold text-gray-900 mt-1">
                  {groupByUhid ? 'Grouped' : 'All Rows'}
                </div>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <DonutChart
                title="Patients by Age Category"
                data={results.aggregations.age_categories.map((cat) => ({
                  name: cat.category,
                  value: cat.count,
                }))}
                isLoading={isLoading}
              />
              <DonutChart
                title="Patients by Value Category"
                data={results.aggregations.value_categories.map((cat) => ({
                  name: cat.category,
                  value: cat.count,
                }))}
                isLoading={isLoading}
              />
            </div>

            {/* Results Table */}
            <ResultsTable
              data={results.data as (LabTestRecord[] | GroupedUhidRecord[])}
              grouped={results.grouped}
              page={page}
              totalPages={results.total_pages}
              onPageChange={handlePageChange}
              groupByUhid={groupByUhid}
              onGroupToggle={handleGroupToggle}
              isLoading={isLoading}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default LabCohortSearchPage;
