/**
 * Updated UHIDSearch component with Multi-Level View Integration
 * Replaces table view with structured multi-level UI
 */

import React, { useState } from 'react';
import { NavigationHeader } from '../../components/NavigationHeader';
import { LabResultsMultiLevelView } from './LabResultsMultiLevelView';

// Type definitions (keeping existing types)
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

interface ErrorResponse {
  error: string;
  message: string;
}

/**
 * UHID Search Page - With Multi-Level Lab Results View
 */
export const UHIDSearchNew: React.FC = () => {
  const [uhid, setUhid] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResponse | null>(null);

  const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://172.17.80.1:5001';

  const validateUHID = (value: string): string | null => {
    const cleaned = value.trim().toUpperCase();
    if (!cleaned) return 'UHID is required';
    if (cleaned.length < 4) return 'UHID must be at least 4 characters';
    if (/^\d{10}$/.test(cleaned)) return null;
    if (/^[A-Z0-9]+$/.test(cleaned)) return null;
    return 'UHID must be alphanumeric (HIS) or 10 digits (Apex)';
  };

  const handleUhidChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setUhid(value);
    setValidationError(null);
    setError(null);
    if (value.trim()) {
      const validationMsg = validateUHID(value);
      setValidationError(validationMsg);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationMsg = validateUHID(uhid);
    if (validationMsg) {
      setValidationError(validationMsg);
      return;
    }
    
    setError(null);
    setSearchResults(null);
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
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-50">
      <NavigationHeader />
      
      <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
        {/* Search Form - Only show if no results yet */}
        {!searchResults && (
          <>
            <div style={{ marginBottom: '30px' }}>
              <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '10px' }}>
                Lab Results Search
              </h1>
              <p style={{ color: '#666', fontSize: '14px' }}>
                Search by UHID to view lab results in organized multi-level view
              </p>
            </div>

            <div style={{ 
              backgroundColor: '#f9f9f9', 
              padding: '20px', 
              borderRadius: '8px',
              marginBottom: '30px',
              border: '1px solid #e0e0e0',
              maxWidth: '800px'
            }}>
              <form onSubmit={handleSearch}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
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

            {error && (
              <div style={{
                backgroundColor: '#fee',
                color: '#c33',
                padding: '15px',
                borderRadius: '4px',
                marginBottom: '20px',
                maxWidth: '800px'
              }}>
                <strong>Error:</strong> {error}
              </div>
            )}
          </>
        )}

        {/* Multi-Level Results View */}
        {searchResults && (
          <>
            {/* Back to Search Button */}
            <button
              onClick={() => setSearchResults(null)}
              style={{
                marginBottom: '20px',
                padding: '10px 20px',
                fontSize: '14px',
                backgroundColor: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              ← New Search
            </button>

            {/* Patient Summary Banner */}
            {searchResults.summary && (
              <div style={{
                backgroundColor: '#e8f5e9',
                padding: '15px 20px',
                borderRadius: '8px',
                marginBottom: '20px',
                border: '1px solid #c8e6c9'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>Searched:</strong> {searchResults.summary.searchedType} UHID {searchResults.summary.searchedUhid}
                  </div>
                  <div>
                    <strong>Total Results:</strong> {searchResults.summary.totalHisResults + searchResults.summary.totalApexResults}
                  </div>
                  <div>
                    <strong>Mapping:</strong> {searchResults.summary.hasMapping ? '✓ Found' : '✗ Not Found'}
                  </div>
                </div>
              </div>
            )}

            {/* Multi-Level View Component */}
            <LabResultsMultiLevelView
              hisResults={searchResults.hisLabResults}
              apexResults={searchResults.apexLabResults}
              patientName={
                searchResults.hisLabResults[0]?.patient_name ||
                searchResults.apexLabResults[0]?.patient_name ||
                undefined
              }
            />
          </>
        )}
      </div>
    </div>
  );
};

export default UHIDSearchNew;
