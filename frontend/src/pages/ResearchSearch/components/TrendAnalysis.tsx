import { useState } from 'react';
import { TrendingUp, Calendar } from 'lucide-react';
import type { TrendsResponse } from '../../../api/research';

interface TrendAnalysisProps {
    data: TrendsResponse;
}

export default function TrendAnalysis({ data }: TrendAnalysisProps) {
    const [viewType, setViewType] = useState<'chart' | 'table'>('chart');

    const maxCount = Math.max(...data.data.map((d) => d.count));
    const maxValue = Math.max(
        ...data.data.filter((d) => d.avg_value !== null).map((d) => d.avg_value as number)
    );

    const formatDate = (dateStr: string) => {
        if (data.grouping === 'monthly') {
            const [year, month] = dateStr.split('-');
            const date = new Date(parseInt(year), parseInt(month) - 1);
            return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
        }
        return dateStr;
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
                        <TrendingUp className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-900">Trend Analysis</h3>
                        <p className="text-sm text-slate-600">
                            {data.grouping === 'monthly' ? 'Monthly' : 'Yearly'} trends for selected parameters
                        </p>
                    </div>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={() => setViewType('chart')}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${viewType === 'chart'
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                    >
                        Chart View
                    </button>
                    <button
                        onClick={() => setViewType('table')}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${viewType === 'table'
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                    >
                        Table View
                    </button>
                </div>
            </div>

            {viewType === 'chart' ? (
                <div className="bg-white rounded-lg p-6 border-2 border-slate-200">
                    {/* Simple Bar Chart */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between text-sm font-medium text-slate-600 mb-4">
                            <span>Record Count</span>
                            <span>Average Value</span>
                        </div>

                        {data.data.map((point, index) => (
                            <div key={point.date} className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-slate-700 w-24">
                                        {formatDate(point.date)}
                                    </span>

                                    <div className="flex-1 mx-4 flex items-center gap-4">
                                        {/* Count Bar */}
                                        <div className="flex-1">
                                            <div className="h-8 bg-slate-100 rounded-lg overflow-hidden">
                                                <div
                                                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-end px-2"
                                                    style={{ width: `${(point.count / maxCount) * 100}%` }}
                                                >
                                                    {point.count > 0 && (
                                                        <span className="text-white text-xs font-bold">{point.count}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Value Bar */}
                                        <div className="flex-1">
                                            {point.avg_value !== null ? (
                                                <div className="h-8 bg-slate-100 rounded-lg overflow-hidden">
                                                    <div
                                                        className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-end px-2"
                                                        style={{ width: `${(point.avg_value / maxValue) * 100}%` }}
                                                    >
                                                        <span className="text-white text-xs font-bold">
                                                            {point.avg_value.toFixed(2)}
                                                        </span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="h-8 bg-slate-50 rounded-lg flex items-center justify-center">
                                                    <span className="text-xs text-slate-400">N/A</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Legend */}
                    <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-center gap-6">
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 bg-gradient-to-r from-blue-500 to-cyan-500 rounded"></div>
                            <span className="text-sm text-slate-600">Record Count</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 bg-gradient-to-r from-purple-500 to-pink-500 rounded"></div>
                            <span className="text-sm text-slate-600">Average Value</span>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="bg-white rounded-lg border-2 border-slate-200 overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-slate-50 border-b-2 border-slate-200">
                            <tr>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">
                                    <div className="flex items-center gap-2">
                                        <Calendar className="w-4 h-4" />
                                        Period
                                    </div>
                                </th>
                                <th className="px-6 py-3 text-right text-sm font-semibold text-slate-700">
                                    Record Count
                                </th>
                                <th className="px-6 py-3 text-right text-sm font-semibold text-slate-700">
                                    Average Value
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {data.data.map((point) => (
                                <tr key={point.date} className="hover:bg-slate-50">
                                    <td className="px-6 py-4 font-medium text-slate-900">
                                        {formatDate(point.date)}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <span className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-semibold">
                                            {point.count}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {point.avg_value !== null ? (
                                            <span className="inline-flex items-center px-3 py-1 bg-purple-100 text-purple-700 rounded-full font-semibold">
                                                {point.avg_value.toFixed(2)}
                                            </span>
                                        ) : (
                                            <span className="text-slate-400">N/A</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                    <p className="text-sm font-medium text-blue-700 mb-1">Total Periods</p>
                    <p className="text-2xl font-bold text-blue-900">{data.data.length}</p>
                </div>
                <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                    <p className="text-sm font-medium text-purple-700 mb-1">Total Records</p>
                    <p className="text-2xl font-bold text-purple-900">
                        {data.data.reduce((sum, d) => sum + d.count, 0)}
                    </p>
                </div>
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                    <p className="text-sm font-medium text-green-700 mb-1">Periods with Data</p>
                    <p className="text-2xl font-bold text-green-900">
                        {data.data.filter((d) => d.count > 0).length}
                    </p>
                </div>
            </div>
        </div>
    );
}
