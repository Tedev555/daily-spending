import { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { api } from '../utils/api';

interface MonthlyTrend {
  month: string;
  income: number;
  spending: number;
}

interface SpendingTrendChartProps {
  months?: number;
}

export default function SpendingTrendChart({ months = 6 }: SpendingTrendChartProps) {
  const [data, setData] = useState<MonthlyTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTrends();
  }, [months]);

  const loadTrends = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getMonthlyTrends(months);
      setData(response.trends);
    } catch (err) {
      setError('Failed to load trend data');
      console.error('Error loading trends:', err);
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

  const formatMonth = (monthStr: string) => {
    try {
      return format(parseISO(monthStr + '-01'), 'MMM yyyy');
    } catch {
      return monthStr;
    }
  };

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
          <button onClick={loadTrends} className="retry-btn">Retry</button>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="chart-container empty">
        <div className="chart-empty">No data available for the selected period</div>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <h3 className="chart-title">Income vs Spending Trend</h3>
      <div className="chart-wrapper">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="month"
              tickFormatter={formatMonth}
              stroke="#6b7280"
              fontSize={12}
            />
            <YAxis
              tickFormatter={formatCurrency}
              stroke="#6b7280"
              fontSize={12}
            />
            <Tooltip
              formatter={(value: number) => formatCurrency(value)}
              labelFormatter={(label: string) => formatMonth(label)}
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
              }}
            />
            <Legend
              wrapperStyle={{ paddingTop: '20px' }}
            />
            
            <Line
              type="monotone"
              dataKey="income"
              name="Income"
              stroke="#10b981"
              strokeWidth={2}
              dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2 }}
            />
            
            <Line
              type="monotone"
              dataKey="spending"
              name="Spending"
              stroke="#ef4444"
              strokeWidth={2}
              dot={{ fill: '#ef4444', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: '#ef4444', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
