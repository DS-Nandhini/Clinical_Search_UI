import { useState } from 'react';
import {
  Search,
  FlaskConical,
  User,
  Brain,
  Scan,
  FileText,
  ChevronLeft,
  CircleUserRound,
  Hash,
  ArrowUpDown,
  Funnel,
  CircleAlert,
} from 'lucide-react';
import axios from 'axios';

// API Base URL - Flask backend (use environment variable or fallback to localhost)
const API_BASE_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:5001'}/api`;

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
}

interface SearchParams {
  uhid?: string;
  patient_name?: string;
  test_id?: string;
  test_name?: string;
  parameter_id?: string;
  parameter_name?: string;
  date_from?: string;
  date_to?: string;
}

export const Dashboard = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalUhid, setGlobalUhid] = useState('');
  const [searchParams, setSearchParams] = useState<SearchParams>({});
  const [results, setResults] = useState<LabResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<LabResult | null>(null);

  // Fetch lab results
  const fetchLabResults = async (params: SearchParams) => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
      });

      const response = await axios.get(`${API_BASE_URL}/lab/search?${queryParams}`);
      setResults(response.data.results || []);

      // Set selected patient if results exist
      if (response.data.results && response.data.results.length > 0) {
        setSelectedPatient(response.data.results[0]);
      }
    } catch (error) {
      console.error('Error fetching lab results:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  // Handle global UHID search
  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (globalUhid.trim()) {
      const params = { uhid: globalUhid.trim() };
      setSearchParams(params);
      fetchLabResults(params);
    }
  };

  // Get result status color
  const getResultColor = (normal: string, result: string) => {
    if (normal === 'N') {
      return 'text-slate-700';
    } else if (normal === 'H' || normal === 'L') {
      return 'bg-red-100 text-red-700';
    } else if (result && result !== '') {
      return 'bg-amber-100 text-amber-700';
    }
    return 'text-slate-700';
  };

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Sidebar */}
      <div
        className={`bg-slate-900 text-white flex flex-col transition-all duration-300 h-screen sticky top-0 ${sidebarCollapsed ? 'w-16' : 'w-64'}`}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-center border-b border-slate-700">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2">
              <FlaskConical className="text-teal-400" size={24} />
              <span className="font-bold text-xl tracking-wide">MediCore</span>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-6 px-2 space-y-2">
          <button className="w-full flex items-center gap-3 px-3 py-3 rounded-md bg-teal-600 text-white transition-colors">
            <FlaskConical size={20} />
            {!sidebarCollapsed && <span className="font-medium text-sm">Lab Results</span>}
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-3 rounded-md text-slate-400 hover:bg-slate-800 hover:text-white transition-colors">
            <User size={20} />
            {!sidebarCollapsed && <span className="font-medium text-sm">Demographics</span>}
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-3 rounded-md text-slate-400 hover:bg-slate-800 hover:text-white transition-colors">
            <Brain size={20} />
            {!sidebarCollapsed && <span className="font-medium text-sm">MRI</span>}
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-3 rounded-md text-slate-400 hover:bg-slate-800 hover:text-white transition-colors">
            <Scan size={20} />
            {!sidebarCollapsed && <span className="font-medium text-sm">CT Scan</span>}
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-3 rounded-md text-slate-400 hover:bg-slate-800 hover:text-white transition-colors">
            <FileText size={20} />
            {!sidebarCollapsed && <span className="font-medium text-sm">Other Reports</span>}
          </button>
        </nav>

        {/* Collapse Button */}
        <div className="p-4 border-t border-slate-700">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full flex items-center justify-center p-2 rounded-md hover:bg-slate-800 text-slate-400 transition-colors"
          >
            <div className="flex items-center gap-2">
              <ChevronLeft size={20} className={sidebarCollapsed ? 'rotate-180' : ''} />
              {!sidebarCollapsed && <span className="text-sm">Collapse</span>}
            </div>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Header with Global Search */}
        <div className="bg-white h-16 border-b border-slate-200 flex items-center px-6 justify-between sticky top-0 z-20">
          <form onSubmit={handleGlobalSearch} className="flex-1 max-w-2xl relative">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400"
              size={20}
            />
            <input
              type="text"
              value={globalUhid}
              onChange={(e) => setGlobalUhid(e.target.value)}
              placeholder="Search by Patient UHID (e.g., UHID-1001)"
              className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
            />
          </form>

          <div className="flex items-center gap-4 ml-4">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-bold text-slate-800">Dr. Alexander Fleming</div>
              <div className="text-xs text-slate-500">Senior Pathologist</div>
            </div>
            <div className="h-10 w-10 bg-teal-600 rounded-full flex items-center justify-center text-white font-bold">
              AF
            </div>
          </div>
        </div>

        {/* Patient Header Section */}
        {selectedPatient && (
          <div className="bg-white border-b border-slate-200 shadow-sm px-6 py-3 sticky top-16 z-10 flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Dashboard
                </span>
                <h2 className="text-lg font-bold text-slate-800">Lab Results Dashboard</h2>
              </div>

              <div className="h-8 w-px bg-slate-200 mx-2"></div>

              <div className="flex items-center gap-3">
                <div className="bg-teal-50 p-2 rounded-full">
                  <CircleUserRound className="text-teal-600" size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-lg">
                      {selectedPatient.patient_name}
                    </span>
                    <span className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full font-medium border border-slate-200">
                      {selectedPatient.uhid}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-slate-500">
                    <span>{selectedPatient.age} Years</span>
                    <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                    <span>{selectedPatient.sex}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="animate-fade-in">
            {/* Patient Demographics */}
            {selectedPatient && (
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <User className="text-teal-600" size={20} />
                  Patient Demographics
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                      <User size={16} /> Full Name
                    </span>
                    <span className="text-slate-800 font-semibold">
                      {selectedPatient.patient_name}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                      <Hash size={16} /> UHID
                    </span>
                    <span className="text-slate-800 font-semibold">{selectedPatient.uhid}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                      <User size={16} /> Age / Sex
                    </span>
                    <span className="text-slate-800 font-semibold">
                      {selectedPatient.age} Y / {selectedPatient.sex}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                      <FileText size={16} /> Episode Type
                    </span>
                    <span className="text-slate-800 font-semibold">
                      {selectedPatient.episode_type || 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Search Criteria */}
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-lg shadow-sm border border-slate-200">
                <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-4 flex items-center gap-2">
                  <Search size={16} /> Search Criteria
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-slate-500 mb-1">
                      Patient Name
                    </label>
                    <input
                      type="text"
                      value={searchParams.patient_name || ''}
                      placeholder="Enter name"
                      className="border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      onChange={(e) =>
                        setSearchParams({ ...searchParams, patient_name: e.target.value })
                      }
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-slate-500 mb-1">Test ID</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={searchParams.test_id || ''}
                        placeholder="Ex: TST-001"
                        className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 pl-8"
                        onChange={(e) =>
                          setSearchParams({ ...searchParams, test_id: e.target.value })
                        }
                      />
                      <Search className="absolute left-2.5 top-2.5 text-slate-400" size={14} />
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-slate-500 mb-1">Test Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={searchParams.test_name || ''}
                        placeholder="Ex: Lipid"
                        className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 pl-8"
                        onChange={(e) =>
                          setSearchParams({ ...searchParams, test_name: e.target.value })
                        }
                      />
                      <Search className="absolute left-2.5 top-2.5 text-slate-400" size={14} />
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-slate-500 mb-1">Param ID</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={searchParams.parameter_id || ''}
                        placeholder="Ex: PAR-001"
                        className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 pl-8"
                        onChange={(e) =>
                          setSearchParams({ ...searchParams, parameter_id: e.target.value })
                        }
                      />
                      <Search className="absolute left-2.5 top-2.5 text-slate-400" size={14} />
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-slate-500 mb-1">Param Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={searchParams.parameter_name || ''}
                        placeholder="Ex: Cholesterol"
                        className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 pl-8"
                        onChange={(e) =>
                          setSearchParams({ ...searchParams, parameter_name: e.target.value })
                        }
                      />
                      <Search className="absolute left-2.5 top-2.5 text-slate-400" size={14} />
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <label className="text-xs font-semibold text-slate-500 mb-1">Date</label>
                    <input
                      type="date"
                      value={searchParams.date_from || ''}
                      className="border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      onChange={(e) =>
                        setSearchParams({ ...searchParams, date_from: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <button
                    onClick={() => fetchLabResults(searchParams)}
                    className="bg-teal-600 text-white px-6 py-2 rounded-md hover:bg-teal-700 transition-colors font-medium text-sm flex items-center gap-2"
                  >
                    <Search size={16} />
                    Search
                  </button>
                </div>
              </div>

              {/* Lab Reports Table */}
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 flex flex-col">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-lg">
                  <h3 className="font-bold text-slate-700">Lab Reports</h3>
                  <div className="text-sm font-medium text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-sm">
                    Showing {results.length} results
                  </div>
                </div>

                <div className="overflow-x-auto custom-scrollbar">
                  {loading ? (
                    <div className="p-8 text-center text-slate-500">Loading...</div>
                  ) : results.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">
                      No results found. Try searching by UHID.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                          <th className="p-4 border-b border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors group select-none min-w-[140px]">
                            <div className="flex items-center justify-between">
                              <span>Test ID</span>
                              <div className="flex items-center gap-1">
                                <Funnel
                                  className="text-slate-400 opacity-50 group-hover:opacity-100 transition-opacity"
                                  size={12}
                                />
                                <ArrowUpDown className="text-slate-300" size={14} />
                              </div>
                            </div>
                          </th>
                          <th className="p-4 border-b border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors group select-none min-w-[140px]">
                            <div className="flex items-center justify-between">
                              <span>Test Name</span>
                              <div className="flex items-center gap-1">
                                <Funnel
                                  className="text-slate-400 opacity-50 group-hover:opacity-100 transition-opacity"
                                  size={12}
                                />
                                <ArrowUpDown className="text-slate-300" size={14} />
                              </div>
                            </div>
                          </th>
                          <th className="p-4 border-b border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors group select-none min-w-[140px]">
                            <div className="flex items-center justify-between">
                              <span>Param ID</span>
                              <div className="flex items-center gap-1">
                                <Funnel
                                  className="text-slate-400 opacity-50 group-hover:opacity-100 transition-opacity"
                                  size={12}
                                />
                                <ArrowUpDown className="text-slate-300" size={14} />
                              </div>
                            </div>
                          </th>
                          <th className="p-4 border-b border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors group select-none min-w-[140px]">
                            <div className="flex items-center justify-between">
                              <span>Param Name</span>
                              <div className="flex items-center gap-1">
                                <Funnel
                                  className="text-slate-400 opacity-50 group-hover:opacity-100 transition-opacity"
                                  size={12}
                                />
                                <ArrowUpDown className="text-slate-300" size={14} />
                              </div>
                            </div>
                          </th>
                          <th className="p-4 border-b border-slate-200 min-w-[120px]">Result</th>
                          <th className="p-4 border-b border-slate-200">Unit</th>
                          <th className="p-4 border-b border-slate-200">Ref. Range</th>
                          <th className="p-4 border-b border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors group select-none min-w-[140px]">
                            <div className="flex items-center justify-between">
                              <span>Date</span>
                              <div className="flex items-center gap-1">
                                <Funnel
                                  className="text-slate-400 opacity-50 group-hover:opacity-100 transition-opacity"
                                  size={12}
                                />
                                <ArrowUpDown className="text-slate-300" size={14} />
                              </div>
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="text-sm text-slate-700 divide-y divide-slate-100">
                        {results.map((result, index) => (
                          <tr key={index} className="hover:bg-slate-50 transition-colors">
                            <td className="p-4 font-medium text-slate-900">{result.item_id}</td>
                            <td className="p-4">{result.item_name}</td>
                            <td className="p-4 text-slate-500">{result.parameter_id}</td>
                            <td className="p-4 font-medium">{result.parameter_name}</td>
                            <td className="p-4">
                              <span
                                className={`font-bold px-2 py-1 rounded text-xs ${getResultColor(result.normal, result.result)}`}
                              >
                                {result.result}
                                {(result.normal === 'H' || result.normal === 'L') && (
                                  <CircleAlert className="inline ml-1 mb-0.5" size={12} />
                                )}
                              </span>
                            </td>
                            <td className="p-4 text-slate-500">{result.unit_name}</td>
                            <td className="p-4 text-slate-500">{result.reference_range}</td>
                            <td className="p-4 whitespace-nowrap text-slate-500">
                              {result.result_datetime}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
