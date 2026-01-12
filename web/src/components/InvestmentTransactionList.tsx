import { InvestmentTransaction } from '../types';

interface InvestmentTransactionListProps {
  transactions: InvestmentTransaction[];
  currency?: string;
}

export default function InvestmentTransactionList({ transactions, currency = 'USD' }: InvestmentTransactionListProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Handle null or undefined transactions
  if (!transactions || transactions.length === 0) {
    return (
      <div className="empty-state">
        <p>No investment transactions found.</p>
      </div>
    );
  }

  const getLinkedTransactionType = (type: string) => {
    if (type === 'buy' || type === 'fee') return 'spending';
    if (type === 'sell' || type === 'dividend' || type === 'interest') return 'income';
    return null;
  };

  return (
    <div className="investment-transaction-list">
      <table className="transactions-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Symbol</th>
            <th>Quantity</th>
            <th>Price</th>
            <th>Total Amount</th>
            <th>Fees</th>
            <th>Gain/Loss</th>
            <th>Linked Transaction</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => {
            const linkedType = getLinkedTransactionType(transaction.type);
            return (
              <tr key={transaction.id}>
                <td>{formatDate(transaction.date)}</td>
                <td>
                  <span className="badge">{transaction.type}</span>
                </td>
                <td>{transaction.symbol || '-'}</td>
                <td>{transaction.quantity?.toFixed(4) || '-'}</td>
                <td>
                  {transaction.price_per_share 
                    ? formatCurrency(transaction.price_per_share)
                    : '-'
                  }
                </td>
                <td>{formatCurrency(transaction.total_amount)}</td>
                <td>{formatCurrency(transaction.fees)}</td>
                <td className={transaction.realized_gain_loss && transaction.realized_gain_loss >= 0 ? 'positive' : 'negative'}>
                  {transaction.realized_gain_loss !== undefined && transaction.realized_gain_loss !== null
                    ? formatCurrency(transaction.realized_gain_loss)
                    : '-'
                  }
                </td>
                <td>
                  {transaction.transaction_id ? (
                    <span className="badge" style={{
                      backgroundColor: linkedType === 'income' ? '#4caf50' : '#f44336',
                      color: 'white',
                      fontSize: '0.85em',
                      padding: '2px 8px'
                    }}>
                      {linkedType === 'income' ? 'Income' : 'Spending'}
                    </span>
                  ) : (
                    '-'
                  )}
                </td>
                <td>{transaction.notes || '-'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
