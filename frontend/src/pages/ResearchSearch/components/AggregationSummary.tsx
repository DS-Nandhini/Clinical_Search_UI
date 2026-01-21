import { Users, FileText, TestTube, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { AggregationsResponse } from '../../../api/research';

interface AggregationSummaryProps {
    data: AggregationsResponse;
}

export default function AggregationSummary({ data }: AggregationSummaryProps) {
    const formatNumber = (num: number | null) => {
        if (num === null || num === undefined) return 'N/A';
        return num.toLocaleString(undefined, { maximumFractionDigits: 2 });
    };

    const stats = [
        {
            label: 'Total UHIDs',
            value: data.total_uhids,
            icon: Users,
            color: 'from-blue-500 to-cyan-500',
            bgColor: 'bg-blue-50',
            textColor: 'text-blue-700',
        },
        {
            label: 'Total Records',
            value: data.total_records,
            icon: FileText,
            color: 'from-purple-500 to-pink-500',
            bgColor: 'bg-purple-50',
            textColor: 'text-purple-700',
        },
        {
            label: 'Distinct Tests',
            value: data.distinct_tests,
            icon: TestTube,
            color: 'from-emerald-500 to-teal-500',
            bgColor: 'bg-emerald-50',
            textColor: 'text-emerald-700',
        },
    ];

    return (
        <div className="space-y-4">
            {/* Main Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {stats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <div
                            key={stat.label}
                            className="bg-white rounded-xl p-6 border-2 border-slate-200 hover:border-slate-300 transition-all shadow-sm hover:shadow-md"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-slate-600 mb-1">{stat.label}</p>
                                    <p className="text-3xl font-bold text-slate-900">
                                        {formatNumber(stat.value as number)}
                                    </p>
                                </div>
                                <div className={`p-4 bg-gradient-to-br ${stat.color} rounded-xl`}>
                                    <Icon className="w-8 h-8 text-white" />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Statistical Indicators */}
            {(data.statistics.min !== null ||
                data.statistics.max !== null ||
                data.statistics.avg !== null ||
                data.statistics.median !== null) && (
                    <div className="bg-white rounded-xl p-6 border-2 border-slate-200 shadow-sm">
                        <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-indigo-600" />
                            Statistical Indicators
                        </h3>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {/* Minimum */}
                            <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                                <div className="flex items-center gap-2 mb-2">
                                    <TrendingDown className="w-4 h-4 text-red-600" />
                                    <p className="text-xs font-semibold text-red-700 uppercase tracking-wide">
                                        Minimum
                                    </p>
                                </div>
                                <p className="text-2xl font-bold text-red-900">
                                    {formatNumber(data.statistics.min)}
                                </p>
                            </div>

                            {/* Maximum */}
                            <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                                <div className="flex items-center gap-2 mb-2">
                                    <TrendingUp className="w-4 h-4 text-green-600" />
                                    <p className="text-xs font-semibold text-green-700 uppercase tracking-wide">
                                        Maximum
                                    </p>
                                </div>
                                <p className="text-2xl font-bold text-green-900">
                                    {formatNumber(data.statistics.max)}
                                </p>
                            </div>

                            {/* Average */}
                            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                                <div className="flex items-center gap-2 mb-2">
                                    <Minus className="w-4 h-4 text-blue-600" />
                                    <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">
                                        Average
                                    </p>
                                </div>
                                <p className="text-2xl font-bold text-blue-900">
                                    {formatNumber(data.statistics.avg)}
                                </p>
                            </div>

                            {/* Median */}
                            <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                                <div className="flex items-center gap-2 mb-2">
                                    <Minus className="w-4 h-4 text-purple-600" />
                                    <p className="text-xs font-semibold text-purple-700 uppercase tracking-wide">
                                        Median
                                    </p>
                                </div>
                                <p className="text-2xl font-bold text-purple-900">
                                    {formatNumber(data.statistics.median)}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
        </div>
    );
}
