import { useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { LabTestRecord, GroupedUhidRecord } from '@api/labCohort';

interface ResultsTableProps {
  data: LabTestRecord[] | GroupedUhidRecord[];
  grouped: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  groupByUhid: boolean;
  onGroupToggle: () => void;
  isLoading: boolean;
}

export const ResultsTable = ({
  data,
  grouped,
  page,
  totalPages,
  onPageChange,
  groupByUhid,
  onGroupToggle,
  isLoading,
}: ResultsTableProps) => {
  const [expandedUhids, setExpandedUhids] = useState<Set<string>>(new Set());

  const toggleExpand = (uhid: string) => {
    const newExpanded = new Set(expandedUhids);
    if (newExpanded.has(uhid)) {
      newExpanded.delete(uhid);
    } else {
      newExpanded.add(uhid);
    }
    setExpandedUhids(newExpanded);
  };

  if (isLoading && data.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-500">No results found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Table Header with Toggle */}
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Results</h3>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={groupByUhid}
              onChange={onGroupToggle}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            Group by UHID
          </label>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {grouped ? (
          <GroupedTable
            data={data as GroupedUhidRecord[]}
            expandedUhids={expandedUhids}
            toggleExpand={toggleExpand}
          />
        ) : (
          <FlatTable data={data as LabTestRecord[]} />
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Page {page} of {totalPages}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1 || isLoading}
              className="px-3 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page === totalPages || isLoading}
              className="px-3 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Flat table view (all test rows)
const FlatTable = ({ data }: { data: LabTestRecord[] }) => {
  return (
    <table className="w-full">
      <thead className="bg-gray-50 border-b border-gray-200">
        <tr>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            UHID
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Test Name
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Value
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Units
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Result Date
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Age
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Gender
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Source
          </th>
        </tr>
      </thead>
      <tbody className="bg-white divide-y divide-gray-200">
        {data.map((record, index) => (
          <tr key={index} className="hover:bg-gray-50 transition-colors">
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
              {record.uhid}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {record.test_name}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {record.test_value !== null ? record.test_value.toFixed(2) : record.test_value_text}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {record.units}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {record.result_date ? new Date(record.result_date).toLocaleDateString() : '-'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {record.age || '-'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {record.gender || '-'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              <span
                className={`px-2 py-1 text-xs font-medium rounded-full ${
                  record.source === 'HIS'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-green-100 text-green-800'
                }`}
              >
                {record.source}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

// Grouped table view (by UHID)
const GroupedTable = ({
  data,
  expandedUhids,
  toggleExpand,
}: {
  data: GroupedUhidRecord[];
  expandedUhids: Set<string>;
  toggleExpand: (uhid: string) => void;
}) => {
  return (
    <table className="w-full">
      <thead className="bg-gray-50 border-b border-gray-200">
        <tr>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
            {/* Expand column */}
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            UHID
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Age
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Gender
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Test Count
          </th>
        </tr>
      </thead>
      <tbody className="bg-white divide-y divide-gray-200">
        {data.map((record, index) => {
          const isExpanded = expandedUhids.has(record.uhid);
          return (
            <>
              <tr
                key={index}
                className="hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => toggleExpand(record.uhid)}
              >
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {record.uhid}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {record.age || '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {record.gender || '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {record.test_count}
                </td>
              </tr>
              {isExpanded && (
                <tr>
                  <td colSpan={5} className="px-6 py-4 bg-gray-50">
                    <div className="pl-8">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">Test Results:</h4>
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                              Test Name
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                              Value
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                              Units
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                              Result Date
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                              Source
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {record.tests.map((test, testIndex) => (
                            <tr key={testIndex} className="border-b border-gray-100">
                              <td className="px-3 py-2">{test.test_name}</td>
                              <td className="px-3 py-2">
                                {test.test_value !== null
                                  ? test.test_value.toFixed(2)
                                  : test.test_value_text}
                              </td>
                              <td className="px-3 py-2 text-gray-500">{test.units}</td>
                              <td className="px-3 py-2 text-gray-500">
                                {test.result_date
                                  ? new Date(test.result_date).toLocaleDateString()
                                  : '-'}
                              </td>
                              <td className="px-3 py-2">
                                <span
                                  className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                    test.source === 'HIS'
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-green-100 text-green-800'
                                  }`}
                                >
                                  {test.source}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </td>
                </tr>
              )}
            </>
          );
        })}
      </tbody>
    </table>
  );
};
