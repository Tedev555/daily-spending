import { useState, useEffect } from 'react';
import { TransactionSummary } from '../types';
import { api } from '../utils/api';

interface SummaryCardProps {
  summary: TransactionSummary;
}

export default function SummaryCard({ summary }: SummaryCardProps) {
  const [mainCurrency, setMainCurrency] = useState<string>('USD');

  useEffect(() => {
    loadMainCurrency();
  }, []);

  const loadMainCurrency = async () => {
    try {
      const settings = await api.getUserSettings();
      setMainCurrency(settings.main_currency || 'USD');
    } catch (err) {
      console.error('Error loading main currency:', err);
      setMainCurrency('USD');
    }
  };

  // Use the currency from summary (which should be main currency from backend)
  // or fall back to loaded main currency if summary doesn't provide it
  const currency = summary.currency || mainCurrency;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  return (
    <div className="summary-cards">
      <div className="summary-card income">
        <div className="summary-card__header">
          <div className="summary-card__icon">↑</div>
          <div className="summary-label">Total Income</div>
        </div>
        <div className="summary-value">{formatCurrency(summary.totalIncome)}</div>
      </div>
      <div className="summary-card spending">
        <div className="summary-card__header">
          <div className="summary-card__icon">↓</div>
          <div className="summary-label">Total Spending</div>
        </div>
        <div className="summary-value">{formatCurrency(summary.totalSpending)}</div>
      </div>
      <div className={`summary-card balance ${summary.balance >= 0 ? 'positive' : 'negative'}`}>
        <div className="summary-card__header">
          <div className="summary-card__icon">⚖️</div>
          <div className="summary-label">Balance</div>
        </div>
        <div className="summary-value">{formatCurrency(summary.balance)}</div>
      </div>
      {summary.total_account_balance !== undefined && (
        <div className="summary-card account-balance">
          <div className="summary-card__header">
            <div className="summary-card__icon">💰</div>
            <div className="summary-label">Total Account Balance</div>
          </div>
          <div className="summary-value">{formatCurrency(summary.total_account_balance)}</div>
        </div>
      )}
    </div>
  );
}

