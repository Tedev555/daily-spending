import { useState } from 'react';
import { Transaction } from '../types';
import DeleteConfirmationDialog from './DeleteConfirmationDialog';

interface TransactionListProps {
  transactions: Transaction[];
  onDelete: (id: string) => void;
  onEdit: (transaction: Transaction) => void;
  onAddTransaction?: () => void;
}

type DateGroup = 'today' | 'yesterday' | 'thisWeek' | 'thisMonth' | 'earlier';

interface GroupedTransactions {
  [key: string]: {
    label: string;
    transactions: Transaction[];
  };
}

export default function TransactionList({ transactions, onDelete, onEdit, onAddTransaction }: TransactionListProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);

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

  const getDateGroup = (dateString: string): DateGroup => {
    const date = new Date(dateString);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const thisWeekStart = new Date(today);
    thisWeekStart.setDate(thisWeekStart.getDate() - 7);
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const transactionDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    if (transactionDate.getTime() === today.getTime()) {
      return 'today';
    } else if (transactionDate.getTime() === yesterday.getTime()) {
      return 'yesterday';
    } else if (transactionDate >= thisWeekStart && transactionDate < yesterday) {
      return 'thisWeek';
    } else if (transactionDate >= thisMonthStart && transactionDate < thisWeekStart) {
      return 'thisMonth';
    } else {
      return 'earlier';
    }
  };

  const groupTransactionsByDate = (transactions: Transaction[]): GroupedTransactions => {
    const groups: GroupedTransactions = {
      today: { label: 'Today', transactions: [] },
      yesterday: { label: 'Yesterday', transactions: [] },
      thisWeek: { label: 'This Week', transactions: [] },
      thisMonth: { label: 'This Month', transactions: [] },
      earlier: { label: 'Earlier', transactions: [] },
    };

    transactions.forEach((transaction) => {
      const group = getDateGroup(transaction.date);
      groups[group].transactions.push(transaction);
    });

    return groups;
  };

  const handleDeleteClick = (transaction: Transaction) => {
    setTransactionToDelete(transaction);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (transactionToDelete) {
      onDelete(transactionToDelete.id);
      setDeleteDialogOpen(false);
      setTransactionToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setDeleteDialogOpen(false);
    setTransactionToDelete(null);
  };

  // Handle null or undefined transactions
  if (!transactions || transactions.length === 0) {
    return (
      <div className="transaction-list">
        <h2>Recent Transactions</h2>
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <p>No transactions yet</p>
          <p className="empty-state-subtitle">Add your first income or spending to get started</p>
          {onAddTransaction && (
            <button className="btn btn-primary empty-state-cta" onClick={onAddTransaction}>
              Add Transaction
            </button>
          )}
        </div>
      </div>
    );
  }

  // Sort transactions by date (newest first)
  const sortedTransactions = [...transactions].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const groupedTransactions = groupTransactionsByDate(sortedTransactions);

  return (
    <>
      <div className="transaction-list">
        <h2>Recent Transactions</h2>
        <div className="transactions">
          {Object.entries(groupedTransactions).map(([key, group]) => {
            if (group.transactions.length === 0) return null;

            return (
              <div key={key} className="transaction-group">
                <div className="transaction-group-header">
                  <span className="transaction-group-label">{group.label}</span>
                  <span className="transaction-group-count">
                    {group.transactions.length} transaction{group.transactions.length !== 1 ? 's' : ''}
                  </span>
                </div>
                {group.transactions.map((transaction) => (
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
                        onClick={() => handleDeleteClick(transaction)}
                        aria-label="Delete transaction"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      <DeleteConfirmationDialog
        isOpen={deleteDialogOpen}
        transactionDescription={transactionToDelete?.description || ''}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </>
  );
}
