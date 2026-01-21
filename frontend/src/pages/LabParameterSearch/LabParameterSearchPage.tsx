import React, { useState, useEffect, useMemo } from 'react';

// Lab Parameter Data Model
interface LabParameter {
  paramCode: string;
  paramName: string;
  value: number;
  unit: string;
  minRange: number;
  maxRange: number;
  lastUpdated: string;
  uhid?: string;
  patientAge?: number;
  patientGender?: string;
}

// Parsed Search Query
interface ParsedQuery {
  param: string;
  operator: 'EQUAL' | 'GT' | 'LT' | 'GTE' | 'LTE' | null;
  value: number | null;
}

// Sample Lab Parameters Data
const SAMPLE_LAB_DATA: LabParameter[] = [
  { paramCode: "HB", paramName: "Hemoglobin", value: 12.5, unit: "g/dL", minRange: 8, maxRange: 18, lastUpdated: "2026-01-10", uhid: "U001", patientAge: 45, patientGender: "Male" },
  { paramCode: "HB", paramName: "Hemoglobin", value: 15.2, unit: "g/dL", minRange: 8, maxRange: 18, lastUpdated: "2026-01-09", uhid: "U002", patientAge: 32, patientGender: "Female" },
  { paramCode: "HB", paramName: "Hemoglobin", value: 9.8, unit: "g/dL", minRange: 8, maxRange: 18, lastUpdated: "2026-01-11", uhid: "U003", patientAge: 67, patientGender: "Male" },
  { paramCode: "HB", paramName: "Hemoglobin", value: 14.1, unit: "g/dL", minRange: 8, maxRange: 18, lastUpdated: "2026-01-08", uhid: "U004", patientAge: 28, patientGender: "Female" },
  { paramCode: "HB", paramName: "Hemoglobin", value: 16.8, unit: "g/dL", minRange: 8, maxRange: 18, lastUpdated: "2026-01-07", uhid: "U005", patientAge: 55, patientGender: "Male" },
  
  { paramCode: "CREAT", paramName: "Creatinine", value: 1.2, unit: "mg/dL", minRange: 0.5, maxRange: 2.5, lastUpdated: "2026-01-10", uhid: "U001", patientAge: 45, patientGender: "Male" },
  { paramCode: "CREAT", paramName: "Creatinine", value: 0.9, unit: "mg/dL", minRange: 0.5, maxRange: 2.5, lastUpdated: "2026-01-09", uhid: "U002", patientAge: 32, patientGender: "Female" },
  { paramCode: "CREAT", paramName: "Creatinine", value: 2.1, unit: "mg/dL", minRange: 0.5, maxRange: 2.5, lastUpdated: "2026-01-11", uhid: "U003", patientAge: 67, patientGender: "Male" },
  { paramCode: "CREAT", paramName: "Creatinine", value: 0.8, unit: "mg/dL", minRange: 0.5, maxRange: 2.5, lastUpdated: "2026-01-08", uhid: "U006", patientAge: 41, patientGender: "Female" },
  
  { paramCode: "CHOL", paramName: "Cholesterol", value: 180, unit: "mg/dL", minRange: 100, maxRange: 300, lastUpdated: "2026-01-10", uhid: "U001", patientAge: 45, patientGender: "Male" },
  { paramCode: "CHOL", paramName: "Cholesterol", value: 220, unit: "mg/dL", minRange: 100, maxRange: 300, lastUpdated: "2026-01-09", uhid: "U002", patientAge: 32, patientGender: "Female" },
  { paramCode: "CHOL", paramName: "Cholesterol", value: 195, unit: "mg/dL", minRange: 100, maxRange: 300, lastUpdated: "2026-01-11", uhid: "U004", patientAge: 28, patientGender: "Female" },
  { paramCode: "CHOL", paramName: "Cholesterol", value: 245, unit: "mg/dL", minRange: 100, maxRange: 300, lastUpdated: "2026-01-08", uhid: "U007", patientAge: 62, patientGender: "Male" },
  
  { paramCode: "HBA1C", paramName: "HbA1c", value: 5.6, unit: "%", minRange: 4, maxRange: 10, lastUpdated: "2026-01-10", uhid: "U001", patientAge: 45, patientGender: "Male" },
  { paramCode: "HBA1C", paramName: "HbA1c", value: 7.2, unit: "%", minRange: 4, maxRange: 10, lastUpdated: "2026-01-09", uhid: "U003", patientAge: 67, patientGender: "Male" },
  { paramCode: "HBA1C", paramName: "HbA1c", value: 6.1, unit: "%", minRange: 4, maxRange: 10, lastUpdated: "2026-01-11", uhid: "U008", patientAge: 54, patientGender: "Female" },
  { paramCode: "HBA1C", paramName: "HbA1c", value: 8.5, unit: "%", minRange: 4, maxRange: 10, lastUpdated: "2026-01-08", uhid: "U009", patientAge: 71, patientGender: "Male" },
  
  { paramCode: "GLU", paramName: "Glucose", value: 95, unit: "mg/dL", minRange: 70, maxRange: 200, lastUpdated: "2026-01-10", uhid: "U001", patientAge: 45, patientGender: "Male" },
  { paramCode: "GLU", paramName: "Glucose", value: 140, unit: "mg/dL", minRange: 70, maxRange: 200, lastUpdated: "2026-01-09", uhid: "U003", patientAge: 67, patientGender: "Male" },
  { paramCode: "GLU", paramName: "Glucose", value: 88, unit: "mg/dL", minRange: 70, maxRange: 200, lastUpdated: "2026-01-11", uhid: "U002", patientAge: 32, patientGender: "Female" },
];

const LabParameterSearchPage: React.FC = () => {
  const [searchText, setSearchText] = useState('');
  const [parsedQuery, setParsedQuery] = useState<ParsedQuery>({ param: '', operator: null, value: null });
  const [rangeMin, setRangeMin] = useState<number>(0);
  const [rangeMax, setRangeMax] = useState<number>(100);
  const [sliderMin, setSliderMin] = useState<number>(0);
  const [sliderMax, setSliderMax] = useState<number>(100);

  // Operator mapping with fuzzy matching
  const OPERATOR_MAP: Record<string, 'EQUAL' | 'GT' | 'LT' | 'GTE' | 'LTE'> = {
    '=': 'EQUAL',
    '==': 'EQUAL',
    'equal': 'EQUAL',
    'equals': 'EQUAL',
    'eqal': 'EQUAL',
    'eq': 'EQUAL',
    '>': 'GT',
    'greater': 'GT',
    'grater': 'GT',
    'greater than': 'GT',
    'grater than': 'GT',
    'grater then': 'GT',
    'gt': 'GT',
    '>=': 'GTE',
    'greater than or equal': 'GTE',
    'greater or equal': 'GTE',
    'gte': 'GTE',
    '<': 'LT',
    'less': 'LT',
    'les': 'LT',
    'less than': 'LT',
    'les than': 'LT',
    'les then': 'LT',
    'lt': 'LT',
    '<=': 'LTE',
    'less than or equal': 'LTE',
    'less or equal': 'LTE',
    'lte': 'LTE',
  };

  // Parse search query
  const parseSearch = (input: string): ParsedQuery => {
    const trimmed = input.trim().toLowerCase();
    if (!trimmed) return { param: '', operator: null, value: null };

    // Try to match pattern: parameter operator value
    const operatorPattern = /^(.+?)\s+(>=|<=|>|<|==?|greater than or equal|less than or equal|greater or equal|less or equal|greater than|less than|greater|grater|less|les|equal|equals|eqal|gte|lte|gt|lt|eq)\s+(\d+\.?\d*)$/i;
    const match = trimmed.match(operatorPattern);

    if (match) {
      const param = match[1].trim();
      const opText = match[2].trim().toLowerCase();
      const value = parseFloat(match[3]);
      const operator = OPERATOR_MAP[opText] || null;
      return { param, operator, value };
    }

    // No operator found - just parameter name
    return { param: trimmed, operator: null, value: null };
  };

  // Update parsed query when search text changes
  useEffect(() => {
    const parsed = parseSearch(searchText);
    setParsedQuery(parsed);
  }, [searchText]);

  // Calculate range based on selected parameter
  const parameterStats = useMemo(() => {
    if (!parsedQuery.param) return null;

    const matchingRecords = SAMPLE_LAB_DATA.filter(record =>
      record.paramName.toLowerCase().includes(parsedQuery.param) ||
      record.paramCode.toLowerCase().includes(parsedQuery.param)
    );

    if (matchingRecords.length === 0) return null;

    const values = matchingRecords.map(r => r.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const unit = matchingRecords[0].unit;
    const paramName = matchingRecords[0].paramName;

    return { min, max, unit, paramName, count: matchingRecords.length };
  }, [parsedQuery.param]);

  // Update slider range when parameter changes
  useEffect(() => {
    if (parameterStats) {
      setRangeMin(parameterStats.min);
      setRangeMax(parameterStats.max);
      setSliderMin(parameterStats.min);
      setSliderMax(parameterStats.max);
    }
  }, [parameterStats]);

  // Filter and sort results
  const filteredResults = useMemo(() => {
    if (!parsedQuery.param) return [];

    let results = SAMPLE_LAB_DATA.filter(record => {
      // Match parameter name
      const paramMatch = record.paramName.toLowerCase().includes(parsedQuery.param) ||
                        record.paramCode.toLowerCase().includes(parsedQuery.param);
      if (!paramMatch) return false;

      // Apply operator filter if present
      if (parsedQuery.operator && parsedQuery.value !== null) {
        switch (parsedQuery.operator) {
          case 'EQUAL':
            if (record.value !== parsedQuery.value) return false;
            break;
          case 'GT':
            if (record.value <= parsedQuery.value) return false;
            break;
          case 'LT':
            if (record.value >= parsedQuery.value) return false;
            break;
          case 'GTE':
            if (record.value < parsedQuery.value) return false;
            break;
          case 'LTE':
            if (record.value > parsedQuery.value) return false;
            break;
        }
      }

      // Apply range slider filter
      if (record.value < sliderMin || record.value > sliderMax) return false;

      return true;
    });

    // Sort by value descending
    results.sort((a, b) => b.value - a.value);

    return results;
  }, [parsedQuery, sliderMin, sliderMax]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center gap-4">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-3 shadow-lg">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Lab Parameter Search</h1>
              <p className="text-gray-500 mt-1">Google-style search with intelligent filtering</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Google-Style Search Box */}
        <div className="mb-8">
          <div className="relative max-w-3xl mx-auto">
            <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
              <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Try: hemoglobin > 13  or  creatinine  or  hba1c less 7"
              className="w-full pl-16 pr-6 py-5 text-lg border-2 border-gray-300 rounded-2xl shadow-lg focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all"
            />
          </div>

          {/* Search Examples */}
          <div className="max-w-3xl mx-auto mt-4">
            <p className="text-sm text-gray-500 mb-2">Quick examples:</p>
            <div className="flex flex-wrap gap-2">
              {['hemoglobin', 'creatinine > 1.5', 'cholesterol less 200', 'hba1c equal 7', 'glucose'].map(example => (
                <button
                  key={example}
                  onClick={() => setSearchText(example)}
                  className="px-3 py-1.5 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors border border-blue-200"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Parsed Query Display */}
        {searchText && (
          <div className="max-w-3xl mx-auto mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-gray-600">Parsed:</span>
                <span className="px-3 py-1 bg-white border border-blue-300 rounded-lg text-sm font-medium text-blue-700">
                  {parsedQuery.param || 'none'}
                </span>
                {parsedQuery.operator && (
                  <>
                    <span className="px-3 py-1 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg text-sm font-bold">
                      {parsedQuery.operator}
                    </span>
                    <span className="px-3 py-1 bg-white border border-blue-300 rounded-lg text-sm font-bold text-gray-800">
                      {parsedQuery.value}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Range Slider */}
        {parameterStats && (
          <div className="max-w-3xl mx-auto mb-8 bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-800">{parameterStats.paramName} Range Filter</h3>
                <p className="text-sm text-gray-500">
                  {parameterStats.count} records • Range: {parameterStats.min} - {parameterStats.max} {parameterStats.unit}
                </p>
              </div>
              <div className="bg-blue-100 rounded-lg px-4 py-2">
                <span className="text-sm font-semibold text-blue-700">
                  {sliderMin.toFixed(1)} - {sliderMax.toFixed(1)} {parameterStats.unit}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-600 mb-2 block">Minimum Value</label>
                <input
                  type="range"
                  min={parameterStats.min}
                  max={parameterStats.max}
                  step={(parameterStats.max - parameterStats.min) / 100}
                  value={sliderMin}
                  onChange={(e) => setSliderMin(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gradient-to-r from-blue-200 to-blue-400 rounded-lg appearance-none cursor-pointer slider"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-600 mb-2 block">Maximum Value</label>
                <input
                  type="range"
                  min={parameterStats.min}
                  max={parameterStats.max}
                  step={(parameterStats.max - parameterStats.min) / 100}
                  value={sliderMax}
                  onChange={(e) => setSliderMax(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gradient-to-r from-blue-200 to-blue-400 rounded-lg appearance-none cursor-pointer slider"
                />
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {filteredResults.length > 0 ? (
          <div className="max-w-6xl mx-auto">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-600 rounded-lg p-2">
                      <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/>
                        <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/>
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-gray-800">Search Results</h2>
                      <p className="text-sm text-gray-600">Sorted by value (highest first)</p>
                    </div>
                  </div>
                  <div className="bg-white rounded-lg px-4 py-2 shadow-sm border border-gray-200">
                    <span className="text-2xl font-bold text-blue-600">{filteredResults.length}</span>
                    <span className="text-sm text-gray-500 ml-2">records</span>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-100 to-gray-50 border-b-2 border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">UHID</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Parameter</th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Value</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Unit</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Normal Range</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Demographics</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Last Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {filteredResults.map((record, idx) => {
                      const isAbnormal = record.value < record.minRange || record.value > record.maxRange;
                      return (
                        <tr key={idx} className={`hover:bg-blue-50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                          <td className="px-6 py-4">
                            <span className="font-semibold text-gray-800">{record.uhid}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-gray-800">{record.paramName}</span>
                              <span className="text-xs text-gray-500">{record.paramCode}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className={`inline-block px-4 py-2 rounded-lg font-bold text-lg shadow-sm ${
                              isAbnormal 
                                ? 'bg-gradient-to-r from-red-500 to-red-600 text-white' 
                                : 'bg-gradient-to-r from-green-500 to-green-600 text-white'
                            }`}>
                              {record.value}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-gray-600 font-medium">{record.unit}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-gray-600">
                              {record.minRange} - {record.maxRange} {record.unit}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className="bg-blue-100 px-2 py-1 rounded text-sm font-semibold text-blue-700">
                                {record.patientAge}Y
                              </span>
                              <span className={`px-2 py-1 rounded text-sm font-semibold ${
                                record.patientGender === 'Male' ? 'bg-blue-50 text-blue-600' : 'bg-pink-50 text-pink-600'
                              }`}>
                                {record.patientGender}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-gray-600 text-sm">
                              <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"/>
                              </svg>
                              {record.lastUpdated}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : searchText ? (
          <div className="max-w-3xl mx-auto bg-yellow-50 border border-yellow-200 rounded-xl p-8 text-center">
            <svg className="w-16 h-16 text-yellow-600 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
            </svg>
            <h3 className="text-lg font-bold text-gray-800 mb-2">No Results Found</h3>
            <p className="text-gray-600">Try a different parameter or adjust your search criteria.</p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto bg-blue-50 border border-blue-200 rounded-xl p-12 text-center">
            <svg className="w-20 h-20 text-blue-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <h3 className="text-2xl font-bold text-gray-800 mb-3">Start Your Search</h3>
            <p className="text-gray-600 mb-4">Enter a lab parameter name or try one of the quick examples above.</p>
            <div className="text-sm text-gray-500">
              <p>Supported operators: <code className="bg-white px-2 py-1 rounded">&gt;</code>, <code className="bg-white px-2 py-1 rounded">&lt;</code>, <code className="bg-white px-2 py-1 rounded">=</code></p>
              <p className="mt-1">or use words like: greater, less, equal (even with typos!)</p>
            </div>
          </div>
        )}
      </div>

      {/* Custom Slider Styles */}
      <style>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          width: 20px;
          height: 20px;
          background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%);
          cursor: pointer;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(59, 130, 246, 0.4);
          border: 2px solid white;
        }
        
        .slider::-moz-range-thumb {
          width: 20px;
          height: 20px;
          background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%);
          cursor: pointer;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(59, 130, 246, 0.4);
          border: 2px solid white;
        }
      `}</style>
    </div>
  );
};

export default LabParameterSearchPage;
