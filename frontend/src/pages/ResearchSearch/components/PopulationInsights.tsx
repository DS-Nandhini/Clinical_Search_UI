import { Users, User, UserCircle } from 'lucide-react';
import type { DemographicsResponse } from '../../../api/research';

interface PopulationInsightsProps {
    data: DemographicsResponse;
}

export default function PopulationInsights({ data }: PopulationInsightsProps) {
    const ageGroups = Object.entries(data.age_groups);
    const genderDist = Object.entries(data.gender_distribution);

    const totalAge = ageGroups.reduce((sum, [_, count]) => sum + count, 0);
    const totalGender = genderDist.reduce((sum, [_, count]) => sum + count, 0);

    const ageColors = {
        '0-18': 'from-blue-400 to-cyan-400',
        '19-40': 'from-green-400 to-emerald-400',
        '41-60': 'from-yellow-400 to-orange-400',
        '60+': 'from-red-400 to-pink-400',
        Unknown: 'from-slate-300 to-slate-400',
    };

    const genderColors = {
        Male: 'from-blue-500 to-blue-600',
        Female: 'from-pink-500 to-pink-600',
        Other: 'from-purple-500 to-purple-600',
        Unknown: 'from-slate-400 to-slate-500',
    };

    const genderIcons = {
        Male: User,
        Female: User,
        Other: UserCircle,
        Unknown: UserCircle,
    };

    const mostAffectedAge = ageGroups
        .filter(([key]) => key !== 'Unknown')
        .reduce((max, current) => (current[1] > max[1] ? current : max), ['', 0]);

    const mostAffectedGender = genderDist
        .filter(([key]) => key !== 'Unknown')
        .reduce((max, current) => (current[1] > max[1] ? current : max), ['', 0]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
                    <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                    <h3 className="text-xl font-bold text-slate-900">Population Insights</h3>
                    <p className="text-sm text-slate-600">Demographic distribution analysis</p>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
                    <p className="text-indigo-100 text-sm font-medium mb-1">Total Unique Patients</p>
                    <p className="text-4xl font-bold">{data.total_unique_patients}</p>
                </div>

                {mostAffectedAge[0] && (
                    <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl p-6 text-white shadow-lg">
                        <p className="text-emerald-100 text-sm font-medium mb-1">Most Affected Age Group</p>
                        <p className="text-4xl font-bold">{mostAffectedAge[0]}</p>
                        <p className="text-emerald-100 text-sm mt-1">{mostAffectedAge[1]} patients</p>
                    </div>
                )}

                {mostAffectedGender[0] && (
                    <div className="bg-gradient-to-br from-pink-500 to-rose-600 rounded-xl p-6 text-white shadow-lg">
                        <p className="text-pink-100 text-sm font-medium mb-1">Most Affected Gender</p>
                        <p className="text-4xl font-bold">{mostAffectedGender[0]}</p>
                        <p className="text-pink-100 text-sm mt-1">{mostAffectedGender[1]} patients</p>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Age Group Distribution */}
                <div className="bg-white rounded-xl p-6 border-2 border-slate-200 shadow-sm">
                    <h4 className="text-lg font-bold text-slate-900 mb-4">Age Group Distribution</h4>

                    <div className="space-y-4">
                        {ageGroups.map(([group, count]) => {
                            const percentage = totalAge > 0 ? (count / totalAge) * 100 : 0;
                            const colorClass = ageColors[group as keyof typeof ageColors];

                            return (
                                <div key={group}>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="font-medium text-slate-700">{group}</span>
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm text-slate-600">{percentage.toFixed(1)}%</span>
                                            <span className="font-bold text-slate-900 w-16 text-right">{count}</span>
                                        </div>
                                    </div>

                                    <div className="h-10 bg-slate-100 rounded-lg overflow-hidden">
                                        <div
                                            className={`h-full bg-gradient-to-r ${colorClass} rounded-lg flex items-center justify-end px-3 transition-all duration-500`}
                                            style={{ width: `${percentage}%` }}
                                        >
                                            {percentage > 15 && (
                                                <span className="text-white text-sm font-bold">{count}</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Legend */}
                    <div className="mt-6 pt-4 border-t border-slate-200">
                        <div className="grid grid-cols-2 gap-2">
                            {ageGroups.map(([group]) => {
                                const colorClass = ageColors[group as keyof typeof ageColors];
                                return (
                                    <div key={group} className="flex items-center gap-2">
                                        <div className={`w-3 h-3 bg-gradient-to-r ${colorClass} rounded`}></div>
                                        <span className="text-xs text-slate-600">{group}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Gender Distribution */}
                <div className="bg-white rounded-xl p-6 border-2 border-slate-200 shadow-sm">
                    <h4 className="text-lg font-bold text-slate-900 mb-4">Gender Distribution</h4>

                    <div className="space-y-4">
                        {genderDist.map(([gender, count]) => {
                            const percentage = totalGender > 0 ? (count / totalGender) * 100 : 0;
                            const colorClass = genderColors[gender as keyof typeof genderColors];
                            const Icon = genderIcons[gender as keyof typeof genderIcons];

                            return (
                                <div key={gender}>
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <Icon className="w-4 h-4 text-slate-600" />
                                            <span className="font-medium text-slate-700">{gender}</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm text-slate-600">{percentage.toFixed(1)}%</span>
                                            <span className="font-bold text-slate-900 w-16 text-right">{count}</span>
                                        </div>
                                    </div>

                                    <div className="h-10 bg-slate-100 rounded-lg overflow-hidden">
                                        <div
                                            className={`h-full bg-gradient-to-r ${colorClass} rounded-lg flex items-center justify-end px-3 transition-all duration-500`}
                                            style={{ width: `${percentage}%` }}
                                        >
                                            {percentage > 15 && (
                                                <span className="text-white text-sm font-bold">{count}</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Pie Chart Representation (Simple) */}
                    <div className="mt-6 pt-4 border-t border-slate-200">
                        <div className="flex items-center justify-center gap-4">
                            {genderDist
                                .filter(([_, count]) => count > 0)
                                .map(([gender, count]) => {
                                    const percentage = totalGender > 0 ? (count / totalGender) * 100 : 0;
                                    const colorClass = genderColors[gender as keyof typeof genderColors];

                                    return (
                                        <div key={gender} className="text-center">
                                            <div
                                                className={`w-20 h-20 bg-gradient-to-br ${colorClass} rounded-full flex items-center justify-center mx-auto mb-2 shadow-lg`}
                                            >
                                                <span className="text-white font-bold text-lg">
                                                    {percentage.toFixed(0)}%
                                                </span>
                                            </div>
                                            <p className="text-xs font-medium text-slate-700">{gender}</p>
                                        </div>
                                    );
                                })}
                        </div>
                    </div>
                </div>
            </div>

            {/* Data Table */}
            <div className="bg-white rounded-xl border-2 border-slate-200 overflow-hidden">
                <table className="w-full">
                    <thead className="bg-slate-50 border-b-2 border-slate-200">
                        <tr>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">
                                Category
                            </th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">Group</th>
                            <th className="px-6 py-3 text-right text-sm font-semibold text-slate-700">Count</th>
                            <th className="px-6 py-3 text-right text-sm font-semibold text-slate-700">
                                Percentage
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {ageGroups.map(([group, count]) => {
                            const percentage = totalAge > 0 ? (count / totalAge) * 100 : 0;
                            return (
                                <tr key={group} className="hover:bg-slate-50">
                                    <td className="px-6 py-4 font-medium text-slate-900">Age Group</td>
                                    <td className="px-6 py-4 text-slate-700">{group}</td>
                                    <td className="px-6 py-4 text-right font-semibold text-slate-900">{count}</td>
                                    <td className="px-6 py-4 text-right text-slate-600">{percentage.toFixed(1)}%</td>
                                </tr>
                            );
                        })}
                        {genderDist.map(([gender, count]) => {
                            const percentage = totalGender > 0 ? (count / totalGender) * 100 : 0;
                            return (
                                <tr key={gender} className="hover:bg-slate-50">
                                    <td className="px-6 py-4 font-medium text-slate-900">Gender</td>
                                    <td className="px-6 py-4 text-slate-700">{gender}</td>
                                    <td className="px-6 py-4 text-right font-semibold text-slate-900">{count}</td>
                                    <td className="px-6 py-4 text-right text-slate-600">{percentage.toFixed(1)}%</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
