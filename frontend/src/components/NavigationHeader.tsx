import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Database, Sparkles } from 'lucide-react';

/**
 * Navigation Header Component
 * Provides navigation between UHID Search and Advanced Search screens
 */
export const NavigationHeader = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const isUHIDSearch = location.pathname === '/' || location.pathname === '/uhid-search';
  const isAdvancedSearch = location.pathname === '/advanced-search';

  return (
    <div className="bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-[1600px] mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo/Brand */}
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg shadow-md">
              <Database className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Clinical Data Lake</h1>
              <p className="text-sm text-slate-600">Lab Query Report System</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex gap-2 bg-slate-100 p-1.5 rounded-lg">
            <button
              onClick={() => navigate('/uhid-search')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-medium transition-all ${
                isUHIDSearch
                  ? 'bg-white text-blue-700 shadow-md'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Search className="w-5 h-5" />
              UHID Search
            </button>

            <button
              onClick={() => navigate('/advanced-search')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-medium transition-all ${
                isAdvancedSearch
                  ? 'bg-white text-cyan-700 shadow-md'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Sparkles className="w-5 h-5" />
              Advanced Search
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NavigationHeader;
