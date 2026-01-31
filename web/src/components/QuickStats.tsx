import { TransactionSummary, Account } from '../types';

interface QuickStatsProps {
  summary: TransactionSummary;
  accounts: Account[];
}

const QuickStats = ({ summary, accounts }: QuickStatsProps) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const totalAccountBalance = accounts.reduce((sum, account) => sum + account.balance, 0);

  return (
    <div className="quick-stats">
      <div className="quick-stat quick-stat--income">
        <div className="quick-stat__icon">↑</div>
        <div className="quick-stat__content">
          <div className="quick-stat__label">Income</div>
          <div className="quick-stat__value">{formatCurrency(summary.totalIncome)}</div>
        </div>
      </div>
      <div className="quick-stat quick-stat--spending">
        <div className="quick-stat__icon">↓</div>
        <div className="quick-stat__content">
          <div className="quick-stat__label">Spending</div>
          <div className="quick-stat__value">{formatCurrency(summary.totalSpending)}</div>
        </div>
      </div>
      <div className="quick-stat">
        <div className="quick-stat__icon">⚖️</div>
        <div className="quick-stat__content">
          <div className="quick-stat__label">Balance</div>
          <div className="quick-stat__value">{formatCurrency(summary.balance)}</div>
        </div>
      </div>
      <div className="quick-stat">
        <div className="quick-stat__icon">💰</div>
        <div className="quick-stat__content">
          <div className="quick-stat__label">Accounts</div>
          <div className="quick-stat__value">{formatCurrency(totalAccountBalance)}</div>
        </div>
      </div>
    </div>
  );
};

export default QuickStats;
