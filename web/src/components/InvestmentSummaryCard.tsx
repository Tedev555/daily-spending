import { InvestmentSummary } from '../types';

interface InvestmentSummaryCardProps {
  summary: InvestmentSummary;
  currency?: string;
}

export default function InvestmentSummaryCard({ summary, currency = 'USD' }: InvestmentSummaryCardProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  return (
    <div className="investment-summary-cards">
      <div className="summary-card">
        <div className="summary-label">Total Invested</div>
        <div className="summary-value">{formatCurrency(summary.totalInvested)}</div>
      </div>
      <div className="summary-card">
        <div className="summary-label">Current Value</div>
        <div className="summary-value">{formatCurrency(summary.currentValue)}</div>
      </div>
      <div className={`summary-card ${summary.totalReturn >= 0 ? 'positive' : 'negative'}`}>
        <div className="summary-label">Total Return</div>
        <div className="summary-value">
          {formatCurrency(summary.totalReturn)} ({summary.totalReturnPercent.toFixed(2)}%)
        </div>
      </div>
      <div className="summary-card">
        <div className="summary-label">Dividends Received</div>
        <div className="summary-value">{formatCurrency(summary.dividendsReceived)}</div>
      </div>
      <div className={`summary-card ${summary.capitalGains >= summary.capitalLosses ? 'positive' : 'negative'}`}>
        <div className="summary-label">Net Capital Gains</div>
        <div className="summary-value">
          {formatCurrency(summary.capitalGains - summary.capitalLosses)}
        </div>
      </div>
      <div className="summary-card">
        <div className="summary-label">Fees Paid</div>
        <div className="summary-value">{formatCurrency(summary.feesPaid)}</div>
      </div>
    </div>
  );
}
