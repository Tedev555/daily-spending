import { useState, useEffect } from 'react';
import { Account, AccountType } from '../types';

interface AccountFormProps {
  onSubmit: (name: string, type: AccountType, balance: number, currency: string) => void;
  initialAccount?: Account | null;
  onCancel?: () => void;
}

const accountTypes: AccountType[] = ['checking', 'savings', 'investment', 'credit', 'loan', 'cash'];

export default function AccountForm({ onSubmit, initialAccount, onCancel }: AccountFormProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('checking');
  const [balance, setBalance] = useState('');
  const [currency, setCurrency] = useState('USD');

  useEffect(() => {
    if (initialAccount) {
      setName(initialAccount.name);
      setType(initialAccount.type);
      setBalance(initialAccount.balance.toString());
      setCurrency(initialAccount.currency);
    } else {
      setName('');
      setType('checking');
      setBalance('');
      setCurrency('USD');
    }
  }, [initialAccount]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const balanceNum = parseFloat(balance) || 0;
    onSubmit(name, type, balanceNum, currency);
  };

  return (
    <form onSubmit={handleSubmit} className="transaction-form">
      <div className="form-group">
        <label htmlFor="name">Account Name</label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Main Checking"
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="type">Account Type</label>
        <select
          id="type"
          value={type}
          onChange={(e) => setType(e.target.value as AccountType)}
          required
        >
          {accountTypes.map((t) => (
            <option key={t} value={t}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="balance">Initial Balance</label>
        <input
          id="balance"
          type="number"
          step="0.01"
          value={balance}
          onChange={(e) => setBalance(e.target.value)}
          placeholder="0.00"
        />
      </div>

      <div className="form-group">
        <label htmlFor="currency">Currency</label>
        <input
          id="currency"
          type="text"
          value={currency}
          onChange={(e) => setCurrency(e.target.value.toUpperCase())}
          placeholder="USD"
          maxLength={3}
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary">
          {initialAccount ? 'Update Account' : 'Create Account'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn btn-secondary">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
