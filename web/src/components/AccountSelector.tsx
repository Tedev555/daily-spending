import { Account } from '../types';

interface AccountSelectorProps {
  accounts: Account[];
  value?: string;
  onChange: (accountId: string) => void;
  required?: boolean;
}

export default function AccountSelector({ accounts, value, onChange, required }: AccountSelectorProps) {
  return (
    <select
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      className="form-select"
    >
      <option value="">Select account (optional)</option>
      {accounts.map((account) => (
        <option key={account.id} value={account.id}>
          {account.name} ({account.type}) - {new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: account.currency || 'USD',
          }).format(account.balance)}
        </option>
      ))}
    </select>
  );
}
