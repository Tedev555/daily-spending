import { InvestmentHolding } from '../types';

interface PortfolioViewProps {
  holdings: InvestmentHolding[];
  currency?: string;
}

export default function PortfolioView({ holdings, currency = 'USD' }: PortfolioViewProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const calculateTotalValue = (holding: InvestmentHolding): number => {
    const price = holding.current_price || holding.average_cost_basis;
    return holding.quantity * price;
  };

  const calculateGainLoss = (holding: InvestmentHolding): number => {
    if (!holding.current_price) return 0;
    const currentValue = holding.quantity * holding.current_price;
    const costBasis = holding.quantity * holding.average_cost_basis;
    return currentValue - costBasis;
  };

  // Handle null or undefined holdings
  if (!holdings || holdings.length === 0) {
    return (
      <div className="empty-state">
        <p>No holdings found. Create investment transactions to see your portfolio.</p>
      </div>
    );
  }

  const totalPortfolioValue = holdings.reduce((sum, h) => sum + calculateTotalValue(h), 0);
  const totalGainLoss = holdings.reduce((sum, h) => sum + calculateGainLoss(h), 0);

  return (
    <div className="portfolio-view">
      <div className="portfolio-summary">
        <div className="summary-card">
          <div className="summary-label">Total Portfolio Value</div>
          <div className="summary-value">{formatCurrency(totalPortfolioValue)}</div>
        </div>
        <div className={`summary-card ${totalGainLoss >= 0 ? 'positive' : 'negative'}`}>
          <div className="summary-label">Total Gain/Loss</div>
          <div className="summary-value">{formatCurrency(totalGainLoss)}</div>
        </div>
      </div>

      <table className="transactions-table">
        <thead>
          <tr>
            <th>Symbol</th>
            <th>Name</th>
            <th>Quantity</th>
            <th>Avg Cost</th>
            <th>Current Price</th>
            <th>Total Value</th>
            <th>Gain/Loss</th>
          </tr>
        </thead>
        <tbody>
          {holdings.map((holding) => {
            const totalValue = calculateTotalValue(holding);
            const gainLoss = calculateGainLoss(holding);
            return (
              <tr key={holding.id}>
                <td>{holding.symbol || '-'}</td>
                <td>{holding.name || '-'}</td>
                <td>{holding.quantity.toFixed(4)}</td>
                <td>{formatCurrency(holding.average_cost_basis)}</td>
                <td>
                  {holding.current_price 
                    ? formatCurrency(holding.current_price)
                    : formatCurrency(holding.average_cost_basis) + ' (est)'
                  }
                </td>
                <td>{formatCurrency(totalValue)}</td>
                <td className={gainLoss >= 0 ? 'positive' : 'negative'}>
                  {formatCurrency(gainLoss)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
