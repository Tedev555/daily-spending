import { Account } from '../types';

interface AccountListProps {
  accounts: Account[];
  onEdit: (account: Account) => void;
  onDelete: (id: string) => void;
}

export default function AccountList({ accounts, onEdit, onDelete }: AccountListProps) {
  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(amount);
  };

  const getTypeBadgeClass = (type: string) => {
    const typeClasses: Record<string, string> = {
      checking: 'badge-checking',
      savings: 'badge-savings',
      investment: 'badge-investment',
      credit: 'badge-credit',
      loan: 'badge-loan',
      cash: 'badge-cash',
    };
    return typeClasses[type] || 'badge-default';
  };

  if (accounts.length === 0) {
    return (
      <div className="empty-state">
        <p>No accounts found. Create your first account to get started.</p>
      </div>
    );
  }

  return (
    <div className="account-list">
      <table className="transactions-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Type</th>
            <th>Balance</th>
            <th>Currency</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => (
            <tr key={account.id}>
              <td>{account.name}</td>
              <td>
                <span className={`badge ${getTypeBadgeClass(account.type)}`}>
                  {account.type}
                </span>
              </td>
              <td className={account.balance >= 0 ? 'positive' : 'negative'}>
                {formatCurrency(account.balance, account.currency)}
              </td>
              <td>{account.currency}</td>
              <td>
                <div className="action-buttons">
                  <button
                    onClick={() => onEdit(account)}
                    className="btn btn-sm btn-secondary"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => onDelete(account.id)}
                    className="btn btn-sm btn-danger"
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
