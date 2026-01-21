import { useState } from 'react';
import {
    Search, Activity, Filter, Download, AlertCircle,
    Database, TrendingUp, Users, Clock, FileText, TestTube, Beaker
} from 'lucide-react';
import { NavigationHeader } from '../../components/NavigationHeader';
import {
    searchResearch,
    getAggregations,
    getTrends,
    getDemographics,
    browseParameter,
    type ResearchResult,
    type ResearchFilters,
    type AggregationsResponse,
    type TrendsResponse,
    type DemographicsResponse,
    type BrowseResult,
    type BrowseParameterResponse,
} from '../../api/research';
import QueryInput from './components/QueryInput';
import StructuredFilters from './components/StructuredFilters';
import AggregationSummary from './components/AggregationSummary';
import ResearchResultsTable from './components/ResearchResultsTable';
import TrendAnalysis from './components/TrendAnalysis';
import PopulationInsights from './components/PopulationInsights';
import ParameterSearch from './components/ParameterSearch';
import BrowseResultsTable from './components/BrowseResultsTable';

export default function ResearchSearchPage() {
    const [searchMode, setSearchMode] = useState<'natural' | 'parameter'>('natural');
    const [query, setQuery] = useState('');
    const [filters, setFilters] = useState<ResearchFilters>({
        source: 'both',
    });
    const [results, setResults] = useState<ResearchResult[]>([]);
    const [browseResults, setBrowseResults] = useState<BrowseResult[]>([]);
    const [browseInfo, setBrowseInfo] = useState<{ parameter: string; mode: string; note: string } | null>(null);
    const [aggregations, setAggregations] = useState<AggregationsResponse | null>(null);
    const [trends, setTrends] = useState<TrendsResponse | null>(null);
    const [demographics, setDemographics] = useState<DemographicsResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'results' | 'trends' | 'demographics'>('results');
    const [showFilters, setShowFilters] = useState(false);
    const [searchTime, setSearchTime] = useState<number | null>(null);

    const handleSearch = async () => {
        if (!query.trim() && !filters.test_name) {
            setError('Please enter a search query or select a test name');
            return;
        }

        setLoading(true);
        setError(null);
        const startTime = Date.now();

        try {
            // Execute search
            const searchResponse = await searchResearch(query, filters);
            setResults(searchResponse.results);

            // Get aggregations
            const aggsResponse = await getAggregations(query, filters);
            setAggregations(aggsResponse);

            // Get trends (only if we have results)
            if (searchResponse.results.length > 0) {
                const trendsResponse = await getTrends(query, filters, 'monthly');
                setTrends(trendsResponse);

                // Get demographics
                const demoResponse = await getDemographics(query, filters);
                setDemographics(demoResponse);
            }

            // Calculate search time
            const endTime = Date.now();
            setSearchTime((endTime - startTime) / 1000);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred');
            console.error('Search error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleBrowseParameter = async (parameter: string, operator?: string, value?: string) => {
        setLoading(true);
        setError(null);
        const startTime = Date.now();
        
        // Clear previous results
        setResults([]);
        setBrowseResults([]);
        setBrowseInfo(null);

        try {
            // For now, we only use browse mode API
            // TODO: Integrate with cohort search API for filter mode
            const response = await browseParameter(
                parameter,
                filters.date_from,
                filters.date_to,
                1000 // Increased limit for better results
            );

            setBrowseResults(response.results);
            setBrowseInfo({
                parameter: response.parameter,
                mode: response.mode,
                note: response.note,
            });

            // Calculate search time
            const endTime = Date.now();
            setSearchTime((endTime - startTime) / 1000);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred during parameter search');
            console.error('Browse parameter error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleExportCSV = () => {
        if (results.length === 0) {
            alert('No results to export');
            return;
        }

        // Create CSV content
        const headers = [
            'UHID',
            'Patient Name',
            'Test Name',
            'Parameter Name',
            'Result',
            'Unit',
            'Test Date',
            'Source',
            'Age',
            'Sex',
            'Reference Range',
            'Normal',
        ];

        const csvRows = [headers.join(',')];

        results.forEach((row) => {
            const values = [
                row.uhid,
                row.patient_name,
                row.test_name,
                row.parameter_name,
                row.result,
                row.unit,
                row.test_date,
                row.source,
                row.age,
                row.sex,
                row.reference_range,
                row.normal,
            ];

            // Escape commas and quotes
            const escapedValues = values.map((val) => {
                const str = String(val || '');
                if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                    return `"${str.replace(/"/g, '""')}"`;
                }
                return str;
            });

            csvRows.push(escapedValues.join(','));
        });

        const csvContent = csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.setAttribute('href', url);
        link.setAttribute('download', `clinical_lake_results_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-50">
            {/* Navigation Header */}
            <NavigationHeader />

            {/* Main Content */}
            <div className="max-w-[1600px] mx-auto px-6 py-6">
                {/* Page Title */}
                <div className="mb-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg shadow-md">
                            <Activity className="w-7 h-7 text-white" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold text-slate-900">Lab Query Report Data</h1>
                            <p className="text-slate-600">HIS and Apex Data Query - Research & Analytics Search</p>
                        </div>
                    </div>
                </div>

                {/* Search Section */}
                <div className="bg-white rounded-xl shadow-lg p-6 mb-6 border border-slate-200">
                    {/* Mode Switcher */}
                    <div className="flex items-center gap-2 mb-6 pb-4 border-b border-slate-200">
                        <button
                            onClick={() => setSearchMode('natural')}
                            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                                searchMode === 'natural'
                                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                        >
                            <Search className="w-5 h-5" />
                            Natural Language Search
                        </button>
                        <button
                            onClick={() => setSearchMode('parameter')}
                            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                                searchMode === 'parameter'
                                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                        >
                            <Beaker className="w-5 h-5" />
                            Parameter Search
                        </button>
                    </div>

                    {searchMode === 'natural' ? (
                        <>
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-xl font-bold text-slate-900">Search Query</h2>
                                <button
                                    onClick={() => setShowFilters(!showFilters)}
                                    className="flex items-center gap-2 px-4 py-2 bg-slate-100 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors font-medium"
                                >
                                    <Filter className="w-4 h-4" />
                                    {showFilters ? 'Hide' : 'Show'} Filters
                                </button>
                            </div>

                            <QueryInput
                                value={query}
                                onChange={setQuery}
                                onSearch={handleSearch}
                                loading={loading}
                            />

                            {/* Filters (Collapsible) */}
                            {showFilters && (
                                <div className="mt-6 pt-6 border-t border-slate-200">
                                    <StructuredFilters filters={filters} onChange={setFilters} />
                                </div>
                            )}

                            {/* Search Button */}
                            <div className="mt-6 flex items-center gap-4">
                                <button
                                    onClick={handleSearch}
                                    disabled={loading}
                                    className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed font-medium text-lg"
                                >
                                    <Search className="w-5 h-5" />
                                    {loading ? 'Searching...' : 'Search'}
                                </button>

                                {results.length > 0 && (
                                    <button
                                        onClick={handleExportCSV}
                                        className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors shadow-md hover:shadow-lg font-medium"
                                    >
                                        <Download className="w-5 h-5" />
                                        Export CSV
                                    </button>
                                )}
                            </div>
                        </>
                    ) : (
                        <ParameterSearch onBrowse={handleBrowseParameter} loading={loading} />
                    )}

                    {/* Error Display */}
                    {error && (
                        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
                            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                            <p className="text-red-800 font-medium">{error}</p>
                        </div>
                    )}
                </div>

                {/* Metrics Cards (Only show when we have results) */}
                {results.length > 0 && aggregations && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                        {/* Database Count Card */}
                        <div className="bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl shadow-lg p-6 text-white">
                            <div className="flex items-center justify-between mb-4">
                                <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
                                    <Database className="w-8 h-8" />
                                </div>
                                <div className="text-right">
                                    <p className="text-5xl font-bold">{aggregations.total_uhids.toLocaleString()}</p>
                                    <p className="text-blue-100 text-sm font-medium mt-1">Unique Patients</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-4 border-t border-white/20">
                                <span className="text-sm font-medium">Database</span>
                                <span className="text-sm bg-white/20 px-3 py-1 rounded-full">
                                    {aggregations.total_records.toLocaleString()} Records
                                </span>
                            </div>
                        </div>

                        {/* Response Time Card */}
                        <div className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl shadow-lg p-6 text-white">
                            <div className="flex items-center justify-between mb-4">
                                <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
                                    <Clock className="w-8 h-8" />
                                </div>
                                <div className="text-right">
                                    <p className="text-5xl font-bold">{searchTime ? searchTime.toFixed(1) : '0.0'}s</p>
                                    <p className="text-purple-100 text-sm font-medium mt-1">Response Time</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-4 border-t border-white/20">
                                <span className="text-sm font-medium">Active Users</span>
                                <span className="text-sm bg-white/20 px-3 py-1 rounded-full">
                                    {aggregations.distinct_tests} Tests
                                </span>
                            </div>
                        </div>

                        {/* Test Analysis Card */}
                        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl shadow-lg p-6 text-white">
                            <div className="flex items-center justify-between mb-4">
                                <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
                                    <TestTube className="w-8 h-8" />
                                </div>
                                <div className="text-right">
                                    <p className="text-5xl font-bold">{aggregations.distinct_tests}</p>
                                    <p className="text-emerald-100 text-sm font-medium mt-1">Distinct Tests</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-4 border-t border-white/20">
                                <span className="text-sm font-medium">Analysis</span>
                                {aggregations.statistics.avg !== null && (
                                    <span className="text-sm bg-white/20 px-3 py-1 rounded-full">
                                        Avg: {aggregations.statistics.avg.toFixed(2)}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Statistical Indicators Summary */}
                {aggregations && results.length > 0 && (
                    <div className="mb-6">
                        <AggregationSummary data={aggregations} />
                    </div>
                )}

                {/* Results Section */}
                {(results.length > 0 || browseResults.length > 0) && (
                    <div className="bg-white rounded-xl shadow-lg border border-slate-200">
                        {/* Show regular results for natural language search */}
                        {searchMode === 'natural' && results.length > 0 && (
                            <>
                                {/* Tabs */}
                                <div className="border-b border-slate-200">
                                    <div className="flex gap-1 p-2">
                                        <button
                                            onClick={() => setActiveTab('results')}
                                            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                                                activeTab === 'results'
                                                    ? 'bg-indigo-600 text-white shadow-md'
                                                    : 'text-slate-600 hover:bg-slate-100'
                                            }`}
                                        >
                                            <FileText className="w-5 h-5" />
                                            Results ({results.length})
                                        </button>

                                        <button
                                            onClick={() => setActiveTab('trends')}
                                            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                                                activeTab === 'trends'
                                                    ? 'bg-indigo-600 text-white shadow-md'
                                                    : 'text-slate-600 hover:bg-slate-100'
                                            }`}
                                        >
                                            <TrendingUp className="w-5 h-5" />
                                            Trend Analysis
                                        </button>

                                        <button
                                            onClick={() => setActiveTab('demographics')}
                                            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                                                activeTab === 'demographics'
                                                    ? 'bg-indigo-600 text-white shadow-md'
                                                    : 'text-slate-600 hover:bg-slate-100'
                                            }`}
                                        >
                                            <Users className="w-5 h-5" />
                                            Demographics
                                        </button>
                                    </div>
                                </div>

                                {/* Tab Content */}
                                <div className="p-6">
                                    {activeTab === 'results' && <ResearchResultsTable results={results} />}
                                    {activeTab === 'trends' && trends && <TrendAnalysis data={trends} />}
                                    {activeTab === 'demographics' && demographics && (
                                        <PopulationInsights data={demographics} />
                                    )}
                                </div>
                            </>
                        )}

                        {/* Show browse results for parameter search */}
                        {searchMode === 'parameter' && browseResults.length > 0 && browseInfo && (
                            <div className="p-6">
                                <BrowseResultsTable
                                    results={browseResults}
                                    parameter={browseInfo.parameter}
                                    mode={browseInfo.mode}
                                />
                            </div>
                        )}
                    </div>
                )}

                {/* No Results State */}
                {!loading && results.length === 0 && browseResults.length === 0 && !error && (
                    <div className="bg-white rounded-xl shadow-lg p-12 text-center border border-slate-200">
                        <div className="max-w-md mx-auto">
                            <div className="w-20 h-20 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                {searchMode === 'natural' ? (
                                    <Search className="w-10 h-10 text-indigo-600" />
                                ) : (
                                    <Beaker className="w-10 h-10 text-indigo-600" />
                                )}
                            </div>
                            <h3 className="text-2xl font-bold text-slate-900 mb-3">
                                {searchMode === 'natural' ? 'Research Search' : 'Parameter Search'}
                            </h3>
                            <p className="text-slate-600 mb-6">
                                {searchMode === 'natural' 
                                    ? 'Enter a free-text query or use structured filters to search across HIS and Apex lab data.'
                                    : 'Select a parameter to browse all results, or add filters to narrow down your search.'
                                }
                            </p>
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-5 text-left border border-indigo-200">
                                <p className="font-semibold text-indigo-900 mb-3 flex items-center gap-2">
                                    <Activity className="w-5 h-5" />
                                    Example Queries:
                                </p>
                                <ul className="text-sm text-slate-700 space-y-2">
                                    <li className="flex items-start gap-2">
                                        <span className="text-indigo-600 font-bold">•</span>
                                        <span><strong>Hemoglobin less than 5</strong> - Find patients with low hemoglobin</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-indigo-600 font-bold">•</span>
                                        <span><strong>Creatinine greater than 5</strong> - Identify high creatinine cases</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-indigo-600 font-bold">•</span>
                                        <span><strong>HbA1c between 6.5 and 9</strong> - Range-based search</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-indigo-600 font-bold">•</span>
                                        <span><strong>Glucose &gt;= 200</strong> - Hyperglycemia screening</span>
                                    </li>
                                </ul>
                            </div>
                            <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                                <p className="text-sm text-amber-900">
                                    <strong>💡 Tip:</strong> Search queries are executed across both HIS and Apex databases simultaneously
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
