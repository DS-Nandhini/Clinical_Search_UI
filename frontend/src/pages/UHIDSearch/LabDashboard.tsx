import React, { useState, useEffect } from 'react';

/**
 * Lab Dashboard Component - Clinical Lake UI
 * Features: Drill-down card view, UHID/Test Name search, Auto-suggest
 */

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
`;

// Type definitions
interface LabResult {
  uhid: string;
  patient_name?: string;
  PatientName?: string;
  age?: string;
  Age?: string;
  sex?: string;
  Sex?: string;
  item_id?: string;
  ItemId?: string;
  item_name?: string;
  ItemName?: string;
  service_name?: string;
  ServiceName?: string;
  parameter_id?: string;
  ParameterId?: string;
  parameter_name?: string;
  ParameterName?: string;
  result?: string;
  Result?: string;
  unit_name?: string;
  UnitName?: string;
  result_datetime?: string;
  ResultDatetime?: string;
  reference_range?: string;
  ReferenceRange?: string;
  normal?: string;
  Normal?: string;
  _source_index?: string;
  [key: string]: any;
}

interface PatientDetails {
  hisUhid: string | null;
  apexUhid: string | null;
  name?: string;
  age?: string;
  sex?: string;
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

interface GroupedResults {
  [testName: string]: LabResult[];
}

/**
 * Lab Dashboard Component - Clinical Lake
 * Features:
 * - Drill-down card view (category → individual tests)
 * - UHID and Test Name search with dropdown selector
 * - Auto-suggest for test names
 * - HIS naming priority for grouping
 */
export const LabDashboard: React.FC = () => {
  const [activeNav, setActiveNav] = useState('lab');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'UHID' | 'Test Name'>('UHID');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResponse | null>(null);
  const [testResults, setTestResults] = useState<TestSearchResponse | null>(null);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [testSuggestions, setTestSuggestions] = useState<string[]>([]);
  
  // Drill-down state
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'categories' | 'options' | 'trends' | 'test-dates' | 'date-parameters'>('categories');
  const [selectedTestDate, setSelectedTestDate] = useState<string | null>(null);

  const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://172.17.80.1:5001';

  // Fetch all test names on mount for autocomplete
  useEffect(() => {
    fetchAllTestNames();
  }, []);

  // Fetch test suggestions when typing in Test Name mode
  useEffect(() => {
    if (searchType === 'Test Name' && searchQuery.length >= 1) {
      fetchTestSuggestions(searchQuery);
    } else if (searchType === 'Test Name' && searchQuery.length === 0) {
      fetchAllTestNames();
    } else {
      setTestSuggestions([]);
    }
  }, [searchQuery, searchType]);

  // Fetch all test names
  const fetchAllTestNames = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/test/list`);
      if (response.ok) {
        const data = await response.json();
        console.log('All tests response:', data);
        const tests = data.tests || [];
        // Extract unique test names - API returns objects with item_name field
        const uniqueTests = [...new Set(
          tests.map((t: any) => t.item_name).filter((name: string) => name)
        )]
          .filter((name): name is string => !!name)
          .sort()
          .slice(0, 100);
        console.log('Unique test names count:', uniqueTests.length);
        console.log('Sample tests:', uniqueTests.slice(0, 10));
        setTestSuggestions(uniqueTests);
      }
    } catch (err) {
      console.error('Failed to fetch all test names:', err);
    }
  };

  // Fetch test suggestions from API based on query
  const fetchTestSuggestions = async (query: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/test/list`);
      if (response.ok) {
        const data = await response.json();
        const tests = data.tests || [];
        // Extract and filter test names
        const uniqueTests = ([...new Set(
          tests.map((t: any) => t.item_name).filter((name: string) => name)
        )]
          .filter((name: any) => name && typeof name === 'string' && name.toLowerCase().includes(query.toLowerCase()))
          .sort()
          .slice(0, 30)) as string[];
        console.log('Filtered tests:', uniqueTests.length);
        setTestSuggestions(uniqueTests);
      }
    } catch (err) {
      console.error('Failed to fetch test suggestions:', err);
    }
  };

  // Handle search based on type
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsLoading(true);
    setError(null);
    setShowSearchDropdown(false);
    setExpandedCategory(null);
    
    if (searchType === 'UHID') {
      await handleUhidSearch();
    } else {
      await handleTestSearch(searchQuery);
    }
  };

  // UHID Search
  const handleUhidSearch = async () => {
    setTestResults(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/uhid/search?uhid=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Search failed');
      }
      const data: SearchResponse = await response.json();
      setSearchResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Test Name Search
  const handleTestSearch = async (testName: string) => {
    setSearchResults(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/test/search?test_name=${encodeURIComponent(testName)}`);
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Search failed');
      }
      const data: TestSearchResponse = await response.json();
      setTestResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Format date
  const formatDate = (dateStr: string | undefined): string => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  // Format sex display (1=Male, 2=Female, M=Male, F=Female)
  const formatSex = (sex: string | undefined): string => {
    if (!sex) return '-';
    const sexStr = sex.toString().toUpperCase();
    if (sexStr === '1' || sexStr === 'M' || sexStr === 'MALE') return 'Male';
    if (sexStr === '2' || sexStr === 'F' || sexStr === 'FEMALE') return 'Female';
    return sex;
  };

  // Get all results combined
  const getAllResults = (): LabResult[] => {
    if (testResults) {
      return testResults.results;
    }
    if (searchResults) {
      const hisResults = searchResults.hisLabResults.map(r => ({ ...r, _source_index: 'HIS' }));
      const apexResults = searchResults.apexLabResults.map(r => ({ ...r, _source_index: 'APEX' }));
      return [...hisResults, ...apexResults];
    }
    return [];
  };

  // Known panel/profile names that should be used as group keys
  const PANEL_KEYWORDS = [
    'CBP', 'COMPLETE BLOOD', 'PROFILE', 'PANEL', 'FUNCTION TEST', 'LFT', 'RFT', 'KFT',
    'LIPID', 'THYROID', 'SURGICAL', 'HEALTH CHECK', 'ROUTINE', 'COMPREHENSIVE',
    'ELECTROLYTE', 'COAGULATION', 'ANEMIA', 'SCREENING'
  ];

  // Check if a name is a panel/profile name
  const isPanelName = (name: string): boolean => {
    if (!name) return false;
    const upperName = name.toUpperCase();
    return PANEL_KEYWORDS.some(keyword => upperName.includes(keyword));
  };

  // Get the correct panel name and parameter name from a result
  // Handles cases where item_name and parameter_name might be swapped
  // Also handles Apex data where test name is in service_name instead of item_name
  const getNormalizedNames = (result: LabResult): { panelName: string; paramName: string } => {
    const itemName = result.item_name || result.ItemName || '';
    const parameterName = result.parameter_name || result.ParameterName || '';
    const serviceName = result.service_name || result.ServiceName || '';
    
    // If item_name looks like a panel, use it as panel (HIS data)
    if (isPanelName(itemName)) {
      return { panelName: itemName, paramName: parameterName || itemName };
    }
    
    // If parameter_name looks like a panel (reversed data), swap them
    if (isPanelName(parameterName)) {
      return { panelName: parameterName, paramName: itemName || parameterName };
    }
    
    // FIX: For Apex data, item_name is NULL, so check service_name
    // service_name contains the test name (CBP, RFT, LFT, etc.) for Apex
    if (!itemName && isPanelName(serviceName)) {
      return { panelName: serviceName, paramName: parameterName || serviceName };
    }
    
    // If service_name exists and looks like a panel, use it (Apex fallback)
    if (isPanelName(serviceName)) {
      return { panelName: serviceName, paramName: parameterName || itemName || serviceName };
    }
    
    // Default: use item_name as panel, or service_name if item_name is empty (Apex)
    return { panelName: itemName || serviceName || 'Other Tests', paramName: parameterName || itemName };
  };

  // Group results by PARENT test name (panel/profile name)
  // Handles inconsistent data where item_name and parameter_name might be swapped
  const getGroupedResults = (): GroupedResults => {
    const allResults = getAllResults();
    const grouped: GroupedResults = {};
    
    allResults.forEach(result => {
      const { panelName } = getNormalizedNames(result);
      
      if (!grouped[panelName]) {
        grouped[panelName] = [];
      }
      grouped[panelName].push(result);
    });
    
    return grouped;
  };

  // Get unique parameter count for a category (sub-tests within a panel)
  const getUniqueParameterCount = (results: LabResult[]): number => {
    const uniqueParams = new Set(
      results.map(r => {
        const { paramName } = getNormalizedNames(r);
        return paramName;
      })
    );
    return uniqueParams.size;
  };

  // Get the display parameter name for a result (handles swapped data)
  const getDisplayParamName = (result: LabResult): string => {
    const { paramName } = getNormalizedNames(result);
    return paramName || 'Test Parameter';
  };

  // Get patient info
  const getPatientInfo = (): PatientDetails | null => {
    if (searchResults) {
      const firstResult = [...searchResults.hisLabResults, ...searchResults.apexLabResults][0];
      return {
        ...searchResults.patientDetails,
        name: firstResult?.patient_name || firstResult?.PatientName || 'N/A',
        age: firstResult?.age || firstResult?.Age || 'N/A',
        sex: firstResult?.sex || firstResult?.Sex || 'N/A'
      };
    }
    return null;
  };

  const patientInfo = getPatientInfo();
  const groupedResults = getGroupedResults();
  const totalResults = getAllResults().length;
  const categoryCount = Object.keys(groupedResults).length;

  // Handle category card click - show options (View Trends / Test Results)
  const handleCategoryClick = (categoryName: string) => {
    setExpandedCategory(categoryName);
    setViewMode('options');
  };

  // Go back to category view
  const handleBackToCategories = () => {
    setExpandedCategory(null);
    setViewMode('categories');
  };

  // Navigate to trends view
  const handleViewTrends = () => {
    setViewMode('trends');
  };

  // ===== RENDER =====
  return (
    <>
      {/* Inject CSS animations */}
      <style>{styles}</style>

      <div style={{ display: 'flex', height: '100vh', backgroundColor: '#f0f4f8', fontFamily: "'Segoe UI', -apple-system, sans-serif" }}>
      {/* Sidebar */}
      <div style={{
        width: sidebarCollapsed ? '60px' : '200px',
        backgroundColor: '#0d3b4c',
        color: 'white',
        transition: 'width 0.3s ease',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0
      }}>
        {/* Collapse Button */}
        <div
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          style={{ 
            padding: '12px 15px', 
            cursor: 'pointer', 
            borderBottom: '1px solid rgba(255,255,255,0.1)', 
            fontSize: '16px', 
            textAlign: sidebarCollapsed ? 'center' : 'right',
            transition: 'all 0.2s'
          }}
        >
          {sidebarCollapsed ? '▶' : '◀'}
        </div>

        {/* Logo */}
        <div style={{ padding: '20px 15px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#4fd1c5' }}>
            {sidebarCollapsed ? 'CL' : 'Clinical Lake'}
          </div>
        </div>
        
        {/* Nav Items */}
        <nav style={{ flex: 1, padding: '15px 0' }}>
          {[
            { id: 'lab', icon: '🧪', label: 'Lab Results' },
            { id: 'mri', icon: '🔬', label: 'MRI' },
            { id: 'ct', icon: '📷', label: 'CT Scan' },
            { id: 'other', icon: '📋', label: 'Other Reports' }
          ].map(item => (
            <div
              key={item.id}
              onClick={() => setActiveNav(item.id)}
              style={{
                padding: '12px 15px',
                cursor: 'pointer',
                backgroundColor: activeNav === item.id ? 'rgba(79,209,197,0.2)' : 'transparent',
                borderLeft: activeNav === item.id ? '3px solid #4fd1c5' : '3px solid transparent',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '13px',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ fontSize: '16px' }}>{item.icon}</span>
              {!sidebarCollapsed && <span>{item.label}</span>}
            </div>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header - Clean */}
        <header style={{
          backgroundColor: 'white',
          padding: '12px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #e0e0e0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
        }}>
          <div style={{ fontSize: '20px', fontWeight: '600', color: '#0d3b4c' }}>Clinical Lake</div>
          
          {/* Search Box with Type Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}>
            {/* Search Type Dropdown */}
            <select
              value={searchType}
              onChange={(e) => {
                setSearchType(e.target.value as 'UHID' | 'Test Name');
                setSearchQuery('');
                setTestSuggestions([]);
                setShowSearchDropdown(false);
              }}
              style={{
                padding: '10px 14px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                backgroundColor: '#f8f9fa',
                fontSize: '13px',
                fontWeight: '500',
                cursor: 'pointer',
                outline: 'none',
                color: '#333'
              }}
            >
              <option value="UHID">🔢 UHID</option>
              <option value="Test Name">🧪 Test Name</option>
            </select>
            
            {/* Search Input */}
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (searchType === 'Test Name') {
                    setShowSearchDropdown(true);
                  }
                }}
                onFocus={() => {
                  if (searchType === 'Test Name') {
                    setShowSearchDropdown(true);
                    if (searchQuery.length === 0) {
                      fetchAllTestNames();
                    }
                  }
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder={searchType === 'UHID' ? 'Enter UHID (e.g., 20975804)' : 'Type test name to search...'}
                style={{
                  width: '320px',
                  padding: '10px 44px 10px 14px',
                  border: '2px solid #e0e0e0',
                  borderRadius: '8px',
                  fontSize: '13px',
                  outline: 'none',
                  transition: 'border-color 0.2s'
                }}
                onMouseOver={(e) => (e.currentTarget.style.borderColor = '#4fd1c5')}
                onMouseOut={(e) => (e.currentTarget.style.borderColor = '#e0e0e0')}
              />
              <span
                onClick={handleSearch}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  cursor: 'pointer',
                  fontSize: '18px',
                  opacity: 0.7
                }}
              >🔍</span>
              
              {/* Test Name Suggestions Dropdown */}
              {showSearchDropdown && searchType === 'Test Name' && testSuggestions.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: 'calc(100% + 4px)',
                  left: 0,
                  right: 0,
                  backgroundColor: 'white',
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  zIndex: 1001,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
                }}>
                  {testSuggestions.map((test, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setSearchQuery(test);
                        setShowSearchDropdown(false);
                        setIsLoading(true);
                        handleTestSearch(test);
                      }}
                      style={{
                        padding: '12px 14px',
                        cursor: 'pointer',
                        fontSize: '13px',
                        borderBottom: idx < testSuggestions.length - 1 ? '1px solid #f0f0f0' : 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                      onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#f5f9fc')}
                      onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'white')}
                    >
                      <span style={{ color: '#4fd1c5' }}>🧪</span>
                      {test}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div style={{ flex: 1, overflow: 'auto', padding: '20px 24px' }}>
          {/* Patient Info Header - Only show for UHID search */}
          {patientInfo && searchResults && (
            <div style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              padding: '16px 20px',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '600', fontSize: '17px', color: '#1a1a1a' }}>{patientInfo.name}</div>
                <div style={{ fontSize: '13px', color: '#666', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <span style={{
                    backgroundColor: '#e8f5e9',
                    padding: '4px 12px',
                    borderRadius: '14px',
                    fontSize: '12px',
                    fontWeight: '500',
                    color: '#2e7d32'
                  }}>
                    UHID: {patientInfo.hisUhid || patientInfo.apexUhid}
                  </span>
                  <span>Age: <strong>{patientInfo.age}</strong> Years</span>
                  <span>Sex: <strong>{formatSex(patientInfo.sex)}</strong></span>
                </div>
              </div>
              <div style={{ textAlign: 'right', paddingLeft: '20px', borderLeft: '1px solid #eee' }}>
                <div style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Results</div>
                <div style={{ fontSize: '28px', fontWeight: '700', color: '#0d3b4c' }}>{totalResults}</div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div style={{
              backgroundColor: '#ffebee',
              color: '#c62828',
              padding: '14px 18px',
              borderRadius: '10px',
              marginBottom: '20px',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <span>⚠️</span> {error}
            </div>
          )}

          {/* Loading */}
          {isLoading && (
            <div style={{ 
              textAlign: 'center', 
              padding: '80px 40px', 
              color: '#666',
              backgroundColor: 'white',
              borderRadius: '12px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
            }}>
              <div style={{ fontSize: '48px', marginBottom: '16px', animation: 'pulse 1.5s infinite' }}>⏳</div>
              <div style={{ fontSize: '15px', fontWeight: '500' }}>Searching...</div>
            </div>
          )}

          {/* DRILL-DOWN VIEW: Category Cards or Expanded View */}
          {!isLoading && categoryCount > 0 && (
            <div style={{
              animation: 'fadeIn 0.4s ease-in-out'
            }}>
              {/* Breadcrumb / Back Navigation */}
              {viewMode !== 'categories' && (
                <div 
                  onClick={() => {
                    if (viewMode === 'date-parameters') {
                      setViewMode('test-dates');
                      setSelectedTestDate(null);
                    } else if (viewMode === 'test-dates' || viewMode === 'trends') {
                      setViewMode('options');
                    } else if (viewMode === 'options') {
                      handleBackToCategories();
                    }
                  }}
                  style={{ 
                    marginBottom: '20px', 
                    fontSize: '14px', 
                    color: '#4fd1c5',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 16px',
                    backgroundColor: 'white',
                    borderRadius: '8px',
                    border: '2px solid #4fd1c5',
                    transition: 'all 0.2s',
                    fontWeight: '600'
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
                  <span style={{ fontSize: '16px' }}>←</span> 
                  {viewMode === 'options' ? 'Back to Test Categories' : `Back to ${expandedCategory} Options`}
                </div>
              )}

              {/* Results Summary with HIS/Apex breakdown */}
              <div style={{ 
                marginBottom: '16px', 
                fontSize: '13px', 
                color: '#666',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                {expandedCategory ? (
                  <span>
                    <strong style={{ color: '#0d3b4c' }}>{expandedCategory}</strong> — {getUniqueParameterCount(groupedResults[expandedCategory] || [])} test parameters
                  </span>
                ) : (
                  <span>
                    <strong>{categoryCount}</strong> test {categoryCount === 1 ? 'category' : 'categories'} • <strong>{totalResults}</strong> total results
                  </span>
                )}
                
                {/* HIS/Apex Source Breakdown */}
                {searchResults && (
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <span style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      backgroundColor: '#e3f2fd',
                      color: '#1565c0',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}>
                      HIS: {searchResults.hisLabResults.length}
                    </span>
                    <span style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      backgroundColor: '#fff3e0',
                      color: '#e65100',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}>
                      Apex: {searchResults.apexLabResults.length}
                    </span>
                  </div>
                )}
              </div>
              
              {/* CATEGORY VIEW - Show test category cards */}
              {viewMode === 'categories' && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: '16px'
                }}>
                  {Object.entries(groupedResults).map(([testName, results], idx) => {
                    const uniqueParamCount = getUniqueParameterCount(results);
                    const hisCount = results.filter(r => r._source_index === 'HIS').length;
                    const apexCount = results.filter(r => r._source_index === 'APEX').length;
                    
                    return (
                    <div
                      key={idx}
                      onClick={() => handleCategoryClick(testName)}
                      style={{
                        backgroundColor: 'white',
                        borderRadius: '14px',
                        padding: '20px',
                        cursor: 'pointer',
                        boxShadow: '0 3px 10px rgba(0,0,0,0.08)',
                        border: '2px solid #f0f0f0',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        minHeight: '180px',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.borderColor = '#4fd1c5';
                        e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)';
                        e.currentTarget.style.boxShadow = '0 8px 20px rgba(79, 209, 197, 0.25)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.borderColor = '#f0f0f0';
                        e.currentTarget.style.transform = 'translateY(0) scale(1)';
                        e.currentTarget.style.boxShadow = '0 3px 10px rgba(0,0,0,0.08)';
                      }}
                    >
                      {/* Icon with gradient background */}
                      <div style={{ 
                        fontSize: '28px',
                        width: '52px',
                        height: '52px',
                        background: 'linear-gradient(135deg, #e8f5f3 0%, #d1f0eb 100%)',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 8px rgba(79, 209, 197, 0.15)'
                      }}>
                        ✅
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ 
                          fontWeight: '600', 
                          fontSize: '15px', 
                          color: '#0d3b4c',
                          marginBottom: '6px',
                          lineHeight: '1.4',
                          minHeight: '42px'
                        }}>
                          {testName}
                        </div>
                        <div style={{ 
                          fontSize: '13px', 
                          color: '#666',
                          marginBottom: '8px'
                        }}>
                          {uniqueParamCount} {uniqueParamCount === 1 ? 'parameter' : 'parameters'}
                        </div>
                        {/* HIS/Apex mini badges on category card */}
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {hisCount > 0 && (
                            <span style={{
                              fontSize: '11px',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              backgroundColor: '#e3f2fd',
                              color: '#1565c0',
                              fontWeight: '600'
                            }}>
                              HIS: {hisCount}
                            </span>
                          )}
                          {apexCount > 0 && (
                            <span style={{
                              fontSize: '11px',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              backgroundColor: '#fff3e0',
                              color: '#e65100',
                              fontWeight: '600'
                            }}>
                              Apex: {apexCount}
                            </span>
                          )}
                        </div>
                      </div>
                      <div style={{ 
                        marginTop: 'auto',
                        fontSize: '12px', 
                        color: '#4fd1c5',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontWeight: '500',
                        paddingTop: '10px',
                        borderTop: '1px solid #f5f5f5'
                      }}>
                        View details <span style={{ fontSize: '14px' }}>→</span>
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}

              {/* OPTIONS VIEW - Show "View Trends" and "Test Results" options */}
              {viewMode === 'options' && expandedCategory && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: '24px',
                  maxWidth: '800px',
                  margin: '0 auto'
                }}>
                  {/* View Trends Card */}
                  <div 
                    onClick={handleViewTrends}
                    style={{
                      backgroundColor: 'white',
                      borderRadius: '16px',
                      padding: '32px',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      border: '2px solid #f0f0f0',
                      transition: 'all 0.3s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '16px',
                      minHeight: '220px'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.borderColor = '#667eea';
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = '0 8px 20px rgba(102, 126, 234, 0.25)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.borderColor = '#f0f0f0';
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                    }}
                  >
                    <div style={{
                      width: '64px',
                      height: '64px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      borderRadius: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '32px'
                    }}>
                      📈
                    </div>
                    <div>
                      <h3 style={{
                        fontSize: '20px',
                        fontWeight: '600',
                        color: '#1a202c',
                        marginBottom: '8px'
                      }}>
                        View Trends
                      </h3>
                      <p style={{
                        fontSize: '14px',
                        color: '#718096',
                        lineHeight: '1.6'
                      }}>
                        Track clinical pattern changes for {expandedCategory} parameters over time. Essential for longitudinal care.
                      </p>
                    </div>
                    <div style={{
                      marginTop: 'auto',
                      paddingTop: '16px',
                      borderTop: '1px solid #e2e8f0'
                    }}>
                      <button style={{
                        backgroundColor: '#667eea',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '10px 20px',
                        fontSize: '14px',
                        fontWeight: '500',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        width: '100%',
                        justifyContent: 'center'
                      }}>
                        Analyze Patterns <span>→</span>
                      </button>
                    </div>
                  </div>

                  {/* Test Results Card */}
                  <div 
                    style={{
                      backgroundColor: 'white',
                      borderRadius: '16px',
                      padding: '32px',
                      cursor: 'default',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      border: '2px solid #f0f0f0',
                      transition: 'all 0.3s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '16px',
                      minHeight: '220px'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.borderColor = '#48bb78';
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = '0 8px 20px rgba(72, 187, 120, 0.25)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.borderColor = '#f0f0f0';
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                    }}
                  >
                    <div style={{
                      width: '64px',
                      height: '64px',
                      background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)',
                      borderRadius: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '32px'
                    }}>
                      📋
                    </div>
                    <div>
                      <h3 style={{
                        fontSize: '20px',
                        fontWeight: '600',
                        color: '#1a202c',
                        marginBottom: '8px'
                      }}>
                        Test Results
                      </h3>
                      <p style={{
                        fontSize: '14px',
                        color: '#718096',
                        lineHeight: '1.6'
                      }}>
                        Access individual test reports grouped by sample collection dates. View detailed parameter reports.
                      </p>
                    </div>
                    <div style={{
                      marginTop: 'auto',
                      paddingTop: '16px',
                      borderTop: '1px solid #e2e8f0'
                    }}>
                      <button 
                        onClick={() => setViewMode('test-dates')}
                        style={{
                        backgroundColor: '#48bb78',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '10px 20px',
                        fontSize: '14px',
                        fontWeight: '500',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        width: '100%',
                        justifyContent: 'center'
                      }}>
                        Browse Reports <span>→</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TRENDS VIEW - Show parameter trend cards with sparklines */}
              {viewMode === 'trends' && expandedCategory && groupedResults[expandedCategory] && (() => {
                // Group parameters by name to calculate trends - FILTER ONLY NUMERIC VALUES
                const parameterGroups: { [key: string]: LabResult[] } = {};
                groupedResults[expandedCategory].forEach(result => {
                  // FIX: Use getNormalizedNames helper to correctly extract parameter name (not parent test name)
                  const { paramName } = getNormalizedNames(result);
                  const value = result.Result || result.result || result.ResultValue || result.result_value || '';
                  
                  // Only include if value is numeric
                  const numValue = parseFloat(value);
                  if (!isNaN(numValue) && value !== '' && value !== null) {
                    if (!parameterGroups[paramName]) {
                      parameterGroups[paramName] = [];
                    }
                    parameterGroups[paramName].push(result);
                  }
                });

                // Helper to calculate trend percentage
                const calculateTrend = (results: LabResult[]): { percent: number; direction: 'up' | 'down' | 'stable' } => {
                  if (results.length < 2) return { percent: 0, direction: 'stable' };
                  const sorted = [...results].sort((a, b) => {
                    const dateA = new Date(a.ResultDatetime || a.result_datetime || a.SampleDateTime || a.sample_date_time || '').getTime();
                    const dateB = new Date(b.ResultDatetime || b.result_datetime || b.SampleDateTime || b.sample_date_time || '').getTime();
                    return dateA - dateB;
                  });
                  const first = parseFloat(sorted[0].Result || sorted[0].result || sorted[0].ResultValue || sorted[0].result_value || '0');
                  const last = parseFloat(sorted[sorted.length - 1].Result || sorted[sorted.length - 1].result || sorted[sorted.length - 1].ResultValue || sorted[sorted.length - 1].result_value || '0');
                  if (first === 0) return { percent: 0, direction: 'stable' };
                  const percent = ((last - first) / first) * 100;
                  return {
                    percent: Math.abs(percent),
                    direction: percent > 0 ? 'up' : percent < 0 ? 'down' : 'stable'
                  };
                };

                // Helper to determine if value is abnormal
                const isAbnormal = (result: LabResult): boolean => {
                  const refRange = result.ReferenceRange || result.reference_range || '';
                  const value = parseFloat(result.Result || result.result || result.ResultValue || result.result_value || '0');
                  if (!refRange || isNaN(value)) return false;
                  
                  // Parse reference range (e.g., "4.5-5.5" or "4000-10000")
                  const match = refRange.match(/(\d+\.?\d*)\s*-\s*(\d+\.?\d*)/);
                  if (match) {
                    const min = parseFloat(match[1]);
                    const max = parseFloat(match[2]);
                    return value < min || value > max;
                  }
                  return false;
                };

                return (
                  <div>
                    {/* Trends Header */}
                    <div style={{
                      backgroundColor: 'white',
                      borderRadius: '14px',
                      padding: '20px 24px',
                      marginBottom: '20px',
                      boxShadow: '0 3px 12px rgba(0,0,0,0.08)',
                      border: '2px solid #667eea',
                      background: 'linear-gradient(135deg, #ffffff 0%, #f7fafc 100%)'
                    }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        marginBottom: '12px'
                      }}>
                        <div style={{
                          fontSize: '28px',
                          width: '52px',
                          height: '52px',
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          borderRadius: '14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
                        }}>
                          📈
                        </div>
                        <div style={{ flex: 1 }}>
                          <h2 style={{
                            fontSize: '22px',
                            fontWeight: '700',
                            color: '#1a202c',
                            margin: '0 0 4px 0'
                          }}>
                            {expandedCategory} Trends
                          </h2>
                          <p style={{
                            fontSize: '14px',
                            color: '#718096',
                            margin: 0
                          }}>
                            Longitudinal Clinical Progress - Monitoring clinical markers for {expandedCategory}
                          </p>
                        </div>
                      </div>
                      
                      {/* Search Box */}
                      <div style={{ marginTop: '16px' }}>
                        <input
                          type="text"
                          placeholder="Search markers..."
                          style={{
                            width: '100%',
                            padding: '10px 16px',
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px',
                            fontSize: '14px',
                            outline: 'none'
                          }}
                        />
                      </div>
                    </div>

                    {/* Trend History Cards Grid */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                      gap: '20px'
                    }}>
                      {Object.entries(parameterGroups)
                        // Sort to show abnormal values first
                        .sort(([, resultsA], [, resultsB]) => {
                          const latestA = resultsA[0];
                          const latestB = resultsB[0];
                          const abnormalA = isAbnormal(latestA);
                          const abnormalB = isAbnormal(latestB);
                          if (abnormalA && !abnormalB) return -1;
                          if (!abnormalA && abnormalB) return 1;
                          return 0;
                        })
                        .map(([paramName, results], idx) => {
                        if (results.length === 0) return null;
                        
                        const sortedResults = [...results].sort((a, b) => {
                          const dateA = new Date(a.ResultDatetime || a.result_datetime || a.SampleDateTime || a.sample_date_time || '').getTime();
                          const dateB = new Date(b.ResultDatetime || b.result_datetime || b.SampleDateTime || b.sample_date_time || '').getTime();
                          return dateA - dateB; // Ascending order (oldest first)
                        });
                        const latestResult = sortedResults[sortedResults.length - 1]; // Last item is newest
                        
                        const currentValue = latestResult.Result || latestResult.result || latestResult.ResultValue || latestResult.result_value || '-';
                        const unit = latestResult.UnitName || latestResult.unit_name || latestResult.Units || latestResult.units || '';
                        const refRange = latestResult.ReferenceRange || latestResult.reference_range || '';
                        const trend = calculateTrend(results);
                        const abnormal = isAbnormal(latestResult);
                        
                        return (
                          <div
                            key={idx}
                            style={{
                              backgroundColor: 'white',
                              borderRadius: '16px',
                              padding: '24px',
                              boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                              border: abnormal ? '2px solid #fc8181' : '2px solid #e2e8f0',
                              transition: 'all 0.3s ease',
                              position: 'relative',
                              overflow: 'hidden'
                            }}
                          >
                            {/* Status Stripe */}
                            <div style={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              right: 0,
                              height: '4px',
                              background: abnormal 
                                ? 'linear-gradient(90deg, #fc8181 0%, #f56565 100%)'
                                : 'linear-gradient(90deg, #48bb78 0%, #38a169 100%)'
                            }} />
                            {/* Parameter Header */}
                            <div style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              marginBottom: '12px'
                            }}>
                              <h3 style={{
                                fontSize: '13px',
                                fontWeight: '700',
                                color: '#2d3748',
                                margin: 0,
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px'
                              }}>
                                {paramName}
                              </h3>
                              {trend.direction !== 'stable' && (
                                <div style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                  backgroundColor: trend.direction === 'up' ? '#fed7d7' : '#c6f6d5',
                                  fontSize: '11px',
                                  fontWeight: '600',
                                  color: trend.direction === 'up' ? '#c53030' : '#2f855a'
                                }}>
                                  {trend.direction === 'up' ? '↑' : '↓'} {trend.percent.toFixed(1)}%
                                </div>
                              )}
                            </div>

                            {/* Current Value */}
                            <div style={{ marginBottom: '8px' }}>
                              <div style={{
                                fontSize: '28px',
                                fontWeight: '700',
                                color: abnormal ? '#c53030' : '#2d3748',
                                display: 'flex',
                                alignItems: 'baseline',
                                gap: '6px'
                              }}>
                                {currentValue}
                                <span style={{
                                  fontSize: '14px',
                                  fontWeight: '400',
                                  color: '#718096'
                                }}>
                                  {unit}
                                </span>
                              </div>
                            </div>

                            {/* Status Badge */}
                            <div style={{ marginBottom: '12px' }}>
                              <span style={{
                                padding: '4px 12px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: '600',
                                backgroundColor: abnormal ? '#fed7d7' : '#c6f6d5',
                                color: abnormal ? '#c53030' : '#2f855a'
                              }}>
                                {abnormal ? 'HIGH' : 'NORMAL'}
                              </span>
                            </div>

                            {/* Reference Range */}
                            <div style={{
                              fontSize: '12px',
                              color: '#718096',
                              marginBottom: '16px'
                            }}>
                              REF RANGE: {refRange || 'N/A'}
                            </div>

                            {/* Simplified Mini Line Chart with Hover */}
                            <div style={{
                              height: '60px',
                              position: 'relative',
                              marginBottom: '12px',
                              backgroundColor: '#f7fafc',
                              borderRadius: '8px',
                              padding: '8px',
                              overflow: 'hidden'
                            }}>
                              {(() => {
                                const dataPoints = sortedResults; // Show all data points
                                if (dataPoints.length === 0) return null;
                                
                                const values = dataPoints.map(r => parseFloat(r.Result || r.result || r.ResultValue || r.result_value || '0'));
                                const maxVal = Math.max(...values);
                                const minVal = Math.min(...values);
                                const range = maxVal - minVal || 1;
                                
                                return (
                                  <svg 
                                    viewBox="0 0 100 44" 
                                    style={{ 
                                      width: '100%', 
                                      height: '100%'
                                    }}
                                    preserveAspectRatio="none"
                                  >
                                    {/* Simple line path */}
                                    <polyline
                                      points={dataPoints.map((r, i) => {
                                        const val = parseFloat(r.Result || r.result || r.ResultValue || r.result_value || '0');
                                        const x = (i / (dataPoints.length - 1 || 1)) * 100;
                                        const y = 44 - (((val - minVal) / range) * 44);
                                        return `${x},${y}`;
                                      }).join(' ')}
                                      fill="none"
                                      stroke={abnormal ? '#fc8181' : '#48bb78'}
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      vectorEffect="non-scaling-stroke"
                                    />
                                    
                                    {/* Interactive data points with hover */}
                                    {dataPoints.map((r, i) => {
                                      const val = parseFloat(r.Result || r.result || r.ResultValue || r.result_value || '0');
                                      const x = (i / (dataPoints.length - 1 || 1)) * 100;
                                      const y = 44 - (((val - minVal) / range) * 44);
                                      const pointDate = formatDate(r.ResultDatetime || r.result_datetime || r.SampleDateTime || r.sample_date_time);
                                      
                                      return (
                                        <g key={i}>
                                          {/* Larger invisible hitbox for easier hovering */}
                                          <circle
                                            cx={x}
                                            cy={y}
                                            r="8"
                                            fill="transparent"
                                            style={{ cursor: 'pointer' }}
                                          >
                                            <title>{`${val} ${unit}\n${pointDate}`}</title>
                                          </circle>
                                          {/* Visible point */}
                                          <circle
                                            cx={x}
                                            cy={y}
                                            r="2.5"
                                            fill={abnormal ? '#fc8181' : '#48bb78'}
                                            style={{ 
                                              cursor: 'pointer',
                                              transition: 'all 0.2s ease'
                                            }}
                                          >
                                            <title>{`${val} ${unit}\n${pointDate}`}</title>
                                          </circle>
                                        </g>
                                      );
                                    })}
                                  </svg>
                                );
                              })()}
                            </div>

                            {/* Timeline dates */}
                            <div style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '11px',
                              color: '#a0aec0',
                              paddingTop: '8px',
                              borderTop: '1px solid #e2e8f0'
                            }}>
                              <span>
                                {sortedResults.length > 0 ? formatDate(sortedResults[0].ResultDatetime || sortedResults[0].result_datetime || sortedResults[0].SampleDateTime || sortedResults[0].sample_date_time) : ''}
                              </span>
                              <span>{sortedResults.length} test{sortedResults.length !== 1 ? 's' : ''}</span>
                              <span>
                                {formatDate(latestResult.ResultDatetime || latestResult.result_datetime || latestResult.SampleDateTime || latestResult.sample_date_time)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* TEST DATES VIEW - Show CBP tests grouped by date */}
              {viewMode === 'test-dates' && expandedCategory && groupedResults[expandedCategory] && (() => {
                // Group results by date (extract just the date part, ignore time)
                const resultsByDate: { [date: string]: LabResult[] } = {};
                groupedResults[expandedCategory].forEach(result => {
                  const datetime = result.result_datetime || result.ResultDatetime || result.sample_date_time || result.SampleDateTime;
                  if (!datetime) return;
                  
                  // Extract just the date part and normalize to YYYY-MM-DD
                  let dateStr = datetime;
                  if (dateStr.includes(' ')) {
                    dateStr = dateStr.split(' ')[0];
                  }
                  if (dateStr.includes('T')) {
                    dateStr = dateStr.split('T')[0];
                  }
                  
                  // Parse and normalize the date
                  const parsedDate = new Date(dateStr);
                  if (!isNaN(parsedDate.getTime())) {
                    const normalizedDate = parsedDate.toISOString().split('T')[0];
                    
                    if (!resultsByDate[normalizedDate]) {
                      resultsByDate[normalizedDate] = [];
                    }
                    resultsByDate[normalizedDate].push(result);
                  }
                });

                const sortedDates = Object.keys(resultsByDate).sort((a, b) => {
                  const dateA = new Date(a).getTime();
                  const dateB = new Date(b).getTime();
                  return dateB - dateA; // Most recent first
                });

                return (
                  <div>
                    {/* Header */}
                    <div style={{
                      backgroundColor: 'white',
                      borderRadius: '14px',
                      padding: '24px',
                      marginBottom: '24px',
                      boxShadow: '0 3px 12px rgba(0,0,0,0.08)',
                      borderLeft: '4px solid #4299e1'
                    }}>
                      <h2 style={{
                        fontSize: '24px',
                        fontWeight: '700',
                        color: '#2d3748',
                        margin: '0 0 8px 0'
                      }}>
                        {expandedCategory} Test Reports
                      </h2>
                      <p style={{
                        fontSize: '14px',
                        color: '#718096',
                        margin: 0
                      }}>
                        Select a test date to view detailed parameter results
                      </p>
                    </div>

                    {/* Date Cards Grid */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                      gap: '20px'
                    }}>
                      {sortedDates.map((date, index) => {
                        const tests = resultsByDate[date];
                        const paramCount = tests.length;
                        const sourceSystem = tests[0]?.source_system || tests[0]?.SourceSystem || 'HIS';
                        
                        return (
                          <div
                            key={index}
                            onClick={() => {
                              setSelectedTestDate(date);
                              setViewMode('date-parameters');
                            }}
                            style={{
                              backgroundColor: 'white',
                              borderRadius: '12px',
                              padding: '20px',
                              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease',
                              border: '2px solid transparent',
                              position: 'relative',
                              overflow: 'hidden'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'translateY(-4px)';
                              e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.12)';
                              e.currentTarget.style.borderColor = '#4299e1';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'translateY(0)';
                              e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
                              e.currentTarget.style.borderColor = 'transparent';
                            }}
                          >
                            {/* Source Badge */}
                            <div style={{
                              position: 'absolute',
                              top: '12px',
                              right: '12px',
                              backgroundColor: '#4299e1',
                              color: 'white',
                              padding: '4px 10px',
                              borderRadius: '12px',
                              fontSize: '11px',
                              fontWeight: '600'
                            }}>
                              {sourceSystem}
                            </div>

                            {/* Category Badge */}
                            <div style={{
                              display: 'inline-block',
                              backgroundColor: '#edf2f7',
                              color: '#4a5568',
                              padding: '4px 12px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: '600',
                              marginBottom: '12px',
                              textTransform: 'uppercase',
                              letterSpacing: '0.5px'
                            }}>
                              {expandedCategory}
                            </div>

                            {/* Date */}
                            <div style={{
                              fontSize: '20px',
                              fontWeight: '700',
                              color: '#2d3748',
                              marginBottom: '8px'
                            }}>
                              {new Date(date).toLocaleDateString('en-US', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </div>

                            {/* Test Info */}
                            <div style={{
                              fontSize: '13px',
                              color: '#718096',
                              marginBottom: '16px'
                            }}>
                              {paramCount} parameter{paramCount !== 1 ? 's' : ''} tested
                            </div>

                            {/* View Button */}
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              color: '#4299e1',
                              fontSize: '14px',
                              fontWeight: '600'
                            }}>
                              View Results
                              <span>→</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* DATE PARAMETERS VIEW - Show all parameters for a specific date's test */}
              {viewMode === 'date-parameters' && expandedCategory && selectedTestDate && groupedResults[expandedCategory] && (() => {
                // Filter results for the selected date
                const dateResults = groupedResults[expandedCategory].filter(result => {
                  const datetime = result.result_datetime || result.ResultDatetime || result.sample_date_time || result.SampleDateTime;
                  if (!datetime) return false;
                  
                  // Extract just the date part and normalize to YYYY-MM-DD
                  let dateStr = datetime;
                  if (dateStr.includes(' ')) {
                    dateStr = dateStr.split(' ')[0];
                  }
                  if (dateStr.includes('T')) {
                    dateStr = dateStr.split('T')[0];
                  }
                  
                  // Parse and normalize the date
                  const parsedDate = new Date(dateStr);
                  if (!isNaN(parsedDate.getTime())) {
                    const normalizedDate = parsedDate.toISOString().split('T')[0];
                    return normalizedDate === selectedTestDate;
                  }
                  return false;
                });

                console.log('Date Parameters View:', {
                  expandedCategory,
                  selectedTestDate,
                  totalResults: groupedResults[expandedCategory]?.length,
                  filteredResults: dateResults.length,
                  sampleData: groupedResults[expandedCategory]?.slice(0, 2)
                });

                return (
                  <div>
                    {/* Header */}
                    <div style={{
                      backgroundColor: 'white',
                      borderRadius: '14px',
                      padding: '24px',
                      marginBottom: '24px',
                      boxShadow: '0 3px 12px rgba(0,0,0,0.08)',
                      borderLeft: '4px solid #48bb78'
                    }}>
                      <h2 style={{
                        fontSize: '24px',
                        fontWeight: '700',
                        color: '#2d3748',
                        margin: '0 0 8px 0'
                      }}>
                        {expandedCategory} - {new Date(selectedTestDate).toLocaleDateString('en-US', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </h2>
                      <p style={{
                        fontSize: '14px',
                        color: '#718096',
                        margin: 0
                      }}>
                        Complete parameter results for this test
                      </p>
                    </div>

                    {/* Parameters Grid - Card Format matching reference */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                      gap: '16px'
                    }}>
                      {dateResults.map((result, index) => {
                        // FIX: Use getNormalizedNames helper to correctly extract parameter name
                        // This handles cases where item_name contains parent test (CBP) and parameter_name contains actual parameter (WBC, RBC, etc.)
                        const { paramName: extractedParamName } = getNormalizedNames(result);
                        
                        // Use the correctly extracted parameter name from getNormalizedNames
                        // Falls back to 'Test Parameter' if extraction fails
                        const paramName = extractedParamName || 'Test Parameter';
                        
                        const resultValue = result.Result || result.result || result.ResultValue || result.result_value || result.PARAMETERVALUE || '-';
                        const unit = result.unit_name || result.UnitName || result.units || result.UNITS || '';
                        const refRange = result.reference_range || result.ReferenceRange || result.REFERENCERANGE || '-';
                        const sourceSystem = result._source_index || result.source_system || result.SourceSystem || 'HIS';
                        const rawDate = result.result_datetime || result.ResultDatetime || result.sample_date_time || result.SampleDateTime || result.TestDate || result.COLLECTIONDATE || '';
                        const testDate = rawDate ? new Date(rawDate).toLocaleDateString('en-US', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        }) : 'Invalid Date';

                        return (
                          <div
                            key={index}
                            style={{
                              backgroundColor: 'white',
                              border: '1px solid #e2e8f0',
                              borderRadius: '12px',
                              padding: '16px',
                              boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                              position: 'relative'
                            }}
                          >
                            {/* Header with Category and Source Badge */}
                            <div style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              marginBottom: '12px'
                            }}>
                              <div style={{
                                fontSize: '11px',
                                color: '#718096',
                                fontWeight: '600',
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px'
                              }}>
                                {expandedCategory}
                              </div>
                              <div style={{
                                backgroundColor: '#4299e1',
                                color: 'white',
                                padding: '3px 8px',
                                borderRadius: '10px',
                                fontSize: '10px',
                                fontWeight: '600'
                              }}>
                                {sourceSystem}
                              </div>
                            </div>

                            {/* Parameter Name */}
                            <h3 style={{
                              fontSize: '16px',
                              fontWeight: '700',
                              color: '#2d3748',
                              margin: '0 0 16px 0',
                              lineHeight: '1.3'
                            }}>
                              {paramName}
                            </h3>

                            {/* Result Value */}
                            <div style={{
                              marginBottom: '12px'
                            }}>
                              <div style={{
                                fontSize: '12px',
                                color: '#718096',
                                marginBottom: '4px'
                              }}>
                                Result:
                              </div>
                              <div style={{
                                fontSize: '24px',
                                fontWeight: '700',
                                color: '#2d3748'
                              }}>
                                {resultValue} <span style={{ fontSize: '14px', color: '#718096' }}>{unit}</span>
                              </div>
                            </div>

                            {/* Reference Range */}
                            <div style={{
                              marginBottom: '12px'
                            }}>
                              <div style={{
                                fontSize: '12px',
                                color: '#718096',
                                marginBottom: '4px'
                              }}>
                                Reference:
                              </div>
                              <div style={{
                                fontSize: '14px',
                                color: '#4a5568'
                              }}>
                                {refRange}
                              </div>
                            </div>

                            {/* Date */}
                            <div style={{
                              paddingTop: '12px',
                              borderTop: '1px solid #e2e8f0'
                            }}>
                              <div style={{
                                fontSize: '12px',
                                color: '#718096',
                                marginBottom: '4px'
                              }}>
                                Date:
                              </div>
                              <div style={{
                                fontSize: '14px',
                                color: '#4a5568',
                                fontWeight: '500'
                              }}>
                                {testDate}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* No Results - Empty State */}
          {!isLoading && categoryCount === 0 && !error && (
            <div style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              padding: '80px 40px',
              textAlign: 'center',
              color: '#888',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
            }}>
              <div style={{ fontSize: '56px', marginBottom: '20px' }}>🔬</div>
              <div style={{ fontSize: '20px', marginBottom: '10px', color: '#333', fontWeight: '600' }}>
                Search for Lab Results
              </div>
              <div style={{ fontSize: '14px', color: '#666', maxWidth: '400px', margin: '0 auto', lineHeight: '1.6' }}>
                Select <strong>UHID</strong> to search by patient ID, or <strong>Test Name</strong> to find specific tests
              </div>
            </div>
          )}
        </div>
      </div>
      </div>

      {/* Click outside to close dropdown */}
      {showSearchDropdown && (
        <div 
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000 }}
          onClick={() => setShowSearchDropdown(false)}
        ></div>
      )}
    </>
  );
};

export default LabDashboard;
