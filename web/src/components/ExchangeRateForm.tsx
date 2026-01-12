import { useState, useEffect } from 'react';
import { ExchangeRate } from '../types';

interface ExchangeRateFormProps {
  onSubmit: (baseCurrency: string, targetCurrency: string, rate: number, date: string) => void;
  initialRate?: ExchangeRate | null;
  onCancel?: () => void;
}

const CURRENCIES = ['USD', 'LAK', 'SAT'];

export default function ExchangeRateForm({ onSubmit, initialRate, onCancel }: ExchangeRateFormProps) {
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [targetCurrency, setTargetCurrency] = useState('LAK');
  const [rate, setRate] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (initialRate) {
      setBaseCurrency(initialRate.base_currency);
      setTargetCurrency(initialRate.target_currency);
      setRate(initialRate.rate.toString());
      setDate(initialRate.date.split('T')[0]);
    } else {
      setBaseCurrency('USD');
      setTargetCurrency('LAK');
      setRate('');
      setDate(new Date().toISOString().split('T')[0]);
    }
  }, [initialRate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (baseCurrency === targetCurrency) {
      alert('Base currency and target currency cannot be the same');
      return;
    }
    const rateNum = parseFloat(rate);
    if (isNaN(rateNum) || rateNum <= 0) {
      alert('Rate must be a positive number');
      return;
    }
    onSubmit(baseCurrency, targetCurrency, rateNum, date);
  };

  return (
    <form onSubmit={handleSubmit} className="transaction-form">
      <div className="form-group">
        <label htmlFor="base-currency">Base Currency</label>
        <select
          id="base-currency"
          value={baseCurrency}
          onChange={(e) => setBaseCurrency(e.target.value)}
          required
          className="form-select"
        >
          {CURRENCIES.map(currency => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="target-currency">Target Currency</label>
        <select
          id="target-currency"
          value={targetCurrency}
          onChange={(e) => setTargetCurrency(e.target.value)}
          required
          className="form-select"
        >
          {CURRENCIES.map(currency => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="rate">Exchange Rate</label>
        <input
          id="rate"
          type="number"
          step="0.000001"
          min="0.000001"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          placeholder="e.g., 1.08"
          required
        />
        <p className="help-text">
          1 {baseCurrency} = {rate || '?'} {targetCurrency}
        </p>
      </div>

      <div className="form-group">
        <label htmlFor="date">Date</label>
        <input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary">
          {initialRate ? 'Update Exchange Rate' : 'Add Exchange Rate'}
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
