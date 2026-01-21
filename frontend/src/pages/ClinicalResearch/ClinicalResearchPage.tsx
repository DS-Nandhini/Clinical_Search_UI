import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';

const API_BASE = import.meta.env.VITE_LAB_COHORT_API_URL 
  ? `${import.meta.env.VITE_LAB_COHORT_API_URL}/api/clinical`
  : 'http://172.17.80.1:5003/api/clinical';

interface Criterion {
  id: number;
  parameter: string;
  operator: string;
  value: string;
}

interface PatientResult {
  uhid: string;
  age: number | null;
  gender: string;
  patient_name: string;
  results: {
    parameter: string;
    value: string;
    unit: string;
    date: string;
    source: string;
  }[];
}

interface CohortResponse {
  cohortCount: number;
  distinctTests: number;
  results: PatientResult[];
  ageDistribution: Record<string, number>;
  genderDistribution: Record<string, number>;
  page: number;
  limit: number;
  totalPages: number;
  searchAfter?: any;
}

interface ParsedQuery {
  criteria: { parameter: string; operator: string; value: string }[];
  isValid: boolean;
  error?: string;
}

// Smart Search Component with unified query input
const SmartSearchInput: React.FC<{
  onSearch: (criteria: Criterion[]) => void;
  parameters: string[];
  isSearching: boolean;
}> = ({ onSearch, parameters, isSearching }) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [parsedQuery, setParsedQuery] = useState<ParsedQuery>({ criteria: [], isValid: true });
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Operators supported (symbols AND text)
  const OPERATORS = ['>=', '<=', '>', '<', '=', '!='];
  const TEXT_OPERATORS = [
    'greater than or equal', 'greater or equal', 'gte',
    'less than or equal', 'less or equal', 'lte',
    'greater than', 'grater than', 'grater then', 'greater', 'gt',
    'less than', 'les than', 'les then', 'lesser', 'lt',
    'equals', 'equal to', 'equal', 'eq',
    'not equal', 'not equals', 'ne', 'neq'
  ];
  const LOGICAL_OPS = ['AND', 'OR'];

  // Parse the query to extract parameters, operators, and values
  const parseQuery = useCallback((input: string): ParsedQuery => {
    if (!input.trim()) {
      return { criteria: [], isValid: true };
    }

    const criteria: { parameter: string; operator: string; value: string }[] = [];
    // Split by AND/OR (case insensitive)
    const parts = input.split(/\\s+(AND|OR)\\s+/i).filter(p => !LOGICAL_OPS.includes(p.toUpperCase()));

    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;

      // Try to find text operator first (longer match)
      let foundOp = '';
      let opIndex = -1;
      let opLength = 0;
      
      // Check text operators
      for (const textOp of TEXT_OPERATORS) {
        const regex = new RegExp(`\\\\s+${textOp}\\\\s+`, 'i');
        const match = trimmed.match(regex);
        if (match && match.index !== undefined) {
          foundOp = textOp;
          opIndex = match.index + match[0].indexOf(textOp);
          opLength = textOp.length;
          break;
        }
      }
      
      // If no text operator, try symbol operators
      if (!foundOp) {
        for (const op of OPERATORS) {
          const idx = trimmed.indexOf(op);
          if (idx > 0 && (opIndex === -1 || idx < opIndex)) {
            foundOp = op;
            opIndex = idx;
            opLength = op.length;
          }
        }
      }

      if (foundOp && opIndex > 0) {
        const param = trimmed.substring(0, opIndex).trim();
        const value = trimmed.substring(opIndex + opLength).trim();
        
        if (param) {
          // Value is optional - BROWSE MODE if no value
          criteria.push({ 
            parameter: param, 
            operator: value ? foundOp : '', 
            value: value || '' 
          });
        } else {
          return { criteria: [], isValid: false, error: `Invalid expression: ${trimmed}` };
        }
      } else if (trimmed.length > 0) {
        // No operator found - assume BROWSE MODE (just parameter)
        // Check if it looks like a complete parameter name
        const matchingParams = parameters.filter(p => 
          p.toLowerCase() === trimmed.toLowerCase() ||
          p.toLowerCase().includes(trimmed.toLowerCase())
        );
        
        if (matchingParams.length > 0 || trimmed.length > 2) {
          criteria.push({ parameter: trimmed, operator: '', value: '' });
        }
        // Else: still typing, no criteria yet
      }
    }

    return { criteria, isValid: true };
  }, []);

  // Get current word being typed for suggestions
  const getCurrentWord = useCallback((input: string): string => {
    // Find the last segment after AND/OR
    const parts = input.split(/\s+(AND|OR)\s+/i);
    const lastPart = parts[parts.length - 1] || '';
    
    // If there's an operator, we're typing the value - no suggestions
    for (const op of OPERATORS) {
      if (lastPart.includes(op)) {
        return '';
      }
    }
    
    return lastPart.trim();
  }, []);

  // Filter parameters for suggestions
  useEffect(() => {
    const currentWord = getCurrentWord(query);
    
    if (currentWord.length > 0) {
      const wordLower = currentWord.toLowerCase();
      const filtered = parameters.filter(p => {
        const pLower = p.toLowerCase();
        return pLower.includes(wordLower) || 
               pLower.split(/[\s\-_]+/).some(word => word.startsWith(wordLower));
      }).slice(0, 10);
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
    setHighlightedIndex(-1);
  }, [query, parameters, getCurrentWord]);

  // Update parsed query
  useEffect(() => {
    setParsedQuery(parseQuery(query));
  }, [query, parseQuery]);

  const handleSelectSuggestion = (suggestion: string) => {
    const currentWord = getCurrentWord(query);
    if (currentWord) {
      // Replace the current word with the suggestion
      const beforeWord = query.substring(0, query.length - currentWord.length);
      setQuery(beforeWord + suggestion + ' ');
    } else {
      setQuery(query + suggestion + ' ');
    }
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (showSuggestions && suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex(prev => Math.min(prev + 1, suggestions.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex(prev => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter' && highlightedIndex >= 0) {
        e.preventDefault();
        handleSelectSuggestion(suggestions[highlightedIndex]);
      } else if (e.key === 'Tab' && suggestions.length > 0) {
        e.preventDefault();
        handleSelectSuggestion(suggestions[highlightedIndex >= 0 ? highlightedIndex : 0]);
      } else if (e.key === 'Escape') {
        setShowSuggestions(false);
      }
    } else if (e.key === 'Enter' && parsedQuery.isValid && parsedQuery.criteria.length > 0) {
      e.preventDefault();
      handleSearch();
    }
  };

  const handleSearch = () => {
    if (parsedQuery.isValid && parsedQuery.criteria.length > 0) {
      const criteriaWithIds = parsedQuery.criteria.map((c, i) => ({
        id: Date.now() + i,
        ...c
      }));
      onSearch(criteriaWithIds);
    }
  };

  const handleBlur = () => {
    setTimeout(() => setShowSuggestions(false), 200);
  };

  // Highlight matching text
  const highlightMatch = (text: string, word: string) => {
    if (!word) return text;
    const regex = new RegExp(`(${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) => 
      regex.test(part) ? <mark key={i} className="bg-yellow-200 px-0">{part}</mark> : part
    );
  };

  return (
    <div className="flex-1">
      <div className="flex gap-2">
        <div className="relative flex-1 max-w-xl">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            placeholder="e.g., Hemoglobin < 10 AND Creatinine > 1.2"
            className="w-full border rounded-lg px-4 py-2.5 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            autoComplete="off"
          />

          {/* Suggestions dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div 
              ref={suggestionsRef}
              className="absolute z-50 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-60 overflow-y-auto"
            >
              <div className="px-3 py-1.5 text-xs text-gray-400 bg-gray-50 border-b">
                {suggestions.length} parameter{suggestions.length !== 1 ? 's' : ''} • Browse: param only • Filter: param {'>'} value
              </div>
              {suggestions.map((suggestion, index) => (
                <div
                  key={suggestion}
                  onClick={() => handleSelectSuggestion(suggestion)}
                  className={`px-4 py-2 cursor-pointer text-sm ${
                    index === highlightedIndex 
                      ? 'bg-blue-500 text-white' 
                      : 'hover:bg-blue-50 text-gray-700'
                  }`}
                >
                  {highlightMatch(suggestion, getCurrentWord(query))}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Search Button */}
        <button
          onClick={handleSearch}
          disabled={isSearching || !parsedQuery.isValid || parsedQuery.criteria.length === 0}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 transition-colors"
          title="Execute Search (Enter)"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          {isSearching ? 'Searching...' : 'Search'}
        </button>
      </div>

      {/* Query Preview / Validation */}
      {query && (
        <div className="mt-2 text-xs">
          {parsedQuery.isValid ? (
            parsedQuery.criteria.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {parsedQuery.criteria.map((c, i) => (
                  <span 
                    key={i} 
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
                      c.operator && c.value 
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-purple-50 text-purple-700'
                    }`}
                  >
                    <span className="font-medium">{c.parameter}</span>
                    {c.operator && <span className="text-blue-500">{c.operator}</span>}
                    {c.value && <span>{c.value}</span>}
                    {!c.operator && !c.value && (
                      <span className="text-purple-500 text-xs ml-1">(browse all)</span>
                    )}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-gray-400">Type parameter name • Optional: operator and value</span>
            )
          ) : (
            <span className="text-red-500">⚠ {parsedQuery.error || 'Invalid query format'}</span>
          )}
        </div>
      )}

      {/* Help text */}
      {!query && (
        <div className="mt-2 text-xs text-gray-400 space-y-1">
          <p>
            <strong className="text-gray-600">Browse Mode:</strong> Type parameter name only → <span className="text-purple-600">Shows all recent values</span>
          </p>
          <p>
            <strong className="text-gray-600">Filter Mode:</strong> Parameter + operator + value → <span className="text-blue-600">Filters by criteria</span>
          </p>
          <p className="text-gray-500">
            Operators: <code className="bg-gray-100 px-1 rounded">&gt;</code> <code className="bg-gray-100 px-1 rounded">&lt;</code> <code className="bg-gray-100 px-1 rounded">=</code> <code className="bg-gray-100 px-1 rounded">&gt;=</code> <code className="bg-gray-100 px-1 rounded">&lt;=</code> or text: "greater than", "less than", "equals"
          </p>
          <p className="text-gray-500">
            Combine: <code className="bg-gray-100 px-1 rounded">AND</code> <code className="bg-gray-100 px-1 rounded">OR</code>
          </p>
        </div>
      )}
    </div>
  );
};

// Simple bar chart component
const BarChart: React.FC<{ data: Record<string, number>; title: string; color: string }> = ({ data, title, color }) => {
  const total = Object.values(data).reduce((a, b) => a + b, 0);
  const maxVal = Math.max(...Object.values(data), 1);
  
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">{title}</h3>
      <p className="text-xs text-gray-400 mb-4">Cohort cross-sectional analysis (%)</p>
      <div className="space-y-2">
        {Object.entries(data).filter(([_, v]) => v > 0).map(([label, value]) => (
          <div key={label} className="flex items-center gap-2">
            <span className="text-xs w-12 text-gray-600">{label}</span>
            <div className="flex-1 bg-gray-100 rounded h-6 overflow-hidden">
              <div 
                className="h-full rounded transition-all duration-500"
                style={{ 
                  width: `${(value / maxVal) * 100}%`,
                  backgroundColor: color
                }}
              />
            </div>
            <span className="text-xs w-12 text-right text-gray-600">
              {total > 0 ? ((value / total) * 100).toFixed(1) : 0}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Donut chart component
const DonutChart: React.FC<{ data: Record<string, number>; title: string }> = ({ data, title }) => {
  const total = Object.values(data).reduce((a, b) => a + b, 0);
  const colors = ['#3B82F6', '#EC4899', '#10B981'];
  
  let cumulative = 0;
  const segments = Object.entries(data).map(([label, value], i) => {
    const percentage = total > 0 ? (value / total) * 100 : 0;
    const start = cumulative;
    cumulative += percentage;
    return { label, value, percentage, start, color: colors[i % colors.length] };
  });
  
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">{title}</h3>
      <p className="text-xs text-gray-400 mb-4">Cohort breakdown by gender (%)</p>
      <div className="flex items-center gap-4">
        <div className="relative w-32 h-32">
          <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
            {segments.map((seg, i) => (
              <circle
                key={i}
                cx="18" cy="18" r="15.9"
                fill="transparent"
                stroke={seg.color}
                strokeWidth="3"
                strokeDasharray={`${seg.percentage} ${100 - seg.percentage}`}
                strokeDashoffset={-seg.start}
              />
            ))}
          </svg>
        </div>
        <div className="space-y-2">
          {segments.map((seg, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="text-sm text-gray-600">{seg.label}</span>
              <span className="text-sm font-semibold">{seg.percentage.toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ClinicalResearchPage: React.FC = () => {
  const [criteria, setCriteria] = useState<Criterion[]>([
    { id: 1, parameter: '', operator: '=', value: '' }
  ]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [searchAfter, setSearchAfter] = useState<any>(null);
  const [searchAfterHistory, setSearchAfterHistory] = useState<any[]>([null]);
  const [logicOperator, setLogicOperator] = useState<'AND' | 'OR'>('AND');
  const [searchResults, setSearchResults] = useState<CohortResponse | null>(null);

  // Fetch available parameters
  const { data: parametersData, error: parametersError } = useQuery({
    queryKey: ['clinical-parameters'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/parameters`);
      if (!res.ok) {
        throw new Error(`Failed to fetch parameters: ${res.statusText}`);
      }
      return res.json();
    },
    retry: 2
  });

  // Search mutation
  const searchMutation = useMutation({
    mutationFn: async (data: { criteria: any[]; dateFrom?: string; dateTo?: string; page: number; searchAfter?: any; operator?: string }) => {
      const res = await fetch(`${API_BASE}/cohort-search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          criteria: data.criteria.filter(c => c.parameter), // Only parameter is required now
          dateFrom: data.dateFrom || undefined,
          dateTo: data.dateTo || undefined,
          page: data.page,
          limit: 50,
          searchAfter: data.searchAfter || null,
          operator: data.operator || 'AND'
        })
      });
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Search failed: ${res.statusText} - ${errorText}`);
      }
      return res.json();
    },
    onSuccess: (data) => {
      setSearchResults(data);
      const newCursor = data.searchAfter || null;
      setSearchAfter(newCursor);
      
      // Update cursor history for pagination
      setSearchAfterHistory(prev => {
        const newHistory = [...prev];
        // Store cursor for next page (page + 1)
        if (newCursor && newHistory.length === page) {
          newHistory.push(newCursor);
        }
        return newHistory;
      });
    },
    onError: (error: any) => {
      console.error('Search error:', error);
      alert(`Search failed: ${error.message}`);
    }
  });

  const goToPage = (newPage: number) => {
    setPage(newPage);
    
    // Get the correct cursor from history for this page
    // Page 1 = null, Page 2 = cursor from page 1, Page 3 = cursor from page 2, etc.
    const cursor = searchAfterHistory[newPage - 1] || null;
    
    console.log(`Going to page ${newPage}, using cursor:`, cursor);
    searchMutation.mutate({ criteria, dateFrom, dateTo, page: newPage, searchAfter: cursor, operator: logicOperator });
  };

  const parameters = parametersData?.parameters || [];

  // Show error if parameters failed to load
  if (parametersError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-md">
          <h2 className="text-xl font-bold text-red-600 mb-4">⚠ Connection Error</h2>
          <p className="text-gray-700 mb-4">Failed to connect to the Clinical Research API.</p>
          <p className="text-sm text-gray-500 mb-4">
            Please ensure the API is running on http://172.17.80.1:5003
          </p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Export to CSV function
  const exportToCSV = () => {
    if (!searchResults || searchResults.results.length === 0) return;
    
    const headers = ['UHID', 'Age', 'Gender', 'Patient Name', 'Parameter', 'Value', 'Unit', 'Date', 'Source'];
    const rows = searchResults.results.flatMap(patient =>
      patient.results.map(result => [
        patient.uhid,
        patient.age || '',
        patient.gender || '',
        patient.patient_name || '',
        result.parameter,
        result.value,
        result.unit,
        result.date,
        result.source
      ])
    );
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clinical_research_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-50">
      {/* Header with Gradient */}
      <header className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 text-white shadow-lg">
        <div className="px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Clinical Research Platform</h1>
              <p className="text-blue-100 mt-1">Advanced Patient Cohort Analysis & Data Mining</p>
            </div>
            <div className="flex items-center gap-3">
              {searchResults && (
                <button
                  onClick={exportToCSV}
                  className="bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-all"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Export CSV
                </button>
              )}
              <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-2">
                <div className="text-xs text-blue-100">Connected to</div>
                <div className="text-sm font-semibold">172.17.80.1:5003</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6 space-y-6">
        {/* Search Section - Enhanced Modern Design */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
          {/* AND/OR Toggle with better styling */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-1.5 shadow-inner">
                <button
                  onClick={() => setLogicOperator('AND')}
                  className={`px-5 py-2.5 rounded-lg font-semibold transition-all duration-200 ${
                    logicOperator === 'AND'
                      ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md transform scale-105'
                      : 'bg-transparent text-gray-600 hover:text-gray-800 hover:bg-white/50'
                  }`}
                >
                  AND
                </button>
                <button
                  onClick={() => setLogicOperator('OR')}
                  className={`px-5 py-2.5 rounded-lg font-semibold transition-all duration-200 ${
                    logicOperator === 'OR'
                      ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md transform scale-105'
                      : 'bg-transparent text-gray-600 hover:text-gray-800 hover:bg-white/50'
                  }`}
                >
                  OR
                </button>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600 bg-blue-50 px-4 py-2 rounded-lg border border-blue-100">
                <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                {logicOperator === 'AND' ? 'Match ALL criteria' : 'Match ANY criteria'}
              </div>
            </div>
            
            {/* Quick Stats */}
            {parameters.length > 0 && (
              <div className="text-sm text-gray-500 bg-gray-50 px-4 py-2 rounded-lg border border-gray-200">
                <span className="font-semibold text-gray-700">{parameters.length}</span> parameters available
              </div>
            )}
          </div>
          
          <div className="flex items-start gap-4">
            {/* Smart Search - Enhanced */}
            <div className="flex-1">
              <SmartSearchInput
                onSearch={(newCriteria) => {
                  setCriteria(newCriteria);
                  setPage(1);
                  setSearchAfter(null);
                  setSearchAfterHistory([null]); // Reset cursor history
                  searchMutation.mutate({ criteria: newCriteria, dateFrom, dateTo, page: 1, searchAfter: null, operator: logicOperator });
                }}
                parameters={parameters}
                isSearching={searchMutation.isPending}
              />
            </div>

            {/* Date Filters - Enhanced */}
            <div className="flex gap-3 items-center bg-gray-50 rounded-xl p-4 border border-gray-200">
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1">FROM</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-36 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="text-gray-300">→</div>
              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1">TO</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-36 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        {searchMutation.isPending && (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg className="w-8 h-8 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/>
                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/>
                  </svg>
                </div>
              </div>
              <div>
                <p className="text-lg font-semibold text-gray-700">Analyzing Patient Cohort...</p>
                <p className="text-sm text-gray-500 mt-1">Processing clinical parameters across data sources</p>
              </div>
            </div>
          </div>
        )}
        
        {searchResults && !searchMutation.isPending && (
          <>
            {/* Enhanced Stats Cards with Gradients and Icons */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="relative overflow-hidden bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 rounded-xl shadow-xl p-6 text-white transform hover:scale-105 transition-transform">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
                <div className="relative">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold opacity-90 uppercase tracking-wide">Total Cohort</p>
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-2">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
                      </svg>
                    </div>
                  </div>
                  <p className="text-5xl font-bold mb-1">{searchResults.cohortCount.toLocaleString()}</p>
                  <p className="text-sm opacity-80">Unique Patients (UHIDs)</p>
                </div>
              </div>

              <div className="relative overflow-hidden bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 rounded-xl shadow-xl p-6 text-white transform hover:scale-105 transition-transform">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
                <div className="relative">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold opacity-90 uppercase tracking-wide">Data Points</p>
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-2">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/>
                      </svg>
                    </div>
                  </div>
                  <p className="text-5xl font-bold mb-1">{searchResults.distinctTests.toLocaleString()}</p>
                  <p className="text-sm opacity-80">Distinct Laboratory Tests</p>
                </div>
              </div>

              <div className="relative overflow-hidden bg-gradient-to-br from-purple-500 via-purple-600 to-indigo-600 rounded-xl shadow-xl p-6 text-white transform hover:scale-105 transition-transform">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
                <div className="relative">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold opacity-90 uppercase tracking-wide">Current Page</p>
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-2">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
                      </svg>
                    </div>
                  </div>
                  <p className="text-5xl font-bold mb-1">{searchResults.page}</p>
                  <p className="text-sm opacity-80">of {searchResults.totalPages} total pages</p>
                </div>
              </div>

              <div className="relative overflow-hidden bg-gradient-to-br from-orange-500 via-orange-600 to-red-600 rounded-xl shadow-xl p-6 text-white transform hover:scale-105 transition-transform">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
                <div className="relative">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold opacity-90 uppercase tracking-wide">Results Shown</p>
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-2">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
                      </svg>
                    </div>
                  </div>
                  <p className="text-5xl font-bold mb-1">{searchResults.results.length}</p>
                  <p className="text-sm opacity-80">Patients in view</p>
                </div>
              </div>
            </div>

            {/* Enhanced Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <BarChart 
                data={searchResults.ageDistribution} 
                title="Age Distribution" 
                color="#3B82F6"
              />
              <DonutChart 
                data={searchResults.genderDistribution} 
                title="Gender Metrics" 
              />
            </div>

            {/* Enhanced Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <BarChart 
                data={searchResults.ageDistribution} 
                title="Age Distribution Analysis" 
                color="#3B82F6"
              />
              <DonutChart 
                data={searchResults.genderDistribution} 
                title="Gender Distribution" 
              />
            </div>

            {/* Enhanced Results Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
              <div className="bg-gradient-to-r from-gray-50 to-blue-50 p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="bg-blue-600 rounded-lg p-2">
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/>
                          <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/>
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Patient Records</h3>
                        <p className="text-xl font-bold text-gray-800">Clinical Data Results</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="bg-white rounded-lg px-4 py-2 shadow-sm border border-gray-200">
                      <span className="text-xs text-gray-500">Showing</span>
                      <span className="ml-2 text-sm font-bold text-gray-800">{searchResults.results.length}</span>
                      <span className="ml-1 text-xs text-gray-500">of</span>
                      <span className="ml-1 text-sm font-bold text-gray-800">{searchResults.cohortCount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-100 to-gray-50 border-b-2 border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd"/>
                          </svg>
                          Patient ID
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" clipRule="evenodd"/>
                          </svg>
                          Demographics
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/>
                            <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                          </svg>
                          Test Parameter
                        </div>
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">
                        <div className="flex items-center justify-center gap-2">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 0l-2 2a1 1 0 101.414 1.414L8 10.414l1.293 1.293a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                          </svg>
                          Value
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Unit</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"/>
                          </svg>
                          Date
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {searchResults.results.map((patient, patientIdx) => (
                      <React.Fragment key={patient.uhid}>
                        {patient.results.length > 0 ? (
                          patient.results.map((result, idx) => (
                            <tr key={`${patient.uhid}-${idx}`} className={`hover:bg-blue-50 transition-colors ${patientIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                              {idx === 0 && (
                                <>
                                  <td rowSpan={patient.results.length} className="px-6 py-4 align-top border-r border-gray-200">
                                    <div className="flex flex-col gap-2">
                                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold mr-2 ${
                                        result.source === 'APEX' 
                                          ? 'bg-gradient-to-r from-orange-400 to-orange-600 text-white shadow-sm' 
                                          : 'bg-gradient-to-r from-blue-400 to-blue-600 text-white shadow-sm'
                                      }`}>
                                        {result.source}
                                      </span>
                                      <span className="font-semibold text-gray-800 text-lg">{patient.uhid}</span>
                                    </div>
                                  </td>
                                  <td rowSpan={patient.results.length} className="px-6 py-4 align-top border-r border-gray-200">
                                    <div className="flex flex-col gap-1">
                                      <div className="flex items-center gap-2">
                                        <div className="bg-blue-100 rounded-lg px-3 py-1">
                                          <span className="font-bold text-blue-700 text-lg">{patient.age}</span>
                                          <span className="text-blue-600 text-sm ml-1">Y</span>
                                        </div>
                                      </div>
                                      <div className={`flex items-center gap-2 mt-1 px-3 py-1 rounded-lg ${
                                        patient.gender === 'Male' ? 'bg-blue-50' : 'bg-pink-50'
                                      }`}>
                                        <svg className={`w-4 h-4 ${patient.gender === 'Male' ? 'text-blue-600' : 'text-pink-600'}`} fill="currentColor" viewBox="0 0 20 20">
                                          {patient.gender === 'Male' ? (
                                            <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"/>
                                          ) : (
                                            <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"/>
                                          )}
                                        </svg>
                                        <span className={`text-sm font-semibold ${
                                          patient.gender === 'Male' ? 'text-blue-700' : 'text-pink-700'
                                        }`}>
                                          {patient.gender?.toUpperCase()}
                                        </span>
                                      </div>
                                    </div>
                                  </td>
                                </>
                              )}
                              <td className="px-6 py-4">
                                <span className="font-medium text-gray-800 bg-gray-100 px-3 py-1 rounded-lg">{result.parameter}</span>
                              </td>
                              <td className="px-6 py-4 text-center">
                                <span className="inline-block px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold rounded-lg shadow-sm">
                                  {result.value}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-gray-600 font-medium">{result.unit}</span>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-2 text-gray-600">
                                  <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"/>
                                  </svg>
                                  {result.date}
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr className={`hover:bg-blue-50 transition-colors ${patientIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                            <td className="px-6 py-4">
                              <span className="font-semibold text-gray-800">{patient.uhid}</span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-1">
                                <div className="font-semibold text-gray-800">{patient.age}Y</div>
                                <div className={`text-sm ${patient.gender === 'Male' ? 'text-blue-600' : 'text-pink-600'}`}>
                                  {patient.gender?.toUpperCase()}
                                </div>
                              </div>
                            </td>
                            <td colSpan={4} className="px-6 py-4">
                              <div className="flex items-center gap-2 text-gray-400">
                                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
                                </svg>
                                No matching results found
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Enhanced Pagination */}
              {searchResults.totalPages > 1 && (
                <div className="bg-gradient-to-r from-gray-50 to-blue-50 px-6 py-4 border-t border-gray-200 flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <p className="text-sm text-gray-600">
                      <span className="font-semibold text-gray-800">Page {searchResults.page}</span> of <span className="font-semibold text-gray-800">{searchResults.totalPages}</span>
                    </p>
                    <div className="h-4 w-px bg-gray-300"></div>
                    <p className="text-sm text-gray-600">
                      <span className="font-semibold text-gray-800">{searchResults.cohortCount.toLocaleString()}</span> total patients
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => goToPage(page - 1)}
                      disabled={page === 1}
                      className="px-4 py-2 bg-white border-2 border-gray-300 text-gray-700 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 hover:border-blue-500 transition-all flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd"/>
                      </svg>
                      Previous
                    </button>
                    <button
                      onClick={() => goToPage(page + 1)}
                      disabled={page >= searchResults.totalPages}
                      className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:from-blue-700 hover:to-blue-800 transition-all flex items-center gap-2 shadow-md"
                    >
                      Next
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd"/>
                      </svg>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ClinicalResearchPage;
