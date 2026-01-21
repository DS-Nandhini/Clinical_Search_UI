import { useState, useMemo } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Database } from 'lucide-react';
import type { ResearchResult } from '../../../api/research';

interface ResearchResultsTableProps {
    results: ResearchResult[];
    total: number;
    currentPage: number;
    limit: number;
    onPageChange: (page: number) => void;
}

type SortField = 'uhid' | 'test_date' | 'result_numeric' | 'test_name';
type SortDirection = 'asc' | 'desc';

export default function ResearchResultsTable({
    results,
    total,
    currentPage,
    limit,
    onPageChange
}: ResearchResultsTableProps) {
    const [sortField, setSortField] = useState<SortField>('test_date');
    const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDirection('desc');
        }
    };

    // Client-side sorting of the current page (optional but good UI)
    const sortedResults = useMemo(() => {
        const sorted = [...results].sort((a, b) => {
            let aVal: any;
            let bVal: any;

            switch (sortField) {
                case 'uhid':
                    aVal = a.uhid;
                    bVal = b.uhid;
                    break;
                case 'test_date':
                    aVal = new Date(a.test_date || 0).getTime();
                    bVal = new Date(b.test_date || 0).getTime();
                    break;
                case 'result_numeric':
                    aVal = a.result_numeric ?? 0;
                    bVal = b.result_numeric ?? 0;
                    break;
                case 'test_name':
                    aVal = a.test_name || '';
                    bVal = b.test_name || '';
                    break;
                default:
                    aVal = a.test_date;
                    bVal = b.test_date;
            }

            if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
            return 0;
        });

        return sorted;
    }, [results, sortField, sortDirection]);

    const totalPages = Math.ceil(total / limit);

    const SortIcon = ({ field }: { field: SortField }) => {
        if (sortField !== field) {
            return <ArrowUpDown className="w-4 h-4 text-slate-400" />;
        }
        return sortDirection === 'asc' ? (
            <ArrowUp className="w-4 h-4 text-indigo-600" />
        ) : (
            <ArrowDown className="w-4 h-4 text-indigo-600" />
        );
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return 'N/A';
        try {
            const date = new Date(dateStr);
            return date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
            });
        } catch {
            return dateStr;
        }
    };

    const getNormalityBadge = (normal: string) => {
        const normalUpper = (normal || '').toUpperCase();

        if (normalUpper === 'HIGH' || normalUpper === 'H') {
            return <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-700 font-semibold">HIGH</span>;
        } else if (normalUpper === 'LOW' || normalUpper === 'L') {
            return <span className="px-2 py-1 text-xs rounded-full bg-orange-100 text-orange-700 font-semibold">LOW</span>;
        } else if (normalUpper === 'NORMAL' || normalUpper === 'N') {
            return <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700 font-semibold">NORMAL</span>;
        }
        return <span className="px-2 py-1 text-xs rounded-full bg-slate-100 text-slate-600">-</span>;
    };

    return (
        <div className="space-y-4">
            {/* Table */}
            <div className="overflow-x-auto rounded-lg border-2 border-slate-200">
                <table className="w-full">
                    <thead className="bg-slate-50 border-b-2 border-slate-200">
                        <tr>
                            <th className="px-4 py-3 text-left">
                                <button
                                    onClick={() => handleSort('uhid')}
                                    className="flex items-center gap-2 font-semibold text-slate-700 hover:text-indigo-600 transition-colors"
                                >
                                    UHID
                                    <SortIcon field="uhid" />
                                </button>
                            </th>
                            <th className="px-4 py-3 text-left">
                                <button
                                    onClick={() => handleSort('test_name')}
                                    className="flex items-center gap-2 font-semibold text-slate-700 hover:text-indigo-600 transition-colors"
                                >
                                    Test / Parameter
                                    <SortIcon field="test_name" />
                                </button>
                            </th>
                            <th className="px-4 py-3 text-left">
                                <button
                                    onClick={() => handleSort('result_numeric')}
                                    className="flex items-center gap-2 font-semibold text-slate-700 hover:text-indigo-600 transition-colors"
                                >
                                    Value
                                    <SortIcon field="result_numeric" />
                                </button>
                            </th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">
                                Unit
                            </th>
                            <th className="px-4 py-3 text-left">
                                <button
                                    onClick={() => handleSort('test_date')}
                                    className="flex items-center gap-2 font-semibold text-slate-700 hover:text-indigo-600 transition-colors"
                                >
                                    Test Date
                                    <SortIcon field="test_date" />
                                </button>
                            </th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">
                                Status
                            </th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">
                                Source
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {sortedResults.map((row, index) => (
                            <tr
                                key={`${row.uhid}-${row.test_date}-${index}`}
                                className="hover:bg-indigo-50 transition-colors"
                            >
                                <td className="px-4 py-3">
                                    <span className="font-mono text-sm font-semibold text-slate-900">
                                        {row.uhid}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    <div>
                                        <p className="font-medium text-slate-900">{row.test_name}</p>
                                        {row.parameter_name && row.parameter_name !== row.test_name && (
                                            <p className="text-xs text-slate-600 mt-0.5">{row.parameter_name}</p>
                                        )}
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <span className="font-semibold text-slate-900 text-lg">
                                        {row.result || 'N/A'}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    <span className="text-sm text-slate-600">{row.unit || '-'}</span>
                                </td>
                                <td className="px-4 py-3">
                                    <span className="text-sm text-slate-700">{formatDate(row.test_date)}</span>
                                </td>
                                <td className="px-4 py-3">
                                    {getNormalityBadge(row.normal)}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-1">
                                        <Database className="w-3 h-3 text-slate-400" />
                                        <span className={`text-xs font-semibold ${row.source === 'HIS' ? 'text-blue-700' : 'text-purple-700'
                                            }`}>
                                            {row.source}
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between bg-white p-4 rounded-lg border-2 border-slate-200">
                    <div className="text-sm text-slate-600">
                        Showing {(currentPage - 1) * limit + 1} to{' '}
                        {Math.min(currentPage * limit, total)} of{' '}
                        {total} results
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
                            disabled={currentPage === 1}
                            className="px-4 py-2 border-2 border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-slate-700 transition-colors"
                        >
                            Previous
                        </button>

                        <div className="flex items-center gap-1">
                            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                                let pageNum;
                                if (totalPages <= 5) {
                                    pageNum = i + 1;
                                } else if (currentPage <= 3) {
                                    pageNum = i + 1;
                                } else if (currentPage >= totalPages - 2) {
                                    pageNum = totalPages - 4 + i;
                                } else {
                                    pageNum = currentPage - 2 + i;
                                }

                                return (
                                    <button
                                        key={pageNum}
                                        onClick={() => onPageChange(pageNum)}
                                        className={`w-10 h-10 rounded-lg font-medium transition-colors ${currentPage === pageNum
                                            ? 'bg-indigo-600 text-white'
                                            : 'border-2 border-slate-200 text-slate-700 hover:bg-slate-50'
                                            }`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
                            disabled={currentPage === totalPages}
                            className="px-4 py-2 border-2 border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-slate-700 transition-colors"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
