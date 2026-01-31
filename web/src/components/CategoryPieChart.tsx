import { useState, useEffect } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { api } from '../utils/api';

interface CategoryData {
  category: string;
  spending: number;
  income: number;
}

interface CategoryPieChartProps {
  startDate: string;
  endDate: string;
  type?: 'spending' | 'income';
}

const COLORS = [
  '#6366f1', // Primary
  '#10b981', // Income green
  '#ef4444', // Spending red
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#84cc16', // Lime
  '#f97316', // Orange
  '#14b8a6', // Teal
];

export default function CategoryPieChart({
  startDate,
  endDate,
  type = 'spending',
}: CategoryPieChartProps) {
  const [data, setData] = useState<CategoryData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCategoryData();
  }, [startDate, endDate]);

  const loadCategoryData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getCategorySummary(startDate, endDate);
      
      // Filter based on type and sort by amount
      const filteredData = response.categories
        .filter((item: CategoryData) => item[type] > 0)
        .sort((a: CategoryData, b: CategoryData) => b[type] - a[type])
        .slice(0, 8); // Show top 8 categories
      
      setData(filteredData);
    } catch (err) {
      setError('Failed to load category data');
      console.error('Error loading category data:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const total = data.reduce((sum, item) => sum + item[type], 0);

  // Prepare data for pie chart
  const chartData = data.map((item) => ({
    name: item.category,
    value: item[type],
    percentage: total > 0 ? (item[type] / total) * 100 : 0,
  }));

  if (loading) {
    return (
      <div className="chart-container loading">
        <div className="chart-loading">Loading chart data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="chart-container error">
        <div className="chart-error">
          <p>{error}</p>
          <button onClick={loadCategoryData} className="retry-btn">Retry</button>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="chart-container empty">
        <div className="chart-empty">
          No {type} data available for the selected period
        </div>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <h3 className="chart-title">
        {type === 'spending' ? 'Spending' : 'Income'} by Category
      </h3>
      <div className="chart-wrapper">
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={2}
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number, name: string, props: any) => {
                const percentage = props?.payload?.percentage?.toFixed(1) || 0;
                return [`${formatCurrency(value)} (${percentage}%)`, name];
              }}
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
              }}
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              formatter={(value: string, entry: any) => {
                const percentage = entry?.payload?.percentage?.toFixed(1) || 0;
                return `${value} (${percentage}%)`;
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      
      <div className="chart-total">
        Total: {formatCurrency(total)}
      </div>
    </div>
  );
}
