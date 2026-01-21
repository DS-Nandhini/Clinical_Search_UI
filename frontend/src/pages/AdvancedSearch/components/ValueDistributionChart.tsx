import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

export interface ValueDistributionData {
  testName: string;
  categories: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
}

interface Props {
  data: ValueDistributionData;
}

/**
 * Value Distribution Donut Chart Component
 * Displays test value distribution by category (Below Normal, Normal, Above Normal, Critical)
 */
export const ValueDistributionChart = ({ data }: Props) => {
  if (!data || !data.categories || data.categories.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-400">
        <p>No value distribution data available</p>
      </div>
    );
  }

  // Color mapping for different categories
  const COLORS: Record<string, string> = {
    'Below Normal': '#fbbf24', // Yellow
    'Normal': '#22c55e',       // Green
    'Above Normal': '#f97316', // Orange
    'Critical': '#ef4444',     // Red
    'Low': '#fbbf24',
    'High': '#f97316'
  };

  // Transform data for the chart
  const chartData = data.categories.map(cat => ({
    name: cat.category,
    value: cat.count,
    percentage: cat.percentage
  }));

  // Custom label rendering
  const renderLabel = (entry: any) => {
    return `${entry.percentage.toFixed(0)}%`;
  };

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={5}
          dataKey="value"
          label={renderLabel}
          labelLine={false}
        >
          {chartData.map((entry, index) => (
            <Cell 
              key={`cell-${index}`} 
              fill={COLORS[entry.name] || '#94a3b8'} 
            />
          ))}
        </Pie>
        <Tooltip 
          contentStyle={{ 
            backgroundColor: '#ffffff', 
            border: '1px solid #e2e8f0', 
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
          }}
          formatter={(value: number, name: string, props: any) => [
            `${value} patients (${props.payload.percentage.toFixed(1)}%)`,
            name
          ]}
        />
        <Legend 
          verticalAlign="bottom" 
          height={36}
          iconType="circle"
          wrapperStyle={{ fontSize: 12 }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
};
