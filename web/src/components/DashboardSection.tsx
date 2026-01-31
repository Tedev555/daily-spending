import { useState, useEffect } from 'react';
import { format, subDays } from 'date-fns';
import { Transaction, TransactionSummary } from '../types';
import { api, ApiError } from '../utils/api';
import DateRangePicker from './DateRangePicker';
import SpendingTrendChart from './SpendingTrendChart';
import CategoryPieChart from './CategoryPieChart';
import SummaryCard from './SummaryCard';

interface DateRange {
  startDate: string;
  endDate: string;
}

interface DashboardSectionProps {
  onTransactionsChange?: (transactions: Transaction[]) => void;
  onSummaryChange?: (summary: TransactionSummary) => void;
}

export default function DashboardSection({
  onTransactionsChange,
  onSummaryChange,
}: DashboardSectionProps) {
  const today = new Date();
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: format(subDays(today, 30), 'yyyy-MM-dd'),
    endDate: format(today, 'yyyy-MM-dd'),
  });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<TransactionSummary>({
    totalIncome: 0,
    totalSpending: 0,
    balance: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load data when date range changes
  useEffect(() => {
    loadDashboardData();
  }, [dateRange]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch filtered transactions
      const transactionsData = await api.getTransactions(
        dateRange.startDate,
        dateRange.endDate
      );
      
      // Calculate summary from filtered transactions
      const calculatedSummary = calculateSummary(transactionsData);

      setTransactions(transactionsData);
      setSummary(calculatedSummary);

      // Notify parent components
      onTransactionsChange?.(transactionsData);
      onSummaryChange?.(calculatedSummary);
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to load dashboard data: ${err.message}`
        : 'Failed to load dashboard data';
      setError(message);
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateSummary = (transactions: Transaction[]): TransactionSummary => {
    let totalIncome = 0;
    let totalSpending = 0;

    transactions.forEach((t) => {
      if (t.type === 'income') {
        totalIncome += t.amount;
      } else {
        totalSpending += t.amount;
      }
    });

    return {
      totalIncome,
      totalSpending,
      balance: totalIncome - totalSpending,
    };
  };

  const handleDateRangeChange = (newRange: DateRange) => {
    setDateRange(newRange);
  };

  if (loading && transactions.length === 0) {
    return (
      <div className="dashboard-section">
        <div className="dashboard-loading">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-section">
      {error && (
        <div className="error-message">
          <p>{error}</p>
          <button onClick={loadDashboardData} className="retry-btn">Retry</button>
        </div>
      )}

      <div className="dashboard-controls">
        <div className="dashboard-date-picker">
          <label>Date Range:</label>
          <DateRangePicker
            onChange={handleDateRangeChange}
            initialRange={dateRange}
          />
        </div>
      </div>

      <div className="dashboard-summary">
        <SummaryCard summary={summary} />
      </div>

      <div className="dashboard-charts">
        <div className="chart-row">
          <div className="chart-col chart-col-full">
            <SpendingTrendChart months={6} />
          </div>
        </div>

        <div className="chart-row">
          <div className="chart-col">
            <CategoryPieChart
              startDate={dateRange.startDate}
              endDate={dateRange.endDate}
              type="spending"
            />
          </div>
          <div className="chart-col">
            <CategoryPieChart
              startDate={dateRange.startDate}
              endDate={dateRange.endDate}
              type="income"
            />
          </div>
        </div>
      </div>

      {transactions.length > 0 && (
        <div className="dashboard-transactions-info">
          <p className="transactions-count">
            Showing {transactions.length} transaction{transactions.length !== 1 ? 's' : ''} for selected period
          </p>
        </div>
      )}
    </div>
  );
}
