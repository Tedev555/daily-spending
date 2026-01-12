import { TransactionSummary } from '../types';

interface SummaryCardProps {
  summary: TransactionSummary;
}

export default function SummaryCard({ summary }: SummaryCardProps) {
  const currency = summary.currency || 'USD';
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  return (
    <div className="summary-cards">
      <div className="summary-card income">
        <div className="summary-label">Total Income</div>
        <div className="summary-value">{formatCurrency(summary.totalIncome)}</div>
      </div>
      <div className="summary-card spending">
        <div className="summary-label">Total Spending</div>
        <div className="summary-value">{formatCurrency(summary.totalSpending)}</div>
      </div>
      <div className={`summary-card balance ${summary.balance >= 0 ? 'positive' : 'negative'}`}>
        <div className="summary-label">Balance</div>
        <div className="summary-value">{formatCurrency(summary.balance)}</div>
      </div>
      {summary.total_account_balance !== undefined && (
        <div className="summary-card account-balance">
          <div className="summary-label">Total Account Balance</div>
          <div className="summary-value">{formatCurrency(summary.total_account_balance)}</div>
        </div>
      )}
    </div>
  );
}

