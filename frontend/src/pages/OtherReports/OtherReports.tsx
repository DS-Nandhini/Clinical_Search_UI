import { Sidebar } from '@components/layout';
import { useState } from 'react';
import { FileText } from 'lucide-react';

/**
 * Other Reports Page
 */
export const OtherReports = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen bg-secondary-50">
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl p-6">
          <h1 className="mb-6 text-3xl font-bold text-secondary-900">Other Reports</h1>

          <div className="rounded-lg border border-secondary-200 bg-white p-12 text-center">
            <FileText className="mx-auto h-16 w-16 text-secondary-300" />
            <h3 className="mt-4 text-lg font-semibold text-secondary-900">Other Reports Module</h3>
            <p className="mt-2 text-sm text-secondary-600">
              This feature will display various medical reports and documents.
            </p>
            <p className="mt-1 text-xs text-secondary-500">Coming soon...</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OtherReports;
