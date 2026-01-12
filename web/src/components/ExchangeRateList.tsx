import { ExchangeRate } from '../types';

interface ExchangeRateListProps {
  rates: ExchangeRate[];
  onDelete?: (id: string) => void;
}

export default function ExchangeRateList({ rates, onDelete }: ExchangeRateListProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  if (rates.length === 0) {
    return (
      <div className="empty-state">
        <p>No exchange rates found. Add your first exchange rate to get started.</p>
      </div>
    );
  }

  return (
    <div className="exchange-rate-list">
      <table className="transactions-table">
        <thead>
          <tr>
            <th>Base Currency</th>
            <th>Target Currency</th>
            <th>Rate</th>
            <th>Date</th>
            <th>Source</th>
            {onDelete && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rates.map((rate) => (
            <tr key={rate.id}>
              <td><strong>{rate.base_currency}</strong></td>
              <td><strong>{rate.target_currency}</strong></td>
              <td>
                <span className="rate-value">
                  1 {rate.base_currency} = {rate.rate.toLocaleString('en-US', { 
                    minimumFractionDigits: 2, 
                    maximumFractionDigits: 6 
                  })} {rate.target_currency}
                </span>
              </td>
              <td>{formatDate(rate.date)}</td>
              <td>
                <span className="badge badge-default">{rate.source}</span>
              </td>
              {onDelete && (
                <td>
                  <div className="action-buttons">
                    <button
                      onClick={() => onDelete(rate.id)}
                      className="btn btn-sm btn-danger"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
