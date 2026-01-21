import { Calendar, Database, Filter } from 'lucide-react';
import type { ResearchFilters } from '../../../api/research';

interface StructuredFiltersProps {
    filters: ResearchFilters;
    onChange: (filters: ResearchFilters) => void;
}

export default function StructuredFilters({ filters, onChange }: StructuredFiltersProps) {
    const handleFilterChange = (key: keyof ResearchFilters, value: string) => {
        onChange({
            ...filters,
            [key]: value,
        });
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 text-slate-700 mb-4">
                <Filter className="w-5 h-5" />
                <h3 className="font-semibold text-lg">Advanced Filters</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Date From */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                        <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            Date From
                        </div>
                    </label>
                    <input
                        type="date"
                        value={filters.date_from || ''}
                        onChange={(e) => handleFilterChange('date_from', e.target.value)}
                        className="w-full px-4 py-2.5 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                </div>

                {/* Date To */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                        <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            Date To
                        </div>
                    </label>
                    <input
                        type="date"
                        value={filters.date_to || ''}
                        onChange={(e) => handleFilterChange('date_to', e.target.value)}
                        className="w-full px-4 py-2.5 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                </div>

                {/* Source Filter */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                        <div className="flex items-center gap-2">
                            <Database className="w-4 h-4" />
                            Data Source
                        </div>
                    </label>
                    <select
                        value={filters.source || 'both'}
                        onChange={(e) =>
                            handleFilterChange('source', e.target.value as 'his' | 'apex' | 'both')
                        }
                        className="w-full px-4 py-2.5 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all bg-white"
                    >
                        <option value="both">Both (HIS + Apex)</option>
                        <option value="his">HIS Only</option>
                        <option value="apex">Apex Only</option>
                    </select>
                </div>
            </div>

            {/* Clear Filters Button */}
            <div className="flex justify-end pt-2">
                <button
                    onClick={() =>
                        onChange({
                            source: 'both',
                        })
                    }
                    className="text-sm text-indigo-600 hover:text-indigo-700 font-medium hover:underline"
                >
                    Clear All Filters
                </button>
            </div>

            {/* Active Filters Display */}
            {(filters.date_from || filters.date_to) && (
                <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
                    <p className="text-sm font-medium text-indigo-900 mb-2">Active Filters:</p>
                    <div className="flex flex-wrap gap-2">
                        {filters.date_from && (
                            <span className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-indigo-300 rounded-full text-sm text-indigo-700">
                                <Calendar className="w-3 h-3" />
                                From: {filters.date_from}
                            </span>
                        )}
                        {filters.date_to && (
                            <span className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-indigo-300 rounded-full text-sm text-indigo-700">
                                <Calendar className="w-3 h-3" />
                                To: {filters.date_to}
                            </span>
                        )}
                        {filters.source && filters.source !== 'both' && (
                            <span className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-indigo-300 rounded-full text-sm text-indigo-700">
                                <Database className="w-3 h-3" />
                                Source: {filters.source.toUpperCase()}
                            </span>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
