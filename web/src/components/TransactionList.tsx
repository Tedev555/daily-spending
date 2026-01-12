import { Transaction } from '../types';

interface TransactionListProps {
  transactions: Transaction[];
  onDelete: (id: string) => void;
  onEdit: (transaction: Transaction) => void;
}

export default function TransactionList({ transactions, onDelete, onEdit }: TransactionListProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatAmount = (amount: number, currency?: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(amount);
  };

  // Handle null or undefined transactions
  if (!transactions || transactions.length === 0) {
    return (
      <div className="empty-state">
        <p>No transactions yet. Add your first income or spending!</p>
      </div>
    );
  }

  // Sort transactions by date (newest first)
  const sortedTransactions = [...transactions].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <div className="transaction-list">
      <h2>Recent Transactions</h2>
      <div className="transactions">
        {sortedTransactions.map((transaction) => (
          <div key={transaction.id} className={`transaction-item ${transaction.type}`}>
            <div className="transaction-info">
              <div className="transaction-header">
                <span className="transaction-description">{transaction.description}</span>
                <span className={`transaction-amount ${transaction.type}`}>
                  {transaction.type === 'income' ? '+' : '-'}
                  {formatAmount(transaction.amount, transaction.currency)}
                </span>
              </div>
              <div className="transaction-meta">
                {transaction.category && (
                  <span className="transaction-category">{transaction.category}</span>
                )}
                {transaction.tags && transaction.tags.length > 0 && (
                  <div className="transaction-tags">
                    {transaction.tags.map((tag) => (
                      <span key={tag} className="transaction-tag">{tag}</span>
                    ))}
                  </div>
                )}
                <span className="transaction-date">{formatDate(transaction.date)}</span>
              </div>
            </div>
            <div className="transaction-actions">
              <button
                className="edit-btn"
                onClick={() => onEdit(transaction)}
                aria-label="Edit transaction"
              >
                ✎
              </button>
              <button
                className="delete-btn"
                onClick={() => onDelete(transaction.id)}
                aria-label="Delete transaction"
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

