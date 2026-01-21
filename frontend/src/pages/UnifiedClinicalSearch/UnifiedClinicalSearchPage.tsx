import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, Filter, X, TrendingUp, Users, Calendar, AlertCircle, Loader } from 'lucide-react';
import { clinicalSearchAPI, ClinicalRecord } from '../../services/clinicalSearchAPI';

// ============ INTERFACES ============
interface ParameterFilter {
  id: string;
  parameterName: string;
  operator: 'EQUAL' | 'GT' | 'LT' | 'GTE' | 'LTE' | 'NONE';
  value: number | null;
  rangeMin: number;
  rangeMax: number;
  sliderMin: number;
  sliderMax: number;
  dataMin: number;
  dataMax: number;
}

interface ParsedQuery {
  parameters: Array<{
    name: string;
    operator: 'EQUAL' | 'GT' | 'LT' | 'GTE' | 'LTE' | 'NONE';
    value: number | null;
  }>;
  isValid: boolean;
}

const TOP_N_LIMIT = 100;

// ============ MAIN COMPONENT ============
const UnifiedClinicalSearchPage: React.FC = () => {
  const [searchText, setSearchText] = useState('');
  const [parameterFilters, setParameterFilters] = useState<ParameterFilter[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [apiResults, setApiResults] = useState<ClinicalRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availableParameters, setAvailableParameters] = useState<string[]>([]);
  const searchRef = useRef<HTMLDivElement>(null);

  // Operator mapping with fuzzy matching
  const OPERATOR_MAP: Record<string, 'EQUAL' | 'GT' | 'LT' | 'GTE' | 'LTE'> = {
    '=': 'EQUAL', '==': 'EQUAL', 'equal': 'EQUAL', 'equals': 'EQUAL', 'eq': 'EQUAL',
    '>': 'GT', 'greater': 'GT', 'grater': 'GT', 'greater than': 'GT', 'gt': 'GT',
    '>=': 'GTE', 'greater than or equal': 'GTE', 'gte': 'GTE',
    '<': 'LT', 'less': 'LT', 'les': 'LT', 'less than': 'LT', 'lt': 'LT',
    '<=': 'LTE', 'less than or equal': 'LTE', 'lte': 'LTE',
  };

  // Convert frontend operator to backend operator
  const toBackendOperator = (op: string): string => {
    switch (op) {
      case 'EQUAL': return '=';
      case 'GT': return '>';
      case 'LT': return '<';
      case 'GTE': return '>=';
      case 'LTE': return '<=';
      default: return '>';
    }
  };

  // Load available parameters on mount
  useEffect(() => {
    const loadParameters = async () => {
      try {
        const response = await clinicalSearchAPI.getParameters();
        setAvailableParameters(response.parameters);
      } catch (err) {
        console.error('Failed to load parameters:', err);
      }
    };
    loadParameters();
  }, []);

  // Live suggestions as user types
  const updateSuggestions = (input: string) => {
    if (!input.trim()) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const words = input.toLowerCase().split(/[\s,;]+/);
    const lastWord = words[words.length - 1];

    const matches = availableParameters.filter(param =>
      param.toLowerCase().includes(lastWord)
    ).slice(0, 8);

    setSuggestions(matches);
    setShowSuggestions(matches.length > 0);
  };

  // Handle search text change
  const handleSearchChange = (value: string) => {
    setSearchText(value);
    updateSuggestions(value);
  };

  // Handle suggestion click
  const handleSuggestionClick = (suggestion: string) => {
    const words = searchText.split(/[\s,;]+/);
    words[words.length - 1] = suggestion;
    const newText = words.join(' ');
    setSearchText(newText);
    setShowSuggestions(false);
  };

  // Click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Parse query
  const parseQuery = (input: string): ParsedQuery => {
    if (!input.trim()) return { parameters: [], isValid: true };

    const normalized = input.toLowerCase().trim();
    const parameters: Array<{ name: string; operator: 'EQUAL' | 'GT' | 'LT' | 'GTE' | 'LTE' | 'NONE'; value: number | null }> = [];

    const segments = normalized.split(/\s+(?:and|,|;)\s+/);

    segments.forEach(segment => {
      const pattern = /^(.+?)\s+(>=|<=|>|<|==?|greater than or equal|greater than|greater|grater|less than or equal|less than|less|les|equal|equals|eq|gte|gt|lte|lt)\s+(\d+\.?\d*)$/i;
      const match = segment.trim().match(pattern);

      if (match) {
        const [, paramName, opStr, valueStr] = match;
        const operator = OPERATOR_MAP[opStr.toLowerCase()] || 'GT';
        const value = parseFloat(valueStr);
        parameters.push({ name: paramName.trim(), operator, value });
      } else {
        parameters.push({ name: segment.trim(), operator: 'NONE', value: null });
      }
    });

    return { parameters, isValid: parameters.length > 0 };
  };

  // Handle search execution
  const handleSearch = async () => {
    const parsed = parseQuery(searchText);
    if (!parsed.isValid || parsed.parameters.length === 0) return;

    setShowSuggestions(false);
    setError(null);
    setIsLoading(true);

    try {
      if (parsed.parameters.length === 1) {
        // Single parameter search
        const param = parsed.parameters[0];
        const response = await clinicalSearchAPI.searchByParameter({
          parameter: param.name,
          operator: param.operator !== 'NONE' ? toBackendOperator(param.operator) : undefined,
          value: param.value !== null ? param.value : undefined,
          dateFrom: dateFrom,
          dateTo: dateTo,
        });
        
        setApiResults(response.results);
        
        // Calculate stats for slider
        const values = response.results
          .map(r => typeof r.value === 'number' ? r.value : parseFloat(String(r.value)))
          .filter(v => !isNaN(v));
        
        if (values.length > 0) {
          const min = Math.min(...values);
          const max = Math.max(...values);
          
          setParameterFilters([{
            id: `param-0-${Date.now()}`,
            parameterName: param.name,
            operator: param.operator,
            value: param.value,
            rangeMin: min,
            rangeMax: max,
            sliderMin: min,
            sliderMax: max,
            dataMin: min,
            dataMax: max,
          }]);
        }
      } else {
        // Multi-parameter search
        const response = await clinicalSearchAPI.multiParameterSearch({
          parameters: parsed.parameters.map(p => ({
            parameter: p.name,
            operator: p.operator !== 'NONE' ? toBackendOperator(p.operator) : undefined,
            value: p.value !== null ? p.value : undefined,
          })),
          dateFrom: dateFrom,
          dateTo: dateTo,
          limit: TOP_N_LIMIT,
        });

        setApiResults(response.results);

        // Create filters with stats
        const newFilters: ParameterFilter[] = parsed.parameters.map((param, idx) => {
          const paramResults = response.results.filter(r => 
            r.parameter.toLowerCase().includes(param.name.toLowerCase())
          );
          
          const values = paramResults
            .map(r => typeof r.value === 'number' ? r.value : parseFloat(String(r.value)))
            .filter(v => !isNaN(v));
          
          const min = values.length > 0 ? Math.min(...values) : 0;
          const max = values.length > 0 ? Math.max(...values) : 100;
          
          return {
            id: `param-${idx}-${Date.now()}`,
            parameterName: param.name,
            operator: param.operator,
            value: param.value,
            rangeMin: min,
            rangeMax: max,
            sliderMin: min,
            sliderMax: max,
            dataMin: min,
            dataMax: max,
          };
        });

        setParameterFilters(newFilters);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
      console.error('Search error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Update slider
  const updateSlider = (filterId: string, sliderMin: number, sliderMax: number) => {
    setParameterFilters(prev =>
      prev.map(f => f.id === filterId ? { ...f, sliderMin, sliderMax } : f)
    );
  };

  // Remove filter
  const removeFilter = (filterId: string) => {
    setParameterFilters(prev => prev.filter(f => f.id !== filterId));
  };

  // Filtered results based on sliders
  const filteredResults = useMemo(() => {
    if (parameterFilters.length === 0) return apiResults;

    return apiResults.filter(record => {
      return parameterFilters.every(filter => {
        const paramMatch = record.parameter.toLowerCase().includes(filter.parameterName.toLowerCase());
        if (!paramMatch) return true; // Don't filter out non-matching parameters

        const numValue = typeof record.value === 'number' ? record.value : parseFloat(String(record.value));
        if (isNaN(numValue)) return false;

        return numValue >= filter.sliderMin && numValue <= filter.sliderMax;
      });
    });
  }, [apiResults, parameterFilters]);

  // Group by patient
  const groupedResults = useMemo(() => {
    const groups = new Map<string, ClinicalRecord[]>();
    
    filteredResults.forEach(record => {
      const key = `${record.uhid}-${record.date}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(record);
    });

    return Array.from(groups.values()).slice(0, TOP_N_LIMIT);
  }, [filteredResults]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-8 px-6 shadow-lg">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
              <Search className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Clinical Search</h1>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Search Bar with Suggestions */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6" ref={searchRef}>
          <div className="flex gap-3 mb-4">
            <div className="flex-1 relative">
              <input
                type="text"
                value={searchText}
                onChange={(e) => handleSearchChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSearch();
                  else if (e.key === 'Escape') setShowSuggestions(false);
                }}
                onFocus={() => updateSuggestions(searchText)}
                placeholder="Search clinical data... (e.g., 'hemoglobin > 12', 'CRP and creatinine', 'TSH')"
                className="w-full px-5 py-3.5 text-lg border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all outline-none"
                disabled={isLoading}
              />
              
              {/* Live Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-10 w-full mt-2 bg-white border-2 border-gray-200 rounded-xl shadow-2xl max-h-80 overflow-y-auto">
                  {suggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full px-5 py-3 text-left hover:bg-indigo-50 transition-colors border-b border-gray-100 last:border-0 flex items-center gap-3"
                    >
                      <Search className="w-4 h-4 text-indigo-600" />
                      <span className="font-medium text-gray-800">{suggestion}</span>
                    </button>
                  ))}
                </div>
              )}
              
              <p className="text-sm text-gray-500 mt-2">
                💡 Try: "hemoglobin &gt; 12" or "CRP and creatinine" or just "TSH"
              </p>
            </div>
            <button
              onClick={handleSearch}
              disabled={isLoading}
              className="px-8 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {isLoading ? <Loader className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
              Search
            </button>
          </div>

          {/* Date Range Filter */}
          <div className="flex gap-4 items-center pt-4 border-t border-gray-200">
            <Calendar className="w-5 h-5 text-indigo-600" />
            <div className="flex gap-3 items-center">
              <label className="text-sm font-medium text-gray-700">From:</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
              />
            </div>
            <div className="flex gap-3 items-center">
              <label className="text-sm font-medium text-gray-700">To:</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
              />
            </div>
            {(dateFrom || dateTo) && (
              <button
                onClick={() => { setDateFrom(''); setDateTo(''); }}
                className="text-sm text-red-600 hover:text-red-700 font-medium"
              >
                Clear Dates
              </button>
            )}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-800">Search Error</p>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Active Filters */}
        {parameterFilters.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Filter className="w-5 h-5 text-indigo-600" />
                Active Filters ({parameterFilters.length})
              </h3>
            </div>
            
            <div className="space-y-4">
              {parameterFilters.map((filter) => (
                <div key={filter.id} className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-5 border-2 border-indigo-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 py-2 rounded-lg font-semibold">
                        {filter.parameterName}
                      </span>
                      {filter.operator !== 'NONE' && filter.value !== null && (
                        <span className="bg-purple-600 text-white px-3 py-2 rounded-lg font-semibold">
                          {filter.operator} {filter.value}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => removeFilter(filter.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Range Slider */}
                  <div className="mt-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>Min: {filter.sliderMin.toFixed(2)}</span>
                      <span>Max: {filter.sliderMax.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={filter.dataMin}
                      max={filter.dataMax}
                      step={(filter.dataMax - filter.dataMin) / 100}
                      value={filter.sliderMin}
                      onChange={(e) => updateSlider(filter.id, parseFloat(e.target.value), filter.sliderMax)}
                      className="w-full"
                    />
                    <input
                      type="range"
                      min={filter.dataMin}
                      max={filter.dataMax}
                      step={(filter.dataMax - filter.dataMin) / 100}
                      value={filter.sliderMax}
                      onChange={(e) => updateSlider(filter.id, filter.sliderMin, parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Results Section */}
        {parameterFilters.length === 0 && !searchText ? (
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-12 text-center border-2 border-indigo-100">
            <Search className="w-16 h-16 text-indigo-400 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-800 mb-2">Start Your Clinical Search</h3>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Search from <strong>{availableParameters.length}+ parameters</strong> across Elasticsearch. Examples:<br/>
              <span className="font-mono text-sm bg-white px-3 py-1 rounded-lg mt-2 inline-block">hemoglobin &gt; 12</span>
              <span className="font-mono text-sm bg-white px-3 py-1 rounded-lg mt-2 inline-block ml-2">CRP and creatinine</span>
            </p>
          </div>
        ) : isLoading ? (
          <div className="bg-white rounded-2xl p-12 text-center">
            <Loader className="w-12 h-12 text-indigo-600 mx-auto mb-4 animate-spin" />
            <p className="text-gray-600">Searching Elasticsearch...</p>
          </div>
        ) : parameterFilters.length > 0 ? (
          <div>
            {/* Warning if results are limited */}
            {groupedResults.length >= TOP_N_LIMIT && (
              <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4 mb-6 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-yellow-800">Showing top {TOP_N_LIMIT} results</p>
                  <p className="text-sm text-yellow-700 mt-1">Add filters (operators, range sliders, or date range) to narrow down results</p>
                </div>
              </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm font-medium">Total Patients</p>
                    <p className="text-3xl font-bold mt-1">{groupedResults.length}</p>
                  </div>
                  <Users className="w-12 h-12 text-blue-200" />
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-100 text-sm font-medium">Active Filters</p>
                    <p className="text-3xl font-bold mt-1">{parameterFilters.length}</p>
                  </div>
                  <Filter className="w-12 h-12 text-purple-200" />
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl p-6 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-indigo-100 text-sm font-medium">Data Points</p>
                    <p className="text-3xl font-bold mt-1">{filteredResults.length}</p>
                  </div>
                  <TrendingUp className="w-12 h-12 text-indigo-200" />
                </div>
              </div>
            </div>

            {/* Results Table */}
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
                    <tr>
                      <th className="px-6 py-4 text-left font-semibold">UHID</th>
                      <th className="px-6 py-4 text-left font-semibold">Patient Name</th>
                      <th className="px-6 py-4 text-left font-semibold">Test Date</th>
                      <th className="px-6 py-4 text-left font-semibold">Parameter</th>
                      <th className="px-6 py-4 text-left font-semibold">Value</th>
                      <th className="px-6 py-4 text-left font-semibold">Normal Range</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {groupedResults.map((group, groupIdx) => (
                      group.map((record, recordIdx) => (
                        <tr key={`${groupIdx}-${recordIdx}`} className="hover:bg-indigo-50 transition-colors">
                          <td className="px-6 py-4 font-medium text-gray-900">{record.uhid}</td>
                          <td className="px-6 py-4 text-gray-700">{record.patient_name}</td>
                          <td className="px-6 py-4 text-gray-600">{record.date}</td>
                          <td className="px-6 py-4 font-semibold text-indigo-600">{record.parameter}</td>
                          <td className="px-6 py-4 font-bold text-gray-900">{record.value} {record.unit}</td>
                          <td className="px-6 py-4 text-gray-600">{record.reference_range || 'N/A'}</td>
                        </tr>
                      ))
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default UnifiedClinicalSearchPage;
