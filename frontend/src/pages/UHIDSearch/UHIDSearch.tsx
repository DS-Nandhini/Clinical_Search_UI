import React, { useState } from 'react';
import { NavigationHeader } from '../../components/NavigationHeader';
import { LabResultsMultiLevelView } from './LabResultsMultiLevelView';

// Type definitions
interface PatientDetails {
  hisUhid: string | null;
  apexUhid: string | null;
}

interface LabResult {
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

interface SearchResponse {
  patientDetails: PatientDetails;
  hisLabResults: LabResult[];
  apexLabResults: LabResult[];
  summary?: {
    searchedUhid: string;
    searchedType: string;
    totalHisResults: number;
    totalApexResults: number;
    hasMapping: boolean;
  };
}

interface TestSearchResponse {
  searchQuery: string;
  totalResults: number;
  hisResults: number;
  apexResults: number;
  results: LabResult[];
}

interface ErrorResponse {
  error: string;
  message: string;
}

type SearchMode = 'uhid' | 'test';

/**
 * UHID Search Page Component
 * Allows users to search lab results by UHID (8 digits = HIS, 10 digits = Apex) or Test Name
 */
export const UHIDSearch: React.FC = () => {
  const [searchMode, setSearchMode] = useState<SearchMode>('uhid');
  const [uhid, setUhid] = useState('');
  const [testName, setTestName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResponse | null>(null);
  const [testResults, setTestResults] = useState<TestSearchResponse | null>(null);

  // Backend API URL
  const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://172.17.80.1:5001';

  /**
   * Handle search mode change
   */
  const handleModeChange = (mode: SearchMode) => {
    setSearchMode(mode);
    setError(null);
    setValidationError(null);
    setSearchResults(null);
    setTestResults(null);
  };

  /**
   * Validate UHID format
   * HIS: Alphanumeric (e.g., AIGG20771532)
   * Apex: 10-digit numeric (e.g., 1000129015)
   */
  const validateUHID = (value: string): string | null => {
    const cleaned = value.trim().toUpperCase();
    
    if (!cleaned) {
      return 'UHID is required';
    }
    
    if (cleaned.length < 4) {
      return 'UHID must be at least 4 characters';
    }
    
    // Check if it's 10-digit numeric (Apex)
    if (/^\d{10}$/.test(cleaned)) {
      return null; // Valid Apex UHID
    }
    
    // Check if it's alphanumeric (HIS)
    if (/^[A-Z0-9]+$/.test(cleaned)) {
      return null; // Valid HIS UHID
    }
    
    return 'UHID must be alphanumeric (HIS) or 10 digits (Apex)';
  };

  /**
   * Validate test name
   */
  const validateTestName = (value: string): string | null => {
    const cleaned = value.trim();
    
    if (!cleaned) {
      return 'Test name is required';
    }
    
    if (cleaned.length < 2) {
      return 'Test name must be at least 2 characters';
    }
    
    return null;
  };

  /**
   * Handle UHID input change
   */
  const handleUhidChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setUhid(value);
    
    // Clear previous errors
    setValidationError(null);
    setError(null);
    
    // Validate on input
    if (value.trim()) {
      const validationMsg = validateUHID(value);
      setValidationError(validationMsg);
    }
  };

  /**
   * Handle test name input change
   */
  const handleTestNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTestName(value);
    
    // Clear previous errors
    setValidationError(null);
    setError(null);
    
    // Validate on input
    if (value.trim()) {
      const validationMsg = validateTestName(value);
      setValidationError(validationMsg);
    }
  };

  /**
   * Handle search form submission
   */
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (searchMode === 'uhid') {
      // UHID Search
      const validationMsg = validateUHID(uhid);
      if (validationMsg) {
        setValidationError(validationMsg);
        return;
      }
      
      // Clear previous results and errors
      setError(null);
      setSearchResults(null);
      setTestResults(null);
      setIsLoading(true);
      
      try {
        const response = await fetch(`${API_BASE_URL}/api/uhid/search?uhid=${encodeURIComponent(uhid)}`);
        
        if (!response.ok) {
          const errorData: ErrorResponse = await response.json();
          throw new Error(errorData.message || 'Search failed');
        }
        
        const data: SearchResponse = await response.json();
        setSearchResults(data);
        
      } catch (err) {
        console.error('Search error:', err);
        setError(err instanceof Error ? err.message : 'An error occurred while searching');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Test Name Search
      const validationMsg = validateTestName(testName);
      if (validationMsg) {
        setValidationError(validationMsg);
        return;
      }
      
      // Clear previous results and errors
      setError(null);
      setSearchResults(null);
      setTestResults(null);
      setIsLoading(true);
      
      try {
        const response = await fetch(`${API_BASE_URL}/api/test/search?test_name=${encodeURIComponent(testName)}`);
        
        if (!response.ok) {
          const errorData: ErrorResponse = await response.json();
          throw new Error(errorData.message || 'Search failed');
        }
        
        const data: TestSearchResponse = await response.json();
        setTestResults(data);
        
      } catch (err) {
        console.error('Search error:', err);
        setError(err instanceof Error ? err.message : 'An error occurred while searching');
      } finally {
        setIsLoading(false);
      }
    }
  };

  /**
   * Format date for display
   */
  const formatDate = (dateStr: string | undefined): string => {
    if (!dateStr) return '-';
    try {
      const date = new Date(dateStr);
      return date.toLocaleString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-50">
      {/* Navigation Header */}
      <NavigationHeader />
      
      {/* Main Content */}
      <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '10px' }}>
          Lab Results Search
        </h1>
        <p style={{ color: '#666', fontSize: '14px' }}>
          Search by UHID or Test Name to find lab results from HIS and Apex systems
        </p>
      </div>

      {/* Search Mode Toggle */}
      <div style={{ 
        marginBottom: '20px',
        display: 'flex',
        gap: '10px',
        borderBottom: '2px solid #e0e0e0',
        paddingBottom: '10px'
      }}>
        <button
          onClick={() => handleModeChange('uhid')}
          style={{
            padding: '10px 20px',
            fontSize: '16px',
            fontWeight: '600',
            border: 'none',
            borderRadius: '4px 4px 0 0',
            cursor: 'pointer',
            backgroundColor: searchMode === 'uhid' ? '#3498db' : '#f0f0f0',
            color: searchMode === 'uhid' ? 'white' : '#666',
            transition: 'all 0.3s'
          }}
        >
          UHID Search
        </button>
        <button
          onClick={() => handleModeChange('test')}
          style={{
            padding: '10px 20px',
            fontSize: '16px',
            fontWeight: '600',
            border: 'none',
            borderRadius: '4px 4px 0 0',
            cursor: 'pointer',
            backgroundColor: searchMode === 'test' ? '#3498db' : '#f0f0f0',
            color: searchMode === 'test' ? 'white' : '#666',
            transition: 'all 0.3s'
          }}
        >
          Test Name Search
        </button>
      </div>

      {/* Search Form */}
      <div style={{ 
        backgroundColor: '#f9f9f9', 
        padding: '20px', 
        borderRadius: '8px',
        marginBottom: '30px',
        border: '1px solid #e0e0e0'
      }}>
        <form onSubmit={handleSearch}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              {searchMode === 'uhid' ? (
                <>
                  <input
                    type="text"
                    value={uhid}
                    onChange={handleUhidChange}
                    placeholder="Enter UHID (e.g., AIGG20771532 or 1000129015)"
                    style={{
                      width: '100%',
                      padding: '12px',
                      fontSize: '16px',
                      border: validationError ? '2px solid #e74c3c' : '1px solid #ccc',
                      borderRadius: '4px',
                      outline: 'none'
                    }}
                    disabled={isLoading}
                  />
                </>
              ) : (
                <>
                  <input
                    type="text"
                    value={testName}
                    onChange={handleTestNameChange}
                    placeholder="Enter test or parameter name (e.g., Hemoglobin, CBC)"
                    style={{
                      width: '100%',
                      padding: '12px',
                      fontSize: '16px',
                      border: validationError ? '2px solid #e74c3c' : '1px solid #ccc',
                      borderRadius: '4px',
                      outline: 'none'
                    }}
                    disabled={isLoading}
                  />
                </>
              )}
              {validationError && (
                <div style={{ 
                  color: '#e74c3c', 
                  fontSize: '12px', 
                  marginTop: '5px',
                  fontWeight: '500'
                }}>
                  {validationError}
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={isLoading || !!validationError}
              style={{
                padding: '12px 30px',
                fontSize: '16px',
                backgroundColor: isLoading || validationError ? '#ccc' : '#3498db',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: isLoading || validationError ? 'not-allowed' : 'pointer',
                fontWeight: '600',
                transition: 'background-color 0.3s'
              }}
            >
              {isLoading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </form>
      </div>

      {/* Error Message */}
      {error && (
        <div style={{
          backgroundColor: '#fee',
          color: '#c33',
          padding: '15px',
          borderRadius: '4px',
          marginBottom: '20px',
          border: '1px solid #fcc'
        }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Test Name Search Results */}
      {testResults && (
        <div>
          {/* Summary Section */}
          <div style={{
            backgroundColor: '#e3f2fd',
            padding: '20px',
            borderRadius: '8px',
            marginBottom: '30px',
            border: '1px solid #90caf9'
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '15px' }}>
              Test Search Results
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px' }}>
              <div>
                <strong style={{ display: 'block', marginBottom: '5px', color: '#555' }}>
                  Search Query:
                </strong>
                <span style={{ fontSize: '18px' }}>
                  {testResults.searchQuery}
                </span>
              </div>
              <div>
                <strong style={{ display: 'block', marginBottom: '5px', color: '#555' }}>
                  Total Results:
                </strong>
                <span style={{ fontSize: '18px', fontWeight: '600', color: '#1976d2' }}>
                  {testResults.totalResults}
                </span>
              </div>
              <div>
                <strong style={{ display: 'block', marginBottom: '5px', color: '#555' }}>
                  Distribution:
                </strong>
                <span style={{ fontSize: '14px' }}>
                  HIS: {testResults.hisResults} | Apex: {testResults.apexResults}
                </span>
              </div>
            </div>
          </div>

          {/* Combined Results Table */}
          <div style={{ marginBottom: '30px' }}>
            <h2 style={{ 
              fontSize: '20px', 
              fontWeight: 'bold', 
              marginBottom: '15px',
              color: '#2c3e50'
            }}>
              Lab Results ({testResults.totalResults})
            </h2>
            
            {testResults.results.length === 0 ? (
              <div style={{
                backgroundColor: '#f9f9f9',
                padding: '20px',
                textAlign: 'center',
                color: '#666',
                borderRadius: '4px',
                border: '1px solid #e0e0e0'
              }}>
                No results found for this test name
              </div>
            ) : (
              <div style={{ overflowX: 'auto', border: '1px solid #ddd', borderRadius: '4px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white' }}>
                  <thead style={{ backgroundColor: '#34495e', color: 'white' }}>
                    <tr>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2c3e50' }}>Source</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2c3e50' }}>UHID</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2c3e50' }}>Date/Time</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2c3e50' }}>Patient</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2c3e50' }}>Test</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2c3e50' }}>Parameter</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2c3e50' }}>Result</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2c3e50' }}>Unit</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2c3e50' }}>Reference</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2c3e50' }}>Normal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {testResults.results.map((result, idx) => (
                      <tr key={idx} style={{ 
                        backgroundColor: idx % 2 === 0 ? '#f9f9f9' : 'white',
                        borderBottom: '1px solid #eee'
                      }}>
                        <td style={{ padding: '10px', fontSize: '13px' }}>
                          <span style={{
                            padding: '3px 8px',
                            borderRadius: '3px',
                            fontSize: '11px',
                            fontWeight: '600',
                            backgroundColor: result._source_index === 'HIS' ? '#3498db' : '#e67e22',
                            color: 'white'
                          }}>
                            {result._source_index || 'N/A'}
                          </span>
                        </td>
                        <td style={{ padding: '10px', fontSize: '13px', fontFamily: 'monospace' }}>{result.uhid || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{formatDate(result.result_datetime)}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>
                          {result.patient_name || '-'}<br />
                          <small style={{ color: '#666' }}>
                            {result.age} / {result.sex}
                          </small>
                        </td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.item_name || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.parameter_name || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px', fontWeight: '600' }}>{result.result || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.unit_name || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.reference_range || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>
                          <span style={{
                            padding: '2px 8px',
                            borderRadius: '3px',
                            fontSize: '12px',
                            backgroundColor: result.normal === 'Y' ? '#d4edda' : '#f8d7da',
                            color: result.normal === 'Y' ? '#155724' : '#721c24'
                          }}>
                            {result.normal === 'Y' ? 'Normal' : 'Abnormal'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* UHID Search Results */}
      {searchResults && (
        <div>
          {/* Patient Details Section */}
          <div style={{
            backgroundColor: '#e8f5e9',
            padding: '20px',
            borderRadius: '8px',
            marginBottom: '30px',
            border: '1px solid #c8e6c9'
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '15px' }}>
              Patient Details
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div>
                <strong style={{ display: 'block', marginBottom: '5px', color: '#555' }}>
                  HIS UHID:
                </strong>
                <span style={{ fontSize: '18px' }}>
                  {searchResults.patientDetails.hisUhid || 'Not Available'}
                </span>
              </div>
              <div>
                <strong style={{ display: 'block', marginBottom: '5px', color: '#555' }}>
                  Apex UHID:
                </strong>
                <span style={{ fontSize: '18px' }}>
                  {searchResults.patientDetails.apexUhid || 'Not Available'}
                </span>
              </div>
            </div>
            
            {searchResults.summary && (
              <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #c8e6c9' }}>
                <small style={{ color: '#666' }}>
                  Searched: {searchResults.summary.searchedType} UHID {searchResults.summary.searchedUhid}
                  {' | '}
                  Mapping: {searchResults.summary.hasMapping ? '✓ Found' : '✗ Not Found'}
                </small>
              </div>
            )}
          </div>

          {/* HIS Lab Results Section */}
          <div style={{ marginBottom: '30px' }}>
            <h2 style={{ 
              fontSize: '20px', 
              fontWeight: 'bold', 
              marginBottom: '15px',
              color: '#2c3e50',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <span style={{
                padding: '4px 12px',
                borderRadius: '4px',
                fontSize: '14px',
                fontWeight: '600',
                backgroundColor: '#3498db',
                color: 'white'
              }}>
                HIS
              </span>
              Lab Results ({searchResults.hisLabResults.length})
            </h2>
            
            {searchResults.hisLabResults.length === 0 ? (
              <div style={{
                backgroundColor: '#f9f9f9',
                padding: '20px',
                textAlign: 'center',
                color: '#666',
                borderRadius: '4px',
                border: '1px solid #e0e0e0'
              }}>
                No HIS lab results found
              </div>
            ) : (
              <div style={{ overflowX: 'auto', border: '1px solid #ddd', borderRadius: '4px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white' }}>
                  <thead style={{ backgroundColor: '#3498db', color: 'white' }}>
                    <tr>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2980b9' }}>Date/Time</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2980b9' }}>Patient</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2980b9' }}>Test</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2980b9' }}>Parameter</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2980b9' }}>Result</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2980b9' }}>Unit</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2980b9' }}>Reference</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #2980b9' }}>Normal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchResults.hisLabResults.map((result, idx) => (
                      <tr key={idx} style={{ 
                        backgroundColor: idx % 2 === 0 ? '#f9f9f9' : 'white',
                        borderBottom: '1px solid #eee'
                      }}>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{formatDate(result.result_datetime)}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>
                          {result.patient_name || '-'}<br />
                          <small style={{ color: '#666' }}>
                            {result.age} / {result.sex}
                          </small>
                        </td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.item_name || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.parameter_name || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px', fontWeight: '600' }}>{result.result || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.unit_name || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.reference_range || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>
                          <span style={{
                            padding: '2px 8px',
                            borderRadius: '3px',
                            fontSize: '12px',
                            backgroundColor: result.normal === 'Y' ? '#d4edda' : '#f8d7da',
                            color: result.normal === 'Y' ? '#155724' : '#721c24'
                          }}>
                            {result.normal === 'Y' ? 'Normal' : 'Abnormal'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Apex Lab Results Section */}
          <div style={{ marginBottom: '30px' }}>
            <h2 style={{ 
              fontSize: '20px', 
              fontWeight: 'bold', 
              marginBottom: '15px',
              color: '#2c3e50',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <span style={{
                padding: '4px 12px',
                borderRadius: '4px',
                fontSize: '14px',
                fontWeight: '600',
                backgroundColor: '#e67e22',
                color: 'white'
              }}>
                APEX
              </span>
              Lab Results ({searchResults.apexLabResults.length})
            </h2>
            
            {searchResults.apexLabResults.length === 0 ? (
              <div style={{
                backgroundColor: '#f9f9f9',
                padding: '20px',
                textAlign: 'center',
                color: '#666',
                borderRadius: '4px',
                border: '1px solid #e0e0e0'
              }}>
                No Apex lab results found
              </div>
            ) : (
              <div style={{ overflowX: 'auto', border: '1px solid #ddd', borderRadius: '4px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white' }}>
                  <thead style={{ backgroundColor: '#e67e22', color: 'white' }}>
                    <tr>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #d35400' }}>Date/Time</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #d35400' }}>Patient</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #d35400' }}>Test</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #d35400' }}>Parameter</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #d35400' }}>Result</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #d35400' }}>Unit</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #d35400' }}>Reference</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #d35400' }}>Normal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchResults.apexLabResults.map((result, idx) => (
                      <tr key={idx} style={{ 
                        backgroundColor: idx % 2 === 0 ? '#f9f9f9' : 'white',
                        borderBottom: '1px solid #eee'
                      }}>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{formatDate(result.result_datetime)}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>
                          {result.patient_name || '-'}<br />
                          <small style={{ color: '#666' }}>
                            {result.age} / {result.sex}
                          </small>
                        </td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.item_name || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.parameter_name || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px', fontWeight: '600' }}>{result.result || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.unit_name || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>{result.reference_range || '-'}</td>
                        <td style={{ padding: '10px', fontSize: '13px' }}>
                          <span style={{
                            padding: '2px 8px',
                            borderRadius: '3px',
                            fontSize: '12px',
                            backgroundColor: result.normal === 'Y' ? '#d4edda' : '#f8d7da',
                            color: result.normal === 'Y' ? '#155724' : '#721c24'
                          }}>
                            {result.normal === 'Y' ? 'Normal' : 'Abnormal'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default UHIDSearch;
