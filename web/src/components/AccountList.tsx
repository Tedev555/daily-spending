import { useState, useEffect } from 'react';
import { Account, ExchangeRate } from '../types';
import { api } from '../utils/api';

interface AccountListProps {
  accounts: Account[];
  onEdit: (account: Account) => void;
  onDelete: (id: string) => void;
}

export default function AccountList({ accounts, onEdit, onDelete }: AccountListProps) {
  const [mainCurrency, setMainCurrency] = useState<string>('USD');
  const [exchangeRates, setExchangeRates] = useState<ExchangeRate[]>([]);
  const [showMainCurrency, setShowMainCurrency] = useState<boolean>(false);

  useEffect(() => {
    loadMainCurrency();
    loadExchangeRates();
  }, []);

  const loadMainCurrency = async () => {
    try {
      const settings = await api.getUserSettings();
      console.log('settings', settings);
      setMainCurrency(settings.main_currency || 'USD');
    } catch (err) {
      console.error('Error loading main currency:', err);
      // Default to USD if settings can't be loaded
      setMainCurrency('USD');
    }
  };

  const loadExchangeRates = async () => {
    try {
      const rates = await api.getExchangeRates();
      setExchangeRates(Array.isArray(rates) ? rates : []);
    } catch (err) {
      console.error('Error loading exchange rates:', err);
      setExchangeRates([]);
    }
  };

  const convertCurrency = (amount: number, fromCurrency: string, toCurrency: string): number => {
    console.log('exchangeRates', exchangeRates);
    console.log('convertCurrency', amount, fromCurrency, toCurrency);
    if (fromCurrency === toCurrency) {
      return amount;
    }

    // Find the most recent exchange rate
    const today = new Date().toISOString().split('T')[0];

    // Try direct rate: fromCurrency -> toCurrency

    let rate = exchangeRates
      .filter(r => {
        const rateDate = r.date.split('T')[0]; // Normalize to date-only
        return r.base_currency === fromCurrency &&
          r.target_currency === toCurrency &&
          rateDate <= today;
      })
      .sort((a, b) => {
        const dateA = a.date.split('T')[0];
        const dateB = b.date.split('T')[0];
        return dateB.localeCompare(dateA); // Descending order
      })[0];
    console.log('Recent exchange rate', rate);

    if (rate) {
      return amount * rate.rate;
    }

    // Try reverse rate: toCurrency -> fromCurrency, then invert
    const reverseRate = exchangeRates
      .filter(r =>
        r.base_currency === toCurrency &&
        r.target_currency === fromCurrency &&
        r.date <= today
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];

    if (reverseRate) {
      return amount / reverseRate.rate;
    }

    // If no rate found, return original amount
    console.warn(`No exchange rate found for ${fromCurrency} to ${toCurrency}`);
    return amount;
  };

  const getDisplayBalance = (account: Account): { amount: number; currency: string } => {
    console.log('getDisplayBalance', account.balance, account.currency, mainCurrency);
    console.log('showMainCurrency', showMainCurrency);
    if (showMainCurrency && account.currency !== mainCurrency) {
      const convertedAmount = convertCurrency(account.balance, account.currency, mainCurrency);
      return { amount: convertedAmount, currency: mainCurrency };
    }
    return { amount: account.balance, currency: account.currency };
  };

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
      <div className="balance-toggle" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <label htmlFor="currency-toggle" style={{ fontWeight: 'bold' }}>
          Show balance in:
        </label>
        <button
          id="currency-toggle"
          onClick={() => setShowMainCurrency(!showMainCurrency)}
          className={`btn ${showMainCurrency ? 'btn-primary' : 'btn-secondary'}`}
          style={{ minWidth: '120px' }}
        >
          {showMainCurrency ? mainCurrency : 'Original'}
        </button>
        <span style={{ fontSize: '0.9rem', color: '#666' }}>
          ({showMainCurrency ? 'Main Currency' : 'Original Currency'})
        </span>
      </div>
      <table className="transactions-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Type</th>
            <th>Balance</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => {
            const display = getDisplayBalance(account);
            return (
              <tr key={account.id}>
                <td>{account.name}</td>
                <td>
                  <span className={`badge ${getTypeBadgeClass(account.type)}`}>
                    {account.type}
                  </span>
                </td>
                <td className={display.amount >= 0 ? 'positive' : 'negative'}>
                  {formatCurrency(display.amount, display.currency)}
                </td>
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
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
