import React, { useState, useMemo } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

interface LabResult {
  uhid: string;
  patient_name: string;
  episode_type: string;
  age: string;
  sex: string;
  item_id: number;
  item_name: string;
  parameter_id: number;
  parameter_name: string;
  result: string;
  unit_name: string;
  result_datetime: string;
  reference_range: string;
  normal: string;
  doctor_name: string;
}

interface PatientInfo {
  uhid: string;
  name: string;
  age: string;
  sex: string;
}

interface TestGroup {
  item_id: number;
  item_name: string;
  results: LabResult[];
}

const styles = {
  container: {
    display: 'flex',
    height: '100vh',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    backgroundColor: '#f8fafc',
    position: 'relative' as const,
  },
  sidebar: {
    width: '250px',
    backgroundColor: '#1e293b',
    color: 'white',
    padding: '20px',
    boxShadow: '2px 0 10px rgba(0,0,0,0.1)',
    transition: 'transform 0.3s ease',
    position: 'absolute' as const,
    left: 0,
    top: 0,
    bottom: 0,
    zIndex: 100,
  },
  sidebarHidden: {
    transform: 'translateX(-100%)',
  },
  logo: {
    fontSize: '20px',
    fontWeight: 'bold' as const,
    marginBottom: '30px',
    color: '#14b8a6',
    borderBottom: '2px solid #14b8a6',
    paddingBottom: '15px',
  },
  menuItem: {
    padding: '12px 15px',
    marginBottom: '8px',
    borderRadius: '8px',
    cursor: 'pointer',
    backgroundColor: '#14b8a6',
    color: 'white',
    fontWeight: '500' as const,
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  toggleButton: {
    position: 'absolute' as const,
    top: '20px',
    right: '-18px',
    width: '36px',
    height: '36px',
    backgroundColor: '#14b8a6',
    border: '2px solid white',
    borderRadius: '8px',
    color: 'white',
    fontSize: '16px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.2s',
    zIndex: 10,
  },
  floatingToggleButton: {
    position: 'fixed' as const,
    left: '20px',
    top: '20px',
    width: '40px',
    height: '40px',
    backgroundColor: '#14b8a6',
    border: '2px solid white',
    borderRadius: '10px',
    color: 'white',
    fontSize: '18px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 12px rgba(20, 184, 166, 0.4)',
    transition: 'all 0.2s',
    zIndex: 1000,
  },
  mainContent: {
    flex: 1,
    overflow: 'auto',
    padding: '30px 40px',
    backgroundColor: '#f8fafc',
    transition: 'margin-left 0.3s ease',
    width: '100%',
  },
  mainContentWithSidebar: {
    marginLeft: '250px',
  },
  mainContentWithoutSidebar: {
    marginLeft: '0',
  },
  header: {
    marginBottom: '20px',
    backgroundColor: 'white',
    padding: '18px 24px',
    borderRadius: '10px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  headerTop: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '14px',
  },
  headerBottom: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    paddingTop: '14px',
    borderTop: '1px solid #f1f5f9',
  },
  searchModeToggle: {
    display: 'flex',
    backgroundColor: '#f1f5f9',
    borderRadius: '8px',
    padding: '4px',
    gap: '4px',
  },
  searchModeButton: {
    padding: '8px 16px',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#64748b',
    fontSize: '13px',
    fontWeight: '600' as const,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  searchModeButtonActive: {
    backgroundColor: '#14b8a6',
    color: 'white',
    boxShadow: '0 2px 4px rgba(20, 184, 166, 0.3)',
  },
  title: {
    fontSize: '16px',
    fontWeight: '600' as const,
    color: '#64748b',
  },
  patientInfoInHeader: {
    display: 'flex',
    gap: '16px',
    alignItems: 'center',
    flex: 1,
  },
  patientDataItem: {
    display: 'flex',
    gap: '6px',
    alignItems: 'center',
    fontSize: '14px',
  },
  patientDataLabel: {
    color: '#64748b',
    fontWeight: '500' as const,
  },
  patientDataValue: {
    color: '#1e293b',
    fontWeight: '600' as const,
  },
  headerDivider: {
    color: '#e2e8f0',
  },
  // New Search Bar Styles
  searchBar: {
    backgroundColor: 'white',
    borderRadius: '10px',
    padding: '14px 20px',
    marginBottom: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  searchBarInner: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
    flexWrap: 'nowrap' as const,
  },
  testSelector: {
    display: 'flex',
    gap: '8px',
    flex: '0 1 auto',
    maxWidth: '400px',
  },
  testSelect: {
    padding: '10px 14px',
    borderRadius: '8px',
    border: '2px solid #e2e8f0',
    fontSize: '14px',
    fontWeight: '500' as const,
    color: '#1e293b',
    backgroundColor: 'white',
    cursor: 'pointer',
    outline: 'none',
    minWidth: '180px',
    maxWidth: '220px',
    transition: 'all 0.2s',
  },
  uhidInput: {
    padding: '10px 14px',
    borderRadius: '8px',
    border: '2px solid #e2e8f0',
    fontSize: '14px',
    color: '#1e293b',
    outline: 'none',
    width: '180px',
    transition: 'all 0.2s',
  },
  searchButton: {
    padding: '10px 20px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#14b8a6',
    color: 'white',
    fontSize: '14px',
    fontWeight: '600' as const,
    cursor: 'pointer',
    transition: 'all 0.2s',
    boxShadow: '0 2px 6px rgba(20, 184, 166, 0.4)',
    whiteSpace: 'nowrap' as const,
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginLeft: 'auto',
  },
  // Minimal Patient Info Bar
  patientInfoBar: {
    display: 'flex',
    gap: '20px',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: '12px 24px',
    borderRadius: '8px',
    marginBottom: '20px',
    fontSize: '14px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  patientInfoItem: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  },
  patientInfoLabel: {
    color: '#64748b',
    fontWeight: '500' as const,
  },
  patientInfoValue: {
    color: '#1e293b',
    fontWeight: '600' as const,
  },
  patientInfoDivider: {
    color: '#e2e8f0',
  },
  // Modern Results Styles
  modernResults: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  resultsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
    paddingBottom: '16px',
    borderBottom: '2px solid #f1f5f9',
    flexWrap: 'wrap' as const,
    gap: '12px',
  },
  resultsHeaderLeft: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
  },
  resultsHeaderRight: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  },
  parameterSelector: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  },
  parameterSelect: {
    padding: '8px 12px',
    borderRadius: '6px',
    border: '2px solid #e2e8f0',
    fontSize: '13px',
    fontWeight: '500' as const,
    color: '#1e293b',
    backgroundColor: 'white',
    cursor: 'pointer',
    outline: 'none',
    minWidth: '160px',
    transition: 'all 0.2s',
  },
  parameterSearchInput: {
    padding: '8px 12px',
    borderRadius: '6px',
    border: '2px solid #e2e8f0',
    fontSize: '13px',
    color: '#1e293b',
    outline: 'none',
    minWidth: '140px',
    transition: 'all 0.2s',
  },
  resultsTitle: {
    fontSize: '20px',
    fontWeight: '700' as const,
    color: '#1e293b',
    margin: 0,
  },
  resultsCount: {
    fontSize: '14px',
    color: '#64748b',
    fontWeight: '500' as const,
  },
  // Card Grid for Results
  cardsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: '10px',
  },
  resultCard: {
    backgroundColor: '#f8fafc',
    borderRadius: '8px',
    padding: '10px',
    border: '1px solid #e2e8f0',
    transition: 'all 0.2s',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '8px',
  },
  parameterName: {
    fontSize: '12px',
    fontWeight: '600' as const,
    color: '#1e293b',
    flex: 1,
    lineHeight: '1.3',
  },
  statusBadge: {
    padding: '2px 6px',
    borderRadius: '4px',
    fontSize: '9px',
    fontWeight: '600' as const,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.3px',
  },
  resultValue: {
    fontSize: '18px',
    fontWeight: '700' as const,
    color: '#14b8a6',
    marginTop: '4px',
  },
  resultRow: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
    marginBottom: '8px',
    flexWrap: 'wrap' as const,
  },
  cardFooter: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '4px',
  },
  cardDetail: {
    fontSize: '11px',
    color: '#64748b',
    lineHeight: '1.4',
  },
  cardLabel: {
    fontWeight: '600' as const,
    color: '#475569',
  },
  // Tests List
  testsList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
    gap: '16px',
  },
  testItem: {
    backgroundColor: '#f8fafc',
    borderRadius: '10px',
    padding: '20px',
    border: '2px solid #e2e8f0',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  testItemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '8px',
  },
  testItemName: {
    fontSize: '15px',
    fontWeight: '600' as const,
    color: '#1e293b',
    flex: 1,
  },
  testItemCount: {
    fontSize: '12px',
    color: '#14b8a6',
    fontWeight: '600' as const,
    backgroundColor: '#d1fae5',
    padding: '4px 8px',
    borderRadius: '6px',
  },
  testItemId: {
    fontSize: '12px',
    color: '#64748b',
  },
  // Empty State
  emptyState: {
    textAlign: 'center' as const,
    padding: '80px 20px',
    backgroundColor: 'white',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  emptyIcon: {
    fontSize: '64px',
    marginBottom: '20px',
  },
  emptyTitle: {
    fontSize: '20px',
    fontWeight: '600' as const,
    color: '#1e293b',
    marginBottom: '10px',
  },
  emptyText: {
    fontSize: '15px',
    color: '#64748b',
  },
  errorBanner: {
    backgroundColor: '#fef2f2',
    border: '2px solid #fecaca',
    borderRadius: '8px',
    padding: '14px 20px',
    color: '#dc2626',
    marginBottom: '20px',
    fontSize: '14px',
    fontWeight: '500' as const,
  },
};

export const Dashboard = () => {
  const [uhid, setUhid] = useState('');
  const [results, setResults] = useState<LabResult[]>([]);
  const [patientInfo, setPatientInfo] = useState<PatientInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedTest, setSelectedTest] = useState<string>('');
  const [testSearchQuery, setTestSearchQuery] = useState('');
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [selectedParameter, setSelectedParameter] = useState<string>('');
  const [parameterSearchQuery, setParameterSearchQuery] = useState('');
  const [searchMode, setSearchMode] = useState<'uhid' | 'test'>('uhid');
  const [availableTests, setAvailableTests] = useState<Array<{item_id: number, item_name: string}>>([]);
  const [selectedSearchTest, setSelectedSearchTest] = useState<string>('');

  // Group results by test name
  const testGroups = useMemo(() => {
    const groups = results.reduce((acc, result) => {
      const key = `${result.item_id}-${result.item_name}`;
      if (!acc[key]) {
        acc[key] = {
          item_id: result.item_id,
          item_name: result.item_name,
          results: [],
        };
      }
      acc[key].results.push(result);
      return acc;
    }, {} as Record<string, TestGroup>);
    return Object.values(groups);
  }, [results]);

  // Filter tests based on search query
  const filteredTests = useMemo(() => {
    if (!testSearchQuery.trim()) return testGroups;
    const query = testSearchQuery.toLowerCase();
    return testGroups.filter(test => 
      test.item_name.toLowerCase().includes(query) ||
      test.item_id.toString().includes(query)
    );
  }, [testGroups, testSearchQuery]);

  // Get selected test results
  const selectedTestResults = useMemo(() => {
    if (!selectedTest) return [];
    const test = testGroups.find(t => `${t.item_id}-${t.item_name}` === selectedTest);
    return test ? test.results : [];
  }, [selectedTest, testGroups]);

  // Get unique parameters from selected test
  const testParameters = useMemo(() => {
    const params = selectedTestResults.map(r => ({
      id: r.parameter_id,
      name: r.parameter_name,
    }));
    // Remove duplicates
    const unique = params.filter((param, index, self) =>
      index === self.findIndex(p => p.id === param.id)
    );
    return unique;
  }, [selectedTestResults]);

  // Filter parameters based on search query
  const filteredParameters = useMemo(() => {
    if (!parameterSearchQuery.trim()) return testParameters;
    const query = parameterSearchQuery.toLowerCase();
    return testParameters.filter(param => 
      param.name.toLowerCase().includes(query) ||
      param.id.toString().includes(query)
    );
  }, [testParameters, parameterSearchQuery]);

  // Get displayed results based on selected parameter
  const displayedResults = useMemo(() => {
    if (!selectedParameter) return selectedTestResults;
    const paramId = parseInt(selectedParameter);
    return selectedTestResults.filter(r => r.parameter_id === paramId);
  }, [selectedTestResults, selectedParameter]);

  const getSexLabel = (sex: string | number): string => {
    const sexCode = typeof sex === 'string' ? parseInt(sex) : sex;
    return sexCode === 1 ? 'Male' : sexCode === 2 ? 'Female' : String(sex);
  };

  // Fetch available tests when switching to test mode
  React.useEffect(() => {
    const fetchTests = async () => {
      if (searchMode === 'test' && availableTests.length === 0) {
        try {
          const response = await axios.get(`${API_BASE_URL}/api/lab/tests`);
          if (response.data && response.data.tests) {
            setAvailableTests(response.data.tests);
          }
        } catch (err) {
          console.error('Error fetching tests:', err);
        }
      }
    };
    fetchTests();
  }, [searchMode, availableTests.length]);

  const handleSearch = async () => {
    if (searchMode === 'uhid') {
      // UHID Search Mode
      if (!uhid.trim()) {
        setError('Please enter a UHID');
        return;
      }

      setLoading(true);
      setError('');
      setResults([]);
      setPatientInfo(null);
      setSelectedTest('');
      setTestSearchQuery('');
      setSelectedParameter('');
      setParameterSearchQuery('');

      try {
        const response = await axios.get(`${API_BASE_URL}/api/lab/search`, {
          params: { uhid: uhid.trim() },
        });

        if (response.data && response.data.results) {
          setResults(response.data.results);

          if (response.data.results.length > 0) {
            const firstResult = response.data.results[0];
            setPatientInfo({
              uhid: firstResult.uhid,
              name: firstResult.patient_name,
              age: firstResult.age,
              sex: firstResult.sex === '1' || firstResult.sex === 1 ? 'Male' : firstResult.sex === '2' || firstResult.sex === 2 ? 'Female' : firstResult.sex,
            });
          } else {
            setError('No results found for this UHID');
          }
        } else {
          setError('No results found for this UHID');
        }
      } catch (err: any) {
        console.error('Search error:', err);
        setError(err.response?.data?.error || 'Error searching for results. Please try again.');
      } finally {
        setLoading(false);
      }
    } else {
      // Test Search Mode
      if (!selectedSearchTest) {
        setError('Please select a test');
        return;
      }

      setLoading(true);
      setError('');
      setResults([]);
      setPatientInfo(null);
      setSelectedTest('');
      setTestSearchQuery('');
      setSelectedParameter('');
      setParameterSearchQuery('');

      try {
        console.log('🔍 Frontend: Sending search-by-test request with item_id:', selectedSearchTest);
        console.log('🔍 Frontend: item_id type:', typeof selectedSearchTest);
        const response = await axios.get(`${API_BASE_URL}/api/lab/search-by-test`, {
          params: { item_id: selectedSearchTest },
        });
        console.log('✅ Frontend: Received response:', response.data);

        if (response.data && response.data.results) {
          setResults(response.data.results);

          if (response.data.results.length === 0) {
            setError('No results found for this test');
          }
        } else {
          setError('No results found for this test');
        }
      } catch (err: any) {
        console.error('Search error:', err);
        setError(err.response?.data?.error || 'Error searching for results. Please try again.');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div style={styles.container}>
      <div style={{
        ...styles.sidebar,
        ...(sidebarVisible ? {} : styles.sidebarHidden),
      }}>
        <div style={styles.logo}>Clinical Lake</div>
        <div style={styles.menuItem}>
          <span style={{ fontSize: '20px' }}>🔬</span>
          <span>Lab Results Dashboard</span>
        </div>
        <button
          onClick={() => setSidebarVisible(!sidebarVisible)}
          style={styles.toggleButton}
          title={sidebarVisible ? 'Hide sidebar' : 'Show sidebar'}
        >
          {sidebarVisible ? '◄' : '►'}
        </button>
      </div>

      {!sidebarVisible && (
        <button
          onClick={() => setSidebarVisible(true)}
          style={styles.floatingToggleButton}
          title="Show sidebar"
        >
          ►
        </button>
      )}

      <div style={{
        ...styles.mainContent,
        ...(sidebarVisible ? styles.mainContentWithSidebar : styles.mainContentWithoutSidebar),
      }}>
        {/* Header with Patient Info and Search */}
        <div style={styles.header}>
          {/* Top Row: Patient Info or Default Title */}
          <div style={styles.headerTop}>
            {patientInfo ? (
              <div style={styles.patientInfoInHeader}>
                <div style={styles.patientDataItem}>
                  <span style={styles.patientDataLabel}>UHID:</span>
                  <span style={styles.patientDataValue}>{patientInfo.uhid}</span>
                </div>
                <div style={styles.headerDivider}>|</div>
                <div style={styles.patientDataItem}>
                  <span style={styles.patientDataLabel}>Name:</span>
                  <span style={styles.patientDataValue}>{patientInfo.name}</span>
                </div>
                <div style={styles.headerDivider}>|</div>
                <div style={styles.patientDataItem}>
                  <span style={styles.patientDataLabel}>Age:</span>
                  <span style={styles.patientDataValue}>{patientInfo.age}</span>
                </div>
                <div style={styles.headerDivider}>|</div>
                <div style={styles.patientDataItem}>
                  <span style={styles.patientDataLabel}>Sex:</span>
                  <span style={styles.patientDataValue}>{getSexLabel(patientInfo.sex)}</span>
                </div>
              </div>
            ) : (
              <div style={styles.title}>Lab Results Dashboard</div>
            )}
          </div>

          {/* Bottom Row: Search Elements */}
          <div style={styles.headerBottom}>
            {/* Search Mode Toggle */}
            <div style={styles.searchModeToggle}>
              <button
                onClick={() => {
                  setSearchMode('uhid');
                  setError('');
                  setResults([]);
                  setPatientInfo(null);
                }}
                style={{
                  ...styles.searchModeButton,
                  ...(searchMode === 'uhid' ? styles.searchModeButtonActive : {}),
                }}
              >
                Search by UHID
              </button>
              <button
                onClick={() => {
                  setSearchMode('test');
                  setError('');
                  setResults([]);
                  setPatientInfo(null);
                }}
                style={{
                  ...styles.searchModeButton,
                  ...(searchMode === 'test' ? styles.searchModeButtonActive : {}),
                }}
              >
                Search by Test
              </button>
            </div>

            {searchMode === 'uhid' ? (
              <>
                {/* Test Selector Dropdown - Only for filtering after UHID search */}
                {testGroups.length > 0 && (
                  <select
                    value={selectedTest}
                    onChange={(e) => setSelectedTest(e.target.value)}
                    style={styles.testSelect}
                  >
                    <option value="">All Tests ({testGroups.length})</option>
                    {testGroups.map((test) => (
                      <option key={`${test.item_id}-${test.item_name}`} value={`${test.item_id}-${test.item_name}`}>
                        {test.item_name} ({test.results.length})
                      </option>
                    ))}
                  </select>
                )}

                {/* UHID Input */}
                <input
                  type="text"
                  value={uhid}
                  onChange={(e) => setUhid(e.target.value)}
                  placeholder="Enter UHID"
                  style={styles.uhidInput}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />

                {/* Search Button */}
                <button
                  onClick={handleSearch}
                  disabled={loading}
                  style={{
                    ...styles.searchButton,
                    opacity: loading ? 0.6 : 1,
                    cursor: loading ? 'not-allowed' : 'pointer',
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <path d="m21 21-4.35-4.35"></path>
                  </svg>
                  <span>{loading ? 'Searching...' : 'Search'}</span>
                </button>

                {/* Test Search Input - Filter tests in dropdown */}
                {testGroups.length > 0 && (
                  <input
                    type="text"
                    placeholder="Filter tests..."
                    value={testSearchQuery}
                    onChange={(e) => setTestSearchQuery(e.target.value)}
                    style={{
                      ...styles.uhidInput,
                      width: '160px',
                    }}
                  />
                )}
              </>
            ) : (
              <>
                {/* Test Selection Dropdown - For searching by test */}
                <select
                  value={selectedSearchTest}
                  onChange={(e) => setSelectedSearchTest(e.target.value)}
                  style={{
                    ...styles.testSelect,
                    minWidth: '250px',
                  }}
                >
                  <option value="">Select a Test</option>
                  {availableTests.map((test) => (
                    <option key={test.item_id} value={test.item_id.toString()}>
                      {test.item_name}
                    </option>
                  ))}
                </select>

                {/* Search Button */}
                <button
                  onClick={handleSearch}
                  disabled={loading}
                  style={{
                    ...styles.searchButton,
                    opacity: loading ? 0.6 : 1,
                    cursor: loading ? 'not-allowed' : 'pointer',
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <path d="m21 21-4.35-4.35"></path>
                  </svg>
                  <span>{loading ? 'Searching...' : 'Search'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {error && <div style={styles.errorBanner}>{error}</div>}

        {/* Modern Results Display */}
        {selectedTestResults.length > 0 ? (
          <div style={styles.modernResults}>
            <div style={styles.resultsHeader}>
              <div style={styles.resultsHeaderLeft}>
                <h2 style={styles.resultsTitle}>
                  {testGroups.find(t => `${t.item_id}-${t.item_name}` === selectedTest)?.item_name || 'Test Results'}
                </h2>
                <span style={styles.resultsCount}>
                  {displayedResults.length} {selectedParameter ? 'result(s)' : `parameter(s)`}
                </span>
              </div>
              <div style={styles.resultsHeaderRight}>
                <div style={styles.parameterSelector}>
                  <select
                    value={selectedParameter}
                    onChange={(e) => setSelectedParameter(e.target.value)}
                    style={styles.parameterSelect}
                  >
                    <option value="">All Parameters ({testParameters.length})</option>
                    {filteredParameters.map((param) => (
                      <option key={param.id} value={param.id.toString()}>
                        {param.name}
                      </option>
                    ))}
                  </select>
                  {testParameters.length > 0 && (
                    <input
                      type="text"
                      placeholder="Search parameters..."
                      value={parameterSearchQuery}
                      onChange={(e) => setParameterSearchQuery(e.target.value)}
                      style={styles.parameterSearchInput}
                    />
                  )}
                </div>
              </div>
            </div>
            <div style={styles.cardsGrid}>
              {displayedResults.map((result, index) => {
                // Format UHID with dot between prefix and numbers
                const formatUHID = (uhid: string) => {
                  const match = uhid.match(/^([A-Za-z]+)(\d+)$/);
                  return match ? `${match[1]}.${match[2]}` : uhid;
                };
                
                return (
                <div key={index} style={styles.resultCard}>
                  {/* Show patient info when in test search mode */}
                  {searchMode === 'test' && (
                    <div style={{
                      padding: '6px 10px',
                      backgroundColor: '#f1f5f9',
                      borderBottom: '1px solid #e2e8f0',
                      marginBottom: '6px',
                      fontSize: '11px',
                      fontWeight: '600',
                      color: '#475569',
                      display: 'flex',
                      gap: '10px',
                      alignItems: 'center'
                    }}>
                      <span>UHID: <span style={{ color: '#14b8a6' }}>{formatUHID(result.uhid)}</span></span>
                      <span style={{ color: '#cbd5e1' }}>|</span>
                      <span>{result.age}Y / {result.sex === '1' || result.sex === 1 ? 'M' : result.sex === '2' || result.sex === 2 ? 'F' : result.sex}</span>
                    </div>
                  )}
                  <div style={styles.cardHeader}>
                    <div style={styles.parameterName}>{result.parameter_name}</div>
                    <span
                      style={{
                        ...styles.statusBadge,
                        backgroundColor: result.normal === 'Normal' ? '#d1fae5' : '#fee2e2',
                        color: result.normal === 'Normal' ? '#059669' : '#dc2626',
                      }}
                    >
                      {result.normal || 'N/A'}
                    </span>
                  </div>
                  <div style={styles.resultRow}>
                    <div style={styles.resultValue}>{result.result}</div>
                    <div style={styles.cardDetail}>
                      <span style={styles.cardLabel}>{result.unit_name || '-'}</span>
                    </div>
                    <div style={styles.cardDetail}>
                      <span style={styles.cardLabel}>Range:</span> {result.reference_range || '-'}
                    </div>
                  </div>
                  <div style={styles.cardFooter}>
                    <div style={styles.cardDetail}>
                      <span style={styles.cardLabel}>Date:</span>{' '}
                      {result.result_datetime
                        ? new Date(result.result_datetime).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : 'N/A'}
                    </div>
                  </div>
                </div>
              );
              })}
            </div>
          </div>
        ) : results.length > 0 && !selectedTest ? (
          <div style={styles.modernResults}>
            <div style={styles.resultsHeader}>
              <h2 style={styles.resultsTitle}>All Tests</h2>
              <span style={styles.resultsCount}>{testGroups.length} tests found</span>
            </div>
            <div style={styles.testsList}>
              {testGroups.map((test) => (
                <div
                  key={`${test.item_id}-${test.item_name}`}
                  style={styles.testItem}
                  onClick={() => setSelectedTest(`${test.item_id}-${test.item_name}`)}
                >
                  <div style={styles.testItemHeader}>
                    <div style={styles.testItemName}>{test.item_name}</div>
                    <div style={styles.testItemCount}>{test.results.length} parameters</div>
                  </div>
                  <div style={styles.testItemId}>Test ID: {test.item_id}</div>
                </div>
              ))}
            </div>
          </div>
        ) : !loading && results.length === 0 ? (
          <div style={styles.emptyState}>
            <div style={styles.emptyIcon}>🔬</div>
            <div style={styles.emptyTitle}>No Lab Results</div>
            <div style={styles.emptyText}>Enter a UHID and click Search to view lab results</div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
