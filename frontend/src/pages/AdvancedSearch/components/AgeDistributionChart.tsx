import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export interface AgeDistributionData {
  ageGroup: string;
  count: number;
  label: string;
}

interface Props {
  data: AgeDistributionData[];
}

/**
 * Age Distribution Bar Chart Component
 * Displays patient count by age group using a bar chart
 */
export const AgeDistributionChart = ({ data }: Props) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-400">
        <p>No age distribution data available</p>
      </div>
    );
  }

  // Define colors for each age group
  const colors = ['#3b82f6', '#06b6d4', '#10b981', '#22c55e', '#84cc16'];

  // Transform data for the chart
  const chartData = data.map((item, index) => ({
    ...item,
    fill: colors[index % colors.length]
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis 
          dataKey="label" 
          tick={{ fontSize: 12, fill: '#64748b' }}
          angle={0}
          textAnchor="middle"
        />
        <YAxis 
          tick={{ fontSize: 12, fill: '#64748b' }}
          label={{ value: 'Count', angle: -90, position: 'insideLeft', style: { fontSize: 12, fill: '#64748b' } }}
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: '#ffffff', 
            border: '1px solid #e2e8f0', 
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
          }}
          labelStyle={{ fontWeight: 'bold', color: '#1e293b' }}
        />
        <Legend 
          wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
          iconType="circle"
        />
        <Bar 
          dataKey="count" 
          name="Patient Count"
          radius={[8, 8, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
};
