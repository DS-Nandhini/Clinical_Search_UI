import { useState } from 'react';
import { Filter, ArrowUpDown, Download } from 'lucide-react';
import type { LabResult } from '@/types/api';

interface LabResultsTableProps {
  results: LabResult[];
  isLoading?: boolean;
  onExport?: () => void;
}

type SortField = keyof LabResult;
type SortOrder = 'asc' | 'desc';

/**
 * Lab Results Table Component
 * Displays lab test results with sorting and filtering
 */
export const LabResultsTable = ({ results, isLoading, onExport }: LabResultsTableProps) => {
  const [sortField, setSortField] = useState<SortField>('result_datetime');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [filters, setFilters] = useState<Record<string, string>>({});

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const sortedResults = [...results].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];

    if (aValue === bValue) return 0;

    const comparison = aValue > bValue ? 1 : -1;
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  const filteredResults = sortedResults.filter((result) => {
    return Object.entries(filters).every(([key, value]) => {
      if (!value) return true;
      const resultValue = String(result[key as keyof LabResult]).toLowerCase();
      return resultValue.includes(value.toLowerCase());
    });
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"></div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="rounded-lg border border-secondary-200 bg-secondary-50 p-12 text-center">
        <Filter className="mx-auto h-12 w-12 text-secondary-400" />
        <p className="mt-4 text-lg font-medium text-secondary-900">No lab results found</p>
        <p className="mt-2 text-sm text-secondary-600">
          Try adjusting your search filters or search for a different patient
        </p>
      </div>
    );
  }

  const getStatusColor = (normal: string) => {
    switch (normal?.toUpperCase()) {
      case 'N':
        return 'bg-green-100 text-green-700';
      case 'H':
        return 'bg-red-100 text-red-700';
      case 'L':
        return 'bg-orange-100 text-orange-700';
      default:
        return 'bg-secondary-100 text-secondary-700';
    }
  };

  const getStatusText = (normal: string) => {
    switch (normal?.toUpperCase()) {
      case 'N':
        return 'Normal';
      case 'H':
        return 'High';
      case 'L':
        return 'Low';
      default:
        return normal || '-';
    }
  };

  return (
    <div className="space-y-4">
      {/* Table Header Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-secondary-900">Lab Test Results</h3>
          <p className="text-sm text-secondary-600">
            Showing {filteredResults.length} of {results.length} results
          </p>
        </div>
        {onExport && results.length > 0 && (
          <button
            onClick={onExport}
            className="inline-flex items-center gap-2 rounded-lg border border-secondary-300 bg-white px-4 py-2 text-sm font-medium text-secondary-700 hover:bg-secondary-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-secondary-200 bg-white shadow">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-secondary-200 bg-secondary-50">
              <tr>
                <th className="px-4 py-3 text-left">
                  <button
                    onClick={() => handleSort('result_datetime')}
                    className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-secondary-700 hover:text-secondary-900"
                  >
                    Date/Time
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  <button
                    onClick={() => handleSort('item_name')}
                    className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-secondary-700 hover:text-secondary-900"
                  >
                    Test Name
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  <button
                    onClick={() => handleSort('parameter_name')}
                    className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-secondary-700 hover:text-secondary-900"
                  >
                    Parameter
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  <span className="text-xs font-semibold uppercase tracking-wider text-secondary-700">
                    Result
                  </span>
                </th>
                <th className="px-4 py-3 text-left">
                  <span className="text-xs font-semibold uppercase tracking-wider text-secondary-700">
                    Unit
                  </span>
                </th>
                <th className="px-4 py-3 text-left">
                  <span className="text-xs font-semibold uppercase tracking-wider text-secondary-700">
                    Reference Range
                  </span>
                </th>
                <th className="px-4 py-3 text-left">
                  <button
                    onClick={() => handleSort('normal')}
                    className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-secondary-700 hover:text-secondary-900"
                  >
                    Status
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-200">
              {filteredResults.map((result, index) => (
                <tr key={index} className="hover:bg-secondary-50 transition-colors">
                  <td className="px-4 py-3 text-sm text-secondary-600">
                    {result.result_datetime
                      ? new Date(result.result_datetime).toLocaleString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'N/A'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm font-medium text-secondary-900">{result.item_name}</div>
                    <div className="text-xs text-secondary-500">ID: {result.item_id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm text-secondary-900">{result.parameter_name}</div>
                    <div className="text-xs text-secondary-500">ID: {result.parameter_id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm font-semibold text-secondary-900">
                      {result.result}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-secondary-600">
                    {result.unit_name || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-secondary-600">
                    {result.reference_range || '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${getStatusColor(
                        result.normal
                      )}`}
                    >
                      {getStatusText(result.normal)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <div className="text-sm font-medium text-green-900">Normal Results</div>
          <div className="mt-1 text-2xl font-bold text-green-700">
            {filteredResults.filter((r) => r.normal?.toUpperCase() === 'N').length}
          </div>
        </div>
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <div className="text-sm font-medium text-red-900">High Results</div>
          <div className="mt-1 text-2xl font-bold text-red-700">
            {filteredResults.filter((r) => r.normal?.toUpperCase() === 'H').length}
          </div>
        </div>
        <div className="rounded-lg border border-orange-200 bg-orange-50 p-4">
          <div className="text-sm font-medium text-orange-900">Low Results</div>
          <div className="mt-1 text-2xl font-bold text-orange-700">
            {filteredResults.filter((r) => r.normal?.toUpperCase() === 'L').length}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LabResultsTable;
