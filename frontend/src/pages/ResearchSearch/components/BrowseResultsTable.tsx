import { Calendar, User, Activity, Database } from 'lucide-react';
import type { BrowseResult } from '../../../api/research';

interface BrowseResultsTableProps {
    results: BrowseResult[];
    parameter: string;
    mode: string;
}

export default function BrowseResultsTable({ results, parameter, mode }: BrowseResultsTableProps) {
    if (results.length === 0) {
        return (
            <div className="text-center py-12">
                <p className="text-slate-500 text-lg">No results found for parameter: {parameter}</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Header Info */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-100 rounded-lg">
                        <Activity className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">
                            {parameter}
                        </h3>
                        <p className="text-sm text-slate-600">
                            {mode === 'BROWSE' ? (
                                <span className="text-emerald-600 font-medium">Browse Mode - Latest {results.length} results</span>
                            ) : (
                                <span className="text-indigo-600 font-medium">Filter Mode - {results.length} matching results</span>
                            )}
                        </p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-2xl font-bold text-indigo-600">{results.length}</p>
                    <p className="text-xs text-slate-500 uppercase tracking-wide">Results</p>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full">
                    <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b-2 border-slate-300">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                                <div className="flex items-center gap-2">
                                    <User className="w-4 h-4" />
                                    Patient
                                </div>
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                                Demographics
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                                <div className="flex items-center gap-2">
                                    <Activity className="w-4 h-4" />
                                    Result
                                </div>
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                                Reference Range
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4" />
                                    Date
                                </div>
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                                <div className="flex items-center gap-2">
                                    <Database className="w-4 h-4" />
                                    Source
                                </div>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {results.map((result, index) => (
                            <tr
                                key={`${result.uhid}-${result.date}-${index}`}
                                className="hover:bg-indigo-50 transition-colors"
                            >
                                {/* Patient */}
                                <td className="px-4 py-3">
                                    <div>
                                        <p className="font-medium text-slate-900">{result.patient_name}</p>
                                        <p className="text-sm text-slate-500">UHID: {result.uhid}</p>
                                    </div>
                                </td>

                                {/* Demographics */}
                                <td className="px-4 py-3">
                                    <div className="text-sm">
                                        <p className="text-slate-700">Age: <span className="font-medium">{result.age}</span></p>
                                        <p className="text-slate-700">Gender: <span className="font-medium">{result.gender}</span></p>
                                    </div>
                                </td>

                                {/* Result */}
                                <td className="px-4 py-3">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-lg font-bold text-indigo-700">
                                            {result.value}
                                        </span>
                                        <span className="text-sm text-slate-600">
                                            {result.unit}
                                        </span>
                                    </div>
                                </td>

                                {/* Reference Range */}
                                <td className="px-4 py-3">
                                    <span className="text-sm text-slate-600 font-mono">
                                        {result.reference_range || 'N/A'}
                                    </span>
                                </td>

                                {/* Date */}
                                <td className="px-4 py-3">
                                    <span className="text-sm text-slate-700 font-medium">
                                        {result.date}
                                    </span>
                                </td>

                                {/* Source */}
                                <td className="px-4 py-3">
                                    <span
                                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                                            result.source === 'HIS'
                                                ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                                : 'bg-purple-100 text-purple-800 border border-purple-300'
                                        }`}
                                    >
                                        {result.source}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Footer Summary */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <p className="text-sm text-slate-600">
                    Showing <strong>{results.length}</strong> results for <strong>{parameter}</strong>
                </p>
                <p className="text-xs text-slate-500">
                    Sorted by date (most recent first)
                </p>
            </div>
        </div>
    );
}
