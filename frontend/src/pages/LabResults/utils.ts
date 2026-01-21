/**
 * Utility functions for Lab Results feature
 */

import { LabTestInstance, ParameterTrend, TestHistoryGroup, TrendDataPoint } from './types';

/**
 * Format date for display
 */
export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

/**
 * Group test instances by report date
 */
export const groupByDate = (instances: LabTestInstance[]): TestHistoryGroup[] => {
  const grouped = instances.reduce((acc, instance) => {
    const date = instance.reportDate;
    if (!acc[date]) {
      acc[date] = {
        reportDate: date,
        displayDate: formatDate(date),
        testCount: instance.parameters.length,
      };
    }
    return acc;
  }, {} as Record<string, TestHistoryGroup>);

  return Object.values(grouped).sort(
    (a, b) => new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime()
  );
};

/**
 * Calculate trends for all parameters across dates
 */
export const calculateTrends = (instances: LabTestInstance[]): ParameterTrend[] => {
  // Group parameters by name
  const parameterMap = new Map<string, TrendDataPoint[]>();
  const latestValues = new Map<string, any>();

  // Sort instances by date (oldest first for trend calculation)
  const sortedInstances = [...instances].sort(
    (a, b) => new Date(a.reportDate).getTime() - new Date(b.reportDate).getTime()
  );

  sortedInstances.forEach((instance) => {
    instance.parameters.forEach((param) => {
      const key = param.name;
      
      if (!parameterMap.has(key)) {
        parameterMap.set(key, []);
      }

      // Only add numeric values to trends
      if (typeof param.value === 'number') {
        parameterMap.get(key)!.push({
          date: instance.reportDate,
          value: param.value,
        });
      }

      // Store latest value and metadata
      latestValues.set(key, {
        value: param.value,
        unit: param.unit,
        referenceRange: param.referenceRange,
        status: param.status,
      });
    });
  });

  // Convert to ParameterTrend array
  const trends: ParameterTrend[] = [];
  parameterMap.forEach((trendData, parameterName) => {
    const latest = latestValues.get(parameterName);
    if (latest && trendData.length > 0) {
      trends.push({
        parameterName,
        unit: latest.unit,
        referenceRange: latest.referenceRange,
        latestValue: latest.value,
        latestStatus: latest.status,
        trend: trendData,
      });
    }
  });

  return trends;
};

/**
 * Get status badge color
 */
export const getStatusColor = (status: string): string => {
  switch (status) {
    case 'NORMAL':
      return 'bg-green-100 text-green-800';
    case 'HIGH':
      return 'bg-red-100 text-red-800';
    case 'LOW':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

/**
 * Calculate percentage change in trend
 */
export const calculatePercentageChange = (trend: TrendDataPoint[]): number | null => {
  if (trend.length < 2) return null;
  
  const first = trend[0].value;
  const last = trend[trend.length - 1].value;
  
  if (first === 0) return null;
  
  return ((last - first) / first) * 100;
};
