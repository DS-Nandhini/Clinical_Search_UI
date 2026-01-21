import { useState } from 'react';
import { Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { TestCondition } from '@api/labCohort';
import { SearchableSelect } from './SearchableSelect';

interface StructuredFiltersProps {
  availableTests: string[];
  structuredTests: TestCondition[];
  setStructuredTests: (tests: TestCondition[]) => void;
  dateRange: { from?: string; to?: string };
  setDateRange: (range: { from?: string; to?: string }) => void;
}

export const StructuredFilters = ({
  availableTests,
  structuredTests,
  setStructuredTests,
  dateRange,
  setDateRange,
}: StructuredFiltersProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const addTestFilter = () => {
    setStructuredTests([
      ...structuredTests,
      { name: '', operator: '<', value: 0 },
    ]);
  };

  const removeTestFilter = (index: number) => {
    setStructuredTests(structuredTests.filter((_, i) => i !== index));
  };

  const updateTestFilter = (
    index: number,
    field: keyof TestCondition,
    value: string | number
  ) => {
    const updated = [...structuredTests];
    if (field === 'value') {
      updated[index][field] = Number(value);
    } else {
      updated[index][field] = value as any;
    }
    setStructuredTests(updated);
  };

  return (
    <div className="border-t border-gray-200 pt-4">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
      >
        {isExpanded ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )}
        Structured Filters (Optional)
      </button>

      {isExpanded && (
        <div className="mt-4 space-y-4">
          {/* Test Filters */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-gray-700">Test Conditions</label>
              <button
                onClick={addTestFilter}
                className="px-3 py-1.5 text-sm bg-blue-50 text-blue-700 rounded hover:bg-blue-100 transition-colors flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                Add Test
              </button>
            </div>

            {structuredTests.length === 0 ? (
              <p className="text-sm text-gray-500 italic">
                No test filters added. Click "Add Test" to create structured filters.
              </p>
            ) : (
              <div className="space-y-2">
                {structuredTests.map((test, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg"
                  >
                    {/* Test Name */}
                    <SearchableSelect
                      value={test.name}
                      onChange={(value) => updateTestFilter(index, 'name', value)}
                      options={availableTests}
                      placeholder="Select test..."
                      className="flex-1"
                    />

                    {/* Operator */}
                    <select
                      value={test.operator}
                      onChange={(e) => updateTestFilter(index, 'operator', e.target.value)}
                      className="w-24 px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                    >
                      <option value="<">&lt;</option>
                      <option value="<=">&lt;=</option>
                      <option value="=">=</option>
                      <option value=">=">&gt;=</option>
                      <option value=">">&gt;</option>
                    </select>

                    {/* Value */}
                    <input
                      type="number"
                      step="0.1"
                      value={test.value}
                      onChange={(e) => updateTestFilter(index, 'value', e.target.value)}
                      placeholder="Value"
                      className="w-32 px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                    />

                    {/* Remove Button */}
                    <button
                      onClick={() => removeTestFilter(index)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                      title="Remove filter"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Date Range Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Result Date Range
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="date-from" className="block text-xs text-gray-600 mb-1">
                  From
                </label>
                <input
                  id="date-from"
                  type="date"
                  value={dateRange.from || ''}
                  onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                />
              </div>
              <div>
                <label htmlFor="date-to" className="block text-xs text-gray-600 mb-1">
                  To
                </label>
                <input
                  id="date-to"
                  type="date"
                  value={dateRange.to || ''}
                  onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-gray-500">
            Structured filters will be combined with the free-text query using AND logic.
          </p>
        </div>
      )}
    </div>
  );
};
